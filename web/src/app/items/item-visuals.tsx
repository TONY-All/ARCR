import React from "react";
import { Icon, cn } from "@/components/md3";
import {
    mdBuild,
    mdCategory,
    mdCrisisAlert,
    mdDeployedCode,
    mdDescription,
    mdExtension,
    mdLayers,
    mdMedicalServices,
    mdMemory,
    mdPayments,
    mdShield,
    mdStacks,
    mdSwords,
    mdToll,
    mdWeight,
} from "@/components/md3/icons";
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
    blueprint: mdDescription,
    mod: mdExtension,
    augment: mdMemory,
    throwable: mdCrisisAlert,
    deployable: mdDeployedCode,
    currency: mdPayments,
    ammo: mdStacks,
    misc: mdCategory,
};

/** Weapon tiers in the tile bar, as the game writes them. */
export const ROMAN: Record<number, string> = { 1: "I", 2: "II", 3: "III", 4: "IV", 5: "V" };

/** Fixed thousands separator (DESIGN.md 3.2): `3,780` in every locale, and no SSR/CSR drift. */
export function formatNumber(value: number): string {
    return value.toLocaleString("en-US");
}

/**
 * Weight as the game writes it (FText::AsNumber, at least one decimal): 0.025, 0.5, 4.0.
 * No unit: the game puts its weight icon (T_UI_Icon_Overweight) in front instead.
 */
export function formatWeight(kg: number): string {
    return kg.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 3 });
}

/** Sell value; 0 means the item has no sell price in the data. No currency sign: the game uses its coin icon. */
export function formatValue(value: number): string {
    return value > 0 ? formatNumber(value) : "—";
}

/** Weight or sell value with the game's icon in front (T_UI_Icon_Overweight / T_UI_GrindCurrencyImproved). */
export function StatAmount({ kind, amount, size = 16, className }: { kind: "weight" | "value"; amount: number; size?: number; className?: string }) {
    return (
        <span className={cn("inline-flex items-center gap-1 whitespace-nowrap", className)}>
            <Icon path={kind === "weight" ? mdWeight : mdToll} size={size} />
            {kind === "weight" ? formatWeight(amount) : formatValue(amount)}
        </span>
    );
}

/** The empty span the hover glow is drawn in when the tile is the glow host (README 10.11). */
function TileGlow() {
    return <span className="ar-glow-fx" aria-hidden="true" />;
}

/**
 * ARC item tile, as in the game's stash: navy well, rarity swoosh in the
 * bottom-left corner, 1.5px rarity edge, item art, and a dark bottom bar with
 * the type icon and the stack size. The rarity is named in the tooltip and
 * the detail page, so the color never stands alone.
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
    quantity,
    className,
}: {
    entry: Pick<SampleCatalogEntry, "category" | "tier" | "stackSize" | "iconUrl" | "typeIconUrl" | "levelIconUrl" | "level">;
    fluid?: boolean;
    /** Bottom bar with the type icon and stack size; drop it for small list tiles. */
    bar?: boolean;
    /** Carry the hover / focus glow of the enclosing control. */
    glow?: boolean;
    /** Selected frame (the inspected entry, the slot being edited). */
    selected?: boolean;
    /** An amount to show in the bar even when it is 1 (recipe inputs / outputs); replaces the stack size. */
    quantity?: number;
    className?: string;
}) {
    // WBP_InventoryItemSlot bottom bar: TypeIcon left, a fill spacer, StackSizeText,
    // UpgradeIcon right. The game draws nothing where the type icon resolves to none.
    // A catalog tile stands for one item, like the tooltip (1/max): stackable items
    // show ×1, items that cannot stack show no count, as in the game.
    return (
        <span
            data-selected={selected ? "true" : undefined}
            className={cn(
                "ar-item-tile",
                `ar-rarity-${entry.tier}`,
                // UInventoryItemSlotWidget: items tagged Inventory.ItemType.Recipe set the tile
                // material's ShowBackgroundGrid (every blueprint).
                entry.category === "blueprint" && "ar-item-tile--grid",
                !bar && "ar-item-tile--bare",
                fluid && "aspect-square h-auto w-full",
                className,
            )}
        >
            {entry.category === "blueprint" && <span className="ar-item-tile-grid" aria-hidden="true" />}
            {entry.iconUrl ? (
                <img src={entry.iconUrl} alt="" loading="lazy" decoding="async" draggable={false} />
            ) : (
                <Icon path={CATEGORY_ICONS[entry.category]} size={40} className="!h-[42%] !w-[42%] opacity-60" />
            )}
            {bar && (
                <span className="ar-item-tile-bar">
                    {entry.typeIconUrl ? (
                        <span
                            className="ar-item-tile-type"
                            style={{ ["--ar-type-icon" as string]: `url("${entry.typeIconUrl}")` }}
                        />
                    ) : (
                        <span className="ar-item-tile-type ar-item-tile-type--none" />
                    )}
                    {quantity !== undefined
                        ? <span className="ar-item-tile-qty">×{quantity}</span>
                        : !entry.level && entry.stackSize > 1 && <span className="ar-item-tile-qty">×1</span>}
                    {entry.level ? (
                        entry.levelIconUrl ? (
                            <span
                                className="ar-item-tile-level"
                                role="img"
                                aria-label={ROMAN[entry.level] ?? String(entry.level)}
                                style={{ ["--ar-type-icon" as string]: `url("${entry.levelIconUrl}")` }}
                            />
                        ) : (
                            <span className="ar-item-tile-qty">{ROMAN[entry.level] ?? entry.level}</span>
                        )
                    ) : null}
                </span>
            )}
            <span className="ar-item-tile-edge" aria-hidden="true" />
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
