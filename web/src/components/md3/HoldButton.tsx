"use client";
import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { useI18n } from "@/contexts/I18nContext";
import { HOLD_MS } from "@/lib/motion";
import { playUiSound } from "@/lib/uiSound";
import { Button, type ButtonProps, type ButtonSize } from "./Button";
import { cn } from "./cn";
import { KeyHint } from "./KeyHint";

/* ==========================================================================
   Hold to confirm (design system README 10.3, 12; gaps HOLD-1, KB-12)
   - Press and hold for 0.8s (linear) to fire; letting go early rolls the
     ring back in 0.1s; on completion it resets on the next frame and fires.
   - Pointer: primary button only, captured so small drifts do not cancel;
     leaving the button, pointercancel or Esc cancel.
   - Keyboard: holding Enter or Space works the same; the native click they
     would trigger is suppressed. Once a key hold fires, that key keeps being
     swallowed until it is released: its auto-repeat must not activate the
     control that focus moves to after the action (e.g. Loadout's first slot).
   - Assistive tech cannot hold: a click with detail === 0 that no key hold
     preceded (screen reader / switch activation) calls onFallback (callers
     open a ConfirmDialog) or, with fallback="click", confirms directly.
   - The ring is drawn by CSS (.ar-hold / .is-holding / .is-done around the
     .ar-keycap); reduced motion keeps the duration and steps the ring.
   - Size: never below the standard 56 button (README 10.3: button 56, keycap
     30, ring 40), so the ring keeps 8 clear of the pill's top, bottom and
     rounded end; xs / s render as m. The label wraps (and the pill grows)
     rather than pushing the keycap out of a narrow, equal-width button.
   ========================================================================== */

/** Played when a hold completes: the submit press (README 14, DarkDouble 0.35). */
const HOLD_COMPLETE_SOUND = "UI.Sound.Button.Small.DarkDouble";
/**
 * Hold buttons start at m (56): a compact pill (40) is exactly the ring's
 * height and its 16px end padding puts the ring on the rounded end.
 */
function holdSize(size: ButtonSize | undefined): ButtonSize {
    return size === undefined || size === "xs" || size === "s" ? "m" : size;
}

/**
 * The size's height becomes a minimum, so a wrapped label grows the pill
 * instead of spilling out of it. Two label lines (2 × 1.1 × 20 + 2 × 5 = 54)
 * still fit an m pill, so it only grows from a third line on and stays level
 * with the buttons beside it in a dialog's equal-width bar.
 */
const HOLD_BOX = "h-auto min-h-[var(--ar-btn-h)] py-[calc(5px*var(--ar-scale))]";

/** A detail-0 click this soon after a key hold is that key's own click, not an AT activation. */
const KEY_CLICK_WINDOW_MS = 500;

export type HoldPhase = "idle" | "holding" | "done";
export type HoldFallback = "dialog" | "click";

export interface UseHoldToConfirmOptions {
    onHoldComplete: () => void;
    /** Called for an assistive-tech activation when `fallback` is "dialog". */
    onFallback?: () => void;
    /** "dialog" (default): AT activation calls onFallback. "click": AT activation confirms directly. Without onFallback, "dialog" acts like "click". */
    fallback?: HoldFallback;
    disabled?: boolean;
    /** ms; defaults to HOLD_MS (800). */
    duration?: number;
}

export type HoldHandlers = Required<
    Pick<
        React.DOMAttributes<HTMLButtonElement>,
        | "onPointerDown"
        | "onPointerUp"
        | "onPointerCancel"
        | "onPointerLeave"
        | "onPointerMove"
        | "onLostPointerCapture"
        | "onKeyDown"
        | "onKeyUp"
        | "onBlur"
        | "onClick"
        | "onContextMenu"
    >
>;

export interface UseHoldToConfirmResult {
    phase: HoldPhase;
    /** Spread on the button. */
    handlers: HoldHandlers;
    /** Class names for the ring (.ar-hold plus the state class). */
    className: string;
}

export function useHoldToConfirm({
    onHoldComplete,
    onFallback,
    fallback = "dialog",
    disabled,
    duration = HOLD_MS,
}: UseHoldToConfirmOptions): UseHoldToConfirmResult {
    const [phase, setPhase] = useState<HoldPhase>("idle");
    const timer = useRef(0);
    const frame = useRef(0);
    const holding = useRef(false);
    /** The key ("Enter" / " ") driving the current hold, if any. */
    const holdKey = useRef<string | null>(null);
    /** Last time a key hold started or ended; separates its own click from an AT click. */
    const lastKeyHoldAt = useRef(-Infinity);
    /** Removes the post-completion key guard (see guardHeldKey). */
    const releaseGuard = useRef<(() => void) | null>(null);
    const completeRef = useRef(onHoldComplete);
    const fallbackRef = useRef(onFallback);
    const disabledRef = useRef(disabled);
    useEffect(() => {
        completeRef.current = onHoldComplete;
        fallbackRef.current = onFallback;
        disabledRef.current = disabled;
    });

    const stopHolding = useCallback(() => {
        holding.current = false;
        if (holdKey.current) lastKeyHoldAt.current = performance.now();
        holdKey.current = null;
        window.clearTimeout(timer.current);
    }, []);

    const cancel = useCallback(() => {
        if (!holding.current) return;
        stopHolding();
        setPhase("idle");
    }, [stopHolding]);

    /**
     * After a key hold fires, swallow that key's auto-repeat and its release
     * wherever focus has gone, until it is let go (a fresh press, or leaving
     * the window, ends the guard too). It lives on window, so it holds even
     * when the button unmounts with the action. Without it, a repeated Enter / Space
     * would natively click whatever the action focused next.
     */
    const guardHeldKey = useCallback((key: string) => {
        releaseGuard.current?.();
        const swallow = (event: KeyboardEvent) => {
            event.preventDefault();
            event.stopPropagation();
        };
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key !== key) return;
            if (!event.repeat) {
                release();
                return;
            }
            swallow(event);
        };
        const onKeyUp = (event: KeyboardEvent) => {
            if (event.key !== key) return;
            swallow(event);
            release();
        };
        const release = () => {
            window.removeEventListener("keydown", onKeyDown, true);
            window.removeEventListener("keyup", onKeyUp, true);
            window.removeEventListener("blur", release);
            if (releaseGuard.current === release) releaseGuard.current = null;
        };
        window.addEventListener("keydown", onKeyDown, true);
        window.addEventListener("keyup", onKeyUp, true);
        window.addEventListener("blur", release);
        releaseGuard.current = release;
    }, []);

    const fire = useCallback(() => {
        // Full: drop the ring with no rollback, then release .is-done after a frame.
        setPhase("done");
        playUiSound(HOLD_COMPLETE_SOUND);
        completeRef.current();
        cancelAnimationFrame(frame.current);
        frame.current = requestAnimationFrame(() => {
            frame.current = requestAnimationFrame(() => setPhase((p) => (p === "done" ? "idle" : p)));
        });
    }, []);

    const start = useCallback(
        (key: string | null) => {
            if (disabledRef.current || holding.current) return;
            holding.current = true;
            holdKey.current = key;
            if (key) lastKeyHoldAt.current = performance.now();
            setPhase("holding");
            window.clearTimeout(timer.current);
            timer.current = window.setTimeout(() => {
                if (!holding.current) return;
                const heldKey = holdKey.current;
                stopHolding();
                if (disabledRef.current) {
                    setPhase("idle");
                    return;
                }
                if (heldKey) guardHeldKey(heldKey);
                fire();
            }, duration);
        },
        [duration, fire, guardHeldKey, stopHolding],
    );

    useEffect(
        () => () => {
            window.clearTimeout(timer.current);
            cancelAnimationFrame(frame.current);
            // The key guard outlives the button on purpose: a confirm dialog that
            // closes on completion must not have the repeat reopen it from its opener.
        },
        [],
    );

    // While holding: Esc cancels (and is consumed, so an enclosing sheet stays
    // open), and leaving the window cancels.
    useEffect(() => {
        if (phase !== "holding") return;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key !== "Escape") return;
            event.preventDefault();
            event.stopPropagation();
            cancel();
        };
        const onWindowBlur = () => cancel();
        window.addEventListener("keydown", onKeyDown, true);
        window.addEventListener("blur", onWindowBlur);
        return () => {
            window.removeEventListener("keydown", onKeyDown, true);
            window.removeEventListener("blur", onWindowBlur);
        };
    }, [phase, cancel]);

    const isActivationKey = (key: string) => key === "Enter" || key === " ";

    const handlers: HoldHandlers = {
        onPointerDown: (event) => {
            if (event.button !== 0 || disabledRef.current) return;
            try {
                event.currentTarget.setPointerCapture(event.pointerId);
            } catch {
                // Capture can fail for synthetic pointers; the hold still works.
            }
            start(null);
        },
        onPointerUp: () => {
            if (!holdKey.current) cancel();
        },
        onPointerCancel: () => {
            if (!holdKey.current) cancel();
        },
        onLostPointerCapture: () => {
            if (!holdKey.current) cancel();
        },
        onPointerLeave: () => {
            if (!holdKey.current) cancel();
        },
        onPointerMove: (event) => {
            // Pointer capture keeps events coming after the pointer leaves, so check the bounds here.
            if (!holding.current || holdKey.current) return;
            const r = event.currentTarget.getBoundingClientRect();
            const { clientX: x, clientY: y } = event;
            if (x < r.left || x > r.right || y < r.top || y > r.bottom) cancel();
        },
        onKeyDown: (event) => {
            if (!isActivationKey(event.key)) return;
            // No native click: Enter would fire it right away, Space on release.
            event.preventDefault();
            if (event.repeat) return;
            start(event.key);
        },
        onKeyUp: (event) => {
            if (!isActivationKey(event.key)) return;
            event.preventDefault();
            if (holdKey.current === event.key) cancel();
            else lastKeyHoldAt.current = performance.now();
        },
        onBlur: cancel,
        onClick: (event) => {
            event.preventDefault();
            // Pointer clicks (detail >= 1) are handled by the hold; key clicks follow a key hold.
            if (event.detail !== 0 || holding.current) return;
            if (performance.now() - lastKeyHoldAt.current < KEY_CLICK_WINDOW_MS) return;
            if (disabledRef.current) return;
            if (fallback === "dialog" && fallbackRef.current) fallbackRef.current();
            else fire();
        },
        // Long-press must not open the context menu (touch) or start a selection.
        onContextMenu: (event) => event.preventDefault(),
    };

    return {
        phase,
        handlers,
        className: cn("ar-hold", phase === "holding" && "is-holding", phase === "done" && "is-done"),
    };
}

export interface HoldButtonProps extends Omit<ButtonProps, "href" | "linkProps" | "replace"> {
    /** Fires once the hold completes (or for an AT activation with fallback="click"). */
    onHoldComplete: () => void;
    /** Combo drawn in the keycap the ring runs around (default "Enter", drawn as ↵). */
    keyHint?: string;
    /** What an assistive-tech activation does; see useHoldToConfirm. Default "dialog". */
    fallback?: HoldFallback;
    /** Called for an AT activation when fallback is "dialog" (open a ConfirmDialog). */
    onFallback?: () => void;
    /** ms; defaults to HOLD_MS (800). */
    holdDuration?: number;
}

function chain<E>(own: (event: E) => void, theirs: ((event: E) => void) | undefined) {
    if (!theirs) return own;
    return (event: E) => {
        theirs(event);
        own(event);
    };
}

/**
 * A Button that confirms by holding (README 10.3). Label it with the
 * consequence ("(Hold) Reset", common.action.holdPrefix); the keycap carries
 * the progress ring and aria-describedby explains the hold
 * (common.action.holdHint). It has no press sound; completion plays
 * UI.Sound.Button.Small.DarkDouble.
 */
export const HoldButton = React.forwardRef<HTMLButtonElement, HoldButtonProps>(function HoldButton(
    {
        onHoldComplete,
        keyHint = "Enter",
        fallback,
        onFallback,
        holdDuration,
        size,
        disabled,
        sound,
        className,
        children,
        onClick,
        onPointerDown,
        onPointerUp,
        onPointerCancel,
        onPointerLeave,
        onPointerMove,
        onLostPointerCapture,
        onKeyDown,
        onKeyUp,
        onBlur,
        onContextMenu,
        "aria-describedby": describedBy,
        ...rest
    },
    ref,
) {
    const { t } = useI18n();
    const hintId = useId();
    const hold = useHoldToConfirm({ onHoldComplete, onFallback, fallback, disabled, duration: holdDuration });
    const h = hold.handlers;
    return (
        <Button
            ref={ref}
            {...rest}
            size={holdSize(size)}
            disabled={disabled}
            sound={sound ?? false}
            className={cn(hold.className, HOLD_BOX, className)}
            data-holding={hold.phase === "holding" ? "true" : undefined}
            aria-describedby={cn(describedBy, hintId)}
            onPointerDown={chain(h.onPointerDown, onPointerDown)}
            onPointerUp={chain(h.onPointerUp, onPointerUp)}
            onPointerCancel={chain(h.onPointerCancel, onPointerCancel)}
            onPointerLeave={chain(h.onPointerLeave, onPointerLeave)}
            onPointerMove={chain(h.onPointerMove, onPointerMove)}
            onLostPointerCapture={chain(h.onLostPointerCapture, onLostPointerCapture)}
            onKeyDown={chain(h.onKeyDown, onKeyDown)}
            onKeyUp={chain(h.onKeyUp, onKeyUp)}
            onBlur={chain(h.onBlur, onBlur)}
            onClick={chain(h.onClick, onClick)}
            onContextMenu={chain(h.onContextMenu, onContextMenu)}
        >
            <KeyHint combo={keyHint}>{keyHint === "Enter" ? "↵" : undefined}</KeyHint>
            {/* Shrinks and wraps: the keycap (shrink-0) and its ring stay inside the pill. */}
            <span className="min-w-0 whitespace-normal break-words text-center leading-[1.1] text-balance">{children}</span>
            <span id={hintId} hidden>
                {t("common.action.holdHint")}
            </span>
        </Button>
    );
});

export default HoldButton;
