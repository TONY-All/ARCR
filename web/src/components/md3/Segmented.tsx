"use client";
import React, { useLayoutEffect, useRef, useState } from "react";
import { cn, withOverrides } from "./cn";
import { Icon } from "./Icon";
import { mdCheck } from "./icons";
import { isKeyboardEventComposing } from "@/lib/shortcuts";

/* ==========================================================================
   SegmentedButton / ConnectedButtonGroup (DESIGN.md 8.6): 2–5 options, single
   or multi select. Both draw the same ARC control: a 1px c-line pill split by
   1px lines; the selected segments fill with SecondaryLight, blue-black text
   and a check. No glow (segments sit 0px apart, the ring would cover the
   neighbours) and no press morph. Arrow keys move between options.
   ========================================================================== */

/**
 * Both groups fill their row unless the caller sizes them. A sized group is
 * laid out as equal `1fr` grid columns: that sizes every segment to the
 * widest label, checkmark included. Shrink-to-fit flex would split the summed
 * label widths evenly and truncate the selected segment.
 */
function segmentLayout(className: string | undefined, fill: string) {
    return /(^|\s)w-(?!full(\s|$))/.test(className ?? "") ? "inline-grid grid-flow-col auto-cols-fr" : fill;
}

export interface SegmentOption<T extends string = string> {
    value: T;
    label: React.ReactNode;
    icon?: string;
    disabled?: boolean;
}

interface SegmentedBaseProps<T extends string> {
    options: ReadonlyArray<SegmentOption<T>>;
    className?: string;
    /** Show a check on selected segments in place of their icon (default true). */
    showCheckmark?: boolean;
    density?: 0 | -1 | -2;
    /** Icon-only segments (e.g. a grid/list view switch): string labels become the accessible name and tooltip. */
    iconOnly?: boolean;
    "aria-label"?: string;
}

type SingleProps<T extends string> = SegmentedBaseProps<T> & {
    multiple?: false;
    value: T;
    onValueChange: (value: T) => void;
};

type MultiProps<T extends string> = SegmentedBaseProps<T> & {
    multiple: true;
    value: ReadonlyArray<T>;
    onValueChange: (value: T[]) => void;
};

export type SegmentedButtonProps<T extends string> = SingleProps<T> | MultiProps<T>;

// Set on the group, outline included, so a segmented button lines up with a
// button or field of the same height: 0 → 44 (standard), -1 → 38, -2 → 32
// (compact). Segments stretch to fill it, and grow with it when a parent
// stretches the group (e.g. `items-stretch` beside a taller field).
const SEGMENT_DENSITY = {
    0: "[--seg-h:var(--ar-h-button)]",
    [-1]: "[--seg-h:calc(48px*var(--ar-scale))]",
    [-2]: "[--seg-h:var(--ar-h-compact)]",
} as const;

function moveOptionFocus(e: React.KeyboardEvent<HTMLDivElement>, nodes: HTMLButtonElement[], vertical = false) {
    if (e.defaultPrevented || isKeyboardEventComposing(e.nativeEvent)) return null;
    const keys = vertical ? ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"] : ["ArrowLeft", "ArrowRight", "Home", "End"];
    if (!keys.includes(e.key) || !nodes.length) return null;
    const current = (e.target as HTMLElement).closest<HTMLButtonElement>("button");
    const index = current ? nodes.indexOf(current) : -1;
    const rtl = window.getComputedStyle(e.currentTarget).direction === "rtl";
    const forward = e.key === "ArrowDown" || (e.key === "ArrowRight" ? !rtl : e.key === "ArrowLeft" && rtl);
    const next = e.key === "Home" ? 0 : e.key === "End" ? nodes.length - 1
        : index < 0 ? (forward ? 0 : nodes.length - 1) : (index + (forward ? 1 : -1) + nodes.length) % nodes.length;
    e.preventDefault();
    nodes[next].focus();
    return next;
}

function onSegmentKeyDown<T extends string>(e: React.KeyboardEvent<HTMLDivElement>, props: SegmentedButtonProps<T>) {
    if (props.multiple) return;
    const nodes = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]:not([disabled])'));
    const next = moveOptionFocus(e, nodes, true);
    const option = next === null ? undefined : props.options.filter((opt) => !opt.disabled)[next];
    if (option) props.onValueChange(option.value);
}

/** The shared segment row; `fill` is the layout of an unsized group. */
function renderSegments<T extends string>(props: SegmentedButtonProps<T>, fill: string) {
    const { options, className, showCheckmark = true, density = 0, iconOnly = false } = props;
    const isSelected = (v: T) => (props.multiple ? props.value.includes(v) : props.value === v);
    const tabStopValue = options.find((opt) => !opt.disabled && isSelected(opt.value))?.value ?? options.find((opt) => !opt.disabled)?.value;
    const toggle = (v: T) => {
        if (props.multiple) {
            const next = props.value.includes(v) ? props.value.filter((x) => x !== v) : [...props.value, v];
            props.onValueChange(next);
        } else {
            props.onValueChange(v);
        }
    };
    const iconSize = density === -2 ? 16 : 20;
    return (
        <div
            role={props.multiple ? "group" : "radiogroup"}
            aria-label={props["aria-label"]}
            onKeyDown={(e) => onSegmentKeyDown(e, props)}
            className={withOverrides(
                segmentLayout(className, fill),
                SEGMENT_DENSITY[density],
                "min-h-[var(--seg-h)] rounded-ar-pill border border-ar-line divide-x divide-ar-line",
                className,
            )}
        >
            {options.map((opt, i) => {
                const selected = isSelected(opt.value);
                const first = i === 0;
                const last = i === options.length - 1;
                const name = iconOnly && typeof opt.label === "string" ? opt.label : undefined;
                return (
                    <button
                        key={opt.value}
                        type="button"
                        role={props.multiple ? undefined : "radio"}
                        aria-checked={props.multiple ? undefined : selected}
                        aria-pressed={props.multiple ? selected : undefined}
                        aria-label={name}
                        title={name}
                        disabled={opt.disabled}
                        tabIndex={opt.disabled ? -1 : props.multiple || opt.value === tabStopValue ? 0 : -1}
                        onClick={() => toggle(opt.value)}
                        className={cn(
                            "relative flex min-w-0 cursor-pointer select-none items-center justify-center gap-1.5",
                            "font-ui font-bold uppercase leading-none [-webkit-tap-highlight-color:transparent]",
                            density === -2 ? "text-[length:var(--ar-text-caption)]" : "text-[length:var(--ar-text-button)]",
                            "transition-colors duration-ar-micro ease-ar-standard",
                            iconOnly ? "w-[var(--seg-h)] flex-none" : "flex-1 px-3",
                            // the outer segments follow the pill; inner corners meet the dividers
                            first && last ? "rounded-ar-pill" : first ? "rounded-s-ar-pill" : last ? "rounded-e-ar-pill" : null,
                            // focus ring inside the segment: the neighbours sit flush against it
                            "focus-visible:outline-2 focus-visible:-outline-offset-4",
                            selected
                                ? "bg-ar-secondary-light text-ar-secondary focus-visible:outline-ar-secondary"
                                : "text-ar-fg-muted hover:text-ar-fg focus-visible:outline-ar-fg",
                            opt.disabled && "pointer-events-none text-ar-fg/40",
                        )}
                    >
                        {iconOnly ? (
                            opt.icon && <Icon path={opt.icon} size={iconSize} />
                        ) : (
                            <>
                                {selected && showCheckmark ? (
                                    <Icon path={mdCheck} size={iconSize} />
                                ) : opt.icon ? (
                                    <Icon path={opt.icon} size={iconSize} />
                                ) : null}
                                <span className="truncate">{opt.label}</span>
                            </>
                        )}
                    </button>
                );
            })}
        </div>
    );
}

export function SegmentedButton<T extends string>(props: SegmentedButtonProps<T>) {
    return renderSegments(props, "inline-flex w-full");
}

/* ── Connected button group: the same control, a block-level row ───────── */

export function ConnectedButtonGroup<T extends string>(props: SegmentedButtonProps<T>) {
    return renderSegments(props, "flex w-full");
}

/* ==========================================================================
   Tabs (DESIGN.md 8.6): 32px tall, Urbanist 700 uppercase. Unselected tabs are
   muted and brighten on hover; the selected one is fg with a 2px fg pill frame
   that slides between tabs (250ms smoothstep). No glow, no underline. The
   primary / secondary variants look the same in ARC; both stay for callers.
   ========================================================================== */

export interface TabItem<T extends string = string> {
    value: T;
    label: React.ReactNode;
    icon?: string;
    badge?: React.ReactNode;
    disabled?: boolean;
}

export interface TabsProps<T extends string> {
    items: ReadonlyArray<TabItem<T>>;
    value: T;
    onValueChange: (value: T) => void;
    variant?: "primary" | "secondary";
    /** Scrollable (left aligned) instead of fixed equal widths. */
    scrollable?: boolean;
    className?: string;
    "aria-label"?: string;
}

export function Tabs<T extends string>({
    items,
    value,
    onValueChange,
    variant = "primary",
    scrollable,
    className,
    "aria-label": ariaLabel,
}: TabsProps<T>) {
    const listRef = useRef<HTMLDivElement>(null);
    const [frame, setFrame] = useState<{ left: number; top: number; width: number; height: number } | null>(null);

    useLayoutEffect(() => {
        const list = listRef.current;
        if (!list) return;
        const update = () => {
            const active = list.querySelector<HTMLElement>('[aria-selected="true"]');
            if (!active) return setFrame(null);
            // the frame hugs the label pill, not the (possibly stretched) tab
            const content = active.querySelector<HTMLElement>("[data-tab-content]") ?? active;
            const listRect = list.getBoundingClientRect();
            const r = content.getBoundingClientRect();
            setFrame({
                left: r.left - listRect.left + list.scrollLeft,
                top: r.top - listRect.top + list.scrollTop,
                width: r.width,
                height: r.height,
            });
        };
        update();
        const ro = new ResizeObserver(update);
        ro.observe(list);
        return () => ro.disconnect();
    }, [value, items, variant]);

    const tabStopValue = items.find((item) => !item.disabled && item.value === value)?.value ?? items.find((item) => !item.disabled)?.value;
    const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
        const nodes = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]:not([disabled])'));
        const index = moveOptionFocus(e, nodes);
        const next = index === null ? undefined : items.filter((item) => !item.disabled)[index];
        if (next) onValueChange(next.value);
    };

    return (
        <div className={withOverrides("relative", className)}>
            <div
                ref={listRef}
                role="tablist"
                aria-label={ariaLabel}
                onKeyDown={onKeyDown}
                // 4px of room around the labels for the focus ring, which a
                // scrolling row would otherwise cut off
                className={cn("relative flex py-1", scrollable ? "scrollbar-hide overflow-x-auto px-1" : "")}
            >
                {items.map((item) => {
                    const selected = item.value === value;
                    return (
                        <button
                            key={item.value}
                            type="button"
                            role="tab"
                            data-tab-value={item.value}
                            aria-selected={selected}
                            tabIndex={!item.disabled && item.value === tabStopValue ? 0 : -1}
                            disabled={item.disabled}
                            onClick={() => onValueChange(item.value)}
                            className={cn(
                                "group/tab relative flex shrink-0 cursor-pointer select-none items-center justify-center",
                                "[-webkit-tap-highlight-color:transparent] focus-visible:outline-none",
                                "transition-colors duration-ar-micro ease-ar-standard",
                                scrollable ? "" : "min-w-0 flex-1",
                                selected ? "text-ar-fg" : "text-ar-fg-muted hover:text-ar-fg",
                                // locked: muted at 40%
                                item.disabled && "pointer-events-none text-ar-fg-muted/40",
                            )}
                        >
                            <span
                                data-tab-content
                                className={cn(
                                    "flex h-[var(--ar-h-compact)] min-w-0 items-center gap-2 rounded-ar-pill px-[calc(18px*var(--ar-scale))] type-ar-subheader",
                                    "group-focus-visible/tab:outline-2 group-focus-visible/tab:outline-offset-2 group-focus-visible/tab:outline-ar-fg",
                                )}
                            >
                                {item.icon && (
                                    <span className="relative flex">
                                        <Icon path={item.icon} size={20} />
                                        {item.badge}
                                    </span>
                                )}
                                <span className="whitespace-nowrap">{item.label}</span>
                                {!item.icon && item.badge}
                            </span>
                        </button>
                    );
                })}
                {frame && (
                    <span
                        aria-hidden
                        className={cn(
                            "pointer-events-none absolute rounded-ar-pill shadow-[inset_0_0_0_2px_var(--ar-c-fg)]",
                            "transition-[left,top,width,height] duration-ar-fast ease-ar-standard motion-reduce:transition-none",
                        )}
                        style={{ left: frame.left, top: frame.top, width: frame.width, height: frame.height }}
                    />
                )}
            </div>
        </div>
    );
}
