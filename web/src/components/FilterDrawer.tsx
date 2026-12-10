"use client";
import React, { useCallback, useEffect, useId, useRef } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { usePathname } from "next/navigation";
import { stripRouteLocale } from "@/lib/localized-path";
import { useQuickFilterContext } from "@/contexts/QuickFilterContext";
import { useI18n } from "@/contexts/I18nContext";
import { arEaseStandard, md3SpatialDefault, reducedMotionFade } from "@/lib/motion";
import { getInputModality } from "@/lib/inputModality";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { useSheetDragDismiss } from "@/hooks/useSheetDragDismiss";
import { Badge, Icon, cn } from "@/components/md3";
import { TitleBar } from "@/components/md3/TitleBar";
import { OverlayParentContext, useOverlay } from "@/components/md3/useOverlay";
import { useReleaseModalOnExit } from "@/components/md3/useReleaseModalOnExit";
import { mdFilterList, mdLeftPanelClose, mdLeftPanelOpen } from "@/components/md3/icons";
import { FilterDrawerContext } from "@/components/common/BaseFilters";

/**
 * Stable id shared by the trigger's `aria-controls` and the drawer's `id`.
 *
 * A constant rather than `useId()` because the two ends live in different
 * components (`FilterTabHandle`'s FAB, this drawer near the end of
 * the layout) and would otherwise each mint their own value. The pairing is
 * only ever one-to-one — there is a single drawer per document — so a literal
 * is both correct and inspectable in devtools.
 */
export const FILTER_DRAWER_ID = "filter-drawer";

/** Scrim fade. Shorter than the panel, so dismissal never lags behind. */
const SCRIM_TRANSITION = { type: "tween", duration: 0.2, ease: arEaseStandard } as const;

/** Sheet exit: the entry mirrored at 2/3 of its duration (DESIGN.md 7.2). */
const SHEET_EXIT = { type: "tween", duration: 0.2, ease: arEaseStandard } as const;

interface FilterDrawerProps {
    /** Whether the primary left navigation sidebar is currently open. */
    isSidebarOpen: boolean;
}

/**
 * FilterDrawer — the single home for every page's filter panel (DESIGN.md 9.1).
 *
 * - `>= 1600px (xlarge)`: docked pane, a dark `layer-1` panel flush beside the
 *   navigation drawer and below the top app bar, edged by a faint 1px line on the
 *   left. The content column is pushed over by `--dual-rail-w` (see MainLayout);
 *   no scrim, no focus trap. Collapsing narrows it to `--filter-rail-w` in place.
 * - `640–1599px`: modal side sheet with a scrim (blur 8, like SideSheet), on the
 *   right edge beside the FAB that opens it (FilterTabHandle); the navigation
 *   drawer stays where it is.
 * - `< 640px`: modal bottom sheet with a drag handle (swipe down to dismiss,
 *   useSheetDragDismiss). No backdrop blur on phones.
 *
 * Both modal presentations are a layer of the shared overlay stack
 * (useOverlay, gap OVL-1): focus trap, scroll lock, Esc closes layer by layer
 * (a dialog opened over the panel closes first; a search field with text
 * clears first), and Back closes only the panel. They lead with the ARC title
 * bar (back button, title, the page's "shown / total" subtitle, Esc hint).
 * Docked, the pane is page furniture: it registers nothing, and its title bar
 * keeps the collapse icon.
 */
export default function FilterDrawer({ isSidebarOpen }: FilterDrawerProps) {
    const { t } = useI18n();
    const pathname = usePathname();
    const { filterContent, filterTitle, filterSubtitle, activeCount, hasFilters, isOpen, isDocked, open, close } = useQuickFilterContext();
    const titleId = useId();
    const railCountId = useId();
    const reducedMotion = useReducedMotion();
    /** Compact window (< 640px): the modal sheet is a bottom sheet. */
    const isCompact = !useMediaQuery("(min-width: 640px)", true);
    /** Touch screens: no initial focus, so no on-screen keyboard or viewport jump. */
    const coarsePointer = useMediaQuery("(pointer: coarse)", false);

    const mountTimeRef = useRef<number>(0);

    // Whether the drawer is behaving modally. Docked drawers are ordinary page
    // furniture and must NOT trap focus or eat Escape.
    const isModal = Boolean(isOpen && hasFilters && !isDocked);

    // The modal presentations join the shared overlay stack; docked registers nothing.
    const {
        mounted: overlayMounted,
        close: closeModal,
        overlayRef,
        overlayContext,
        onFocusCapture,
    } = useOverlay(isModal, close, { syncHistory: true, autoFocus: !coarsePointer });
    useReleaseModalOnExit(isModal, overlayRef);

    const { dragProps, dragHandleProps } = useSheetDragDismiss({
        panelRef: overlayRef,
        onDismiss: closeModal,
        disabled: !isCompact || Boolean(reducedMotion),
    });
    // Touch screens keep the page scrollable under the sheet, as before the overlay stack:
    // locking body overflow there reflows the page and makes the mobile viewport flicker.
    // useOverlay's lock ran in the effect above (same commit, declared first), so this undoes
    // it for this layer only; useOverlay restores the saved value itself when the sheet closes.
    useEffect(() => {
        if (!overlayMounted || !isModal || !coarsePointer) return;
        document.body.style.overflow = "";
    }, [overlayMounted, isModal, coarsePointer]);

    const shouldShow = Boolean(hasFilters && filterContent && isOpen);
    // Docked, the pane stays mounted whether open or collapsed: collapsing narrows it to a
    // rail in place, so the way back in stays beside the content instead of moving to the FAB.
    const showDocked = Boolean(hasFilters && filterContent && isDocked);

    // Keyboard focus follows the docked toggle: onto the rail after collapsing (the collapse
    // button goes inert), back onto the collapse button after expanding.
    const railRef = useRef<HTMLButtonElement>(null);
    const collapseRef = useRef<HTMLButtonElement>(null);
    const collapseDocked = useCallback(() => {
        close();
        requestAnimationFrame(() => railRef.current?.focus({ preventScroll: true }));
    }, [close]);
    const expandDocked = useCallback(() => {
        open();
        requestAnimationFrame(() => collapseRef.current?.focus({ preventScroll: true }));
    }, [open]);

    // Track modal open timestamp to guard against click-through on mobile.
    useEffect(() => {
        if (isModal) {
            mountTimeRef.current = Date.now();
        }
    }, [isModal]);


    // Focus fallback. The FAB that opened the panel unmounts while it is open,
    // so useOverlay has no live opener to restore; the FAB mounts again on close.
    const modalPathRef = useRef<string | null>(null);
    useEffect(() => {
        if (isModal) {
            modalPathRef.current = pathname;
            return;
        }
        const openedOn = modalPathRef.current;
        modalPathRef.current = null;
        // Not after a page change: the new page owns focus.
        if (openedOn === null || openedOn !== pathname) return;
        const raf = requestAnimationFrame(() => {
            const active = document.activeElement;
            if (active && active !== document.body) return;
            const trigger =
                document.querySelector<HTMLElement>("[data-filter-fab]") ??
                document.querySelector<HTMLElement>(`[aria-controls="${FILTER_DRAWER_ID}"]`);
            trigger?.focus({ preventScroll: true, ...(getInputModality() === "keyboard" ? {} : { focusVisible: false }) } as FocusOptions);
        });
        return () => cancelAnimationFrame(raf);
    }, [isModal, pathname]);

    const scrollRef = useRef<HTMLDivElement>(null);
    const restoredKeyRef = useRef<string | null>(null);
    // Scroll restoration for the filter drawer per route.
    const cleanPathname = stripRouteLocale(pathname);
    const scrollStorageKey = `filter_drawer_scroll:${cleanPathname}`;

    // Restore scroll position when drawer opens and content is mounted (once per open). The
    // drawer outlives the page, so a docked one that stays open restores again for the next route.
    useEffect(() => {
        if (!isOpen) {
            restoredKeyRef.current = null;
            return;
        }

        if (restoredKeyRef.current === scrollStorageKey || !filterContent) return;

        const top = parseInt(sessionStorage.getItem(scrollStorageKey) ?? "", 10);
        requestAnimationFrame(() => {
            if (scrollRef.current) {
                scrollRef.current.scrollTop = Number.isNaN(top) ? 0 : top;
            }
        });
        restoredKeyRef.current = scrollStorageKey;
    }, [isOpen, scrollStorageKey, filterContent]);

    // Save scroll position on user scrolling
    const handleBodyScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
        const top = e.currentTarget.scrollTop;
        sessionStorage.setItem(scrollStorageKey, String(top));
    }, [scrollStorageKey]);

    const scrimPointerDownRef = useRef(false);

    const handleScrimPointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
        if (e.target === e.currentTarget) {
            scrimPointerDownRef.current = true;
        }
    }, []);

    const handleScrimClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
        // Prevent click-through / ghost clicks from triggers that just opened the modal.
        if (Date.now() - mountTimeRef.current < 400) {
            scrimPointerDownRef.current = false;
            return;
        }
        // Both halves of the gesture must have landed on the scrim itself:
        // a drag that started inside the panel must never dismiss it.
        if (scrimPointerDownRef.current && e.target === e.currentTarget) {
            scrimPointerDownRef.current = false;
            e.preventDefault();
            e.stopPropagation();
            closeModal();
        }
        scrimPointerDownRef.current = false;
    }, [closeModal]);

    const resolvedTitle = filterTitle || t("common.filter.title");
    const activeCountText = activeCount > 0 ? t("feedback.filtersActive", { count: activeCount }) : null;

    // Header and filter body, shared by the floating sheet and the docked pane.
    const sheet = (
        <div className="flex min-h-0 flex-1 flex-col">
            {/* Drag zone (bottom sheet only): the handle and the title bar start the
                swipe-to-dismiss; the filter body never does, so its controls get their
                own pointer events. */}
            <div
                onPointerDown={isModal ? dragHandleProps.onPointerDown : undefined}
                className={cn("flex shrink-0 flex-col", isModal && dragHandleProps.className)}
            >
                {/* Drag handle (bottom sheet only): a pointer affordance, hidden from assistive tech. */}
                {isModal && (
                    <div className="flex shrink-0 cursor-grab justify-center pb-1 pt-3 active:cursor-grabbing sm:hidden" aria-hidden="true">
                        <span className="h-1 w-8 rounded-full bg-ar-line" />
                    </div>
                )}

                {/* ARC title bar. Modal: back button (closes), the "shown / total" subtitle and
                    the keyboard-only Esc hint. Docked: the collapse button in the same place. */}
                {isModal ? (
                    <TitleBar
                        className="border-b border-ar-line-faint"
                        title={resolvedTitle}
                        titleId={titleId}
                        subtitle={filterSubtitle}
                        onBack={closeModal}
                        escHint
                    />
                ) : (
                    <TitleBar
                        className="border-b border-ar-line-faint"
                        title={resolvedTitle}
                        titleId={titleId}
                        subtitle={filterSubtitle}
                        onBack={collapseDocked}
                        backIcon={mdLeftPanelClose}
                        backLabel={t("common.filter.collapse")}
                        backVariant="standard"
                        backSound="UI.Sound.Button.Small.Dark"
                        backButtonRef={collapseRef}
                    />
                )}
            </div>

            {/* The one and only mount point for page filters. */}
            <FilterDrawerContext.Provider value={true}>
                <div
                    ref={scrollRef}
                    data-filter-drawer-body="true"
                    onScroll={handleBodyScroll}
                    className="min-h-0 flex-grow overflow-y-auto overscroll-contain px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-4"
                >
                    {filterContent}
                </div>
            </FilterDrawerContext.Provider>
        </div>
    );

    return (
        <>
            {/* Scrim — modal (floating) sheet only */}
            <AnimatePresence>
                {isModal && (
                    <motion.div
                        key="filter-drawer-scrim"
                        // Medium widths: the SideSheet scrim (dim + blur 8). Phones: dim only,
                        // so the screen keeps a single backdrop-filter layer at most.
                        className="fixed inset-0 z-[115] touch-none bg-ar-backdrop sm:backdrop-blur-ar-options"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={SCRIM_TRANSITION}
                        onPointerDown={handleScrimPointerDown}
                        onClick={handleScrimClick}
                        aria-hidden="true"
                    />
                )}
            </AnimatePresence>

            {/* Floating (modal) sheet: slides in from the right edge, on the side of the FAB that
                opens it, or up from the bottom on compact screens. */}
            <AnimatePresence>
                {shouldShow && isModal && (
                    <motion.aside
                        key="filter-drawer-modal"
                        ref={overlayRef}
                        onFocusCapture={onFocusCapture}
                        tabIndex={-1}
                        // y is the drag value shared with the bottom sheet (useSheetDragDismiss), which
                        // outlives each presentation: a bottom sheet that last left at y "100%" must not
                        // carry that offset into a side sheet or a reduced-motion fade, so both pin it to 0.
                        initial={reducedMotion ? { opacity: 0, y: 0 } : isCompact ? { y: "100%" } : { x: "100%", y: 0 }}
                        animate={reducedMotion ? { opacity: 1, y: 0 } : isCompact ? { y: 0 } : { x: 0, y: 0 }}
                        exit={
                            reducedMotion
                                ? { opacity: 0 }
                                : isCompact
                                  ? { y: "100%", transition: SHEET_EXIT }
                                  : { x: "100%", transition: SHEET_EXIT }
                        }
                        transition={reducedMotion ? reducedMotionFade : md3SpatialDefault}
                        {...dragProps}
                        id={FILTER_DRAWER_ID}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby={titleId}
                        className={cn(
                            // Opaque dark panel: no backdrop blur, so the sheet costs no extra
                            // backdrop-filter layer on mobile. No overflow-hidden: the header
                            // button glows past its own box.
                            "fixed z-[120] flex flex-col bg-ar-layer-1 text-ar-fg outline-none",
                            // compact: bottom sheet, top corners rounded 12, faint top edge
                            "inset-x-0 bottom-0 max-h-[90dvh] rounded-t-ar-lg border-t border-ar-line-faint",
                            // medium: side sheet on the right edge, 1px line on its left
                            "sm:inset-x-auto sm:bottom-0 sm:right-0 sm:top-0 sm:max-h-none sm:w-[min(var(--filter-drawer-w),calc(100vw-3.5rem))] sm:rounded-none sm:rounded-l-ar-lg sm:border-l sm:border-t-0 sm:border-ar-line",
                        )}
                    >
                        {/* Overlays opened from inside the panel (menus, dialogs) become its child layers. */}
                        <OverlayParentContext.Provider value={overlayContext}>{sheet}</OverlayParentContext.Provider>
                    </motion.aside>
                )}
            </AnimatePresence>

            {/* Docked pane: stays mounted and narrows to a rail in place when collapsed. It spans
                exactly the gutter MainLayout reserves (--filter-drawer-w open, --filter-rail-w
                collapsed) and its width eases like the content column's padding, so the pane's edge
                and the content move as one; the sheet fades out before the rail's contents fade in.
                It draws no left edge of its own: the Sidebar's right 1px line already separates
                them. It clips the fixed-width sheet while the pane narrows, with an 8px clip margin so
                the hover glow of the buttons near its edges is not cut off (browsers without
                overflow-clip-margin clip at the edge, as overflow-hidden would). */}
            {showDocked && (
                <aside
                    id={FILTER_DRAWER_ID}
                    role="complementary"
                    aria-labelledby={titleId}
                    className={cn(
                        "fixed bottom-0 top-[var(--app-bar-h)] z-[58] overflow-clip [overflow-clip-margin:8px] bg-ar-layer-1 text-ar-fg",
                        "transition-[width,left] duration-ar-standard ease-ar-standard motion-reduce:transition-none",
                        isSidebarOpen ? "left-[var(--sidebar-w)]" : "left-0",
                        isOpen ? "w-[var(--filter-drawer-w)]" : "w-[var(--filter-rail-w)]",
                    )}
                >
                    {/* Fixed width, so the sheet is clipped rather than reflowed while the pane narrows. */}
                    <div
                        inert={!isOpen}
                        className={cn(
                            "flex h-full w-[var(--filter-drawer-w)] flex-col transition-opacity ease-ar-standard",
                            isOpen ? "opacity-100 delay-100 duration-200" : "opacity-0 duration-100",
                        )}
                    >
                        {sheet}
                    </div>
                    <button
                        ref={railRef}
                        type="button"
                        inert={isOpen}
                        onClick={expandDocked}
                        aria-controls={FILTER_DRAWER_ID}
                        aria-expanded={false}
                        aria-label={t("common.filter.expand")}
                        aria-describedby={activeCountText ? railCountId : undefined}
                        title={t("common.filter.expand")}
                        data-ar-sound="UI.Sound.Button.Small.Dark"
                        className={cn(
                            // A rail reads like a nav item: hover changes the fill and text, no glow.
                            // The focus ring is drawn inside, clear of the pane's clip.
                            "absolute inset-y-0 left-0 flex w-[calc(var(--filter-rail-w)-1px)] cursor-pointer flex-col items-center text-ar-fg-muted",
                            "transition-[opacity,color,background-color] ease-ar-standard hover:bg-ar-layer-2 hover:text-ar-fg",
                            "focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ar-fg",
                            isOpen ? "opacity-0 duration-100" : "opacity-100 delay-100 duration-200",
                        )}
                    >
                        {/* Same height as the sheet's header, so expand sits where collapse was. */}
                        <span className="flex h-[var(--ar-h-topbar)] shrink-0 items-center">
                            <Icon path={mdLeftPanelOpen} size={24} />
                        </span>
                        <Icon path={mdFilterList} size={20} className="mt-3" />
                        {/* Active-filter count (README 13 tier 1): a marker only, no animation. */}
                        {activeCountText && (
                            <>
                                <span aria-hidden="true" className="mt-2">
                                    <Badge value={activeCount} max={99} />
                                </span>
                                <span id={railCountId} className="sr-only">{activeCountText}</span>
                            </>
                        )}
                        {/* Clipped along the column only: the vertical line box is one em wide, and
                            CJK glyphs reach a little past it. */}
                        <span className="mt-2 max-h-[60%] overflow-y-clip type-ar-button [writing-mode:vertical-rl]">{resolvedTitle}</span>
                    </button>
                </aside>
            )}
        </>
    );
}
