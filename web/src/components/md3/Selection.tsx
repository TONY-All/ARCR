"use client";
import React, { useId, useRef, useState } from "react";
import { cn, withOverrides } from "./cn";
import { Icon } from "./Icon";
import { mdCheck, mdClose, mdRemove } from "./icons";

/* ==========================================================================
   Selection controls (DESIGN.md 8.5): Switch, Checkbox, Radio, Slider,
   RangeSlider. All are native inputs underneath (keyboard + form friendly).
   Sizes follow --ar-scale; focus is the 2px fg ring (DESIGN.md 6.5), the
   slider handle adds the glow.
   ========================================================================== */

/* ── Switch ───────────────────────────────────────────────────────────── */

export interface SwitchProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type" | "onChange"> {
    checked: boolean;
    onCheckedChange: (checked: boolean) => void;
    /** Show check / close icons inside the handle. */
    icons?: boolean;
    /** Visible label. When omitted pass aria-label. */
    label?: React.ReactNode;
    description?: React.ReactNode;
    /** Put the switch on the leading edge instead of trailing (default trailing, M3 list style). */
    leading?: boolean;
    /**
     * Draw the 2px focus ring around the track (default true). Hosts that ring
     * the whole row instead (OptionRow) turn it off so focus shows once.
     */
    focusRing?: boolean;
}

/* The game's 52×32 track with a 22 knob 5 from its ends, times the scale
   (42×26 at the default 0.8). */
const SWITCH_TRACK = "h-[calc(32px*var(--ar-scale))] w-[calc(52px*var(--ar-scale))]";
const SWITCH_KNOB = "left-[calc(5px*var(--ar-scale))] size-[calc(22px*var(--ar-scale))]";
const SWITCH_KNOB_ON = "translate-x-[calc(20px*var(--ar-scale))]";

export function Switch({ checked, onCheckedChange, icons = true, label, description, leading, focusRing = true, className, disabled, id, ...rest }: SwitchProps) {
    const autoId = useId();
    const inputId = id ?? `sw-${autoId}`;
    const control = (
        <span className={cn("relative inline-flex shrink-0 items-center", SWITCH_TRACK)}>
            <input
                id={inputId}
                type="checkbox"
                role="switch"
                checked={checked}
                disabled={disabled}
                onChange={(e) => onCheckedChange(e.target.checked)}
                // On touch screens the hit area grows to at least 40px tall (DESIGN.md 5.3).
                className="peer absolute inset-0 z-10 m-0 cursor-pointer appearance-none rounded-ar-pill opacity-0 disabled:cursor-not-allowed [@media(pointer:coarse)]:-inset-y-2"
                {...rest}
            />
            {/* Track: control color off, fg on; 100ms linear like the game. */}
            <span
                aria-hidden
                className={cn(
                    "absolute inset-0 rounded-ar-pill transition-colors duration-100 ease-linear",
                    checked ? "bg-ar-switch-on" : "bg-ar-control",
                    focusRing && "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ar-fg",
                    disabled && "opacity-40",
                )}
            />
            {/* Knob: blue-black on the lit track, cream on the dark one (inverted in light
                mode); the ✕ / ✓ is cut out of it in the track color. Both glyphs are
                stacked and cross-fade over 0.1s linear (README 10.8, .ar-switch-icons;
                instant under reduced motion). */}
            <span
                aria-hidden
                className={cn(
                    "pointer-events-none absolute top-1/2 flex -translate-y-1/2 items-center justify-center rounded-full",
                    "transition-[translate,background-color,color] duration-100 ease-linear",
                    SWITCH_KNOB,
                    checked ? cn("bg-ar-switch-knob text-ar-switch-on", SWITCH_KNOB_ON) : "bg-ar-fg text-ar-control",
                    disabled && "opacity-40",
                )}
            >
                {icons && (
                    <span className="ar-switch-icons" data-checked={checked ? "true" : "false"}>
                        <Icon path={mdClose} size={14} className="ar-switch-icon ar-switch-icon--off size-[calc(16px*var(--ar-scale))]" />
                        <Icon path={mdCheck} size={14} className="ar-switch-icon ar-switch-icon--on size-[calc(16px*var(--ar-scale))]" />
                    </span>
                )}
            </span>
        </span>
    );
    if (!label && !description) return <span className={withOverrides("inline-flex", className)}>{control}</span>;
    return (
        <label htmlFor={inputId} className={withOverrides("flex cursor-pointer items-center gap-4", disabled && "cursor-not-allowed opacity-40", className)}>
            {leading && control}
            <span className="min-w-0 flex-1">
                {label && <span className="block type-ar-body text-ar-fg">{label}</span>}
                {description && <span className="block type-ar-details text-ar-fg-muted">{description}</span>}
            </span>
            {!leading && control}
        </label>
    );
}

/* ── Checkbox ─────────────────────────────────────────────────────────── */

export interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type" | "onChange"> {
    checked: boolean;
    indeterminate?: boolean;
    onCheckedChange: (checked: boolean) => void;
    label?: React.ReactNode;
    error?: boolean;
}

export function Checkbox({ checked, indeterminate, onCheckedChange, label, error, className, disabled, id, ...rest }: CheckboxProps) {
    const autoId = useId();
    const inputId = id ?? `cb-${autoId}`;
    const on = checked || indeterminate;
    // 18 box, 4 corners, a 1.5px line; checked: fg fill with a page-colored check.
    const box = (
        <span className="group/cb relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ar-fg">
            <input
                id={inputId}
                type="checkbox"
                checked={checked}
                disabled={disabled}
                ref={(el) => {
                    if (el) el.indeterminate = Boolean(indeterminate);
                }}
                onChange={(e) => onCheckedChange(e.target.checked)}
                aria-invalid={error || undefined}
                className="peer absolute inset-0 z-10 m-0 cursor-pointer appearance-none rounded-full opacity-0 disabled:cursor-not-allowed"
                {...rest}
            />
            <span
                aria-hidden
                className={cn(
                    "flex size-[18px] items-center justify-center rounded-ar-sm transition-colors duration-ar-micro ease-ar-standard",
                    "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ar-fg",
                    on
                        ? error
                            ? "bg-ar-negative text-ar-primary"
                            : "bg-ar-fg text-ar-bg"
                        : cn(
                              "border-[1.5px]",
                              error ? "border-ar-negative" : "border-ar-line peer-hover:border-ar-fg-muted",
                          ),
                    disabled && "opacity-40",
                )}
            >
                {indeterminate ? <Icon path={mdRemove} size={16} /> : checked ? <Icon path={mdCheck} size={16} /> : null}
            </span>
        </span>
    );
    if (!label) return <span className={withOverrides("inline-flex", className)}>{box}</span>;
    return (
        <label htmlFor={inputId} className={withOverrides("inline-flex cursor-pointer items-center gap-1 pr-2 type-ar-details text-ar-fg", disabled && "cursor-not-allowed opacity-40", className)}>
            {box}
            {label}
        </label>
    );
}

/* ── Radio ────────────────────────────────────────────────────────────── */

export interface RadioProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type" | "onChange"> {
    checked: boolean;
    onSelect: () => void;
    label?: React.ReactNode;
}

export function Radio({ checked, onSelect, label, className, disabled, id, ...rest }: RadioProps) {
    const autoId = useId();
    const inputId = id ?? `rb-${autoId}`;
    // 18 circle with a 1.5px line; selected: fg ring around an 8 dot.
    const dot = (
        <span className="relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ar-fg">
            <input
                id={inputId}
                type="radio"
                checked={checked}
                disabled={disabled}
                onChange={() => onSelect()}
                className="peer absolute inset-0 z-10 m-0 cursor-pointer appearance-none rounded-full opacity-0 disabled:cursor-not-allowed"
                {...rest}
            />
            <span
                aria-hidden
                className={cn(
                    "flex size-[18px] items-center justify-center rounded-full border-[1.5px] transition-colors duration-ar-micro ease-ar-standard",
                    "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ar-fg",
                    checked ? "border-ar-fg" : "border-ar-line peer-hover:border-ar-fg-muted",
                    disabled && "opacity-40",
                )}
            >
                <span
                    className={cn(
                        "size-2 rounded-full bg-ar-fg transition-opacity duration-ar-micro ease-ar-standard",
                        checked ? "opacity-100" : "opacity-0",
                    )}
                />
            </span>
        </span>
    );
    if (!label) return <span className={withOverrides("inline-flex", className)}>{dot}</span>;
    return (
        <label htmlFor={inputId} className={withOverrides("inline-flex cursor-pointer items-center gap-1 pr-2 type-ar-details text-ar-fg", disabled && "cursor-not-allowed opacity-40", className)}>
            {dot}
            {label}
        </label>
    );
}

/* ── Slider: 4px track, 16 round handle, 44px touch target ───────────── */

/** Where the track and handles sit: inset by the 16px handle's radius. */
const SLIDER_RAIL = "pointer-events-none absolute inset-x-2 inset-y-0 flex items-center";
const SLIDER_RAIL_INSET = 8;
/** Track c-track, selected part fg, both 4 high with 4 corners. */
const SLIDER_TRACK = "absolute inset-x-0 h-1 rounded-ar-sm bg-ar-track";
const SLIDER_ACTIVE = "absolute h-1 rounded-ar-sm bg-ar-fg";
/** The handle is a glow host; the ring shows with keyboard focus (DESIGN.md 8.5). */
const SLIDER_HANDLE = "ar-glow ar-glow-pill absolute size-4 -translate-x-1/2 rounded-full bg-ar-fg";
const SLIDER_HANDLE_FOCUS = "outline-2 outline-offset-0 outline-ar-fg";

export interface SliderProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type" | "onChange" | "value"> {
    value: number;
    onValueChange: (value: number) => void;
    min?: number;
    max?: number;
    step?: number;
    /** Show value label above the handle while dragging/focused. */
    showValue?: boolean;
    formatValue?: (value: number) => string;
}

export function Slider({ value, onValueChange, min = 0, max = 100, step = 1, showValue, formatValue, className, disabled, ...rest }: SliderProps) {
    const clampedValue = Math.max(min, Math.min(max, value));
    const pct = max <= min ? 0 : ((clampedValue - min) / (max - min)) * 100;
    return (
        <span className={withOverrides("group/slider relative flex h-11 w-full items-center", disabled && "opacity-40", className)}>
            {/* Inset by the handle's radius so the handle stays inside at either end. */}
            <span aria-hidden className={SLIDER_RAIL}>
                <span className={SLIDER_TRACK} />
                <span className={cn(SLIDER_ACTIVE, "left-0")} style={{ width: `${pct}%` }} />
                <span
                    className={cn(SLIDER_HANDLE, "group-has-[input:focus-visible]/slider:outline-2 group-has-[input:focus-visible]/slider:outline-offset-0 group-has-[input:focus-visible]/slider:outline-ar-fg")}
                    style={{ left: `${pct}%` }}
                >
                    <span className="ar-glow-fx group-has-[input:focus-visible]/slider:block" aria-hidden="true" />
                </span>
                {/* Value bubble in Mono: fades in while the handle is focused or dragged. */}
                {showValue && (
                    <span
                        className="absolute -top-8 -translate-x-1/2 rounded-ar-sm bg-ar-contrast px-2 py-1 font-mono text-[length:var(--ar-text-caption)] font-bold leading-none tabular-nums text-ar-contrast-fg opacity-0 transition-opacity duration-ar-micro ease-ar-standard group-focus-within/slider:opacity-100 group-active/slider:opacity-100"
                        style={{ left: `${pct}%` }}
                    >
                        {formatValue ? formatValue(clampedValue) : clampedValue}
                    </span>
                )}
            </span>
            <input
                type="range"
                min={min}
                max={max}
                step={step}
                value={value}
                disabled={disabled}
                aria-valuetext={formatValue?.(clampedValue)}
                onChange={(e) => onValueChange(Number(e.target.value))}
                className="relative z-10 m-0 h-full w-full cursor-pointer appearance-none bg-transparent opacity-0 focus-visible:opacity-0 disabled:cursor-not-allowed"
                {...rest}
            />
        </span>
    );
}

/** Two accessible handles sharing one range track. */
export interface RangeSliderProps {
    value: [number, number];
    onValueChange: (value: [number, number]) => void;
    min?: number;
    max?: number;
    step?: number;
    lowerLabel: string;
    upperLabel: string;
    disabled?: boolean;
    formatValue?: (value: number) => string;
    className?: string;
}

export function RangeSlider({ value, onValueChange, min = 0, max = 100, step = 1, lowerLabel, upperLabel, disabled, formatValue, className }: RangeSliderProps) {
    const lowerInput = useRef<HTMLInputElement>(null);
    const upperInput = useRef<HTMLInputElement>(null);
    const activeHandle = useRef<0 | 1>(0);
    const dragging = useRef(false);
    const [focused, setFocused] = useState<0 | 1 | null>(null);
    // Keyboard focus only: a handle focused by a pointer drag shows no ring.
    const [focusVisible, setFocusVisible] = useState(false);
    const upperBound = Math.max(min, max);
    const lower = Math.max(min, Math.min(upperBound, value[0]));
    const upper = Math.max(lower, Math.min(upperBound, value[1]));
    const range = upperBound - min;
    const lowerPct = range ? (lower - min) / range * 100 : 0;
    const upperPct = range ? (upper - min) / range * 100 : 0;
    const isDisabled = disabled || range === 0;
    const update = (index: 0 | 1, next: number) => {
        const bounded = Math.max(min, Math.min(upperBound, next));
        onValueChange(index === 0 ? [Math.min(bounded, upper), upper] : [lower, Math.max(bounded, lower)]);
    };
    const pointerValue = (event: React.PointerEvent<HTMLDivElement>) => {
        const rect = event.currentTarget.getBoundingClientRect();
        const fraction = Math.max(0, Math.min(1, (event.clientX - rect.left - SLIDER_RAIL_INSET) / Math.max(1, rect.width - SLIDER_RAIL_INSET * 2)));
        const increment = step > 0 ? step : 1;
        return Math.max(min, Math.min(upperBound, Number((min + Math.round(fraction * range / increment) * increment).toFixed(6))));
    };
    const endDrag = () => { dragging.current = false; };
    return (
        <div
            className={withOverrides("relative flex h-11 w-full touch-none items-center", isDisabled && "opacity-40", className)}
            data-range-slider="true"
            onPointerDown={(event) => {
                if (isDisabled || event.button !== 0) return;
                event.preventDefault();
                const next = pointerValue(event);
                const index: 0 | 1 = lower === upper
                    ? next < lower ? 0 : next > upper ? 1 : activeHandle.current
                    : Math.abs(next - lower) <= Math.abs(next - upper) ? 0 : 1;
                activeHandle.current = index;
                dragging.current = true;
                (index === 0 ? lowerInput : upperInput).current?.focus({ preventScroll: true });
                event.currentTarget.setPointerCapture(event.pointerId);
                update(index, next);
            }}
            onPointerMove={(event) => {
                if (dragging.current && !isDisabled) update(activeHandle.current, pointerValue(event));
            }}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onLostPointerCapture={endDrag}
        >
            <span aria-hidden className={SLIDER_RAIL}>
                <span className={SLIDER_TRACK} />
                <span className={SLIDER_ACTIVE} style={{ left: `${lowerPct}%`, width: `${upperPct - lowerPct}%` }} />
                {([0, 1] as const).map((index) => {
                    const ring = focused === index && focusVisible;
                    return (
                        <span
                            key={index}
                            data-glow={ring ? "on" : undefined}
                            className={cn(SLIDER_HANDLE, focused === index && "z-10", ring && SLIDER_HANDLE_FOCUS)}
                            style={{ left: `${index === 0 ? lowerPct : upperPct}%` }}
                        >
                            <span className="ar-glow-fx" aria-hidden="true" />
                        </span>
                    );
                })}
            </span>
            {([0, 1] as const).map((index) => (
                <input
                    key={index}
                    ref={index === 0 ? lowerInput : upperInput}
                    type="range"
                    aria-label={index === 0 ? lowerLabel : upperLabel}
                    aria-valuetext={formatValue?.(index === 0 ? lower : upper)}
                    min={index === 0 ? min : lower}
                    max={index === 0 ? upper : upperBound}
                    step={step}
                    value={index === 0 ? lower : upper}
                    disabled={isDisabled}
                    onChange={(event) => update(index, Number(event.target.value))}
                    onFocus={(event) => {
                        activeHandle.current = index;
                        setFocused(index);
                        setFocusVisible(event.currentTarget.matches(":focus-visible"));
                    }}
                    onBlur={() => { setFocused(null); setFocusVisible(false); }}
                    onKeyDown={() => setFocusVisible(true)}
                    className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
                />
            ))}
        </div>
    );
}
