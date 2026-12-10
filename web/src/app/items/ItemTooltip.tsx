"use client";

import React, { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon, cn } from "@/components/md3";
import { mdToll, mdWeight } from "@/components/md3/icons";
import { useI18n } from "@/contexts/I18nContext";
import { getInputModality } from "@/lib/inputModality";
import type { LoadoutSlotKind, SampleCatalogEntry } from "@/lib/sample-catalog";
import { getTopModal } from "@/lib/uiEvents";
import { CATEGORY_ICONS, formatNumber, formatWeight } from "./item-visuals";

/* ==========================================================================
   Item tooltip (design system README 10.6 "item", gaps TT-1 / TT-3)
   - ItemTooltipCard: the 380-wide cream card, sections in the README order
     using only fields the catalog already has: category / rarity chips →
     name → notes → uses (tags) → stat rows → value strip.
   - ItemTooltipLayer: one per page. Any element carrying
     data-item-tooltip="<id>" (or a control containing one) becomes a
     trigger, through document-level delegation:
       fine pointer hover for 300ms, or keyboard focus (focus-visible or the
       list shortcuts' data-shortcut-focused) at once; touch never.
     The card is portalled to <body>, placed beside the control (right, then
     left, below, above) and clamped to the viewport. It sits beside the
     control, never over it, so it does not block its click. A pointer card
     is hoverable (WCAG 1.4.13): leaving the control waits 100ms, and moving
     onto the card keeps it open until the pointer leaves the card; a focus
     card takes no pointer events. role="tooltip" + aria-describedby on the
     control while shown. Pointer down, scroll (pointer mode), resize, a
     modal opening over the control or Esc hide it. Esc is consumed only when
     the card belongs to the focused control (so it does not also clear the
     list focus or close a dialog); a pointer card beside an unrelated
     focused field hides and lets the field have its Esc.
     It is not an overlay: no useOverlay entry, no history.
   ========================================================================== */

/** Marks a tooltip trigger; the value is the catalog id. */
export const ITEM_TOOLTIP_ATTR = "data-item-tooltip";

/** Spread on an item control (or on a span inside one) to give it the item tooltip. */
export function itemTooltipProps(id: number): { "data-item-tooltip": string } {
    return { "data-item-tooltip": String(id) };
}

const SHOW_DELAY_MS = 300;
/** Leaving the control waits this long, so the pointer can move onto the card (like the simple tooltip). */
const LEAVE_GRACE_MS = 100;
/** Moving from one item straight onto the next within this window skips the delay. */
const SWITCH_GRACE_MS = 150;
const GAP = 8;
const VIEWPORT_MARGIN = 8;
/** Between Dialog / Sheet (200) and Snackbar (260) / Menu (300), like the simple tooltip. */
const Z_INDEX = 250;
const FINE_HOVER_QUERY = "(hover: hover) and (pointer: fine)";
const CONTROL_SELECTOR = "button, a[href], [role='button'], [data-shortcut-item]";

/** Loadout slot kinds → the slot label keys (two gadget slots share one kind). */
const SLOT_LABEL_KEYS: Record<LoadoutSlotKind, string> = {
    primary: "loadout.slots.primary",
    secondary: "loadout.slots.secondary",
    shield: "loadout.slots.shield",
    gadget: "items.categories.gadget",
    consumable: "loadout.slots.consumable",
};

export interface ItemTooltipCardProps {
    entry: SampleCatalogEntry;
    /**
     * Inside another card (the detail dialog): no tooltip chrome, no title
     * (the dialog has it), the value strip keeps its own corners.
     */
    embedded?: boolean;
    id?: string;
    className?: string;
    style?: React.CSSProperties;
}

/** The item tooltip card (README 10.6 order). Purely presentational. */
export function ItemTooltipCard({ entry, embedded = false, id, className, style }: ItemTooltipCardProps) {
    const { locale, t } = useI18n();
    const rarity = `ar-rarity-${entry.tier}`;
    const categoryLabel = t(`items.categories.${entry.category}`);

    return (
        <div
            id={id}
            className={cn(
                // Embedded, --ar-tt-px is 0, so .ar-tt-stats' bleed (--ar-tt-bleed) is 0 too.
                embedded ? "ar-tooltip--item w-auto" : "ar-tooltip ar-tooltip--item",
                className,
            )}
            style={
                embedded
                    ? ({ "--ar-tt-px": "0px", "--ar-tt-py": "0px", ...style } as React.CSSProperties)
                    : style
            }
        >
            {/* 1 · category / rarity chips: icon segment + category + rarity, all in the rarity color. */}
            <div className="ar-tooltip__tags">
                <span className={cn("ar-tt-chip ar-tt-chip--icon", rarity)} aria-hidden="true">
                    <Icon path={CATEGORY_ICONS[entry.category]} size={20} />
                </span>
                <span className={cn("ar-tt-chip", rarity)}>{categoryLabel}</span>
                <span className={cn("ar-tt-chip", rarity)}>{t(`items.tiers.t${entry.tier}`)}</span>
            </div>

            {/* 2 · name */}
            {!embedded && <p className="ar-tooltip__title">{entry.names[locale]}</p>}

            {/* 3 · description */}
            <p className="ar-tooltip__body">{entry.schemaNotes[locale]}</p>

            {/* 4 · uses: the catalog tags stand in for "used to craft …" */}
            {entry.tags.length > 0 && (
                <p className="ar-tooltip__meta">
                    {t("items.tooltip.uses")}: {entry.tags.map((tag) => `#${tag}`).join(" · ")}
                </p>
            )}

            {/* 5 · stat rows */}
            <div className="ar-tt-stats">
                <div className="ar-tt-stat">
                    <span>{t("items.tooltip.id")}</span>
                    <span>
                        #{entry.id} · {entry.code}
                    </span>
                </div>
                {entry.slot && (
                    <div className="ar-tt-stat">
                        <span>{t("items.tooltip.slot")}</span>
                        <span className="font-body">{t(SLOT_LABEL_KEYS[entry.slot])}</span>
                    </div>
                )}
                <div className="ar-tt-stat">
                    <span>{t("items.tooltip.craftable")}</span>
                    <span className="font-body">{entry.craftable ? t("items.fields.yes") : t("items.fields.no")}</span>
                </div>
            </div>

            {/* 9 · value strip: quantity / weight / value in equal thirds. */}
            <div className={cn("ar-statbar", embedded && "rounded-ar-md")}>
                <span>
                    <span className="sr-only">{t("items.tooltip.stack")}: </span>
                    {`×${entry.stackSize}`}
                </span>
                <span>
                    <Icon path={mdWeight} size={24} />
                    <span className="sr-only">{t("items.tooltip.weight")}: </span>
                    {formatWeight(entry.weightKg)}
                </span>
                <span>
                    <Icon path={mdToll} size={24} />
                    <span className="sr-only">{t("items.tooltip.value")}: </span>
                    {formatNumber(entry.salvageValue)}
                </span>
            </div>
        </div>
    );
}

/* ── Layer ─────────────────────────────────────────────────────────────── */

type TooltipMode = "pointer" | "focus";

interface TooltipState {
    entry: SampleCatalogEntry;
    anchor: HTMLElement;
    mode: TooltipMode;
}

/** The control a trigger belongs to (the trigger may be a span inside it). */
function controlOf(host: Element): HTMLElement | null {
    const control = host.closest<HTMLElement>(CONTROL_SELECTOR);
    return control ?? (host instanceof HTMLElement ? host : null);
}

/** The trigger for an event target: itself / an ancestor, or a marked descendant of a focused control. */
function triggerFrom(target: EventTarget | null, includeDescendant: boolean): Element | null {
    if (!(target instanceof Element)) return null;
    const own = target.closest(`[${ITEM_TOOLTIP_ATTR}]`);
    if (own) return own;
    return includeDescendant ? target.querySelector(`[${ITEM_TOOLTIP_ATTR}]`) : null;
}

/** A modal layer is open and does not contain the element (it is behind the scrim). */
function isCoveredByModal(el: HTMLElement): boolean {
    const top = getTopModal();
    return Boolean(top && !top.contains(el));
}

function isKeyboardFocus(el: Element): boolean {
    if (el instanceof HTMLElement && el.dataset.shortcutFocused === "true") return true;
    try {
        return el.matches(":focus-visible");
    } catch {
        return false;
    }
}

function canHover(): boolean {
    try {
        return window.matchMedia(FINE_HOVER_QUERY).matches;
    } catch {
        return false;
    }
}

function clamp(value: number, min: number, max: number): number {
    return Math.min(Math.max(value, min), Math.max(min, max));
}

/** Right of the control, then left, below, above; clamped to the viewport. */
function placeCard(card: HTMLElement, anchor: HTMLElement) {
    const a = anchor.getBoundingClientRect();
    const b = card.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    const maxX = vw - b.width - VIEWPORT_MARGIN;
    const maxY = vh - b.height - VIEWPORT_MARGIN;

    let x: number;
    let y: number;
    if (a.right + GAP + b.width <= vw - VIEWPORT_MARGIN) {
        x = a.right + GAP;
        y = clamp(a.top, VIEWPORT_MARGIN, maxY);
    } else if (a.left - GAP - b.width >= VIEWPORT_MARGIN) {
        x = a.left - GAP - b.width;
        y = clamp(a.top, VIEWPORT_MARGIN, maxY);
    } else if (a.bottom + GAP + b.height <= vh - VIEWPORT_MARGIN) {
        x = clamp(a.left, VIEWPORT_MARGIN, maxX);
        y = a.bottom + GAP;
    } else if (a.top - GAP - b.height >= VIEWPORT_MARGIN) {
        x = clamp(a.left, VIEWPORT_MARGIN, maxX);
        y = a.top - GAP - b.height;
    } else {
        // Nowhere free: beside the control on the roomier side, clamped.
        const roomRight = vw - a.right;
        x = clamp(roomRight >= a.left ? a.right + GAP : a.left - GAP - b.width, VIEWPORT_MARGIN, maxX);
        y = clamp(a.top, VIEWPORT_MARGIN, maxY);
    }
    card.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    card.style.visibility = "visible";
}

// Hidden until measured; the layout effect places it and reveals it.
const LAYER_STYLE: React.CSSProperties = {
    position: "fixed",
    left: 0,
    top: 0,
    zIndex: Z_INDEX,
    visibility: "hidden",
    pointerEvents: "none",
};
const HOVERABLE_LAYER_STYLE: React.CSSProperties = { ...LAYER_STYLE, pointerEvents: "auto" };

export interface ItemTooltipLayerProps {
    /** Entries the triggers' ids resolve against. */
    items: readonly SampleCatalogEntry[];
    /** Keep it shut (e.g. while the page's own detail dialog is open). */
    disabled?: boolean;
}

/**
 * Mount once per page. Triggers opt in with itemTooltipProps(entry.id); see
 * the header comment for the behaviour.
 */
export function ItemTooltipLayer({ items, disabled = false }: ItemTooltipLayerProps) {
    const tooltipId = useId();
    const [state, setState] = useState<TooltipState | null>(null);
    const stateRef = useRef<TooltipState | null>(null);
    const showTimer = useRef(0);
    const hideTimer = useRef(0);
    const lastHiddenAt = useRef(-Infinity);
    /** Control the user dismissed with Esc: stays shut until the pointer or focus leaves it. */
    const dismissedRef = useRef<HTMLElement | null>(null);
    const disabledRef = useRef(disabled);

    const byId = useMemo(() => new Map(items.map((item) => [String(item.id), item])), [items]);
    const byIdRef = useRef(byId);
    // Layout phase: a dialog closing restores focus in its passive cleanup, which
    // must already see the layer enabled again.
    useLayoutEffect(() => {
        byIdRef.current = byId;
        disabledRef.current = disabled;
    });

    const commit = useCallback((next: TooltipState | null) => {
        const prev = stateRef.current;
        if (prev && !next) lastHiddenAt.current = performance.now();
        stateRef.current = next;
        setState(next);
    }, []);

    const hide = useCallback(() => {
        window.clearTimeout(showTimer.current);
        window.clearTimeout(hideTimer.current);
        if (stateRef.current) commit(null);
    }, [commit]);

    const show = useCallback(
        (anchor: HTMLElement, trigger: Element, mode: TooltipMode) => {
            window.clearTimeout(showTimer.current);
            if (disabledRef.current || !anchor.isConnected || isCoveredByModal(anchor)) return;
            const entry = byIdRef.current.get(trigger.getAttribute(ITEM_TOOLTIP_ATTR) ?? "");
            if (!entry) return;
            const current = stateRef.current;
            if (current && current.anchor === anchor && current.entry === entry && current.mode === mode) return;
            commit({ entry, anchor, mode });
        },
        [commit],
    );

    // Disabled: drop any card (on the next frame; it is not rendered meanwhile).
    useEffect(() => {
        if (!disabled) return;
        const frame = requestAnimationFrame(hide);
        return () => cancelAnimationFrame(frame);
    }, [disabled, hide]);
    const visible = disabled ? null : state;

    // Delegated triggers.
    useEffect(() => {
        const onPointerOver = (event: PointerEvent) => {
            if (event.pointerType === "touch" || !canHover()) return;
            const trigger = triggerFrom(event.target, false);
            const anchor = trigger ? controlOf(trigger) : null;
            if (!trigger || !anchor) return;
            if (event.relatedTarget instanceof Node && anchor.contains(event.relatedTarget)) return;
            if (dismissedRef.current === anchor) return;
            window.clearTimeout(hideTimer.current);
            // One cursor: while the keyboard drives a focus tooltip, hovering does not steal it.
            if (stateRef.current?.mode === "focus") return;
            window.clearTimeout(showTimer.current);
            const switching = stateRef.current !== null || performance.now() - lastHiddenAt.current < SWITCH_GRACE_MS;
            if (switching) {
                show(anchor, trigger, "pointer");
                return;
            }
            showTimer.current = window.setTimeout(() => show(anchor, trigger, "pointer"), SHOW_DELAY_MS);
        };

        const onPointerOut = (event: PointerEvent) => {
            if (event.pointerType === "touch") return;
            const trigger = triggerFrom(event.target, false);
            const anchor = trigger ? controlOf(trigger) : null;
            if (!anchor) return;
            if (event.relatedTarget instanceof Node && anchor.contains(event.relatedTarget)) return;
            if (dismissedRef.current === anchor) dismissedRef.current = null;
            const current = stateRef.current;
            if (current?.mode === "focus") return;
            window.clearTimeout(showTimer.current);
            if (current?.anchor !== anchor) return;
            // Straight onto the card: it stays (hoverable). Otherwise a short grace
            // first, so a pointer on its way to the card does not lose it.
            const card = document.getElementById(tooltipId);
            if (card && event.relatedTarget instanceof Node && card.contains(event.relatedTarget)) return;
            window.clearTimeout(hideTimer.current);
            hideTimer.current = window.setTimeout(() => {
                if (stateRef.current === current) commit(null);
            }, LEAVE_GRACE_MS);
        };

        const onPointerDown = () => {
            // A press (click, drag, touch) always clears it; the click itself goes through.
            hide();
        };

        const onFocusIn = (event: FocusEvent) => {
            const target = event.target;
            if (!(target instanceof HTMLElement)) return;
            if (getInputModality() === "touch") return;
            const trigger = triggerFrom(target, true);
            if (!trigger || !isKeyboardFocus(target)) {
                // Focus moved somewhere else: a focus tooltip follows it away.
                if (stateRef.current?.mode === "focus") hide();
                return;
            }
            const anchor = controlOf(trigger) ?? target;
            if (dismissedRef.current === anchor) return;
            show(anchor, trigger, "focus");
        };

        const onFocusOut = (event: FocusEvent) => {
            const current = stateRef.current;
            if (dismissedRef.current && event.target === dismissedRef.current) dismissedRef.current = null;
            if (!current || current.mode !== "focus") return;
            if (event.target !== current.anchor) return;
            // The next focusin (if any) shows the next item's card.
            if (event.relatedTarget instanceof Node && current.anchor.contains(event.relatedTarget)) return;
            hide();
        };

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key !== "Escape" || event.isComposing) return;
            const current = stateRef.current;
            if (!current || disabledRef.current) return;
            dismissedRef.current = current.anchor;
            hide();
            // The card belongs to the focused control: Esc dismisses the card only and is
            // consumed, so the list keeps its focus and an enclosing dialog stays open
            // until the next Esc. A pointer card beside some other focused control (a
            // search field, a picker) just goes away; that control still gets its Esc.
            const owned = current.mode === "focus" || current.anchor.contains(document.activeElement);
            if (!owned) return;
            event.preventDefault();
            event.stopPropagation();
        };

        document.addEventListener("pointerover", onPointerOver, true);
        document.addEventListener("pointerout", onPointerOut, true);
        document.addEventListener("pointerdown", onPointerDown, true);
        document.addEventListener("focusin", onFocusIn, true);
        document.addEventListener("focusout", onFocusOut, true);
        window.addEventListener("keydown", onKeyDown, true);
        return () => {
            window.clearTimeout(showTimer.current);
            window.clearTimeout(hideTimer.current);
            document.removeEventListener("pointerover", onPointerOver, true);
            document.removeEventListener("pointerout", onPointerOut, true);
            document.removeEventListener("pointerdown", onPointerDown, true);
            document.removeEventListener("focusin", onFocusIn, true);
            document.removeEventListener("focusout", onFocusOut, true);
            window.removeEventListener("keydown", onKeyDown, true);
        };
    }, [commit, hide, show, tooltipId]);

    // While shown: aria-describedby on the control; viewport and modal watchers.
    useEffect(() => {
        if (!visible) return;
        const { anchor, mode } = visible;
        const previous = anchor.getAttribute("aria-describedby");
        const ids = previous ? `${previous} ${tooltipId}` : tooltipId;
        anchor.setAttribute("aria-describedby", ids);

        let frame = 0;
        const reposition = () => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(() => {
                const card = document.getElementById(tooltipId);
                if (card && anchor.isConnected) placeCard(card, anchor);
            });
        };
        // Pointer cards close on scroll; a focus card follows its control, since
        // the list shortcuts scroll the focused item into view.
        const onScroll = () => (mode === "pointer" ? hide() : reposition());
        const onResize = () => hide();
        const observer = new MutationObserver(() => {
            if (!anchor.isConnected || isCoveredByModal(anchor)) hide();
        });
        window.addEventListener("scroll", onScroll, { capture: true, passive: true });
        window.addEventListener("resize", onResize);
        observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["aria-modal"] });

        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener("scroll", onScroll, { capture: true });
            window.removeEventListener("resize", onResize);
            observer.disconnect();
            if (previous === null) anchor.removeAttribute("aria-describedby");
            else anchor.setAttribute("aria-describedby", previous);
        };
    }, [visible, tooltipId, hide]);

    // Pointer card hover: entering keeps it open, leaving it (anywhere but back onto
    // its control) hides it.
    const onCardPointerEnter = useCallback(() => window.clearTimeout(hideTimer.current), []);
    const onCardPointerLeave = useCallback(
        (event: React.PointerEvent) => {
            const current = stateRef.current;
            if (!current || current.mode !== "pointer") return;
            if (event.relatedTarget instanceof Node && current.anchor.contains(event.relatedTarget)) return;
            hide();
        },
        [hide],
    );

    if (!visible) return null;
    const hoverable = visible.mode === "pointer";
    return createPortal(
        <PlacedCard
            key={`${visible.entry.id}`}
            entry={visible.entry}
            anchor={visible.anchor}
            id={tooltipId}
            hoverable={hoverable}
            onPointerEnter={hoverable ? onCardPointerEnter : undefined}
            onPointerLeave={hoverable ? onCardPointerLeave : undefined}
        />,
        document.body,
    );
}

interface PlacedCardProps {
    entry: SampleCatalogEntry;
    anchor: HTMLElement;
    id: string;
    /** Pointer cards take pointer events, so the pointer can rest on them. */
    hoverable: boolean;
    onPointerEnter?: () => void;
    onPointerLeave?: (event: React.PointerEvent) => void;
}

function PlacedCard({ entry, anchor, id, hoverable, onPointerEnter, onPointerLeave }: PlacedCardProps) {
    const ref = useRef<HTMLDivElement>(null);

    useLayoutEffect(() => {
        if (ref.current) placeCard(ref.current, anchor);
    }, [anchor, entry]);

    // role="tooltip" sits on the card itself (ItemTooltipCard keeps no role so the
    // dialog can embed it); the 0.3s fade comes from ar-fade-in (none under reduced motion).
    return (
        <div
            ref={ref}
            id={id}
            role="tooltip"
            style={hoverable ? HOVERABLE_LAYER_STYLE : LAYER_STYLE}
            className="ar-fade-in"
            onPointerEnter={onPointerEnter}
            onPointerLeave={onPointerLeave}
        >
            <ItemTooltipCard entry={entry} />
        </div>
    );
}
