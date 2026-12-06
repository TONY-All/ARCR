import React from "react";
import { Icon, cn } from "@/components/md3";
import { mdBuild, mdLayers, mdMedicalServices, mdShield, mdSwords } from "@/components/md3/icons";
import type { CatalogCategory, RarityTier, SampleCatalogEntry } from "@/lib/sample-catalog";

/* ==========================================================================
   Catalog item visuals shared by /items and /loadout (DESIGN.md 8.11 / 8.3).
   Purely presentational: no interactive elements, so callers can place them
   inside their own buttons.
   ========================================================================== */

/** Category glyph: stands in for item art in the tile well and the tile bar. */
export const CATEGORY_ICONS: Record<CatalogCategory, string> = {
    weapon: mdSwords,
    shield: mdShield,
    gadget: mdBuild,
    material: mdLayers,
    consumable: mdMedicalServices,
};

/** Fixed thousands separator (DESIGN.md 3.2): `3,780` in every locale, and no SSR/CSR drift. */
export function formatNumber(value: number): string {
    return value.toLocaleString("en-US");
}

export function formatWeight(kg: number): string {
    return `${kg.toFixed(1)} kg`;
}

export function formatValue(value: number): string {
    return `¤ ${formatNumber(value)}`;
}

/** The empty span the hover glow is drawn in when the tile is the glow host (README 10.11). */
function TileGlow() {
    return <span className="ar-glow-fx" aria-hidden="true" />;
}

/**
 * ARC item tile: dark well, rarity tint along the bottom and a 1.5px rarity
 * edge. The tier number sits in the bottom bar so the color never stands alone.
 * `fluid` stretches the tile to its column as a square (inventory grids).
 *
 * `glow` makes the tile the glow host: placed as the direct child of a button
 * or link, the whole control stays the click target but only the tile lights
 * up on hover / focus (TILE-1). `selected` draws the 2px selected frame.
 */
export function ItemTile({
    entry,
    fluid = false,
    bar = true,
    glow = false,
    selected = false,
    className,
}: {
    entry: Pick<SampleCatalogEntry, "category" | "tier" | "stackSize">;
    fluid?: boolean;
    /** Bottom bar with the tier and stack size; drop it for small list tiles. */
    bar?: boolean;
    /** Carry the hover / focus glow of the enclosing control. */
    glow?: boolean;
    /** Selected frame (the inspected entry, the slot being edited). */
    selected?: boolean;
    className?: string;
}) {
    return (
        <span
            data-selected={selected ? "true" : undefined}
            className={cn(
                "ar-item-tile",
                `ar-rarity-${entry.tier}`,
                fluid && "aspect-square h-auto w-full",
                className,
            )}
        >
            <Icon
                path={CATEGORY_ICONS[entry.category]}
                size={40}
                className={cn(
                    "h-auto opacity-90",
                    fluid ? "w-[42%]" : bar ? "w-[46%]" : "w-[60%]",
                    bar && "mb-[14%]",
                )}
            />
            {bar && (
                <span className="ar-item-tile-bar">
                    <span className="font-mono font-bold tabular-nums">T{entry.tier}</span>
                    <span className="ar-item-tile-qty">×{entry.stackSize}</span>
                </span>
            )}
            {glow && <TileGlow />}
        </span>
    );
}

/**
 * Empty slot tile (README 10.11, TILE-2): the outline tile with the icon of
 * the category the slot accepts, in SecondaryDark × 0.4, instead of a plus.
 */
export function EmptySlotTile({
    category,
    glow = false,
    selected = false,
    className,
}: {
    category: CatalogCategory;
    glow?: boolean;
    selected?: boolean;
    className?: string;
}) {
    return (
        <span
            data-selected={selected ? "true" : undefined}
            className={cn("ar-item-tile ar-item-tile--empty", className)}
        >
            <Icon path={CATEGORY_ICONS[category]} size={64} />
            {glow && <TileGlow />}
        </span>
    );
}

/**
 * Tag text: the caption level in caps. Spelled out rather than `type-ar-caption
 * uppercase`, whose text-transform values would race on utility order.
 */
export const TAG_TEXT =
    "font-body text-[length:var(--ar-text-caption)] leading-none font-semibold uppercase whitespace-nowrap";

/** Rarity tag (DESIGN.md 8.3): 20px, 2px corners, caption caps, always labelled. */
export function RarityChip({
    tier,
    label,
    category,
    className,
}: {
    tier: RarityTier;
    /** Tier name, e.g. "T3 Rare". */
    label: string;
    /** Optional category segment in front of the tier (icon + name). */
    category?: { id: CatalogCategory; label: string };
    className?: string;
}) {
    const segment = cn(
        `ar-rarity-${tier}`,
        "inline-flex h-[var(--ar-h-tag)] items-center gap-1 rounded-ar-xs px-1.5",
        TAG_TEXT,
    );
    if (!category) return <span className={cn(segment, className)}>{label}</span>;
    return (
        <span className={cn("inline-flex items-center gap-0.5", className)}>
            <span className={segment}>
                <Icon path={CATEGORY_ICONS[category.id]} size={14} />
                {category.label}
            </span>
            <span className={segment}>{label}</span>
        </span>
    );
}
