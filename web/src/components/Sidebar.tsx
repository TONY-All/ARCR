"use client";

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion, type Transition } from "framer-motion";
import LocalizedLink from "@/components/LocalizedLink";
import BrandLogo from "@/components/common/BrandLogo";
import { Icon, IconButton, NavigationDrawerItem, NavigationRailItem } from "@/components/md3";
import { mdClose, mdHome } from "@/components/md3/icons";
import { useOverlay } from "@/components/md3/useOverlay";
import { useI18n } from "@/contexts/I18nContext";
import { useInterpRect } from "@/hooks/useInterpRect";
import { rectsEqual, type InterpRect } from "@/lib/interp";
import { stripRouteLocale } from "@/lib/locale-routing";
import { arEaseStandard, md3EffectsDefault, md3SpatialDefault, reducedMotionFade } from "@/lib/motion";
import { NAV_GROUPS, NAV_GROUP_LABEL_KEYS, NAV_ITEM_LABEL_KEYS, navChildFor } from "@/lib/navigation";
import { clampIndex, isKeyboardEventComposing } from "@/lib/shortcuts";
import { useReleaseModalOnExit } from "@/components/md3/useReleaseModalOnExit";

interface SidebarProps {
    isOpen: boolean;
    onClose: () => void;
}

/** Drawer exit: the entry mirrored at 2/3 of its duration (README 11.2, DESIGN.md 7.2). */
const exitTransition: Transition = { type: "tween", duration: 0.2, ease: arEaseStandard };

type NavVariant = "drawer" | "rail" | "mobile";

/**
 * Where each list's selection frame last stood. Every page renders its own
 * MainLayout, so the shell remounts on navigation; the new frame slides on
 * from here instead of appearing at its target.
 */
const lastFrameRects: Partial<Record<NavVariant, InterpRect>> = {};

function navHrefMatches(internalPath: string, href: string): boolean {
    const clean = href.replace(/\/$/, "") || "/";
    if (clean === "/") return internalPath === "/";
    return internalPath === clean || internalPath.startsWith(clean + "/");
}

/**
 * A click that navigates in place. Clicks that React bubbles up from a portal
 * (the item's tooltip) are not inside the link in the DOM and do not navigate.
 */
function isPlainLeftClick(event: React.MouseEvent<HTMLElement>): boolean {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
    return event.target instanceof Node && event.currentTarget.contains(event.target);
}

interface SidebarNavProps {
    variant: NavVariant;
    /** The real current page (aria-current). */
    isActive: (href: string) => boolean;
    /** What the frame shows: the clicked item while its page loads, else the current page. */
    isSelected: (href: string) => boolean;
    onNavigate: (href: string, event: React.MouseEvent<HTMLElement>) => void;
    /** The current page and what the frame shows (the clicked href while its page loads), locale stripped. */
    path: string;
    selectedPath: string;
    className?: string;
}

/**
 * One navigation list (expanded drawer, collapsed rail or the mobile drawer):
 * - a single selection frame slides between items with the ARC interpolation
 *   (speed 24); layout changes snap it, reduced motion jumps;
 * - ArrowUp / ArrowDown move between links and stop at the ends, Home / End
 *   jump; Tab still visits every link.
 */
function SidebarNav({ variant, isActive, isSelected, onNavigate, path, selectedPath, className }: SidebarNavProps) {
    const { t } = useI18n();
    const listRef = useRef<HTMLDivElement>(null);
    const frameNodeRef = useRef<HTMLSpanElement | null>(null);
    const lastTargetRef = useRef<InterpRect | null>(null);
    // "init" until the first measure (which may slide from the previous shell's rect).
    const frameStateRef = useRef<"init" | "shown" | "hidden">("init");
    // The mobile drawer opens fresh each time: its frame starts in place.
    const remembers = variant !== "mobile";
    const frame = useInterpRect<HTMLSpanElement>({
        initial: () => (remembers ? lastFrameRects[variant] : null),
        onSettle: (rect) => {
            if (remembers) lastFrameRects[variant] = rect;
        },
    });
    const { ref: frameRef, moveTo, getRect } = frame;

    const setFrameNode = useCallback(
        (node: HTMLSpanElement | null) => {
            frameNodeRef.current = node;
            frameRef(node);
        },
        [frameRef],
    );

    const measure = useCallback((): InterpRect | null => {
        const list = listRef.current;
        const target = list?.querySelector<HTMLElement>('[data-nav-frame="selected"]');
        if (!list || !target) return null;
        const listRect = list.getBoundingClientRect();
        const r = target.getBoundingClientRect();
        // Hidden (the inactive desktop form is display:none).
        if (r.width === 0 && r.height === 0) return null;
        return { x: r.left - listRect.left, y: r.top - listRect.top, w: r.width, h: r.height };
    }, []);

    const syncFrame = useCallback(
        (snap: boolean) => {
            const target = measure();
            const node = frameNodeRef.current;
            if (!target) {
                lastTargetRef.current = null;
                frameStateRef.current = "hidden";
                if (node) node.style.opacity = "0";
                return;
            }
            if (rectsEqual(target, lastTargetRef.current)) return;
            const reappearing = frameStateRef.current === "hidden";
            lastTargetRef.current = target;
            frameStateRef.current = "shown";
            if (node) node.style.opacity = "";
            moveTo(target, { snap: snap || reappearing });
        },
        [measure, moveTo],
    );

    const selectionKey = [{ href: "/" }, ...NAV_GROUPS.flatMap((group) => group.items)]
        .map((item) => (isSelected(item.href) ? "1" : "0"))
        .join("") + `|${selectedPath}`;

    // Selection moved (click or route change): slide.
    useLayoutEffect(() => {
        syncFrame(false);
        // A remount (React Strict Mode runs effects twice in dev) stops the
        // slide; forget the target so the next run starts it again instead of
        // leaving the frame on the previous page's rect.
        return () => {
            lastTargetRef.current = null;
        };
    }, [selectionKey, syncFrame]);

    // Layout changes (sidebar toggle, density, fonts, language) snap.
    useEffect(() => {
        const list = listRef.current;
        if (!list) return;
        let cancelled = false;
        const ro = new ResizeObserver(() => syncFrame(true));
        ro.observe(list);
        document.fonts?.ready.then(() => {
            if (!cancelled) syncFrame(true);
        });
        return () => {
            cancelled = true;
            ro.disconnect();
        };
    }, [syncFrame]);

    // Hand the frame's position to the next shell (it may unmount mid-slide).
    // A layout cleanup runs before the next shell's layout effects read it.
    useLayoutEffect(
        () => () => {
            if (!remembers) return;
            const rect = getRect();
            if (rect && frameStateRef.current === "shown") lastFrameRects[variant] = rect;
            else delete lastFrameRects[variant];
        },
        [getRect, variant, remembers],
    );

    const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
        if (e.defaultPrevented || isKeyboardEventComposing(e.nativeEvent)) return;
        if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
        if (e.key !== "ArrowDown" && e.key !== "ArrowUp" && e.key !== "Home" && e.key !== "End") return;
        const links = Array.from(e.currentTarget.querySelectorAll<HTMLAnchorElement>("a[data-nav-link]"));
        const current = (e.target as HTMLElement).closest<HTMLAnchorElement>("a[data-nav-link]");
        const index = current ? links.indexOf(current) : -1;
        if (index < 0) return;
        e.preventDefault();
        const next =
            e.key === "Home" ? 0 : e.key === "End" ? links.length - 1 : clampIndex(index + (e.key === "ArrowDown" ? 1 : -1), links.length);
        if (next !== index) links[next]?.focus();
    };

    const reservedLabel = t("common.placeholder.badge");
    const homeLabel = t("layout.breadcrumb.home");
    const itemLabel = (href: string) => t(NAV_ITEM_LABEL_KEYS[href] ?? href);
    const groupLabel = (href: string) => t(NAV_GROUP_LABEL_KEYS[href] ?? href);
    const linkProps = (href: string) => ({
        href,
        active: isActive(href),
        selected: isSelected(href),
        sharedFrame: true,
        onClick: (event: React.MouseEvent<HTMLElement>) => onNavigate(href, event),
        dataAttrs: { "data-nav-link": true } as const,
    });

    const frameNode = (
        <span
            ref={setFrameNode}
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-0 rounded-ar-pill shadow-[inset_0_0_0_2px_var(--ar-c-fg)]"
        />
    );

    if (variant === "rail") {
        return (
            <div ref={listRef} onKeyDown={onKeyDown} className={`relative flex-col items-center gap-2 ${className ?? ""}`}>
                {frameNode}
                <NavigationRailItem {...linkProps("/")} icon={mdHome} label={homeLabel} />
                <span aria-hidden="true" className="my-1 h-px w-8 bg-ar-line-faint" />
                {NAV_GROUPS.flatMap((group) => group.items).map((item) => (
                    <NavigationRailItem key={item.href} {...linkProps(item.href)} icon={item.iconPath ?? mdHome} label={itemLabel(item.href)} />
                ))}
            </div>
        );
    }

    const groupTitleClass = "flex items-center gap-2 px-4 pb-1 pt-2 type-ar-h6 text-ar-fg-muted";
    return (
        <div ref={listRef} onKeyDown={onKeyDown} className={`relative space-y-4 ${className ?? ""}`}>
            {frameNode}
            <NavigationDrawerItem {...linkProps("/")} icon={mdHome} label={homeLabel} className="px-4" />
            {NAV_GROUPS.map((group) => (
                <div key={group.href} className="space-y-1">
                    <div className={groupTitleClass}>
                        {variant === "mobile" && group.iconPath && <Icon path={group.iconPath} size={16} />}
                        <span>{groupLabel(group.href)}</span>
                    </div>
                    {group.items.map((item) => {
                        // Second level: open while the section is shown; the frame then sits on the child.
                        const selChild = navChildFor(item, selectedPath);
                        const curChild = navChildFor(item, path);
                        return (
                            <React.Fragment key={item.href}>
                                <NavigationDrawerItem
                                    {...linkProps(item.href)}
                                    active={curChild ? false : isActive(item.href)}
                                    selected={selChild ? false : isSelected(item.href)}
                                    icon={item.iconPath}
                                    label={itemLabel(item.href)}
                                    reserved={item.reserved}
                                    reservedLabel={reservedLabel}
                                    className="px-4"
                                />
                                {selChild && item.children && (
                                    <div className="space-y-1 pl-9">
                                        {item.children.map((c) => (
                                            <NavigationDrawerItem
                                                key={c.href}
                                                {...linkProps(c.href)}
                                                active={curChild === c.href}
                                                selected={selChild === c.href}
                                                label={t(c.labelKey)}
                                                density="compact"
                                                className="px-4"
                                            />
                                        ))}
                                    </div>
                                )}
                            </React.Fragment>
                        );
                    })}
                </div>
            ))}
        </div>
    );
}

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
    const pathname = usePathname() || "/";
    const { t } = useI18n();
    const reduced = useReducedMotion();
    const { overlayRef } = useOverlay(isOpen, onClose, { syncHistory: false });
    useReleaseModalOnExit(isOpen, overlayRef);
    // Optimistic selection (README 12: feedback is immediate): the clicked
    // item shows as selected until the route changes; aria-current stays on
    // the real page.
    const [pending, setPending] = useState<{ href: string; from: string } | null>(null);

    const internalPath = stripRouteLocale(pathname).internalPath.replace(/\/$/, "") || "/";
    const pendingHref = pending && pending.from === pathname ? pending.href : null;

    const isActive = useCallback((href: string) => navHrefMatches(internalPath, href), [internalPath]);
    const isSelected = useCallback(
        (href: string) => (pendingHref !== null ? href === pendingHref : navHrefMatches(internalPath, href)),
        [internalPath, pendingHref],
    );

    const onNavigate = (href: string, event: React.MouseEvent<HTMLElement>) => {
        if (!isPlainLeftClick(event)) return;
        setPending({ href, from: pathname });
    };
    const onMobileNavigate = (href: string, event: React.MouseEvent<HTMLElement>) => {
        onNavigate(href, event);
        onClose();
    };

    return (
        <>
            {/* Desktop: docked glass pane under the top bar, edged on the right. */}
            {/* Width follows html[data-sidebar]; it only animates while a toggle sets html[data-sidebar-animating].
                The rail / full forms switch on the same attribute in CSS, so the first frame is right. */}
            <nav
                aria-label={t("layout.nav.primary")}
                data-sidebar-pane
                className="fixed bottom-0 left-0 top-[var(--app-bar-h)] z-40 hidden w-[var(--sidebar-w)] flex-col overflow-hidden border-r border-ar-line-faint bg-[var(--md3-glass-tint)] [-webkit-backdrop-filter:var(--md3-glass-blur)] [backdrop-filter:var(--md3-glass-blur)] lg:flex"
            >
                <div className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-4">
                    <SidebarNav
                        variant="rail"
                        isActive={isActive}
                        isSelected={isSelected}
                        onNavigate={onNavigate}
                        path={internalPath}
                        selectedPath={pendingHref ?? internalPath}
                        className="hidden sidebar-collapsed:flex"
                    />
                    <SidebarNav
                        variant="drawer"
                        isActive={isActive}
                        isSelected={isSelected}
                        onNavigate={onNavigate}
                        path={internalPath}
                        selectedPath={pendingHref ?? internalPath}
                        className="sidebar-collapsed:hidden"
                    />
                </div>
            </nav>

            {/* Mobile: modal navigation drawer sliding in from the left edge. */}
            <AnimatePresence>
                {isOpen && (
                    <div className="fixed inset-0 z-[75] lg:hidden">
                        <motion.div
                            aria-hidden="true"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0, transition: reduced ? reducedMotionFade : exitTransition }}
                            transition={reduced ? reducedMotionFade : md3EffectsDefault}
                            onClick={onClose}
                            className="absolute inset-0 bg-ar-backdrop"
                        />
                        <motion.div
                            ref={overlayRef}
                            role="dialog"
                            aria-modal="true"
                            aria-label={t("layout.nav.mobile")}
                            tabIndex={-1}
                            initial={reduced ? { opacity: 0 } : { x: "-100%" }}
                            animate={reduced ? { opacity: 1 } : { x: 0 }}
                            exit={reduced ? { opacity: 0 } : { x: "-100%", transition: exitTransition }}
                            transition={reduced ? reducedMotionFade : md3SpatialDefault}
                            className="glass-thick relative flex h-full w-72 max-w-[85vw] flex-col rounded-r-ar-lg text-ar-fg outline-none"
                        >
                            <div className="flex h-[var(--app-bar-h)] shrink-0 items-center justify-between border-b border-ar-line-faint pl-4 pr-2">
                                <LocalizedLink
                                    href="/"
                                    onClick={onClose}
                                    aria-label={t("layout.nav.home")}
                                    className="focus-ring flex h-10 items-center rounded-ar-pill px-1"
                                >
                                    <BrandLogo className="h-5 w-auto text-ar-fg" />
                                </LocalizedLink>
                                <IconButton
                                    icon={mdClose}
                                    label={t("common.action.close")}
                                    onClick={onClose}
                                />
                            </div>

                            <nav aria-label={t("layout.nav.primary")} className="flex-1 overflow-y-auto px-3 py-4">
                                <SidebarNav
                                    variant="mobile"
                                    isActive={isActive}
                                    isSelected={isSelected}
                                    onNavigate={onMobileNavigate}
                                    path={internalPath}
                                    selectedPath={pendingHref ?? internalPath}
                                />
                            </nav>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </>
    );
}
