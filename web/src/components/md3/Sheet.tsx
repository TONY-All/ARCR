"use client";
import React, { useId } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion, type PanInfo, type Transition } from "framer-motion";
import { useI18n } from "@/contexts/I18nContext";
import { arEaseStandard, md3SpatialDefault, reducedMotionFade } from "@/lib/motion";
import { cn, withOverrides } from "./cn";
import { IconButton } from "./Button";
import { mdArrowBack } from "./icons";
import { OverlayParentContext, useOverlay } from "./useOverlay";

/* ==========================================================================
   Sheets (DESIGN.md 8.8)
   - BottomSheet (modal): dark panel, 12px top corners, 32×4 drag handle,
     swipe down to close; backdrop blur 20 (full-screen drawer)
   - SideSheet (modal): dark panel sliding in from an edge with a 1px line on
     its inner edge and a title bar (back button · divider · ar-h5 title);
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

interface SheetBaseProps {
    isOpen: boolean;
    onClose: () => void;
    title?: React.ReactNode;
    headerActions?: React.ReactNode;
    children?: React.ReactNode;
    footer?: React.ReactNode;
    syncHistory?: boolean;
    className?: string;
    bodyClassName?: string;
}

export function BottomSheet({ isOpen, onClose, title, headerActions, children, footer, syncHistory = true, className, bodyClassName }: SheetBaseProps) {
    const { t } = useI18n();
    const reduced = useReducedMotion();
    const titleId = useId();
    const { mounted, close, overlayRef, overlayContext, onFocusCapture } = useOverlay(isOpen, onClose, { syncHistory });
    if (!mounted) return null;

    const onDragEnd = (_: unknown, info: PanInfo) => {
        if (info.offset.y > 120 || info.velocity.y > 600) close();
    };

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
                        className={withOverrides(
                            "relative flex max-h-[90dvh] w-full max-w-[640px] flex-col rounded-t-ar-lg border border-b-0 border-ar-line-faint bg-ar-layer-1 text-ar-fg shadow-ar-overlay outline-none",
                            className,
                        )}
                        initial={reduced ? { opacity: 0 } : { y: "100%" }}
                        animate={reduced ? { opacity: 1 } : { y: 0 }}
                        exit={reduced ? { opacity: 0 } : { y: "100%", transition: exitTransition }}
                        transition={reduced ? instant : enterTransition}
                        drag={reduced ? false : "y"}
                        dragConstraints={{ top: 0, bottom: 0 }}
                        dragElastic={{ top: 0, bottom: 0.6 }}
                        onDragEnd={onDragEnd}
                    >
                        <div className="flex shrink-0 cursor-grab justify-center py-4 active:cursor-grabbing" aria-label={t("common.md3.dragHandle")}>
                            <span className="h-1 w-8 rounded-ar-sm bg-ar-line" />
                        </div>
                        {(title || headerActions) && (
                            <div className="flex shrink-0 items-center gap-2 px-6 pb-3">
                                {title && (
                                    <h2 id={titleId} className="min-w-0 flex-1 type-ar-h5 text-ar-fg">
                                        {title}
                                    </h2>
                                )}
                                {headerActions}
                            </div>
                        )}
                        <div
                            className={withOverrides("min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]", bodyClassName)}
                            onPointerDownCapture={(e) => e.stopPropagation()}
                        >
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
    showClose?: boolean;
    /** Inset modal presentation; leaves the default edge-attached sheet unchanged. */
    floating?: boolean;
}

export function SideSheet({
    isOpen,
    onClose,
    title,
    headerActions,
    children,
    footer,
    side = "right",
    widthClassName = "w-[min(400px,calc(100vw-3.5rem))]",
    showClose = true,
    floating = false,
    syncHistory = true,
    className,
    bodyClassName,
}: SideSheetProps) {
    const { t } = useI18n();
    const reduced = useReducedMotion();
    const titleId = useId();
    const { mounted, close, overlayRef, overlayContext, onFocusCapture } = useOverlay(isOpen, onClose, { syncHistory });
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
                        {/* Title bar: back (close) button, a short divider, then the title. */}
                        <div className={cn("flex min-h-14 shrink-0 items-center gap-3 py-2 pr-3", showClose ? "pl-2" : "pl-6")}>
                            {showClose && (
                                <>
                                    <IconButton icon={mdArrowBack} label={t("common.md3.close")} onClick={close} />
                                    <span aria-hidden="true" className="h-5 w-px shrink-0 bg-ar-line" />
                                </>
                            )}
                            {title && (
                                <h2 id={titleId} className="min-w-0 flex-1 truncate type-ar-h5 text-ar-fg">
                                    {title}
                                </h2>
                            )}
                            {!title && <span className="flex-1" />}
                            {headerActions}
                        </div>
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
