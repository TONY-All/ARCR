"use client";
import React, { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { useI18n } from "@/contexts/I18nContext";
import { useInterpRect } from "@/hooks/useInterpRect";
import { rectsEqual, type InterpRect } from "@/lib/interp";
import { clampIndex, isEditableEventTarget, isKeyboardEventComposing } from "@/lib/shortcuts";
import { getTopModal, hasOpenModal } from "@/lib/uiEvents";
import { playUiSound } from "@/lib/uiSound";
import { cn, withOverrides } from "./cn";
import { Icon } from "./Icon";
import { mdCheck, mdLock } from "./icons";
import { KeyHint } from "./KeyHint";
import { composeTooltipHandlers, useTooltip } from "./Misc";

/* ==========================================================================
   SegmentedButton / ConnectedButtonGroup (DESIGN.md 8.6): 2–5 options, single
   or multi select. Both draw the same ARC control: a 1px c-line pill split by
   1px lines; the selected segments fill with SecondaryLight, blue-black text
   and a check. No glow (segments sit 0px apart, the ring would cover the
   neighbours) and no press morph. Arrow keys move between options and stop
   at the first and last one (README 12); Home / End jump to the ends.
   ========================================================================== */

/** Pressed sound of tabs, segments and navigation items (README 14). */
const TAB_SOUND = "UI.Sound.Button.Tab";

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
    /**
     * "auto" (default): arrow keys move focus and select, like a radio group.
     * "manual": arrow keys only move focus; Enter / Space or a click commits.
     * Use manual when committing is expensive (e.g. it navigates).
     */
    activation?: "auto" | "manual";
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

/**
 * Arrow / Home / End focus movement among `nodes` (roving tabindex). Arrows
 * stop at the ends instead of wrapping (README 12); the key is still consumed
 * there so the page does not scroll. Returns the newly focused node, or null
 * when the key was not handled or focus did not move.
 */
function moveOptionFocus(e: React.KeyboardEvent<HTMLDivElement>, nodes: HTMLButtonElement[], vertical = false): HTMLButtonElement | null {
    if (e.defaultPrevented || isKeyboardEventComposing(e.nativeEvent)) return null;
    if (e.altKey || e.ctrlKey || e.metaKey) return null;
    const keys = vertical ? ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"] : ["ArrowLeft", "ArrowRight", "Home", "End"];
    if (!keys.includes(e.key) || !nodes.length) return null;
    const current = (e.target as HTMLElement).closest<HTMLButtonElement>("button");
    const index = current ? nodes.indexOf(current) : -1;
    const rtl = window.getComputedStyle(e.currentTarget).direction === "rtl";
    const forward = e.key === "ArrowDown" || (e.key === "ArrowRight" ? !rtl : e.key === "ArrowLeft" && rtl);
    const next = e.key === "Home" ? 0 : e.key === "End" ? nodes.length - 1
        : index < 0 ? (forward ? 0 : nodes.length - 1) : clampIndex(index + (forward ? 1 : -1), nodes.length);
    e.preventDefault();
    if (next === index) return null;
    nodes[next].focus();
    return nodes[next];
}

function onSegmentKeyDown<T extends string>(e: React.KeyboardEvent<HTMLDivElement>, props: SegmentedButtonProps<T>) {
    if (props.multiple) return;
    const nodes = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]:not([disabled])'));
    const target = moveOptionFocus(e, nodes, true);
    if (!target || props.activation === "manual") return;
    const option = props.options.find((opt) => !opt.disabled && opt.value === target.dataset.value);
    if (option && option.value !== props.value) {
        props.onValueChange(option.value);
        playUiSound(TAB_SOUND);
    }
}

/** One segment. Icon-only segments show their name in the ARC tooltip (no native title). */
function Segment({
    name,
    children,
    ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { name?: string; "data-value": string }) {
    const tip = useTooltip<HTMLButtonElement>({ content: name, disabled: rest.disabled });
    // The name is already the accessible label: no aria-describedby.
    const handlers = composeTooltipHandlers<HTMLButtonElement>(tip.triggerProps, {});
    return (
        <button type="button" aria-label={name} data-ar-sound={TAB_SOUND} {...rest} {...handlers}>
            {children}
            {tip.bubble}
        </button>
    );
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
        } else if (v !== props.value) {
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
                    <Segment
                        key={opt.value}
                        data-value={opt.value}
                        name={name}
                        role={props.multiple ? undefined : "radio"}
                        aria-checked={props.multiple ? undefined : selected}
                        aria-pressed={props.multiple ? selected : undefined}
                        disabled={opt.disabled}
                        tabIndex={opt.disabled ? -1 : props.multiple || opt.value === tabStopValue ? 0 : -1}
                        onClick={() => toggle(opt.value)}
                        className={cn(
                            "relative flex min-w-0 cursor-pointer select-none items-center justify-center gap-1.5",
                            "font-ui font-bold uppercase leading-none [-webkit-tap-highlight-color:transparent]",
                            density === -2 ? "text-[length:var(--ar-text-caption)]" : "text-[length:var(--ar-text-button)]",
                            "transition-colors duration-ar-micro ease-ar-standard",
                            // grow from the label width: short labels give room to long ones before anything truncates
                            iconOnly ? "w-[var(--seg-h)] flex-none" : "flex-auto px-3",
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
                    </Segment>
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
   Tabs (DESIGN.md 8.6, README 10.4): 32px tall, Urbanist 700 uppercase.
   Unselected tabs are muted and brighten on hover; the selected one is fg with
   a 2px fg pill frame that slides between tabs with the ARC interpolation
   (speed 24, ~0.15–0.2s; snaps on first paint, resize, density change and
   under reduced motion). No glow, no underline.
   - Arrow keys select and stop at the ends; Home / End jump.
   - `hotkeys`: Q / E select the previous / next tab from anywhere on the page
     (not while typing, composing or under a modal that does not contain the
     tabs), with Q / E keycaps on either side once the keyboard is in use.
     Only the most recently mounted Tabs with `hotkeys` answers.
   - Locked tabs: 40% muted with a 20px lock, focusable (aria-disabled) with a
     tooltip giving the reason; clicks, arrows and Q / E never select them.
   The primary / secondary variants look the same in ARC; both stay for callers.
   ========================================================================== */

export interface TabItem<T extends string = string> {
    value: T;
    label: React.ReactNode;
    icon?: string;
    badge?: React.ReactNode;
    disabled?: boolean;
    /** Shown but not selectable; still focusable so the reason can be read. */
    locked?: boolean;
    /** Tooltip / description of a locked tab (defaults to "Locked"). */
    lockedReason?: string;
}

export interface TabsProps<T extends string> {
    items: ReadonlyArray<TabItem<T>>;
    value: T;
    onValueChange: (value: T) => void;
    variant?: "primary" | "secondary";
    /** Scrollable (left aligned) instead of fixed equal widths. */
    scrollable?: boolean;
    /** Bind Q / E to the previous / next tab (one primary Tabs per page). */
    hotkeys?: boolean;
    className?: string;
    "aria-label"?: string;
}

/** Tabs with `hotkeys`, in mount order: only the last one answers Q / E. */
const hotkeyOwners: symbol[] = [];

function isSelectableTab(item: TabItem<string>): boolean {
    return !item.disabled && !item.locked;
}

/** The next selectable tab from `value` in `direction`, or null at the end (no wrap). */
function stepTab<T extends string>(items: ReadonlyArray<TabItem<T>>, value: T, direction: 1 | -1): TabItem<T> | null {
    const index = items.findIndex((item) => item.value === value);
    const start = index < 0 ? (direction > 0 ? 0 : items.length - 1) : index + direction;
    for (let i = start; i >= 0 && i < items.length; i += direction) {
        if (isSelectableTab(items[i])) return items[i];
    }
    return null;
}

function prefersReducedMotion(): boolean {
    return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
}

function findTab(list: HTMLElement, value: string): HTMLButtonElement | null {
    return Array.from(list.querySelectorAll<HTMLButtonElement>('[role="tab"]')).find((node) => node.dataset.tabValue === value) ?? null;
}

interface TabButtonProps<T extends string> {
    item: TabItem<T>;
    selected: boolean;
    tabStop: boolean;
    scrollable?: boolean;
    onSelect: (value: T) => void;
}

function TabButton<T extends string>({ item, selected, tabStop, scrollable, onSelect }: TabButtonProps<T>) {
    const { t } = useI18n();
    const locked = Boolean(item.locked);
    const reason = locked ? (item.lockedReason ?? t("common.state.locked")) : undefined;
    const tip = useTooltip<HTMLButtonElement>({ content: reason, disabled: !locked || item.disabled });
    const handlers = composeTooltipHandlers<HTMLButtonElement>(tip.triggerProps, {});
    return (
        <button
            type="button"
            role="tab"
            data-tab-value={item.value}
            aria-selected={selected}
            aria-disabled={locked || undefined}
            aria-describedby={tip.descriptionId}
            tabIndex={!item.disabled && tabStop ? 0 : -1}
            disabled={item.disabled}
            data-ar-sound={TAB_SOUND}
            onClick={() => {
                if (!locked && !selected) onSelect(item.value);
            }}
            {...handlers}
            className={cn(
                "group/tab relative flex shrink-0 select-none items-center justify-center",
                "[-webkit-tap-highlight-color:transparent] focus-visible:outline-none",
                "transition-colors duration-ar-micro ease-ar-standard",
                scrollable ? "" : "min-w-0 flex-1",
                locked
                    ? "cursor-not-allowed text-ar-fg-muted/40"
                    : selected
                      ? "cursor-pointer text-ar-fg"
                      : "cursor-pointer text-ar-fg-muted hover:text-ar-fg",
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
                {locked ? (
                    <Icon path={mdLock} size={20} />
                ) : (
                    item.icon && (
                        <span className="relative flex">
                            <Icon path={item.icon} size={20} />
                            {item.badge}
                        </span>
                    )
                )}
                <span className="whitespace-nowrap">{item.label}</span>
                {(locked || !item.icon) && item.badge}
            </span>
            {tip.description}
            {tip.bubble}
        </button>
    );
}

export function Tabs<T extends string>({
    items,
    value,
    onValueChange,
    variant = "primary",
    scrollable,
    hotkeys,
    className,
    "aria-label": ariaLabel,
}: TabsProps<T>) {
    const listRef = useRef<HTMLDivElement>(null);
    const frameNodeRef = useRef<HTMLSpanElement | null>(null);
    // The rect the frame was last sent to; null while there is no selected tab.
    const lastTargetRef = useRef<InterpRect | null>(null);
    const scrolledOnceRef = useRef(false);
    const frame = useInterpRect<HTMLSpanElement>();
    const { ref: frameRef, moveTo } = frame;
    const itemsKey = items.map((item) => item.value).join("\u0001");

    const setFrameNode = useCallback(
        (node: HTMLSpanElement | null) => {
            frameNodeRef.current = node;
            frameRef(node);
        },
        [frameRef],
    );

    /** Where the frame belongs: the selected tab's label pill, relative to the list. */
    const measure = useCallback((): InterpRect | null => {
        const list = listRef.current;
        if (!list) return null;
        const active = list.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
        if (!active) return null;
        // the frame hugs the label pill, not the (possibly stretched) tab
        const content = active.querySelector<HTMLElement>("[data-tab-content]") ?? active;
        const listRect = list.getBoundingClientRect();
        const r = content.getBoundingClientRect();
        if (r.width === 0 && r.height === 0) return null;
        return {
            x: r.left - listRect.left + list.scrollLeft - list.clientLeft,
            y: r.top - listRect.top + list.scrollTop - list.clientTop,
            w: r.width,
            h: r.height,
        };
    }, []);

    /**
     * Send the frame to the selected tab. `snap` jumps (layout changes); a new
     * selection slides. Unchanged targets are ignored, so a resize callback
     * that changes nothing never cuts a slide short.
     */
    const syncFrame = useCallback(
        (snap: boolean) => {
            const target = measure();
            const node = frameNodeRef.current;
            if (!target) {
                lastTargetRef.current = null;
                if (node) node.style.opacity = "0";
                return;
            }
            const wasHidden = lastTargetRef.current === null;
            if (rectsEqual(target, lastTargetRef.current)) return;
            lastTargetRef.current = target;
            if (node) node.style.opacity = "";
            moveTo(target, { snap: snap || wasHidden });
        },
        [measure, moveTo],
    );

    // New selection: slide (the first measure snaps).
    useLayoutEffect(() => {
        syncFrame(false);
    }, [value, itemsKey, variant, scrollable, syncFrame]);

    // Scrollable row: bring the selected tab into view horizontally only, so a
    // Q / E press never scrolls the page.
    useEffect(() => {
        const list = listRef.current;
        if (!scrollable || !list) return;
        const active = findTab(list, value);
        if (!active) return;
        const pad = 4;
        const left = active.offsetLeft - pad;
        const right = active.offsetLeft + active.offsetWidth + pad;
        const behavior: ScrollBehavior = !scrolledOnceRef.current || prefersReducedMotion() ? "auto" : "smooth";
        scrolledOnceRef.current = true;
        if (left < list.scrollLeft) list.scrollTo({ left, behavior });
        else if (right > list.scrollLeft + list.clientWidth) list.scrollTo({ left: right - list.clientWidth, behavior });
    }, [value, scrollable]);

    // Layout changes snap the frame: list resize, label resize (fonts, badges,
    // language), density change.
    useEffect(() => {
        const list = listRef.current;
        if (!list) return;
        let cancelled = false;
        const ro = new ResizeObserver(() => syncFrame(true));
        ro.observe(list);
        list.querySelectorAll("[data-tab-content]").forEach((node) => ro.observe(node));
        document.fonts?.ready.then(() => {
            if (!cancelled) syncFrame(true);
        });
        return () => {
            cancelled = true;
            ro.disconnect();
        };
    }, [itemsKey, syncFrame]);

    const select = useCallback(
        (next: TabItem<T>, focus: boolean) => {
            onValueChange(next.value);
            playUiSound(TAB_SOUND);
            if (focus && listRef.current) findTab(listRef.current, next.value)?.focus();
        },
        [onValueChange],
    );

    /** Q / E and the keycaps: step to the previous / next selectable tab. */
    const stepRef = useRef<(direction: 1 | -1) => void>(() => {});
    useEffect(() => {
        stepRef.current = (direction) => {
            const next = stepTab(items, value, direction);
            if (!next) return;
            const list = listRef.current;
            select(next, Boolean(list && list.contains(document.activeElement)));
        };
    });

    useEffect(() => {
        if (!hotkeys) return;
        const id = Symbol("tabs-hotkeys");
        hotkeyOwners.push(id);
        const onKeyDown = (e: KeyboardEvent) => {
            if (hotkeyOwners[hotkeyOwners.length - 1] !== id) return;
            if (e.defaultPrevented || e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
            if (isKeyboardEventComposing(e) || isEditableEventTarget(e.target)) return;
            const key = e.key.toLowerCase();
            if (key !== "q" && key !== "e") return;
            const list = listRef.current;
            if (!list || !list.isConnected) return;
            // Under a modal only the tabs inside the top-most layer respond.
            if (hasOpenModal() && !getTopModal()?.contains(list)) return;
            // Non-modal popups (menus, listboxes) keep their own keys.
            if (e.target instanceof Element && e.target.closest('[role="menu"], [role="listbox"]')) return;
            e.preventDefault();
            stepRef.current(key === "q" ? -1 : 1);
        };
        document.addEventListener("keydown", onKeyDown);
        return () => {
            document.removeEventListener("keydown", onKeyDown);
            const index = hotkeyOwners.indexOf(id);
            if (index >= 0) hotkeyOwners.splice(index, 1);
        };
    }, [hotkeys]);

    const tabStopValue =
        items.find((item) => !item.disabled && item.value === value)?.value ?? items.find((item) => !item.disabled)?.value;

    const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
        // Locked tabs take focus (to read the reason) but are never selected.
        const nodes = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]:not([disabled])'));
        const target = moveOptionFocus(e, nodes);
        if (!target) return;
        const next = items.find((item) => item.value === target.dataset.tabValue);
        if (next && isSelectableTab(next) && next.value !== value) {
            onValueChange(next.value);
            playUiSound(TAB_SOUND);
        }
    };

    const tablist = (
        <div
            ref={listRef}
            role="tablist"
            aria-label={ariaLabel}
            aria-keyshortcuts={hotkeys ? "Q E" : undefined}
            onKeyDown={onKeyDown}
            // 4px of room around the labels for the focus ring, which a
            // scrolling row would otherwise cut off
            className={cn("relative flex py-1", scrollable ? "scrollbar-hide overflow-x-auto px-1" : "", hotkeys && "min-w-0 flex-1")}
        >
            {items.map((item) => (
                <TabButton
                    key={item.value}
                    item={item}
                    selected={item.value === value}
                    tabStop={item.value === tabStopValue}
                    scrollable={scrollable}
                    onSelect={(next) => {
                        if (next !== value) {
                            onValueChange(next);
                        }
                    }}
                />
            ))}
            {/* The sliding frame: placed by useInterpRect (transform + size), decorative. */}
            <span
                ref={setFrameNode}
                aria-hidden
                className="pointer-events-none absolute left-0 top-0 rounded-ar-pill shadow-[inset_0_0_0_2px_var(--ar-c-fg)]"
            />
        </div>
    );

    if (!hotkeys) {
        return <div className={withOverrides("relative", className)}>{tablist}</div>;
    }

    const canPrev = stepTab(items, value, -1) !== null;
    const canNext = stepTab(items, value, 1) !== null;
    // Keycaps: decorative (aria-hidden; the tablist carries aria-keyshortcuts),
    // shown only once the keyboard is in use; a pointer press steps too.
    const keycap = (combo: "Q" | "E", direction: 1 | -1, enabled: boolean) => (
        <span
            aria-hidden="true"
            data-hint="keyboard"
            onPointerDown={(e) => {
                if (e.button !== 0) return;
                e.preventDefault();
                stepRef.current(direction);
            }}
            className={cn(
                "flex shrink-0 cursor-pointer select-none transition-opacity duration-ar-micro ease-ar-standard",
                !enabled && "cursor-default opacity-40",
            )}
        >
            <KeyHint combo={combo} />
        </span>
    );

    return (
        <div className={withOverrides("relative flex items-center gap-2", className)}>
            {keycap("Q", -1, canPrev)}
            {tablist}
            {keycap("E", 1, canNext)}
        </div>
    );
}
