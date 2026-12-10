"use client";
import React, { useId } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion, type Transition } from "framer-motion";
import { useI18n } from "@/contexts/I18nContext";
import { useSheetDragDismiss } from "@/hooks/useSheetDragDismiss";
import { arEaseStandard, md3SpatialDefault, reducedMotionFade } from "@/lib/motion";
import { cn, withOverrides } from "./cn";
import { IconButton } from "./Button";
import { Callout } from "./KeyHint";
import { mdClose } from "./icons";
import { TitleBar } from "./TitleBar";
import { OverlayParentContext, useOverlay } from "./useOverlay";
import { useReleaseModalOnExit } from "./useReleaseModalOnExit";

/* ==========================================================================
   Sheets (DESIGN.md 8.8)
   - BottomSheet (modal): dark panel, 12px top corners, 32×4 drag handle,
     swipe down to close (useSheetDragDismiss: past min(120, 25% of its
     height) or a fast flick; otherwise a 250ms tween back, no spring),
     started only from the handle and header row; a close button in the
     header for every input, plus the keyboard-only "Esc Back" hint;
     backdrop blur 20 (full-screen drawer)
   - SideSheet (modal): dark panel sliding in from an edge with a 1px line on
     its inner edge and the ARC title bar (TitleBar: back button · divider ·
     ar-h5 title · optional subtitle · keyboard-only "Esc Back" hint);
     backdrop blur 8 (options panel)
   Both slide in over 300ms smoothstep and leave at 2/3 of that; reduced
   motion shows and hides them at once. No clipping on the panels, so button
   glows are never cut off.
   Standard (docked) side sheets are just a <Surface> placed in the layout.
   ========================================================================== */

const enterTransition: Transition = md3SpatialDefault;
/** Exit mirrors the entry at 2/3 of its duration. */
const exitTransition: Transition = { type: "tween", duration: 0.2, ease: arEaseStandard };
/** Reduced motion: sheets appear and disappear at once. */
const instant: Transition = { duration: 0 };
/** Back / close press (README 14). */
const SOUND_BACK = "UI.Sound.Button.BackExit";

interface SheetBaseProps {
    isOpen: boolean;
    onClose: () => void;
    title?: React.ReactNode;
    headerActions?: React.ReactNode;
    children?: React.ReactNode;
    footer?: React.ReactNode;
    syncHistory?: boolean;
    /** Accessible name when there is no visible title. */
    ariaLabel?: string;
    className?: string;
    bodyClassName?: string;
}

export function BottomSheet({ isOpen, onClose, title, headerActions, children, footer, syncHistory = true, ariaLabel, className, bodyClassName }: SheetBaseProps) {
    const { t } = useI18n();
    const reduced = useReducedMotion();
    const titleId = useId();
    const { mounted, close, overlayRef, overlayContext, onFocusCapture } = useOverlay(isOpen, onClose, { syncHistory });
    useReleaseModalOnExit(isOpen, overlayRef);
    const { dragProps, dragHandleProps } = useSheetDragDismiss({ panelRef: overlayRef, onDismiss: close, disabled: Boolean(reduced) });
    if (!mounted) return null;

    return createPortal(
        <OverlayParentContext.Provider value={overlayContext}>
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[200] isolate flex items-end justify-center">
                    <motion.div
                        className="absolute inset-0 bg-ar-backdrop backdrop-blur-ar-fullscreen"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0, transition: reduced ? reducedMotionFade : exitTransition }}
                        transition={reduced ? reducedMotionFade : enterTransition}
                        onClick={close}
                    />
                    <motion.div
                        ref={overlayRef}
                        onFocusCapture={onFocusCapture}
                        role="dialog"
                        aria-modal="true"
                        tabIndex={-1}
                        aria-labelledby={title ? titleId : undefined}
                        aria-label={title ? undefined : ariaLabel}
                        className={withOverrides(
                            "relative flex max-h-[90dvh] w-full max-w-[640px] flex-col rounded-t-ar-lg border border-b-0 border-ar-line-faint bg-ar-layer-1 text-ar-fg shadow-ar-overlay outline-none",
                            className,
                        )}
                        initial={reduced ? { opacity: 0 } : { y: "100%" }}
                        animate={reduced ? { opacity: 1 } : { y: 0 }}
                        exit={reduced ? { opacity: 0 } : { y: "100%", transition: exitTransition }}
                        transition={reduced ? instant : enterTransition}
                        {...dragProps}
                    >
                        {/* Drag zone: the handle and the header row start the swipe-to-dismiss.
                            The body never does, so its controls get their pointer events. */}
                        <div
                            onPointerDown={dragHandleProps.onPointerDown}
                            className={cn("flex shrink-0 flex-col", dragHandleProps.className)}
                        >
                            {/* Drag handle: a pointer affordance only, hidden from assistive tech. */}
                            <div className="flex shrink-0 cursor-grab justify-center py-4 active:cursor-grabbing" aria-hidden="true">
                                <span className="h-1 w-8 rounded-ar-sm bg-ar-line" />
                            </div>
                            <div className="flex shrink-0 items-center gap-2 px-6 pb-3">
                                {title && (
                                    <h2 id={titleId} className="min-w-0 flex-1 type-ar-h5 text-ar-fg">
                                        {title}
                                    </h2>
                                )}
                                {!title && headerActions && <span className="flex-1" />}
                                {headerActions}
                                {/* Decorative "Esc Back" hint while the keyboard is in use (README 10.3);
                                    Esc itself is handled by useOverlay. */}
                                <Callout keys="Esc" label={t("common.action.back")} dim when="keyboard" className="ml-auto" />
                                {/* The real close control, for every input: touch screen readers,
                                    switch and voice control have no Esc or swipe. */}
                                <IconButton
                                    icon={mdClose}
                                    label={t("common.action.close")}
                                    sound={SOUND_BACK}
                                    className={cn("-mr-2 shrink-0", !title && !headerActions && "ml-auto")}
                                    onClick={close}
                                />
                            </div>
                        </div>
                        <div className={withOverrides("min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]", bodyClassName)}>
                            {children}
                        </div>
                        {footer && <div className="shrink-0 border-t border-ar-line-faint px-6 py-4">{footer}</div>}
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
        </OverlayParentContext.Provider>,
        document.body,
    );
}

export interface SideSheetProps extends SheetBaseProps {
    side?: "left" | "right";
    /** Width class (default w-[min(400px,100vw-3.5rem)]). */
    widthClassName?: string;
    /** Lead the title bar with the back button (default true). */
    showClose?: boolean;
    /** Secondary line in the title bar, after the 16×1 rule. */
    subtitle?: React.ReactNode;
    /** Inset modal presentation; leaves the default edge-attached sheet unchanged. */
    floating?: boolean;
}

export function SideSheet({
    isOpen,
    onClose,
    title,
    subtitle,
    headerActions,
    children,
    footer,
    side = "right",
    widthClassName = "w-[min(400px,calc(100vw-3.5rem))]",
    showClose = true,
    floating = false,
    syncHistory = true,
    ariaLabel,
    className,
    bodyClassName,
}: SideSheetProps) {
    const reduced = useReducedMotion();
    const titleId = useId();
    const { mounted, close, overlayRef, overlayContext, onFocusCapture } = useOverlay(isOpen, onClose, { syncHistory });
    useReleaseModalOnExit(isOpen, overlayRef);
    if (!mounted) return null;
    const from = side === "right" ? "100%" : "-100%";

    return createPortal(
        <OverlayParentContext.Provider value={overlayContext}>
        <AnimatePresence>
            {isOpen && (
                <div className={cn("fixed inset-0 z-[200] isolate flex", floating && "p-3", side === "right" ? "justify-end" : "justify-start")}>
                    <motion.div
                        className="absolute inset-0 bg-ar-backdrop backdrop-blur-ar-options"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0, transition: reduced ? reducedMotionFade : exitTransition }}
                        transition={reduced ? reducedMotionFade : enterTransition}
                        onClick={close}
                    />
                    <motion.div
                        ref={overlayRef}
                        onFocusCapture={onFocusCapture}
                        role="dialog"
                        aria-modal="true"
                        tabIndex={-1}
                        aria-labelledby={title ? titleId : undefined}
                        aria-label={title ? undefined : ariaLabel}
                        className={withOverrides(
                            "relative flex h-full flex-col bg-ar-layer-1 text-ar-fg outline-none",
                            floating
                                ? "rounded-ar-lg border border-ar-line shadow-ar-overlay"
                                : side === "right" ? "border-l border-ar-line" : "border-r border-ar-line",
                            widthClassName,
                            className,
                        )}
                        initial={reduced ? { opacity: 0 } : { x: from }}
                        animate={reduced ? { opacity: 1 } : { x: 0 }}
                        exit={reduced ? { opacity: 0 } : { x: from, transition: exitTransition }}
                        transition={reduced ? instant : enterTransition}
                    >
                        {/* ARC title bar: back button, divider, title, subtitle, Esc hint. */}
                        <TitleBar
                            title={title}
                            titleId={titleId}
                            subtitle={subtitle}
                            onBack={showClose ? close : undefined}
                            headerActions={headerActions}
                            escHint
                        />
                        <div className={withOverrides("min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pb-6", bodyClassName)}>{children}</div>
                        {footer && <div className="shrink-0 border-t border-ar-line-faint px-6 py-4">{footer}</div>}
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
        </OverlayParentContext.Provider>,
        document.body,
    );
}
