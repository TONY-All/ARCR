"use client";

import React, { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon, cn } from "@/components/md3";
import { useI18n } from "@/contexts/I18nContext";
import { getInputModality } from "@/lib/inputModality";
import type { SampleCatalogEntry } from "@/lib/sample-catalog";
import { getTopModal } from "@/lib/uiEvents";
import { CATEGORY_ICONS, ItemTile, ROMAN } from "./item-visuals";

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
     control, never over it, so it does not block its click. Like the game's
     item tooltip it takes no pointer events and hides the moment the pointer
     leaves the control, so a card lying over neighbouring tiles never blocks
     them: hovering one of them switches the card to it at once. role="tooltip" + aria-describedby on the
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
/** Moving from one item straight onto the next within this window skips the delay. */
const SWITCH_GRACE_MS = 150;
const GAP = 8;
const VIEWPORT_MARGIN = 8;
/** Between Dialog / Sheet (200) and Snackbar (260) / Menu (300), like the simple tooltip. */
const Z_INDEX = 250;
const FINE_HOVER_QUERY = "(hover: hover) and (pointer: fine)";
const CONTROL_SELECTOR = "button, a[href], [role='button'], [data-shortcut-item]";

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

/* The game's item tooltip, WBP_ItemInfoContentPane (UItemInfoContentPaneWidget::SetViewData,
   0.2.137.147). Sections, in the game's order:
   1 category widget (ItemCategoryWidget::CreateViewDataFromItem): icon segment + the display tag's
     name + the quality name (ST_Rarity), on the quality colour; text and icon in Primary on
     RarityNone and Epic, else Secondary. No matching display tag → no category widget.
   2 name (H4) · 3 description
   4 info boxes (InfoEntryBox: Traits, DisplayType InfoBox)
   5 stat rows (StatsEntryBox: Traits, DisplayType Default: header / formatted value)
   6 effect rows (EffectsEntryBox: ItemEffectData, static title + value, or one line with a ▲/▼ icon)
   7 "Recycles into" tiles (RecycleSection, 40 × 40 each)
   8 amount / weight / value strip, icons T_UI_Icon_Overweight and T_UI_GrindCurrencyImproved;
     amount only when the max stack is over 1, value only when known, no strip for currency.
   Catalog entries are not stacks, so the strip shows one item: 1/max, its weight, its sell price. */
const UI_ICON = {
    weight: "/assets/ui/T_UI_Icon_Overweight.webp",
    value: "/assets/ui/T_UI_GrindCurrencyImproved.webp",
    pos: "/assets/ui/T_UI_Icon_System_Arrow_Positive.webp",
    neg: "/assets/ui/T_UI_Icon_System_Arrow_Negative.webp",
} as const;

function UiIcon({ src, className }: { src: string; className?: string }) {
    return (
        <span
            aria-hidden="true"
            className={cn("ar-tt-uiicon", className)}
            style={{ ["--ar-ui-icon" as string]: `url("${src}")` }}
        />
    );
}

/** FText::AsNumber with SetMinimumFractionalDigits(1): 0.5, 1.0, 12.25. */
function formatGameWeight(kg: number, locale: string): string {
    return kg.toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 3 });
}

export function ItemTooltipCard({ entry, embedded = false, id, className, style }: ItemTooltipCardProps) {
    const { locale, t } = useI18n();
    const rarity = `ar-rarity-${entry.tier}`;
    const data = entry.tooltips?.[locale] ?? null;
    // GetColorFromQualityLevel: 1 → RarityNone … 5 → Legendary; anything else → RarityNone.
    const lightText = entry.tier <= 1 || entry.tier > 5 || entry.tier === 4;
    const tagLabel = data?.tagLabel;
    const showStrip = entry.category !== "currency";

    return (
        <div
            id={id}
            className={cn(
                embedded ? "ar-tooltip--item w-auto" : "ar-tooltip ar-tooltip--item",
                className,
            )}
            style={
                embedded
                    ? ({ "--ar-tt-px": "0px", "--ar-tt-py": "0px", ...style } as React.CSSProperties)
                    : style
            }
        >
            {tagLabel && (
                <div className={cn("ar-tooltip__tags", lightText ? "ar-tt-tags--light" : "ar-tt-tags--dark")}>
                    <span className={cn("ar-tt-chip ar-tt-chip--icon", rarity)} aria-hidden="true">
                        {entry.typeIconUrl ? (
                            <span className="ar-tt-chip__glyph" style={{ ["--ar-type-icon" as string]: `url("${entry.typeIconUrl}")` }} />
                        ) : (
                            <Icon path={CATEGORY_ICONS[entry.category]} size={20} />
                        )}
                    </span>
                    <span className={cn("ar-tt-chip", rarity)}>{tagLabel}</span>
                    {entry.tier >= 1 && entry.tier <= 5 && <span className={cn("ar-tt-chip", rarity)}>{t(`items.tiers.t${entry.tier}`)}</span>}
                </div>
            )}

            {/* Upgradeable weapons carry their tier in the name: 复仇者 IV. */}
            {!embedded && (
                <p className="ar-tooltip__title">
                    {entry.category === "weapon" && entry.level ? `${entry.names[locale]} ${ROMAN[entry.level] ?? entry.level}` : entry.names[locale]}
                </p>
            )}

            {entry.schemaNotes[locale] && <p className="ar-tooltip__body">{entry.schemaNotes[locale]}</p>}

            {/* ModificationSlotsContainer (top 8, sides -2, bottom 4): WBP_InventoryModSlot tiles
                40 × 40, 6 apart; an empty slot is a r8 1px SecondaryDark outline around the
                slot type's EmptySlotImage in SecondaryDark. */}
            {data?.mods?.length ? (
                <div className="ar-tt-mods">
                    {data.mods.map((src, i) => (
                        <span key={i} className="ar-tt-mod">
                            {src && <UiIcon src={src} className="ar-tt-mod__icon" />}
                        </span>
                    ))}
                </div>
            ) : null}

            {data?.info?.length ? (
                <div className="ar-tt-info">
                    {data.info.map((text, i) => (
                        <p key={i}>{text}</p>
                    ))}
                </div>
            ) : null}

            {data?.stats?.length ? (
                <div className="ar-tt-stats">
                    {/* WBP_InventoryTooltipStat: every second row shows its Backplate
                        (SecondaryPale, Opacity3); DataIcon 20px Secondary, 4 left of the value. */}
                    {data.stats.map((row, i) => (
                        <div key={i} className={cn("ar-tt-stat", i % 2 === 1 && "ar-tt-stat--alt")}>
                            <span>{row.h}</span>
                            <span className="ar-tt-stat__value">
                                {row.i && <UiIcon src={row.i} className="ar-tt-stat__icon" />}
                                {row.v}
                            </span>
                        </div>
                    ))}
                </div>
            ) : null}

            {/* AugmentPreviewWidget (WBP_AugmentMiniPreview, top 16 bottom 4): three columns 0.3 / 0.4 / 0.3,
                8 apart. Left: augment + shield boxes (32 high, 4 apart), two weapon boxes 64 high.
                Middle: backpack 192 high with ×N. Right: quick use 64, auxiliary 32, safe pocket 32,
                all 8 apart. Each box is a r4 1px SecondaryDark outline; icons and counts Secondary. */}
            {data?.loadout ? (
                <div className="ar-tt-loadout" aria-hidden="true">
                    <div className="ar-tt-loadout__col ar-tt-loadout__col--side">
                        <div className="ar-tt-loadout__pair">
                            <span className="ar-tt-loadout__box ar-tt-loadout__box--s">{data.loadout.augIcon && <UiIcon src={data.loadout.augIcon} />}</span>
                            <span className="ar-tt-loadout__box ar-tt-loadout__box--s">{data.loadout.armorIcon && <UiIcon src={data.loadout.armorIcon} />}</span>
                        </div>
                        {Array.from({ length: data.loadout.weapons }, (_, i) => (
                            <span key={i} className="ar-tt-loadout__box ar-tt-loadout__box--m">
                                {data.loadout!.weaponIcon && <UiIcon src={data.loadout!.weaponIcon} className="ar-tt-loadout__weapon" />}
                            </span>
                        ))}
                    </div>
                    <div className="ar-tt-loadout__col ar-tt-loadout__col--mid">
                        <span className="ar-tt-loadout__box ar-tt-loadout__box--l">
                            {data.loadout.backpackIcon && <UiIcon src={data.loadout.backpackIcon} />}×{data.loadout.backpack}
                        </span>
                    </div>
                    <div className="ar-tt-loadout__col ar-tt-loadout__col--side">
                        <span className="ar-tt-loadout__box ar-tt-loadout__box--m">
                            {data.loadout.beltIcon && <UiIcon src={data.loadout.beltIcon} />}×{data.loadout.belt}
                        </span>
                        {data.loadout.aux > 0 && (
                            <span className="ar-tt-loadout__box ar-tt-loadout__box--s">
                                {data.loadout.auxIcon && <UiIcon src={data.loadout.auxIcon} />}×{data.loadout.aux}
                            </span>
                        )}
                        <span className="ar-tt-loadout__box ar-tt-loadout__box--s">
                            {data.loadout.safeIcon && <UiIcon src={data.loadout.safeIcon} />}×{data.loadout.safe}
                        </span>
                    </div>
                </div>
            ) : null}

            {/* RequiredItemsWidget (WBP_CostItems, top 8 bottom 4): a blueprint lists the materials of
                the recipe it unlocks. Each row is WBP_CostItemListEntry: a 48px tile, the name 16px
                to its right, then the amount (in game "owned/required"; the catalog has no stash). */}
            {entry.recipeInputs && entry.recipeInputs.length > 0 && (
                <div className="ar-tt-section ar-tt-cost">
                    <p className="ar-tt-section__title">{t("items.tooltip.requiredResources")}</p>
                    <div className="ar-tt-cost__rule" aria-hidden="true" />
                    {entry.recipeInputs.map((r, i) => (
                        <div key={`${r.id}-${i}`} className="ar-tt-cost__row">
                            <ItemTile entry={{ ...r, stackSize: 1 }} bar={false} className="ar-tt-cost__tile" />
                            <span className="ar-tt-cost__name">{r.names[locale]}</span>
                            <span className="ar-tt-cost__qty">{`×${r.qty}`}</span>
                        </div>
                    ))}
                </div>
            )}

            {/* UpgradeModifiersText (H6 SecondaryDark, top 12 bottom -8): only on upgradeable weapons. */}
            {data?.effects?.length && data.effectsTitle ? <p className="ar-tt-effects-title">{data.effectsTitle}</p> : null}

            {data?.effects?.length ? (
                <div className={cn("ar-tt-stats ar-tt-stats--effects", data.effectsTitle && "ar-tt-stats--titled")}>
                    {data.effects.map((row, i) => (
                        <div key={i} className="ar-tt-stat ar-tt-stat--effect">
                            {/* EffectsEntryBox uses the same WBP_InventoryTooltipStat as the stat rows:
                                header left, value right, no backplate and no icon (the game shows no
                                ▲/▼ here; see verify-shots A5_1 / A5_7 and the 复仇者 IV capture). */}
                            <span>{row.l}</span>
                            {row.r && <span>{row.r}</span>}
                        </div>
                    ))}
                </div>
            ) : null}

            {/* ThemesSection (top 8 bottom 8): header H6 Secondary, then a wrap box (12 × 4 apart,
                top 4) of WBP_ItemThemeListEntry: WBP_LootIcon (20px, M_UI_LootThemeMarker) 8px
                left of the theme name in Details, both in the tooltip's foreground colour. */}
            {data?.themes?.length ? (
                <div className="ar-tt-themes">
                    <p className="ar-tt-section__title">{t("items.tooltip.foundIn")}</p>
                    <div className="ar-tt-themes__list">
                        {data.themes.map((th, i) => (
                            <span key={i} className="ar-tt-theme">
                                <span
                                    aria-hidden="true"
                                    className="ar-loot-marker"
                                    style={th.i ? { ["--ar-loot-icon" as string]: `url("${th.i}")` } : undefined}
                                />
                                {th.l}
                            </span>
                        ))}
                    </div>
                </div>
            ) : null}

            {entry.recycle && entry.recycle.length > 0 && (
                <div className="ar-tt-section">
                    <p className="ar-tt-section__title">{t("items.tooltip.recyclesInto")}</p>
                    <div className="ar-tt-recycle">
                        {entry.recycle.map((r, i) => (
                            <span
                                key={`${r.id}-${i}`}
                                aria-hidden="true"
                                className={cn("ar-tt-recycle__tile", `ar-rarity-${r.tier}`)}
                                style={r.iconUrl ? { ["--ar-recycle-icon" as string]: `url("${r.iconUrl}")` } : undefined}
                            />
                        ))}
                    </div>
                </div>
            )}

            {showStrip && (
                <div className={cn("ar-statbar", embedded && "rounded-ar-md")}>
                    {entry.stackSize > 1 && (
                        <span>
                            <span className="sr-only">{t("items.tooltip.stack")}: </span>
                            {`1/${entry.stackSize}`}
                        </span>
                    )}
                    <span>
                        <UiIcon src={UI_ICON.weight} />
                        <span className="sr-only">{t("items.tooltip.weight")}: </span>
                        {formatGameWeight(entry.weightKg, locale)}
                    </span>
                    {entry.salvageValue > 0 && (
                        <span>
                            <UiIcon src={UI_ICON.value} />
                            <span className="sr-only">{t("items.tooltip.value")}: </span>
                            {entry.salvageValue.toLocaleString(locale)}
                        </span>
                    )}
                </div>
            )}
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
            // Leaving the control hides the card at once (the card itself is not hoverable).
            commit(null);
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
            document.removeEventListener("pointerover", onPointerOver, true);
            document.removeEventListener("pointerout", onPointerOut, true);
            document.removeEventListener("pointerdown", onPointerDown, true);
            document.removeEventListener("focusin", onFocusIn, true);
            document.removeEventListener("focusout", onFocusOut, true);
            window.removeEventListener("keydown", onKeyDown, true);
        };
    }, [commit, hide, show]);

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

    if (!visible) return null;
    return createPortal(
        <PlacedCard
            key={`${visible.entry.id}`}
            entry={visible.entry}
            anchor={visible.anchor}
            id={tooltipId}
        />,
        document.body,
    );
}

interface PlacedCardProps {
    entry: SampleCatalogEntry;
    anchor: HTMLElement;
    id: string;
}

function PlacedCard({ entry, anchor, id }: PlacedCardProps) {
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
            style={LAYER_STYLE}
            className="ar-fade-in"
        >
            <ItemTooltipCard entry={entry} />
        </div>
    );
}
