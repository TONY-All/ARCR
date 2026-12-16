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
import type { CatalogCategory, RarityTier } from "@/lib/sample-catalog";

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

/**
 * Hover shine of M_UI_InventoryItemTile (ShineTriggerTime): a diagonal band that sweeps once from the
 * top-right corner to the bottom-left, lighting the outline and the item art. Drawn in styles/item-tile.css.
 */
function TileShine({ iconUrl }: { iconUrl?: string }) {
    return (
        <span className="ar-tile-shine" aria-hidden="true">
            <span className="ar-tile-shine-edge" />
            {iconUrl && <span className="ar-tile-shine-art" style={{ ["--ar-shine-icon" as string]: `url("${iconUrl}")` }} />}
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
/** What a tile needs to draw an item: the shared item-art table (data/<ver>/item-art.json) or a catalog entry. */
export interface ItemTileEntry {
    /** Null for items outside the catalog (cosmetics): no category glyph, no blueprint grid. */
    category?: CatalogCategory | null;
    tier: RarityTier | number;
    iconUrl?: string;
    typeIconUrl?: string;
    levelIconUrl?: string;
    level?: number;
    stackSize?: number;
    /** Offer tile: invert the icon on the selected (Primary) well — emotes' white glyphs. */
    invertSelected?: boolean;
}

function TileArt({ entry, className, glyphClassName }: { entry: ItemTileEntry; className?: string; glyphClassName?: string }) {
    if (entry.iconUrl) return <img className={className} src={entry.iconUrl} alt="" loading="lazy" decoding="async" draggable={false} />;
    // No art: the category glyph at 60% (or a neutral one for items outside the catalog).
    return <Icon path={entry.category ? CATEGORY_ICONS[entry.category] : mdCategory} size={40} className={glyphClassName} />;
}

/**
 * The one item tile of the site. Every place that shows an item draws it with this component,
 * so art, quality, blueprint grid, type icon and the hover / selected states stay the same:
 *
 * - `size="slot"` (default): WBP_InventoryItemSlot, 96 × 96 with the bottom bar — item lists,
 *   loadout, recipes. `bar={false}` drops the bar for small list tiles (48, cost rows, rewards).
 * - `size="offer"`: WBP_OfferTile, 152 × 96 — trader and workshop offers. The bar takes the
 *   offer's own text (`amount`, `cost`) and the top-right `status` icons.
 *
 * `fluid` stretches the slot tile to its column as a square (inventory grids).
 * `glow` makes the tile the glow host: placed as the direct child of a button or link, the
 * whole control stays the click target but only the tile lights up on hover / focus (TILE-1).
 * `selected` draws the selected state.
 */
export function ItemTile({
    entry,
    size = "slot",
    fluid = false,
    bar = true,
    glow = false,
    selected = false,
    quantity,
    amount,
    cost,
    status,
    className,
}: {
    entry: ItemTileEntry;
    size?: "slot" | "offer";
    fluid?: boolean;
    /** Bottom bar with the type icon and stack size; drop it for small list tiles. */
    bar?: boolean;
    /** Carry the hover / focus glow of the enclosing control. */
    glow?: boolean;
    /** Selected frame (the inspected entry, the slot being edited). */
    selected?: boolean;
    /** An amount to show in the bar even when it is 1 (recipe inputs / outputs); replaces the stack size. */
    quantity?: number;
    /** Offer tile: AmountTextBlock (stock left "n/max", or ×qty). */
    amount?: React.ReactNode;
    /** Offer tile: CostSection (currency icon + cost text). */
    cost?: React.ReactNode;
    /** Offer tile: status icons top right (lock, timer, new). */
    status?: React.ReactNode;
    className?: string;
}) {
    const tier = Math.max(0, Math.min(5, Math.round(entry.tier || 0)));
    // UInventoryItemSlotWidget: items tagged Inventory.ItemType.Recipe set the tile
    // material's ShowBackgroundGrid (every blueprint).
    const grid = entry.category === "blueprint";
    const typeIcon = entry.typeIconUrl
        ? <span className="ar-item-tile-type" style={{ ["--ar-type-icon" as string]: `url("${entry.typeIconUrl}")` }} />
        : null;

    if (size === "offer") {
        // WBP_OfferTile: WBP_InventoryTileAndBorderWidget at the TileView entry size 152 × 96.
        return (
            <span data-selected={selected ? "true" : undefined} data-invert-selected={entry.invertSelected ? "true" : undefined} className={cn("ar-offer-tile", `ar-offer-q${tier}`, grid && "ar-offer-tile--grid", className)}>
                <TileArt entry={entry} className="ar-offer-art" glyphClassName="ar-offer-art ar-offer-art--glyph" />
                {status && <span className="ar-offer-status" aria-hidden="true">{status}</span>}
                <span className="ar-offer-bar">
                    {entry.typeIconUrl
                        ? <span className="ar-offer-type" style={{ ["--ar-mask" as string]: `url("${entry.typeIconUrl}")` }} />
                        : entry.category ? <span className="ar-offer-type" style={{ ["--ar-mask" as string]: `url("${CATEGORY_ICONS[entry.category]}")` }} /> : null}
                    {amount !== undefined && amount !== null && <span className="ar-offer-text">{amount}</span>}
                    {cost && <span className="ar-offer-cost">{cost}</span>}
                </span>
                <TileShine iconUrl={entry.iconUrl} />
                {glow && <TileGlow />}
            </span>
        );
    }

    // WBP_InventoryItemSlot bottom bar: TypeIcon left, a fill spacer, StackSizeText,
    // UpgradeIcon right. The game draws nothing where the type icon resolves to none.
    // A catalog tile stands for one item, like the tooltip (1/max): stackable items
    // show ×1, items that cannot stack show no count, as in the game.
    return (
        <span
            data-selected={selected ? "true" : undefined}
            className={cn(
                "ar-item-tile",
                `ar-rarity-${tier}`,
                grid && "ar-item-tile--grid",
                !bar && "ar-item-tile--bare",
                fluid && "aspect-square h-auto w-full",
                className,
            )}
        >
            {grid && <span className="ar-item-tile-grid" aria-hidden="true" />}
            <TileArt entry={entry} glyphClassName="!h-[42%] !w-[42%] opacity-60" />
            {bar && (
                <span className="ar-item-tile-bar">
                    {typeIcon ?? <span className="ar-item-tile-type ar-item-tile-type--none" />}
                    {quantity !== undefined
                        ? <span className="ar-item-tile-qty">×{quantity}</span>
                        : !entry.level && (entry.stackSize ?? 1) > 1 && <span className="ar-item-tile-qty">×1</span>}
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
            <TileShine iconUrl={entry.iconUrl} />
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
