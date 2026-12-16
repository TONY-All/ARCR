"use client";

/* Shared pieces of the workshop tool (/crafting): strings (i18n messages, `workshop`), the cost row
   (WBP_CostItems), the quantity stepper (WBP_PurchaseBase) and lookups.
   Game strings are the 0.2.137.147 client's own (ST_Chambers / ST_Offers / ST_Inventory,
   the locres of each language); the rest is site copy. */

import React from "react";
import LocalizedLink from "@/components/LocalizedLink";
import { Icon, cn } from "@/components/md3";
import { mdAdd, mdRemove, mdToll } from "@/components/md3/icons";
import { useI18n } from "@/contexts/I18nContext";
import type { CatalogEntry } from "@/lib/data/catalog";

import { CATEGORY_ICONS, ItemTile, ROMAN, formatNumber } from "../items/item-visuals";
import { itemTooltipProps } from "../items/ItemTooltip";


/** Keys under `workshop` in the i18n messages (lib/i18n/messages/<locale>). Templates keep their
    {placeholders}; fill them with fmt(). */
const WORKSHOP_KEYS = [
    "stations",
    "requiredResources",
    "benchLevel",
    "source",
    "input",
    "all",
    "search",
    "upgrade",
    "blueprint",
    "lockedUnknown",
    "quantity",
    "crafts",
    "materialTree",
    "expandAll",
    "collapseAll",
    "expand",
    "collapse",
    "baseMaterials",
    "baseValue",
    "stationsNeeded",
    "leftovers",
    "totalCrafts",
    "cycle",
    "selectHint",
    "looted",
    "recipeOption",
    "treeNote",
    "sources",
    "unknownHint",
    "noResults",
    "partial",
] as const;

type Strings = Record<(typeof WORKSHOP_KEYS)[number], string>;

export function fmt(template: string, values: Record<string, string | number>): string {
    return template.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? `{${k}}`));
}

export function useWorkshopStrings(): Strings {
    const { t } = useI18n();
    return React.useMemo(
        () => Object.fromEntries(WORKSHOP_KEYS.map((k) => [k, t(`workshop.${k}`)])) as Strings,
        [t],
    );
}

/** Item name in the page language; a fallback language is tagged like elsewhere on the site. */
export function ItemName({ entry, id }: { entry: CatalogEntry | undefined; id: string }) {
    const { locale } = useI18n();
    if (!entry) return <>#{id}</>;
    const lang = entry.nameLangs[locale];
    // Weapon tiers share one name; the game tells them apart by the tier mark.
    const tier = entry.level ? ` ${ROMAN[entry.level] ?? entry.level}` : "";
    if (!lang || lang === locale) return <>{entry.names[locale]}{tier}</>;
    return (
        <span lang={lang}>
            {entry.names[locale]}{tier}
            <span className="ml-1 align-middle font-mono text-[0.6em] font-bold opacity-60">{lang.slice(0, 2).toUpperCase()}</span>
        </span>
    );
}

/** Sell value with the game's coin glyph (T_UI_GrindCurrencyImproved) in front. */
export function Coins({ value, size = 16, className }: { value: number; size?: number; className?: string }) {
    return (
        <span className={cn("inline-flex items-center gap-1 whitespace-nowrap tabular-nums", className)}>
            <Icon path={mdToll} size={size} />
            {formatNumber(Math.round(value))}
        </span>
    );
}

/** Small item tile (no bar) from a catalog entry; its size comes from --ar-size-tile of the parent. */
export function MiniTile({ entry, className, badge = true }: { entry: CatalogEntry | undefined; className?: string; badge?: boolean }) {
    if (!entry) return <span className={cn("inline-block size-[var(--ar-size-tile)] shrink-0 rounded-ar-md bg-ar-tile-well", className)} />;
    return (
        <ItemTile
            entry={{ category: entry.category, tier: entry.tier, stackSize: 1, iconUrl: entry.iconUrl, typeIconUrl: entry.typeIconUrl }}
            bar={false}
            badge={badge}
            className={className}
        />
    );
}

/**
 * WBP_CostItem: SizeBox 48 tile · left 16 · [NameText Details / AmountText BodyEmphasis],
 * bottom 8, a 1px SecondaryLight divider along the bottom; rows 8 apart (EntrySpacing).
 * Sits on the cream preview card, so the colours are the card's own (always cream).
 * The row opens the item tooltip on hover like the game's TooltipOverlay.
 */
export function CostRow({ id, qty, entry }: { id: string; qty: number; entry: CatalogEntry | undefined }) {
    const body = (
        <>
            <span className="ar-ws-tile48"><MiniTile entry={entry} /></span>
            <span className="flex min-w-0 flex-1 flex-col pl-[calc(16px*var(--ar-scale))]">
                <span className="type-ar-details text-ar-fg"><ItemName entry={entry} id={id} /></span>
                <span className="type-ar-details font-bold tabular-nums text-ar-fg">×{formatNumber(qty)}</span>
            </span>
        </>
    );
    const cls = "flex items-center pb-[calc(8px*var(--ar-scale))]";
    return (
        <li className="ar-ws-cost-item">
            {entry ? (
                <LocalizedLink href={`/items/${id}`} className={cn(cls, "focus-ring rounded-ar-sm")} {...itemTooltipProps(Number(id))}>
                    {body}
                </LocalizedLink>
            ) : (
                <span className={cls}>{body}</span>
            )}
        </li>
    );
}

const ICON_SCALED: React.CSSProperties = { width: "calc(24px * var(--ar-scale))", height: "calc(24px * var(--ar-scale))" };

/**
 * WBP_AmountSelector: SizeBox height 54, min width 180. LeftButton / RightButton are
 * WBP_AmountSelectorButton (40 × 40, RoundedBox Secondary, 24 icon in Primary,
 * HoverBorder 4 out = the glow ring), 32 from the value box; the value box is 128
 * wide on a SecondaryLight backplate, text style Button ("×1"). A button that cannot
 * step further is drawn in SecondaryDark (A8 trade screen). `--ar-scale` on a parent
 * shrinks the whole selector (the recycle list uses it at row size).
 */
export function QuantityStepper({
    value,
    onChange,
    min = 1,
    max = 999,
    label,
    className,
    style,
}: {
    value: number;
    onChange: (v: number) => void;
    min?: number;
    max?: number;
    label: string;
    className?: string;
    style?: React.CSSProperties;
}) {
    const clamp = (v: number) => Math.min(max, Math.max(min, Number.isFinite(v) ? Math.round(v) : min));
    const step = (delta: number, icon: string, aria: string, disabled: boolean) => (
        <button
            type="button"
            className="ar-ws-amount-btn ar-glow ar-glow-pill focus-ring"
            disabled={disabled}
            onClick={() => onChange(clamp(value + delta))}
            aria-label={aria}
            data-ar-sound="UI.Sound.Button.Small"
        >
            <Icon path={icon} size={24} style={ICON_SCALED} />
            <span className="ar-glow-fx" aria-hidden="true" />
        </button>
    );
    return (
        <div className={cn("ar-ws-amount", className)} style={style} role="group" aria-label={label}>
            {step(-1, mdRemove, "−1", value <= min)}
            <label className="ar-ws-amount-value">
                <span aria-hidden="true">×</span>
                <input
                    type="number"
                    inputMode="numeric"
                    min={min}
                    max={max}
                    value={value}
                    aria-label={label}
                    style={{ width: `${Math.max(1, String(value).length)}ch` }}
                    onChange={(e) => onChange(clamp(e.currentTarget.valueAsNumber))}
                    onFocus={(e) => e.currentTarget.select()}
                />
            </label>
            {step(1, mdAdd, "+1", value >= max)}
        </div>
    );
}

/**
 * WBP_ItemCategory, as at the top of the preview card and the item tooltip: type icon,
 * tag label and tier name, each a 2px-corner segment in the rarity colour.
 */
export function ItemCategoryTags({ entry }: { entry: CatalogEntry }) {
    const { locale, t } = useI18n();
    const tagLabel = entry.tooltips?.[locale]?.tagLabel;
    if (!tagLabel) return null;
    const rarity = `ar-rarity-${entry.tier}`;
    const lightText = entry.tier <= 1 || entry.tier > 5 || entry.tier === 4;
    return (
        <div className={cn("ar-tooltip__tags", lightText ? "ar-tt-tags--light" : "ar-tt-tags--dark")}>
            <span className={cn("ar-tt-chip ar-tt-chip--icon", rarity)} aria-hidden="true">
                {entry.typeIconUrl ? (
                    <span className="ar-tt-chip__glyph" style={{ ["--ar-type-icon" as string]: `url("${entry.typeIconUrl}")` }} />
                ) : (
                    <Icon path={CATEGORY_ICONS[entry.category]} size={20} />
                )}
            </span>
            <span className={cn("ar-tt-chip type-ar-caption font-semibold", rarity)}>{tagLabel}</span>
            {entry.tier >= 1 && entry.tier <= 5 && (
                <span className={cn("ar-tt-chip type-ar-caption font-semibold", rarity)}>{t(`items.tiers.t${entry.tier}`)}</span>
            )}
        </div>
    );
}
