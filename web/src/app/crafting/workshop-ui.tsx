"use client";

/* Shared pieces of the workshop tool (/crafting): strings, the cost row
   (WBP_CostItems), the quantity stepper (WBP_PurchaseBase) and lookups.
   Game strings are the 0.2.137.147 client's own (ST_Chambers / ST_Offers / ST_Inventory,
   the locres of each language); the rest is site copy. */

import React from "react";
import LocalizedLink from "@/components/LocalizedLink";
import { Icon, cn } from "@/components/md3";
import { mdAdd, mdRemove, mdToll } from "@/components/md3/icons";
import { useI18n } from "@/contexts/I18nContext";
import type { CatalogEntry } from "@/lib/data/catalog";
import type { UiLocale } from "@/lib/i18n/locales";

import { CATEGORY_ICONS, ItemTile, ROMAN, formatNumber } from "../items/item-visuals";
import { itemTooltipProps } from "../items/ItemTooltip";


type Strings = {
    // Game strings (client locres)
    stations: string;
    requiredResources: string;
    benchLevel: string; // {levelNum} {stationName}
    source: string;
    input: string;
    output: string;
    // Site copy
    all: string;
    search: string;
    upgrade: string;
    blueprint: string;
    lockedUnknown: string;
    quantity: string;
    crafts: string; // {n}
    materialTree: string;
    expandAll: string;
    collapseAll: string;
    expand: string;
    collapse: string;
    baseMaterials: string;
    baseValue: string;
    stationsNeeded: string;
    leftovers: string;
    totalCrafts: string; // {n}
    cycle: string;
    selectHint: string;
    looted: string;
    recipeOption: string;
    treeNote: string;
    sources: string; // {version} {date}
    sell: string;
    unknownHint: string;
    add: string;
    items: string; // {n}
    noResults: string;
    partial: string;
};

const ZH: Strings = {
    stations: "工作台",
    requiredResources: "需要资源",
    benchLevel: "需要{levelNum}级的{stationName}",
    source: "来源",
    input: "输入",
    output: "可获取资源",
    all: "全部",
    search: "搜索物品名称",
    upgrade: "武器升阶",
    blueprint: "需要蓝图",
    lockedUnknown: "需要解锁（服务端快照里没有对应蓝图）",
    quantity: "数量",
    crafts: "制作 {n} 次",
    materialTree: "材料展开",
    expandAll: "全部展开",
    collapseAll: "全部收起",
    expand: "展开",
    collapse: "收起",
    baseMaterials: "基础材料合计",
    baseValue: "基础材料出售价合计",
    stationsNeeded: "所需工作台",
    leftovers: "多出的产出",
    totalCrafts: "共制作 {n} 次",
    cycle: "循环配方，未继续展开",
    selectHint: "从左侧选一个配方",
    looted: "搜刮 / 交易",
    recipeOption: "配方",
    treeNote: "展开中间材料会按它的配方继续拆分；合计把同一材料在各分支的需求合并后再按每次产出数量取整。",
    sources: "配方、回收产出与出售价取自国服服务端下发数据（{version}，{date} 快照）；物品名称与图标取自国服客户端 {version}。",
    sell: "出售价",
    unknownHint: "服务端快照里没有这项数值，需要游戏内采集",
    add: "加入回收清单",
    items: "{n} 件物品",
    noResults: "没有匹配的物品",
    partial: "部分产出无出售价",
};

const EN: Strings = {
    stations: "Stations",
    requiredResources: "Required Resources",
    benchLevel: "Requires {stationName} of level {levelNum}",
    source: "Source",
    input: "Input",
    output: "Resource Acquired",
    all: "All",
    search: "Search items",
    upgrade: "Weapon upgrade",
    blueprint: "Requires blueprint",
    lockedUnknown: "Needs an unlock (no matching blueprint in the server snapshot)",
    quantity: "Quantity",
    crafts: "Craft ×{n}",
    materialTree: "Material breakdown",
    expandAll: "Expand all",
    collapseAll: "Collapse all",
    expand: "Expand",
    collapse: "Collapse",
    baseMaterials: "Base materials",
    baseValue: "Base materials, total sell value",
    stationsNeeded: "Stations needed",
    leftovers: "Surplus output",
    totalCrafts: "{n} crafts in total",
    cycle: "Recipe loop, not expanded further",
    selectHint: "Pick a recipe on the left",
    looted: "Loot / trade",
    recipeOption: "Recipe",
    treeNote: "Expanding an intermediate splits it by its own recipe. Totals merge each material's demand across branches, then round up to whole crafts.",
    sources: "Recipes, recycle output and sell prices are from the CN server data ({version}, snapshot of {date}); names and icons from the CN client {version}.",
    sell: "Sell",
    unknownHint: "Not in the server snapshot; needs to be captured in game",
    add: "Add to recycle list",
    items: "{n} items",
    noResults: "No matching items",
    partial: "Some outputs have no sell price",
};

const JA: Strings = {
    stations: "ステーション",
    requiredResources: "必要な資源",
    benchLevel: "レベル{levelNum}の{stationName}が必要です",
    source: "取得元",
    input: "材料",
    output: "取得資源",
    all: "すべて",
    search: "アイテム名で検索",
    upgrade: "武器アップグレード",
    blueprint: "設計図が必要",
    lockedUnknown: "アンロックが必要（サーバーデータに対応する設計図なし）",
    quantity: "数量",
    crafts: "{n}回製作",
    materialTree: "素材の展開",
    expandAll: "すべて展開",
    collapseAll: "すべて折りたたむ",
    expand: "展開",
    collapse: "折りたたむ",
    baseMaterials: "基礎素材の合計",
    baseValue: "基礎素材の売値合計",
    stationsNeeded: "必要なステーション",
    leftovers: "余る生産物",
    totalCrafts: "合計{n}回製作",
    cycle: "循環レシピのため展開しません",
    selectHint: "左からレシピを選んでください",
    looted: "探索 / 取引",
    recipeOption: "レシピ",
    treeNote: "中間素材を展開すると、そのレシピでさらに分解します。合計は各分岐の必要数をまとめてから、1回あたりの生産数で切り上げます。",
    sources: "レシピ・リサイクル産出・売値は国服サーバー配信データ（{version}、{date} のスナップショット）、名称とアイコンは国服クライアント {version} によります。",
    sell: "売値",
    unknownHint: "サーバーデータにない値です。ゲーム内での確認が必要です",
    add: "リサイクルリストに追加",
    items: "{n}個のアイテム",
    noResults: "該当するアイテムがありません",
    partial: "一部の産出に売値なし",
};

const STRINGS: Record<UiLocale, Strings> = { "zh-CN": ZH, "en-US": EN, "ja-JP": JA };

export function fmt(template: string, values: Record<string, string | number>): string {
    return template.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? `{${k}}`));
}

export function useWorkshopStrings(): Strings {
    const { locale } = useI18n();
    return STRINGS[locale] ?? ZH;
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
