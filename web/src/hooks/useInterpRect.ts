"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import { createRectInterpolator, type InterpRect, type RectInterpolator } from "@/lib/interp";

export type { InterpRect } from "@/lib/interp";

export interface UseInterpRectOptions {
    /** Interpolation speed (default 24, README 10.4). */
    speed?: number;
    /**
     * Where the first move starts from, e.g. the rect a remounted shell left
     * behind. Without it the first move snaps. A function is read at the
     * first move, not at render, so it sees a rect written after this
     * component rendered (by the shell it replaces, as that one unmounts).
     */
    initial?: InterpRect | null | (() => InterpRect | null | undefined);
    /** Called once each time an animation reaches its target. */
    onSettle?: (rect: InterpRect) => void;
}

export interface MoveRectOptions {
    /** Jump instead of sliding (first measure, resize, density change). */
    snap?: boolean;
}

export interface UseInterpRectResult<T extends HTMLElement> {
    /** Attach to the absolutely positioned frame element. */
    ref: React.RefCallback<T>;
    /** Slide (or snap) the frame to `rect`, in px relative to its offset parent. */
    moveTo: (rect: InterpRect, options?: MoveRectOptions) => void;
    /** Shorthand for moveTo(rect, { snap: true }). */
    snap: (rect: InterpRect) => void;
    /** The rect currently applied, or null before the first move. */
    getRect: () => InterpRect | null;
}

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function prefersReducedMotion(): boolean {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
    return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

function applyRect(element: HTMLElement | null, rect: InterpRect): void {
    if (!element) return;
    element.style.transform = `translate3d(${rect.x}px, ${rect.y}px, 0)`;
    element.style.width = `${rect.w}px`;
    element.style.height = `${rect.h}px`;
}

/**
 * Drives a selection frame with the ARC interpolation (speed 24, dt capped
 * at 0.1s). The frame should be `position: absolute; left: 0; top: 0`; the hook
 * writes transform / width / height directly, so moving it never re-renders.
 * The frame loop runs only while the frame is moving. The first move, explicit
 * snaps and every move under prefers-reduced-motion jump straight to the target.
 */
export function useInterpRect<T extends HTMLElement = HTMLElement>(
    options: UseInterpRectOptions = {},
): UseInterpRectResult<T> {
    const { speed, initial } = options;
    const elementRef = useRef<T | null>(null);
    const onSettleRef = useRef(options.onSettle);
    const initialRef = useRef<UseInterpRectOptions["initial"]>(initial);
    const interpolatorRef = useRef<{ speed: number | undefined; instance: RectInterpolator } | null>(null);

    useEffect(() => {
        onSettleRef.current = options.onSettle;
    });

    // Created on first use (never during render); a new speed starts a new
    // interpolator from the rect the old one reached.
    const getInterpolator = useCallback((): RectInterpolator => {
        const existing = interpolatorRef.current;
        if (existing && existing.speed === speed) return existing.instance;
        const instance = createRectInterpolator({
            apply: (rect) => applyRect(elementRef.current, rect),
            speed,
            onSettle: (rect) => onSettleRef.current?.(rect),
        });
        const reached = existing?.instance.getCurrent();
        existing?.instance.stop();
        if (reached) instance.snap(reached);
        interpolatorRef.current = { speed, instance };
        return instance;
    }, [speed]);

    useEffect(() => () => interpolatorRef.current?.instance.stop(), []);

    const ref = useCallback<React.RefCallback<T>>((node) => {
        elementRef.current = node;
        const rect = interpolatorRef.current?.instance.getCurrent();
        if (node && rect) applyRect(node, rect);
    }, []);

    const moveTo = useCallback(
        (rect: InterpRect, moveOptions?: MoveRectOptions) => {
            const interpolator = getInterpolator();
            if (moveOptions?.snap || prefersReducedMotion()) {
                initialRef.current = null;
                interpolator.snap(rect);
                return;
            }
            if (!interpolator.getCurrent()) {
                const from = typeof initialRef.current === "function" ? initialRef.current() : initialRef.current;
                if (from) interpolator.snap(from);
            }
            initialRef.current = null;
            interpolator.moveTo(rect);
        },
        [getInterpolator],
    );

    const snap = useCallback((rect: InterpRect) => moveTo(rect, { snap: true }), [moveTo]);
    const getRect = useCallback(() => interpolatorRef.current?.instance.getCurrent() ?? null, []);

    return useMemo(() => ({ ref, moveTo, snap, getRect }), [ref, moveTo, snap, getRect]);
}
