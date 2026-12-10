/**
 * Frame-rate independent exponential approach, ported from the pack's ar.js
 * (Unreal's FMath::Vector2DInterpTo): every frame the value covers a fixed
 * share of the remaining distance, a = clamp(dt × speed, 0, 1). It starts fast
 * and eases into the target with no overshoot; at speed 24 a tab selection
 * frame lands in about 0.15–0.2s (README 10.4, GUIDELINES 8).
 */

export interface InterpRect {
    x: number;
    y: number;
    w: number;
    h: number;
}

/** README 10.4: the selection frame's interpolation speed. */
export const INTERP_SPEED = 24;
/** Longest frame step in seconds, so a stalled tab does not jump in one frame. */
export const INTERP_MAX_DT = 0.1;
/** The loop stops once every component is this close (px) to the target. */
export const INTERP_SETTLE_PX = 0.5;

/** One interpolation step of a single value. */
export function interpTo(current: number, target: number, dt: number, speed: number = INTERP_SPEED): number {
    const alpha = Math.min(Math.max(Math.min(dt, INTERP_MAX_DT) * speed, 0), 1);
    return current + (target - current) * alpha;
}

/** One interpolation step of a rect (position and size together). */
export function interpRectStep(
    current: InterpRect,
    target: InterpRect,
    dt: number,
    speed: number = INTERP_SPEED,
): InterpRect {
    return {
        x: interpTo(current.x, target.x, dt, speed),
        y: interpTo(current.y, target.y, dt, speed),
        w: interpTo(current.w, target.w, dt, speed),
        h: interpTo(current.h, target.h, dt, speed),
    };
}

export function isRectSettled(current: InterpRect, target: InterpRect, epsilon: number = INTERP_SETTLE_PX): boolean {
    return (
        Math.abs(target.x - current.x) < epsilon &&
        Math.abs(target.y - current.y) < epsilon &&
        Math.abs(target.w - current.w) < epsilon &&
        Math.abs(target.h - current.h) < epsilon
    );
}

export function rectsEqual(a: InterpRect | null, b: InterpRect | null): boolean {
    if (a === b) return true;
    if (!a || !b) return false;
    return a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h;
}

export interface RectInterpolator {
    /** Animate toward `rect`. The very first target is snapped to (nothing to slide from). */
    moveTo(rect: InterpRect): void;
    /** Jump to `rect` and stop any running animation (first measure, resize, reduced motion). */
    snap(rect: InterpRect): void;
    /** Stop the frame loop where it is. */
    stop(): void;
    /** The rect last applied, or null before the first target. */
    getCurrent(): InterpRect | null;
    /** The rect being moved toward, or null before the first target. */
    getTarget(): InterpRect | null;
    isAnimating(): boolean;
}

export interface RectInterpolatorOptions {
    /** Called with each new rect: write it to the DOM here. */
    apply: (rect: InterpRect) => void;
    speed?: number;
    /** Called once when an animation reaches its target. */
    onSettle?: (rect: InterpRect) => void;
}

/**
 * A rect animated with requestAnimationFrame. The loop only runs while the
 * rect is moving and stops as soon as it settles.
 */
export function createRectInterpolator({ apply, speed = INTERP_SPEED, onSettle }: RectInterpolatorOptions): RectInterpolator {
    let current: InterpRect | null = null;
    let target: InterpRect | null = null;
    let frame = 0;
    let lastTime = 0;

    const cancel = () => {
        if (frame) cancelAnimationFrame(frame);
        frame = 0;
    };

    const tick = (now: number) => {
        frame = 0;
        if (!current || !target) return;
        const dt = Math.max(0, (now - lastTime) / 1000);
        lastTime = now;
        const next = interpRectStep(current, target, dt, speed);
        if (isRectSettled(next, target)) {
            current = { ...target };
            apply(current);
            onSettle?.(current);
            return;
        }
        current = next;
        apply(current);
        frame = requestAnimationFrame(tick);
    };

    const snap = (rect: InterpRect) => {
        cancel();
        target = { ...rect };
        current = { ...rect };
        apply(current);
    };

    return {
        moveTo(rect) {
            if (!current || typeof requestAnimationFrame === "undefined") {
                snap(rect);
                return;
            }
            target = { ...rect };
            if (isRectSettled(current, target)) {
                snap(rect);
                return;
            }
            if (!frame) {
                lastTime = performance.now();
                frame = requestAnimationFrame(tick);
            }
        },
        snap,
        stop: cancel,
        getCurrent: () => (current ? { ...current } : null),
        getTarget: () => (target ? { ...target } : null),
        isAnimating: () => frame !== 0,
    };
}
