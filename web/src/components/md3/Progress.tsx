"use client";
import React from "react";
import { cn, withOverrides } from "./cn";
import { useI18n } from "@/contexts/I18nContext";

/* ==========================================================================
   Progress and loading (DESIGN.md 8.9)
   - LinearProgress:   6 high, 3 corners; track c-track, fill fg. The
                       indeterminate bar is a 30% block sweeping back and forth.
   - CircularProgress: 4 stroke, positive fill on a mid-grey track.
   - LoadingIndicator: the three-arc spinner, fg at 40%, one turn per 2.094s (3 rad/s)
                       (it breathes instead of turning with reduced motion).
   ========================================================================== */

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
}

export function CircularProgress({ value, size = 48, strokeWidth = 4, className, "aria-label": label }: CircularProgressProps) {
    const { t } = useI18n();
    const determinate = typeof value === "number";
    const r = (size - strokeWidth) / 2;
    const c = 2 * Math.PI * r;
    const pct = determinate ? Math.max(0, Math.min(1, value)) : 0.25;
    return (
        <span
            role="progressbar"
            aria-label={label ?? t("common.md3.loading")}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={determinate ? Math.round(pct * 100) : undefined}
            className={withOverrides(
                "inline-flex",
                // Steady turn, no easing; with reduced motion the arc breathes in place.
                !determinate && "animate-[md3-loading-spin_1.4s_linear_infinite] motion-reduce:animate-[md3-loading-breathe_2.1s_linear_infinite]",
                className,
            )}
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
 */
export function LoadingIndicator({
    size = 48,
    contained,
    className,
    "aria-label": label,
}: {
    size?: number;
    /** Show on a dark disc (for use over images and other content). */
    contained?: boolean;
    className?: string;
    "aria-label"?: string;
}) {
    const { t } = useI18n();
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
