"use client";

/* Shared pieces of the workshop tools (/crafting, /recycle): strings, the cost row
   (WBP_CostItems), the quantity stepper (WBP_PurchaseBase) and lookups.
   Game strings are the 0.2.137.147 client's own (ST_Chambers / ST_Offers / ST_Inventory,
   the locres of each language); the rest is site copy. */

import React from "react";
import LocalizedLink from "@/components/LocalizedLink";
import { cn } from "@/components/md3";
import { useI18n } from "@/contexts/I18nContext";
import type { CatalogEntry } from "@/lib/data/catalog";
import type { UiLocale } from "@/lib/i18n/locales";

import { ItemTile, ROMAN, formatNumber } from "../items/item-visuals";
import { itemTooltipProps } from "../items/ItemTooltip";

export const UI_ICON = {
    coin: "/assets/ui/T_UI_GrindCurrencyImproved.webp",
    lock: "/assets/ui/icons/T_UI_Icon_Button-State_Locked.webp",
    station: "/assets/ui/icons/T_UI_ItemCategory_Station.webp",
    crafting: "/assets/ui/icons/T_UI_Icon_Crafting.webp",
    exchange: "/assets/ui/icons/T_UI_Icon_Exchange.webp",
    plus: "/assets/ui/icons/T_Icon_Plus_Small.webp",
    minus: "/assets/ui/icons/T_Icon_Minus_Small.webp",
    arrow: "/assets/ui/icons/T_UI_Icon_Arrow.webp",
    down: "/assets/ui/icons/T_UI_Icon_System_Down-Arrow.webp",
    up: "/assets/ui/icons/T_UI_Icon_System_Up-Arrow.webp",
    warning: "/assets/ui/icons/T_Icon_Warning_Small.webp",
    cross: "/assets/ui/icons/T_UI_Icon_System_Cross.webp",
} as const;

type Strings = {
    // Game strings (client locres)
    craft: string;
    recycle: string;
    stations: string;
    requiredResources: string;
    benchLevel: string; // {levelNum} {stationName}
    recyclesInto: string;
    salvagesInto: string;
    recycleTitleMultiple: string; // {0}
    recycleInfo: string; // {0}
    source: string;
    input: string;
    output: string;
    workshop: string;
    craftingMaterials: string;
    // Site copy
    all: string;
    search: string;
    upgrade: string;
    fieldCraft: string;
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
    noRecipe: string;
    cycle: string;
    selectHint: string;
    looted: string;
    recipeOption: string;
    treeNote: string;
    sources: string; // {version} {date}
    sell: string;
    recycleValue: string;
    salvageValue: string;
    diff: string;
    verdict: string;
    verdictSell: string;
    verdictRecycle: string;
    verdictEven: string;
    unknown: string;
    unknownHint: string;
    add: string;
    remove: string;
    clear: string;
    basket: string;
    basketEmpty: string;
    sellAll: string;
    recycleAll: string;
    showSalvage: string;
    onlyRecyclable: string;
    sortBy: string;
    name: string;
    items: string; // {n}
    noResults: string;
    recycleNote: string;
    partial: string;
};

const ZH: Strings = {
    craft: "制作",
    recycle: "回收",
    stations: "工作台",
    requiredResources: "需要资源",
    benchLevel: "需要{levelNum}级的{stationName}",
    recyclesInto: "可回收为",
    salvagesInto: "拆解回收为",
    recycleTitleMultiple: "回收{0}件物品",
    recycleInfo: "你已选择{0}件物品进行回收。这些是你将获得的资源：",
    source: "来源",
    input: "输入",
    output: "可获取资源",
    workshop: "工坊",
    craftingMaterials: "制作材料",
    all: "全部",
    search: "搜索物品名称",
    upgrade: "武器升阶",
    fieldCraft: "局内制作",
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
    noRecipe: "没有配方",
    cycle: "循环配方，未继续展开",
    selectHint: "从左侧选一个配方",
    looted: "搜刮 / 交易",
    recipeOption: "配方",
    treeNote: "展开中间材料会按它的配方继续拆分；合计把同一材料在各分支的需求合并后再按每次产出数量取整。",
    sources: "配方、回收产出与出售价取自国服服务端下发数据（{version}，{date} 快照）；物品名称与图标取自国服客户端 {version}。",
    sell: "出售价",
    recycleValue: "回收产出价值",
    salvageValue: "拆解产出价值",
    diff: "差值",
    verdict: "建议",
    verdictSell: "出售",
    verdictRecycle: "回收",
    verdictEven: "持平",
    unknown: "需游戏内采集",
    unknownHint: "服务端快照里没有这项数值，需要游戏内采集",
    add: "加入回收清单",
    remove: "移出",
    clear: "清空",
    basket: "回收清单",
    basketEmpty: "点物品行的 + 加入清单，合计出售与回收的收益。",
    sellAll: "全部出售",
    recycleAll: "全部回收（产出按出售价折合）",
    showSalvage: "显示局内拆解",
    onlyRecyclable: "只看可回收",
    sortBy: "排序",
    name: "名称",
    items: "{n} 件物品",
    noResults: "没有匹配的物品",
    recycleNote: "回收产出价值 = 产出数量 × 产出物品的出售价，未计入回收材料自身的用途。产出里有出售价缺失的物品时只算已知部分，并标出。",
    partial: "部分产出无出售价",
};

const EN: Strings = {
    craft: "Craft",
    recycle: "Recycle",
    stations: "Stations",
    requiredResources: "Required Resources",
    benchLevel: "Requires {stationName} of level {levelNum}",
    recyclesInto: "Recycles Into",
    salvagesInto: "Salvages Into",
    recycleTitleMultiple: "Recycle {0} items",
    recycleInfo: "You have selected {0} items to recycle. These are the resources you will get back:",
    source: "Source",
    input: "Input",
    output: "Resource Acquired",
    workshop: "Workshop",
    craftingMaterials: "Crafting Materials",
    all: "All",
    search: "Search items",
    upgrade: "Weapon upgrade",
    fieldCraft: "Field craft",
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
    noRecipe: "No recipe",
    cycle: "Recipe loop, not expanded further",
    selectHint: "Pick a recipe on the left",
    looted: "Loot / trade",
    recipeOption: "Recipe",
    treeNote: "Expanding an intermediate splits it by its own recipe. Totals merge each material's demand across branches, then round up to whole crafts.",
    sources: "Recipes, recycle output and sell prices are from the CN server data ({version}, snapshot of {date}); names and icons from the CN client {version}.",
    sell: "Sell",
    recycleValue: "Recycle value",
    salvageValue: "Salvage value",
    diff: "Difference",
    verdict: "Better",
    verdictSell: "Sell",
    verdictRecycle: "Recycle",
    verdictEven: "Even",
    unknown: "Needs in-game capture",
    unknownHint: "Not in the server snapshot; needs to be captured in game",
    add: "Add to recycle list",
    remove: "Remove",
    clear: "Clear",
    basket: "Recycle list",
    basketEmpty: "Press + on a row to add it, and compare selling with recycling.",
    sellAll: "Sell all",
    recycleAll: "Recycle all (output at sell price)",
    showSalvage: "Show field salvage",
    onlyRecyclable: "Recyclable only",
    sortBy: "Sort",
    name: "Name",
    items: "{n} items",
    noResults: "No matching items",
    recycleNote: "Recycle value = output amount × the output's sell price; what the materials are worth to you otherwise is not counted. Where an output has no sell price, only the known part is summed and marked.",
    partial: "Some outputs have no sell price",
};

const JA: Strings = {
    craft: "製作",
    recycle: "リサイクル",
    stations: "ステーション",
    requiredResources: "必要な資源",
    benchLevel: "レベル{levelNum}の{stationName}が必要です",
    recyclesInto: "リサイクル後：",
    salvagesInto: "回収後：",
    recycleTitleMultiple: "{0}個の品をリサイクル",
    recycleInfo: "{0}個のアイテムを選択中。リサイクルすれば手に入る資源：",
    source: "取得元",
    input: "材料",
    output: "取得資源",
    workshop: "ワークショップ",
    craftingMaterials: "製作用素材",
    all: "すべて",
    search: "アイテム名で検索",
    upgrade: "武器アップグレード",
    fieldCraft: "フィールド製作",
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
    noRecipe: "レシピなし",
    cycle: "循環レシピのため展開しません",
    selectHint: "左からレシピを選んでください",
    looted: "探索 / 取引",
    recipeOption: "レシピ",
    treeNote: "中間素材を展開すると、そのレシピでさらに分解します。合計は各分岐の必要数をまとめてから、1回あたりの生産数で切り上げます。",
    sources: "レシピ・リサイクル産出・売値は国服サーバー配信データ（{version}、{date} のスナップショット）、名称とアイコンは国服クライアント {version} によります。",
    sell: "売値",
    recycleValue: "リサイクル価値",
    salvageValue: "回収価値",
    diff: "差",
    verdict: "おすすめ",
    verdictSell: "売却",
    verdictRecycle: "リサイクル",
    verdictEven: "同等",
    unknown: "ゲーム内で要確認",
    unknownHint: "サーバーデータにない値です。ゲーム内での確認が必要です",
    add: "リサイクルリストに追加",
    remove: "削除",
    clear: "クリア",
    basket: "リサイクルリスト",
    basketEmpty: "行の + でリストに追加し、売却とリサイクルを比べられます。",
    sellAll: "すべて売却",
    recycleAll: "すべてリサイクル（産出を売値で換算）",
    showSalvage: "フィールド回収を表示",
    onlyRecyclable: "リサイクル可のみ",
    sortBy: "並べ替え",
    name: "名前",
    items: "{n}個のアイテム",
    noResults: "該当するアイテムがありません",
    recycleNote: "リサイクル価値＝産出数 × 産出アイテムの売値。素材としての使い道は含みません。売値のない産出がある場合は分かる分だけ合計し、印を付けます。",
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

/** Game texture drawn as a mask in currentColor (the UI glyph textures are white). */
export function MaskIcon({ src, size, className, label }: { src: string; size: number; className?: string; label?: string }) {
    return (
        <span
            aria-hidden={label ? undefined : true}
            role={label ? "img" : undefined}
            aria-label={label}
            className={cn("ar-ws-mask inline-block shrink-0", className)}
            style={{ width: size, height: size, ["--ar-mask" as string]: `url("${src}")` }}
        />
    );
}

/** Sell value with the game's coin glyph in front. */
export function Coins({ value, size = 16, className }: { value: number; size?: number; className?: string }) {
    return (
        <span className={cn("inline-flex items-center gap-1 whitespace-nowrap font-mono tabular-nums", className)}>
            <MaskIcon src={UI_ICON.coin} size={size} />
            {formatNumber(Math.round(value))}
        </span>
    );
}

/** Small item tile (no bar) from a catalog entry; its size comes from --ar-size-tile of the parent. */
export function MiniTile({ entry, className }: { entry: CatalogEntry | undefined; className?: string }) {
    if (!entry) return <span className={cn("inline-block size-[var(--ar-size-tile)] shrink-0 rounded-[8.33%] bg-[#090C19]", className)} />;
    return (
        <ItemTile
            entry={{ category: entry.category, tier: entry.tier, stackSize: 1, iconUrl: entry.iconUrl, typeIconUrl: entry.typeIconUrl }}
            bar={false}
            className={className}
        />
    );
}

/**
 * WBP_CostItems row: 48 tile + name + amount. Links to the item page and opens the
 * item tooltip, as the game's rows do on hover.
 */
export function CostRow({ id, qty, entry, extra }: { id: string; qty: number; entry: CatalogEntry | undefined; extra?: React.ReactNode }) {
    const body = (
        <>
            <span className="ar-ws-tile48"><MiniTile entry={entry} /></span>
            <span className="min-w-0 flex-1 type-ar-body font-bold"><ItemName entry={entry} id={id} /></span>
            {extra}
            <span className="font-mono type-ar-body font-bold tabular-nums">{formatNumber(qty)}</span>
        </>
    );
    const cls = "-mx-1 flex items-center gap-3 rounded-[6px] p-1";
    if (!entry) return <li className={cls}>{body}</li>;
    return (
        <li>
            <LocalizedLink
                href={`/items/${id}`}
                className={cn(cls, "hover:bg-[#CEC1B0]/60 focus-visible:outline-2 focus-visible:outline-[#090C19]")}
                {...itemTooltipProps(Number(id))}
            >
                {body}
            </LocalizedLink>
        </li>
    );
}

/** WBP_PurchaseBase amount row: round − / ×N field / round +. */
export function QuantityStepper({
    value,
    onChange,
    min = 1,
    max = 999,
    label,
    small = false,
}: {
    value: number;
    onChange: (v: number) => void;
    min?: number;
    max?: number;
    label: string;
    small?: boolean;
}) {
    const clamp = (v: number) => Math.min(max, Math.max(min, Number.isFinite(v) ? Math.round(v) : min));
    return (
        <div className={cn("ar-ws-stepper", small && "ar-ws-stepper--small")} role="group" aria-label={label}>
            <button type="button" className="ar-ws-step ar-ws-step--minus" disabled={value <= min} onClick={() => onChange(clamp(value - 1))} aria-label="−1">
                <MaskIcon src={UI_ICON.minus} size={small ? 12 : 16} />
            </button>
            <label className="ar-ws-step-field">
                <span aria-hidden="true">×</span>
                <input
                    type="number"
                    inputMode="numeric"
                    min={min}
                    max={max}
                    value={value}
                    aria-label={label}
                    onChange={(e) => onChange(clamp(e.currentTarget.valueAsNumber))}
                    onFocus={(e) => e.currentTarget.select()}
                />
            </label>
            <button type="button" className="ar-ws-step ar-ws-step--plus" disabled={value >= max} onClick={() => onChange(clamp(value + 1))} aria-label="+1">
                <MaskIcon src={UI_ICON.plus} size={small ? 12 : 16} />
            </button>
        </div>
    );
}
