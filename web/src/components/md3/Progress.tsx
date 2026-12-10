"use client";
import React, { useEffect, useState } from "react";
import { cn, withOverrides } from "./cn";
import { useI18n } from "@/contexts/I18nContext";

/* ==========================================================================
   Progress and loading (DESIGN.md 8.9; design system README 10.9, 13)
   - LinearProgress:   6 high, 3 corners; track c-track, fill fg. For values
                       only: the indeterminate sweep is deprecated (ARC has
                       no such bar) and stands still under reduced motion.
   - CircularProgress: 4 stroke, positive fill on a mid-grey track, for values.
                       Without a value it renders the LoadingIndicator.
   - LoadingIndicator: the one wait indicator of the site: the three-arc
                       spinner, fg at 40%, one turn per 2.094s (3 rad/s)
                       (it breathes instead of turning with reduced motion,
                       DESIGN.md 7.2 (7)). It appears only after `delayMs`
                       (300 by default), so quick operations never flash it.
   ========================================================================== */

/** Default delay before a wait indicator shows (README 13: no flash for quick operations). */
export const LOADING_DELAY_MS = 300;

/**
 * True once `active` has stayed true for `delayMs`; false again as soon as it
 * turns false. A delay of 0 or less shows at once.
 */
export function useDelayedFlag(active: boolean, delayMs: number = LOADING_DELAY_MS): boolean {
    const [elapsed, setElapsed] = useState(false);
    useEffect(() => {
        if (!active || delayMs <= 0) return;
        const timer = window.setTimeout(() => setElapsed(true), delayMs);
        return () => {
            window.clearTimeout(timer);
            setElapsed(false);
        };
    }, [active, delayMs]);
    return active && (delayMs <= 0 || elapsed);
}

export interface ProgressProps {
    /** 0–1. Omit for indeterminate. */
    value?: number;
    className?: string;
    "aria-label"?: string;
}

export interface LinearProgressProps extends ProgressProps {
    /**
     * Kept for API compatibility: the ARC bar has no wave, so a determinate
     * bar always lies flat.
     */
    wavy?: boolean;
    /**
     * For a value that moves continuously (a countdown): how often it is
     * updated, in ms. The bar then glides linearly from one value to the next
     * instead of easing toward each, which reads as a stutter.
     */
    tickMs?: number;
    /** Kept for API compatibility: the ARC bar has no stop indicator. */
    stop?: boolean;
}

/** A bar that shows a value (0–1). */
export function LinearProgress(props: LinearProgressProps & { value: number }): React.JSX.Element;
/**
 * @deprecated The indeterminate bar (no `value`) is not part of the ARC
 * language: use `LoadingIndicator` (or `LoadingState`) to show a wait.
 */
export function LinearProgress(props: LinearProgressProps): React.JSX.Element;
export function LinearProgress({ value, tickMs, className, "aria-label": label }: LinearProgressProps) {
    const { t } = useI18n();
    const determinate = typeof value === "number";
    const pct = determinate ? Math.max(0, Math.min(1, value)) * 100 : 0;
    return (
        <div
            role="progressbar"
            aria-label={label ?? t("common.md3.loading")}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={determinate ? Math.round(pct) : undefined}
            className={withOverrides("relative h-1.5 w-full overflow-hidden rounded-[3px] bg-ar-track", className)}
        >
            {determinate ? (
                <span
                    className={cn(
                        "absolute inset-y-0 left-0 rounded-[3px] bg-ar-fg transition-[width]",
                        tickMs ? "ease-linear" : "duration-ar-standard ease-ar-standard",
                    )}
                    style={{ width: `${pct}%`, transitionDuration: tickMs ? `${tickMs}ms` : undefined }}
                />
            ) : (
                <span className="md3-linear-indeterminate absolute inset-y-0 rounded-[3px] bg-ar-fg" />
            )}
        </div>
    );
}

export interface CircularProgressProps extends ProgressProps {
    size?: number;
    strokeWidth?: number;
    /** Without a value only: ms before the LoadingIndicator shows (default 300). */
    delayMs?: number;
}

/**
 * Radial progress for a value (README 10.9, WBP_RadialProgressBar). Without a
 * value there is nothing to measure, so it renders the site's one wait
 * indicator, the LoadingIndicator, at the same size.
 */
export function CircularProgress({ value, size = 48, strokeWidth = 4, delayMs, className, "aria-label": label }: CircularProgressProps) {
    const { t } = useI18n();
    if (typeof value !== "number") {
        return <LoadingIndicator size={size} delayMs={delayMs} className={className} aria-label={label} />;
    }
    const r = (size - strokeWidth) / 2;
    const c = 2 * Math.PI * r;
    const pct = Math.max(0, Math.min(1, value));
    return (
        <span
            role="progressbar"
            aria-label={label ?? t("common.md3.loading")}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(pct * 100)}
            className={withOverrides("inline-flex", className)}
            style={{ width: size, height: size }}
        >
            <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
                <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={strokeWidth} className="stroke-ar-secondary-mid/60" />
                <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={r}
                    fill="none"
                    strokeWidth={strokeWidth}
                    strokeLinecap="round"
                    className="stroke-ar-positive transition-[stroke-dashoffset] duration-ar-standard ease-ar-standard"
                    strokeDasharray={c}
                    strokeDashoffset={c * (1 - pct)}
                />
            </svg>
        </span>
    );
}

/**
 * Loading indicator: the ARC spinner, a ring of three arcs drawn in CSS
 * (`.md3-loading-shape`) turning once every 2.094s (3 rad/s) at a steady speed.
 * Until `delayMs` has passed it is an empty box of the same size marked
 * aria-busy, so the layout does not move when the spinner appears.
 */
export function LoadingIndicator({
    size = 48,
    contained,
    delayMs = LOADING_DELAY_MS,
    className,
    "aria-label": label,
}: {
    size?: number;
    /** Show on a dark disc (for use over images and other content). */
    contained?: boolean;
    /** ms before the spinner shows (default 300); 0 shows it at once. */
    delayMs?: number;
    className?: string;
    "aria-label"?: string;
}) {
    const { t } = useI18n();
    const visible = useDelayedFlag(true, delayMs);
    if (!visible) {
        return (
            <span
                aria-busy="true"
                className={withOverrides("inline-flex", className)}
                style={{ width: size, height: size }}
            />
        );
    }
    return (
        <span
            role="progressbar"
            aria-label={label ?? t("common.md3.loading")}
            className={withOverrides("inline-flex items-center justify-center", contained && "rounded-full bg-ar-panel", className)}
            style={{ width: size, height: size }}
        >
            <span
                className="md3-loading-shape block bg-ar-spinner"
                style={{ width: size * (contained ? 0.62 : 0.84), height: size * (contained ? 0.62 : 0.84) }}
            />
        </span>
    );
}
