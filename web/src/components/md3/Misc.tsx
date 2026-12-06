"use client";
import React, { useCallback, useContext, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import LocalizedLink from "@/components/LocalizedLink";
import { useI18n } from "@/contexts/I18nContext";
import { announce } from "@/lib/announce";
import { arEaseStandard } from "@/lib/motion";
import { isEditableEventTarget, isKeyboardEventComposing, matchesShortcutCombo, parseShortcutCombo } from "@/lib/shortcuts";
import { Button, IconButton } from "./Button";
import { cn, withOverrides } from "./cn";
import { Icon } from "./Icon";
import { mdClose, mdErrorFill } from "./icons";
import { KeyHint } from "./KeyHint";

/* ==========================================================================
   Misc ARC primitives: List / ListItem, Divider, Badge, NewMarker, Tooltip,
   Snackbar (DESIGN.md 8.3, 8.8, 8.10; design system README 10.6, 10.7, 13).
   ========================================================================== */

/* ── List ─────────────────────────────────────────────────────────────── */

/** Rows 1px apart on a faint line (DESIGN.md 8.10). */
export function List({ className, ...rest }: React.HTMLAttributes<HTMLUListElement>) {
    return <ul role="list" className={withOverrides("divide-y divide-ar-line-faint py-2", className)} {...rest} />;
}

export interface ListItemProps {
    headline: React.ReactNode;
    supportingText?: React.ReactNode;
    overline?: React.ReactNode;
    /** Leading icon path. */
    icon?: string;
    /** Leading custom node (avatar, image, checkbox). */
    leading?: React.ReactNode;
    trailing?: React.ReactNode;
    trailingText?: React.ReactNode;
    href?: string;
    onClick?: () => void;
    selected?: boolean;
    disabled?: boolean;
    className?: string;
}

/**
 * A list row: 44 tall (56 with a second line). Hover lifts the fill to
 * layer-2; selected is layer-3 with a 2px amber bar on the leading edge. No
 * glow: rows sit flush, the ring would cover their neighbours.
 */
export function ListItem({
    headline,
    supportingText,
    overline,
    icon,
    leading,
    trailing,
    trailingText,
    href,
    onClick,
    selected,
    disabled,
    className,
}: ListItemProps) {
    const interactive = Boolean(href || onClick);
    const lines = (overline ? 1 : 0) + (supportingText ? 1 : 0);
    const cls = withOverrides(
        "flex w-full items-center gap-3 px-4 text-left",
        lines === 0 ? "min-h-[var(--ar-h-button)] py-1.5" : lines === 1 ? "min-h-[calc(70px*var(--ar-scale))] py-2" : "min-h-[calc(90px*var(--ar-scale))] py-2.5",
        "transition-colors duration-ar-micro ease-ar-standard",
        disabled ? "pointer-events-none text-ar-fg/40" : "text-ar-fg",
        interactive && "cursor-pointer select-none [-webkit-tap-highlight-color:transparent]",
        // focus ring inside the row: the rows above and below sit flush against it
        interactive && "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ar-fg",
        selected
            ? "bg-ar-layer-3 shadow-[inset_2px_0_0_0_var(--ar-complementary)]"
            : interactive && "hover:bg-ar-layer-2",
        className,
    );
    const content = (
        <>
            {icon && <Icon path={icon} size={20} className={selected ? "" : "text-ar-fg-muted"} />}
            {leading}
            <span className="min-w-0 flex-1">
                {overline && <span className="block type-ar-caption uppercase text-ar-fg-muted">{overline}</span>}
                <span className="block truncate type-ar-body">{headline}</span>
                {supportingText && <span className="block type-ar-details text-ar-fg-muted">{supportingText}</span>}
            </span>
            {trailingText && <span className="shrink-0 type-ar-caption text-ar-fg-muted">{trailingText}</span>}
            {trailing}
        </>
    );
    return (
        <li>
            {href ? (
                <LocalizedLink
                    href={href}
                    className={cls}
                    aria-current={selected ? "page" : undefined}
                    aria-disabled={disabled || undefined}
                    tabIndex={disabled ? -1 : undefined}
                    onClick={(e) => {
                        if (disabled) e.preventDefault();
                        else onClick?.();
                    }}
                >
                    {content}
                </LocalizedLink>
            ) : onClick ? (
                <button type="button" onClick={onClick} disabled={disabled} className={cls} aria-pressed={selected}>
                    {content}
                </button>
            ) : (
                <div className={cls}>{content}</div>
            )}
        </li>
    );
}

/* ── Divider ──────────────────────────────────────────────────────────── */

/** 1px c-line; inside a cream card the role resolves to SecondaryLight. */
export function Divider({ inset, vertical, className }: { inset?: boolean; vertical?: boolean; className?: string }) {
    return (
        <div
            role="separator"
            aria-orientation={vertical ? "vertical" : "horizontal"}
            className={withOverrides(vertical ? "w-px self-stretch bg-ar-line" : "h-px w-full bg-ar-line", inset && !vertical && "ml-4", className)}
        />
    );
}

/* ── Badge ────────────────────────────────────────────────────────────── */

/**
 * New content / count marker: an amber pill with blue-black mono digits, 16
 * tall. Without a value it is a small amber dot (the static new marker).
 */
export function Badge({ value, max = 999, className }: { value?: number | string; max?: number; className?: string }) {
    if (value === undefined || value === "") {
        return <span aria-hidden className={withOverrides("inline-block h-2 w-2 rounded-ar-pill bg-ar-complementary", className)} />;
    }
    const text = typeof value === "number" && value > max ? `${max}+` : String(value);
    return (
        <span
            className={withOverrides(
                "inline-flex h-4 min-w-4 items-center justify-center rounded-ar-pill bg-ar-complementary px-1 text-ar-secondary",
                "font-mono text-[11px] font-bold leading-none tabular-nums",
                className,
            )}
        >
            {text}
        </span>
    );
}

/* ── NewMarker ────────────────────────────────────────────────────────── */

/**
 * Tier-1 "new content" marker (README 11.3, 13): the amber dot that pulses
 * while an arc sweeps around it (.ar-new; static under reduced motion). The
 * shape is decorative; screen readers read `label` (default "New").
 * Only for genuinely new content, never for "reserved" or "unavailable".
 */
export function NewMarker({ label, className }: { label?: string; className?: string }) {
    const { t } = useI18n();
    return (
        <span className={withOverrides("inline-flex shrink-0 items-center", className)}>
            <span className="ar-new" aria-hidden="true" />
            <span className="sr-only">{label ?? t("common.state.new")}</span>
        </span>
    );
}

/* ── Tooltip (simple) ─────────────────────────────────────────────────── */

const TOOLTIP_SHOW_DELAY_MS = 400;
// Time for the pointer to cross the gap onto the bubble (WCAG 1.4.13: hoverable).
const TOOLTIP_LEAVE_GRACE_MS = 100;
const TOOLTIP_GAP = 8;
const TOOLTIP_VIEWPORT_MARGIN = 8;

export type TooltipSide = "top" | "bottom" | "right";

/** Set by <Tooltip> so a wrapped IconButton does not open a second bubble. */
const TooltipSuppressContext = React.createContext(false);

function hasTooltipContent(content: React.ReactNode): boolean {
    return content !== undefined && content !== null && content !== false && content !== "";
}

/** True when a modal layer is open and `el` is not inside the top-most one. */
function isCoveredByModal(el: HTMLElement): boolean {
    const modals = document.querySelectorAll('[aria-modal="true"]');
    if (modals.length === 0) return false;
    return !modals[modals.length - 1].contains(el);
}

function isFocusVisible(target: EventTarget): boolean {
    if (!(target instanceof Element)) return false;
    try {
        return target.matches(":focus-visible");
    } catch {
        return false;
    }
}

function clamp(value: number, min: number, max: number) {
    return Math.min(Math.max(value, min), Math.max(min, max));
}

type TooltipTriggerHandlers<T extends HTMLElement> = Pick<
    React.DOMAttributes<T>,
    "onPointerEnter" | "onPointerLeave" | "onPointerDown" | "onFocus" | "onBlur" | "onKeyDown"
>;

/** Calls the caller's handler first, then ours (ours is skipped if the caller prevented default). */
export function composeTooltipHandlers<T extends HTMLElement>(
    own: TooltipTriggerHandlers<T>,
    theirs: Partial<TooltipTriggerHandlers<T>>,
): TooltipTriggerHandlers<T> {
    const out: TooltipTriggerHandlers<T> = { ...theirs };
    for (const key of Object.keys(own) as Array<keyof TooltipTriggerHandlers<T>>) {
        const a = theirs[key] as ((event: React.SyntheticEvent<T>) => void) | undefined;
        const b = own[key] as ((event: React.SyntheticEvent<T>) => void) | undefined;
        if (!b) continue;
        (out as Record<string, unknown>)[key] = (event: React.SyntheticEvent<T>) => {
            a?.(event);
            if (!event.defaultPrevented || key === "onBlur" || key === "onPointerLeave") b(event);
        };
    }
    return out;
}

export interface UseTooltipOptions {
    content: React.ReactNode;
    /** Shortcut combo shown as a keycap after the text (lib/shortcuts.ts syntax). */
    shortcut?: string;
    side?: TooltipSide;
    disabled?: boolean;
}

export interface UseTooltipResult<T extends HTMLElement> {
    /** Spread on the trigger (merge with the caller's own handlers via composeTooltipHandlers). */
    triggerProps: TooltipTriggerHandlers<T>;
    /** id for aria-describedby; undefined while the tooltip is inactive. */
    descriptionId: string | undefined;
    /** Hidden copy of the text that aria-describedby points at; render it inside the trigger. */
    description: React.ReactNode;
    /** The portal bubble (null while closed). */
    bubble: React.ReactNode;
}

/**
 * Simple tooltip behaviour (README 10.6 simple variant, 12; gap TT-2):
 * - fine pointer: opens after 400ms of hover; touch never opens it;
 * - keyboard: opens immediately on :focus-visible;
 * - Esc, pointer leave, pointer down, activation keys, scroll, resize and blur
 *   close it; the bubble is hoverable (100ms grace to reach it);
 * - stays shut, or closes, while a modal layer that does not contain the
 *   trigger is open.
 * The bubble is portalled to <body>, clamped to the viewport and sits at z 250:
 * above Dialog / Sheet (200), below Menu / Select (300) and Snackbar (260).
 * It is not part of the useOverlay stack and never takes focus.
 */
export function useTooltip<T extends HTMLElement = HTMLElement>({
    content,
    shortcut,
    side = "top",
    disabled,
}: UseTooltipOptions): UseTooltipResult<T> {
    const suppressed = useContext(TooltipSuppressContext);
    const active = !disabled && !suppressed && hasTooltipContent(content);
    const id = useId();
    const [anchor, setAnchor] = useState<HTMLElement | null>(null);
    const showTimer = useRef(0);
    const hideTimer = useRef(0);

    const clearTimers = useCallback(() => {
        window.clearTimeout(showTimer.current);
        window.clearTimeout(hideTimer.current);
    }, []);
    const close = useCallback(() => {
        clearTimers();
        setAnchor(null);
    }, [clearTimers]);
    const openFor = useCallback(
        (el: HTMLElement) => {
            clearTimers();
            if (!el.isConnected || isCoveredByModal(el)) return;
            setAnchor(el);
        },
        [clearTimers],
    );
    const scheduleClose = useCallback(() => {
        clearTimers();
        hideTimer.current = window.setTimeout(() => setAnchor(null), TOOLTIP_LEAVE_GRACE_MS);
    }, [clearTimers]);
    const cancelClose = useCallback(() => window.clearTimeout(hideTimer.current), []);

    useEffect(() => clearTimers, [clearTimers]);

    const open = active && anchor !== null;

    useEffect(() => {
        if (!open || !anchor) return;
        const onKeyDown = (event: KeyboardEvent) => {
            // Dismiss only; Esc keeps propagating so overlays still close layer by layer.
            if (event.key === "Escape") close();
        };
        const onViewportChange = () => close();
        // A modal opening over the trigger (e.g. the button just opened a dialog) hides the bubble.
        const observer = new MutationObserver(() => {
            if (!anchor.isConnected || isCoveredByModal(anchor)) close();
        });
        document.addEventListener("keydown", onKeyDown, true);
        window.addEventListener("scroll", onViewportChange, { capture: true, passive: true });
        window.addEventListener("resize", onViewportChange);
        observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["aria-modal"] });
        return () => {
            document.removeEventListener("keydown", onKeyDown, true);
            window.removeEventListener("scroll", onViewportChange, { capture: true });
            window.removeEventListener("resize", onViewportChange);
            observer.disconnect();
        };
    }, [open, anchor, close]);

    const triggerProps: TooltipTriggerHandlers<T> = active
        ? {
              onPointerEnter: (event) => {
                  if (event.pointerType === "touch") return;
                  const el = event.currentTarget;
                  cancelClose();
                  if (anchor) return;
                  window.clearTimeout(showTimer.current);
                  showTimer.current = window.setTimeout(() => openFor(el), TOOLTIP_SHOW_DELAY_MS);
              },
              onPointerLeave: (event) => {
                  if (event.pointerType === "touch") return;
                  scheduleClose();
              },
              onPointerDown: close,
              onFocus: (event) => {
                  if (isFocusVisible(event.target)) openFor(event.currentTarget);
              },
              onBlur: (event) => {
                  if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return;
                  close();
              },
              onKeyDown: (event) => {
                  if (event.key === "Enter" || event.key === " ") close();
              },
          }
        : {};

    return {
        triggerProps,
        descriptionId: active ? id : undefined,
        description: active ? (
            <span id={id} hidden>
                {content}
            </span>
        ) : null,
        bubble:
            open && anchor ? (
                <TooltipBubble anchor={anchor} side={side} shortcut={shortcut} onPointerEnter={cancelClose} onPointerLeave={scheduleClose}>
                    {content}
                </TooltipBubble>
            ) : null,
    };
}

// Hidden until measured; the layout effect places it and reveals it.
const TOOLTIP_BUBBLE_STYLE: React.CSSProperties = {
    position: "fixed",
    left: 0,
    top: 0,
    zIndex: 250,
    visibility: "hidden",
    maxWidth: "min(calc(400px * var(--ar-scale, 1)), calc(100vw - 16px))",
};

function TooltipBubble({
    anchor,
    side,
    shortcut,
    children,
    onPointerEnter,
    onPointerLeave,
}: {
    anchor: HTMLElement;
    side: TooltipSide;
    shortcut?: string;
    children: React.ReactNode;
    onPointerEnter: () => void;
    onPointerLeave: () => void;
}) {
    const ref = useRef<HTMLDivElement>(null);

    useLayoutEffect(() => {
        const el = ref.current;
        if (!el) return;
        const a = anchor.getBoundingClientRect();
        const b = el.getBoundingClientRect();
        const vw = document.documentElement.clientWidth;
        const vh = window.innerHeight;
        const above = a.top - b.height - TOOLTIP_GAP;
        const below = a.bottom + TOOLTIP_GAP;
        let top: number;
        let left: number;
        if (side === "right") {
            // Beside the trigger, vertically centred; flip to the left when there is no room.
            top = a.top + a.height / 2 - b.height / 2;
            left = a.right + TOOLTIP_GAP;
            if (left + b.width > vw - TOOLTIP_VIEWPORT_MARGIN) left = a.left - b.width - TOOLTIP_GAP;
        } else {
            top = side === "top" ? above : below;
            // Flip to the other side when the preferred one would leave the viewport.
            if (side === "top" && above < TOOLTIP_VIEWPORT_MARGIN) top = below;
            if (side === "bottom" && below + b.height > vh - TOOLTIP_VIEWPORT_MARGIN) top = above;
            left = a.left + a.width / 2 - b.width / 2;
        }
        top = clamp(top, TOOLTIP_VIEWPORT_MARGIN, vh - b.height - TOOLTIP_VIEWPORT_MARGIN);
        left = clamp(left, TOOLTIP_VIEWPORT_MARGIN, vw - b.width - TOOLTIP_VIEWPORT_MARGIN);
        el.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
        el.style.visibility = "visible";
    }, [anchor, side, children, shortcut]);

    useEffect(() => {
        const el = ref.current;
        if (!el || typeof el.animate !== "function") return;
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, easing: "cubic-bezier(0.333, 0, 0.667, 1)" });
    }, []);

    return createPortal(
        <div
            ref={ref}
            aria-hidden="true"
            data-side={side}
            className="ar-tooltip ar-tooltip--simple"
            style={TOOLTIP_BUBBLE_STYLE}
            onPointerEnter={onPointerEnter}
            onPointerLeave={onPointerLeave}
        >
            {children}
            {shortcut && <KeyHint combo={shortcut} tone="dark" className="ml-3 align-middle" />}
        </div>,
        document.body,
    );
}

/**
 * A simple tooltip around any trigger: the cream card (.ar-tooltip
 * .ar-tooltip--simple), see useTooltip for the behaviour. The trigger gets
 * aria-describedby; an IconButton inside does not add its own bubble.
 */
export function Tooltip({
    label,
    children,
    side = "top",
    shortcut,
    className,
}: {
    label: React.ReactNode;
    children: React.ReactElement;
    side?: TooltipSide;
    /** Shortcut combo shown as a keycap after the text. */
    shortcut?: string;
    className?: string;
}) {
    const tip = useTooltip<HTMLSpanElement>({ content: label, shortcut, side });
    let child: React.ReactNode = children;
    if (tip.descriptionId && React.isValidElement<{ "aria-describedby"?: string }>(children)) {
        child = React.cloneElement(children, {
            "aria-describedby": cn(children.props["aria-describedby"], tip.descriptionId),
        });
    }
    return (
        <span className={withOverrides("relative inline-flex", className)} {...tip.triggerProps}>
            <TooltipSuppressContext.Provider value>{child}</TooltipSuppressContext.Provider>
            {tip.description}
            {tip.bubble}
        </span>
    );
}

/* ── Snackbar ─────────────────────────────────────────────────────────── */

export type SnackbarTone = "info" | "error";

// A plain 250ms fade in; out at 2/3 of that (DESIGN.md 7.2).
const SNACKBAR_IN = { type: "tween", duration: 0.25, ease: arEaseStandard } as const;
const SNACKBAR_OUT = { type: "tween", duration: 0.167, ease: arEaseStandard } as const;

/**
 * Auto-dismiss timer that survives re-renders: the callback lives in a ref (an
 * inline onClose no longer restarts the countdown), pausing keeps the time
 * left, and a new `restartKey` starts over from `duration`.
 */
export function useSnackbarTimer(active: boolean, duration: number, onTimeout: () => void, paused: boolean, restartKey?: unknown) {
    const callback = useRef(onTimeout);
    const remaining = useRef(duration);
    useEffect(() => {
        callback.current = onTimeout;
    });
    useEffect(() => {
        remaining.current = duration;
    }, [active, duration, restartKey]);
    useEffect(() => {
        if (!active || paused || duration <= 0) return;
        const startedAt = Date.now();
        const timer = window.setTimeout(() => callback.current(), remaining.current);
        return () => {
            window.clearTimeout(timer);
            remaining.current = Math.max(0, remaining.current - (Date.now() - startedAt));
        };
    }, [active, paused, duration, restartKey]);
}

export interface SnackbarCardProps {
    /** Small uppercase line above the title (README 10.7: BodyEmphasis grey caps). */
    label?: React.ReactNode;
    title: React.ReactNode;
    /** Leading 96 item tile or illustration. */
    tile?: React.ReactNode;
    tone?: SnackbarTone;
    actionLabel?: string;
    onAction?: () => void;
    /** Combo that triggers the action while the bar is shown; drawn as a dim keycap (keyboard mode only). */
    actionShortcut?: string;
    /** Adds a small close button. */
    onDismiss?: () => void;
    /** Hover / focus-within changes, so the owner can pause its timer. */
    onPausedChange?: (paused: boolean) => void;
    className?: string;
}

/**
 * The bar itself: dark in both themes (data-surface="inverse"), 8px corners,
 * 1px SecondaryDark edge, a 250ms fade. It carries no live role: owners
 * announce through lib/announce so nothing is read twice.
 */
export function SnackbarCard({
    label,
    title,
    tile,
    tone = "info",
    actionLabel,
    onAction,
    actionShortcut,
    onDismiss,
    onPausedChange,
    className,
}: SnackbarCardProps) {
    const { t } = useI18n();
    const reduced = useReducedMotion();
    const hovered = useRef(false);
    const focused = useRef(false);
    const pausedRef = useRef(onPausedChange);
    const actionRef = useRef(onAction);
    useEffect(() => {
        pausedRef.current = onPausedChange;
        actionRef.current = onAction;
    });
    const report = () => pausedRef.current?.(hovered.current || focused.current);
    // Unmounting while hovered or focused must not leave the owner paused.
    useEffect(() => () => pausedRef.current?.(false), []);

    const hasAction = Boolean(actionLabel && onAction);
    useEffect(() => {
        if (!actionShortcut || !hasAction) return;
        const combo = parseShortcutCombo(actionShortcut);
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.defaultPrevented || event.repeat || isKeyboardEventComposing(event) || isEditableEventTarget(event.target)) return;
            if (!matchesShortcutCombo(event, combo)) return;
            event.preventDefault();
            actionRef.current?.();
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [actionShortcut, hasAction]);

    return (
        <motion.div
            data-surface="inverse"
            data-tone={tone}
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1, transition: SNACKBAR_IN }}
            exit={reduced ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, transition: SNACKBAR_OUT }}
            onPointerEnter={() => {
                hovered.current = true;
                report();
            }}
            onPointerLeave={() => {
                hovered.current = false;
                report();
            }}
            onFocus={() => {
                focused.current = true;
                report();
            }}
            onBlur={(event) => {
                if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return;
                focused.current = false;
                report();
            }}
            className={withOverrides(
                "pointer-events-auto flex min-h-14 w-full max-w-[calc(720px*var(--ar-scale))] items-center gap-4 rounded-ar-md bg-ar-bg py-3 pl-6 pr-4 text-ar-fg",
                "shadow-[inset_0_0_0_1px_var(--ar-secondary-dark),var(--ar-shadow-overlay)]",
                tile ? "pl-3" : null,
                className,
            )}
        >
            {tile && <span className="flex shrink-0 items-center">{tile}</span>}
            {tone === "error" && !tile && (
                // README 10.7: errors mark the title with a 24 icon on a Negative r4 block, no side bar.
                <span aria-hidden="true" className="inline-flex size-6 shrink-0 items-center justify-center self-start rounded-ar-sm bg-ar-negative text-ar-primary mt-1">
                    <Icon path={mdErrorFill} size={18} />
                </span>
            )}
            <span className="flex min-w-0 flex-1 flex-col gap-1 py-1">
                {label && <span className="type-ar-caption uppercase text-ar-fg-muted">{label}</span>}
                <span className="type-ar-h4">{title}</span>
            </span>
            {hasAction && (
                <span className="flex shrink-0 flex-col items-center gap-1">
                    <Button variant="elevated" size="s" onClick={onAction}>
                        {actionLabel}
                    </Button>
                    {actionShortcut && <KeyHint combo={actionShortcut} when="keyboard" className="opacity-60" />}
                </span>
            )}
            {onDismiss && (
                <IconButton icon={mdClose} label={t("common.snackbar.dismiss")} size="xs" tooltip={false} className="shrink-0" onClick={onDismiss} />
            )}
        </motion.div>
    );
}

export interface SnackbarProps {
    open: boolean;
    message: React.ReactNode;
    onClose: () => void;
    actionLabel?: string;
    onAction?: () => void;
    /** ms; 0 = persistent. Default 4000. */
    duration?: number;
    className?: string;
    /** Small uppercase line above the message. */
    label?: React.ReactNode;
    tone?: SnackbarTone;
    tile?: React.ReactNode;
    actionShortcut?: string;
}

const noopSubscribe = () => () => {};

function useMounted(): boolean {
    return React.useSyncExternalStore(noopSubscribe, () => true, () => false);
}

function textOf(node: React.ReactNode): string {
    return typeof node === "string" || typeof node === "number" ? String(node) : "";
}

/**
 * Controlled single snackbar, centered 10% from the top of the screen. App code
 * should prefer useSnackbar() (contexts/SnackbarContext), which queues, stacks
 * and de-duplicates; this stays for direct use and the design-system demo.
 * The timer pauses on hover / focus-within; the message is announced through
 * the shared live region (string messages only).
 */
export function Snackbar({
    open,
    message,
    onClose,
    actionLabel,
    onAction,
    duration = 4000,
    className,
    label,
    tone = "info",
    tile,
    actionShortcut,
}: SnackbarProps) {
    const mounted = useMounted();
    const [paused, setPaused] = useState(false);
    useSnackbarTimer(open, duration, onClose, paused);

    const spoken = [textOf(label), textOf(message)].filter(Boolean).join(" ");
    useEffect(() => {
        if (open && spoken) announce(spoken, tone === "error" ? "assertive" : "polite");
    }, [open, spoken, tone]);

    if (!mounted) return null;
    return (
        <div className="pointer-events-none fixed inset-x-0 top-[10vh] z-[260] flex justify-center px-4">
            <AnimatePresence>
                {open && (
                    <SnackbarCard
                        key="snackbar"
                        label={label}
                        title={message}
                        tile={tile}
                        tone={tone}
                        actionLabel={actionLabel}
                        actionShortcut={actionShortcut}
                        onAction={
                            onAction
                                ? () => {
                                      onAction();
                                      onClose();
                                  }
                                : undefined
                        }
                        onPausedChange={setPaused}
                        className={className}
                    />
                )}
            </AnimatePresence>
        </div>
    );
}
