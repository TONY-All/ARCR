"use client";
import React, { useEffect, useId } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion, type Transition } from "framer-motion";
import { useI18n } from "@/contexts/I18nContext";
import { getInputModality } from "@/lib/inputModality";
import { arEaseStandard, md3SpatialDefault, reducedMotionFade } from "@/lib/motion";
import { cn, withOverrides } from "./cn";
import { Icon } from "./Icon";
import { Button, IconButton } from "./Button";
import { Callout, KeyHint } from "./KeyHint";
import { TitleBar } from "./TitleBar";
import { mdClose } from "./icons";
import { OverlayParentContext, useOverlay } from "./useOverlay";
import { useReleaseModalOnExit } from "./useReleaseModalOnExit";

/* ==========================================================================
   Dialog (ARC two-part dialog, DESIGN.md 8.8; README 10.7)
   - top segment: cream card (data-surface="card") with an ar-h3 title and
     ar-body copy, or a dark panel (`tone="panel"`) for long pick lists
   - bottom segment: the blue-black button bar (data-surface="inverse"),
     shown when `actions` are given; it stays put while the top scrolls.
     `equalActions` makes the buttons equal width, 24 apart (the confirm
     dialog layout), stacked with the primary on top on narrow screens.
     `backAction` adds a ghost "Back" button at its far left.
   - closing: with no button bar the header carries a × button; with one the
     bar is the way out (a Back / Cancel button), so no × by default. While
     the keyboard is in use an "Esc Back" keycap hint shows next to the way
     out (README 10.3, 12). Esc and Back always close (useOverlay).
   - initial focus: `initialFocus` picks the primary action ([data-primary]),
     the close button or a ref; otherwise the first focusable node.
   - 12px corners, segment corners only (no clipping, so button glows show);
     backdrop: 10px blur + half-strength page-color scrim (DESIGN.md 6.1)
   - widths: sm 480 · md 624 · lg 880 · xl 1200; full screen below 600px
     when `fullscreenOnMobile` is set, led by the ARC title bar (back button)
   - motion: 300ms smoothstep rise from 24px below, exit mirrors at 2/3;
     reduced motion shows and hides it at once (DESIGN.md 7.2)
   ========================================================================== */

export type DialogSize = "sm" | "md" | "lg" | "xl";
export type DialogTone = "card" | "panel";
export type DialogRole = "dialog" | "alertdialog";
/** "primary": the action marked data-primary; "close": the close / back button; or a ref. */
export type DialogInitialFocus = "primary" | "close" | React.RefObject<HTMLElement | null>;

/** Back / close / cancel press (README 14). */
const SOUND_BACK = "UI.Sound.Button.BackExit";

const SIZE: Record<DialogSize, string> = {
    sm: "max-w-[480px]",
    md: "max-w-[624px]",
    lg: "max-w-[880px]",
    xl: "max-w-[1200px]",
};

/* Segment insets: 32px in the top segment, 24px in the button bar at the
   default scale (game 40 / 30), a flat 20px on compact windows. */
const PAD_X = "px-5 sm:px-[calc(40px*var(--ar-scale))]";
const PAD_TOP = "pt-5 sm:pt-[calc(40px*var(--ar-scale))]";
const PAD_BOTTOM = "pb-5 sm:pb-[calc(40px*var(--ar-scale))]";
const BAR_PAD = "px-5 py-4 sm:px-[calc(30px*var(--ar-scale))] sm:py-[calc(30px*var(--ar-scale))]";

const enterTransition: Transition = md3SpatialDefault;
/** Exit mirrors the entry at 2/3 of its duration. */
const exitTransition: Transition = { type: "tween", duration: 0.2, ease: arEaseStandard };
/** Reduced motion: dialogs appear and disappear at once. */
const instant: Transition = { duration: 0 };

export interface DialogProps {
    isOpen: boolean;
    onClose: () => void;
    title?: React.ReactNode;
    /** Hero icon path shown above a centered headline. */
    icon?: string;
    supportingText?: React.ReactNode;
    children?: React.ReactNode;
    /** Bottom action row, rendered in the dark button bar. Mark the primary action with data-primary. */
    actions?: React.ReactNode;
    /** Extra header actions next to the close button (non-hero dialogs). */
    headerActions?: React.ReactNode;
    size?: DialogSize;
    /** Top segment surface: cream card (default) or dark panel for long scrolling lists. */
    tone?: DialogTone;
    /** Use the full-screen dialog layout below 600px. */
    fullscreenOnMobile?: boolean;
    /** Show a close icon button in the header. Default true when no actions are given. */
    showClose?: boolean;
    /** Add a ghost "Back" button (with the Esc keycap while the keyboard is in use) at the far left of the button bar. */
    backAction?: boolean;
    /** Equal-width action buttons, 24 apart, stacked (primary on top) on narrow screens (README 10.7). */
    equalActions?: boolean;
    /** Show the keyboard-only "Esc Back" hint next to the header ×. Default true. */
    escHint?: boolean;
    /** Where focus lands when the dialog opens. Default: the first focusable node. */
    initialFocus?: DialogInitialFocus;
    /** "alertdialog" for confirmations that interrupt the user. Default "dialog". */
    role?: DialogRole;
    /** Overrides the description id; by default it points at `supportingText`. */
    "aria-describedby"?: string;
    syncHistory?: boolean;
    /** Close on Esc and when the scrim is clicked. Default true. */
    dismissible?: boolean;
    className?: string;
    bodyClassName?: string;
}

/** The first matching node that is rendered (not display:none, e.g. a header hidden on phones). */
function firstRendered(root: HTMLElement, selector: string): HTMLElement | null {
    const nodes = Array.from(root.querySelectorAll<HTMLElement>(selector));
    return nodes.find((node) => node.getClientRects().length > 0 && !node.matches(":disabled")) ?? null;
}

export function Dialog({
    isOpen,
    onClose,
    title,
    icon,
    supportingText,
    children,
    actions,
    headerActions,
    size = "md",
    tone = "card",
    fullscreenOnMobile,
    showClose,
    backAction = false,
    equalActions = false,
    escHint = true,
    initialFocus,
    role = "dialog",
    "aria-describedby": describedByProp,
    syncHistory = true,
    dismissible = true,
    className,
    bodyClassName,
}: DialogProps) {
    const { t } = useI18n();
    const titleId = useId();
    const descriptionId = useId();
    const reduced = useReducedMotion();
    const { mounted, close, overlayRef, overlayContext, onFocusCapture } = useOverlay(isOpen, onClose, { syncHistory, closeOnEscape: dismissible });
    useReleaseModalOnExit(isOpen, overlayRef);

    // Initial focus. Runs after useOverlay registered the layer (same component,
    // earlier effect) and before its next-frame fallback, which leaves focus
    // alone once it is inside the dialog; the opener is still restored on close.
    useEffect(() => {
        if (!isOpen || !mounted || !initialFocus) return;
        const root = overlayRef.current;
        if (!root || root.contains(document.activeElement)) return;
        const target =
            initialFocus === "primary"
                ? firstRendered(root, "[data-primary]")
                : initialFocus === "close"
                  ? firstRendered(root, "[data-dialog-close],[data-titlebar-back]")
                  : initialFocus.current;
        if (!target || !root.contains(target)) return;
        // No focus ring when the dialog was opened with a pointer (focusVisible is not in TS's DOM types yet).
        target.focus({ preventScroll: true, ...(getInputModality() === "keyboard" ? {} : { focusVisible: false }) } as FocusOptions);
    }, [isOpen, mounted, initialFocus, overlayRef]);

    if (!mounted) return null;

    const withClose = showClose ?? !actions;
    const centered = Boolean(icon);
    const isCard = tone === "card";
    // Cream card: black keycaps and dark hint text; dark panel: the default hint.
    const hintTone = isCard ? "dark" : "auto";
    const describedBy = describedByProp ?? (supportingText ? descriptionId : undefined);
    // Segment corners: the top segment rounds its top (and its bottom when there
    // is no button bar); the bar rounds the bottom. Full-screen phones: square.
    const roundTop = fullscreenOnMobile ? "sm:rounded-t-ar-lg" : "rounded-t-ar-lg";
    const roundBottom = fullscreenOnMobile ? "sm:rounded-b-ar-lg" : "rounded-b-ar-lg";

    const backButton = backAction && (
        <Button
            variant="elevated"
            size="m"
            sound={SOUND_BACK}
            onClick={close}
            className={cn(!equalActions && "mr-auto")}
        >
            {dismissible && <KeyHint combo="Esc" when="keyboard" />}
            {t("common.action.back")}
        </Button>
    );

    return createPortal(
        <OverlayParentContext.Provider value={overlayContext}>
        <AnimatePresence>
            {isOpen && (
                <div className={cn("fixed inset-0 z-[200] isolate flex items-center justify-center", fullscreenOnMobile ? "p-0 sm:p-6" : "p-4 sm:p-6")}>
                    <motion.div
                        className="absolute inset-0 bg-ar-backdrop backdrop-blur-ar-modal"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0, transition: reduced ? reducedMotionFade : exitTransition }}
                        transition={reduced ? reducedMotionFade : enterTransition}
                        onClick={dismissible ? close : undefined}
                    />
                    <motion.div
                        ref={overlayRef}
                        onFocusCapture={onFocusCapture}
                        role={role}
                        aria-modal="true"
                        tabIndex={-1}
                        aria-labelledby={title ? titleId : undefined}
                        aria-describedby={describedBy}
                        className={withOverrides(
                            "relative flex w-full min-w-[280px] flex-col text-ar-fg shadow-ar-overlay outline-none",
                            // Light page: the cream card gets its 1px edge (transparent on dark);
                            // the dark panel keeps a faint edge against the blurred page.
                            isCard ? "ring-1 ring-ar-card-edge" : "ring-1 ring-ar-line-faint",
                            SIZE[size],
                            fullscreenOnMobile
                                ? "h-full max-h-none rounded-none sm:h-auto sm:max-h-[85vh] sm:rounded-ar-lg"
                                : "max-h-[calc(100dvh-2rem)] rounded-ar-lg sm:max-h-[85vh]",
                            className,
                        )}
                        initial={reduced ? { opacity: 0 } : { opacity: 0, y: 24 }}
                        animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0 }}
                        exit={reduced ? { opacity: 0 } : { opacity: 0, y: 24, transition: exitTransition }}
                        transition={reduced ? instant : enterTransition}
                    >
                        {/* Top segment: cream card or dark panel. */}
                        <div
                            data-surface={isCard ? "card" : undefined}
                            className={cn(
                                "flex min-h-0 flex-1 flex-col text-ar-fg",
                                isCard ? "bg-ar-bg" : "bg-ar-layer-1",
                                roundTop,
                                !actions && roundBottom,
                            )}
                        >
                            {fullscreenOnMobile && (
                                // A full-screen dialog on a phone is a screen of its own: the ARC
                                // title bar, led by the back button.
                                <TitleBar
                                    className="pt-[env(safe-area-inset-top)] sm:hidden"
                                    title={title}
                                    titleId={titleId}
                                    onBack={close}
                                    headerActions={headerActions}
                                    escHint={dismissible && escHint}
                                    escHintTone={hintTone}
                                />
                            )}
                            {(title || icon || withClose || headerActions) && (
                                <div
                                    className={cn(
                                        "shrink-0",
                                        PAD_X,
                                        PAD_TOP,
                                        centered ? "flex flex-col items-center text-center" : "flex items-start gap-3",
                                        // Mobile full-screen layout has its own top bar; hide this header there.
                                        fullscreenOnMobile && "max-sm:hidden",
                                    )}
                                >
                                    {icon && <Icon path={icon} size={28} className="mb-4 text-ar-accent-text" />}
                                    {title && (
                                        <h2
                                            id={fullscreenOnMobile ? undefined : titleId}
                                            className={cn("min-w-0 type-ar-h3 text-ar-fg [overflow-wrap:anywhere]", !centered && "flex-1 pt-1")}
                                        >
                                            {title}
                                        </h2>
                                    )}
                                    {!centered && (headerActions || withClose) && (
                                        <div className="-mr-2 -mt-1 flex shrink-0 items-center gap-1">
                                            {headerActions}
                                            {withClose && dismissible && escHint && (
                                                // Decorative: the × next to it is the control.
                                                <Callout keys="Esc" label={t("common.action.back")} dim tone={hintTone} when="keyboard" className="mx-2" />
                                            )}
                                            {withClose && (
                                                <IconButton
                                                    icon={mdClose}
                                                    label={t("common.md3.close")}
                                                    sound={SOUND_BACK}
                                                    data-dialog-close=""
                                                    onClick={close}
                                                />
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}
                            <div
                                className={withOverrides(
                                    "min-h-0 flex-1 overflow-y-auto overscroll-contain",
                                    PAD_X,
                                    PAD_BOTTOM,
                                    (title || icon) ? "pt-4" : PAD_TOP,
                                    bodyClassName,
                                )}
                            >
                                {supportingText && (
                                    <div id={descriptionId} className="mb-4 type-ar-body text-ar-fg-subtle">
                                        {supportingText}
                                    </div>
                                )}
                                {children}
                            </div>
                        </div>
                        {/* Bottom segment: the blue-black button bar, dark in both themes. */}
                        {actions && (
                            <div
                                data-surface="inverse"
                                className={cn(
                                    "shrink-0 bg-ar-bg text-ar-fg",
                                    equalActions
                                        ? // Equal columns 24 apart; phones stack them, the primary (last) on top.
                                          "flex flex-col-reverse gap-3 sm:grid sm:auto-cols-fr sm:grid-flow-col sm:gap-[calc(24px*var(--ar-scale))] [&>*]:w-full"
                                        : "flex flex-wrap items-center justify-end gap-4",
                                    BAR_PAD,
                                    fullscreenOnMobile && "pb-[max(1rem,env(safe-area-inset-bottom))]",
                                    // On the cream two-part card the bar meets a dark, blurred backdrop:
                                    // a faint rim keeps its edge readable (the game draws it over a 3D scene).
                                    isCard ? "shadow-[inset_0_0_0_1px_var(--ar-c-line-faint)]" : "border-t border-ar-line-faint",
                                    roundBottom,
                                )}
                            >
                                {backButton}
                                {actions}
                            </div>
                        )}
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
        </OverlayParentContext.Provider>,
        document.body,
    );
}

export default Dialog;
