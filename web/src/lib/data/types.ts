/**
 * 站点数据的类型，对应 ArcSite/research/site_export/build_site_data.py 的输出（web/data/<版本>/）。
 * 主键统一是 gameAssetId（字符串，可能为负数）。
 */
import type { UiLocale } from "@/lib/i18n/locales";

/** 数据来源：client = 包体解析；server@<日期> = 服务端下发；inferred = 推断；unverified = 未核实。 */
export type DataSource = "client" | `server@${string}` | "inferred" | "unverified";

/** 带实际语言的文本。缺对应语言时回退，lang 标明原文是哪种语言。 */
export interface LocalizedText {
    text: string;
    lang: UiLocale;
}

export interface EntityRef {
    id: string;
    name: LocalizedText | null;
    qty?: number;
    /** 商人等级门槛（只有级别，所需经验不在数据里） */
    traderTier?: number;
    /** 没有显示名时的持久化标签 */
    tag?: string;
    /** 配方解锁标记：由哪个工坊报价发放 */
    unlockedBy?: { offerId: string; cost: { id: string; qty: number }[] };
}

export type ItemCategory =
    | "material" | "weapon" | "blueprint" | "mod" | "augment" | "consumable" | "throwable"
    | "deployable" | "gadget" | "currency" | "shield" | "ammo" | "misc";

export type Rarity = 1 | 2 | 3 | 4 | 5;

export interface ItemIndexEntry {
    id: string;
    name: LocalizedText | null;
    category: ItemCategory;
    rarity: Rarity | null;
    /** 武器阶级 I–IV（包体 UpgradeLevel） */
    level: number | null;
    /** 图标贴图名（如 T_UI_Icon_HealingHoT_Small），资源路径由资源清单解析 */
    icon: string | null;
    /** 底栏类型图标的贴图名（TinyIcon，否则分类标签的图标；游戏规则见 build_site_data.type_icon） */
    typeIcon?: string | null;
    weightKg: number | null;
    stack: number | null;
    sellCoins: number | null;
    craftable: boolean;
    has3d: boolean;
    tags: string[];
    /** 悬停提示框里由包体决定的内容（build_site_data.tooltip），已按本语言取好文本 */
    tooltip?: ItemTooltipData | null;
    /** 蓝图解锁的配方：所制作的物品与材料（游戏把蓝图的图标、描述换成所制作物品的，提示框列「需要资源」） */
    recipe?: { produces: string; inputs: { id: string; qty: number }[] } | null;
}

/** 游戏提示框 WBP_ItemInfoContentPane 的数据部分 */
export interface ItemTooltipData {
    /** 类别标签名（DA_ItemDisplayTagMetaData 的 DisplayName） */
    tagLabel?: string;
    /** 信息框（Traits 中 DisplayType = InfoBox） */
    info?: string[];
    /** 属性行：游戏代码算出的行（武器弹药类型 / 弹匣容量，强化最大配装重量 / 护盾兼容性）在前，
        Traits 中 DisplayType = Default 的行在后。i = 数值前的小图标（贴图名；目录里换成资源地址） */
    stats?: { h: string; v: string; i?: string | null }[];
    /** 效果行（ItemEffectData）：t = pos / neg / text；有 r 时左标题右数值，否则 l 为整行 */
    effects?: { t: "pos" | "neg" | "text"; l: string; r?: string }[];
    /** 「可发现于」（ThemesSection）：UI.ItemClassification.Theme.* 的显示名与图标（贴图名；目录里换成资源地址） */
    themes?: { l: string; i: string | null }[];
    /** 效果区标题（UpgradeModifiersText「升级修正」，可升级武器才有） */
    effectsTitle?: string;
    /** 配件槽（WBP_InventoryModSlotContainer）：各槽的空栏位图标（贴图名 → 资源地址） */
    mods?: string[];
    /** 强化的栏位布局（WBP_AugmentMiniPreview）：图标为贴图名 → 资源地址 */
    loadout?: {
        weapons: number; backpack: number; belt: number; aux: number; safe: number;
        augIcon: string | null; armorIcon: string | null; weaponIcon: string | null; backpackIcon: string | null;
        beltIcon: string | null; auxIcon: string | null; safeIcon: string | null;
    };
}

export interface RecipeView {
    offerId: string;
    station: EntityRef;
    stationLevel: number | null;
    inputs: EntityRef[];
    outputs: EntityRef[];
    requires: EntityRef[];
    src: DataSource;
}

export interface UsedInEntry {
    kind: "craft" | "field" | "upgrade" | "trade";
    target: EntityRef;
    qty: number;
    trader?: EntityRef;
}

export interface SoldByEntry {
    trader: EntityRef;
    price: EntityRef[];
    qty: number | null;
    dailyLimit: number | null;
    requires: EntityRef[];
    /** 北京时间字符串（YYYY-MM-DD HH:mm），null 表示不限时 */
    start: string | null;
    end: string | null;
    src: DataSource;
}

export interface ItemDetail {
    id: string;
    description: LocalizedText | null;
    craft: RecipeView[];
    recycle: EntityRef[];
    salvage: EntityRef[];
    sellCoins: number | null;
    repair: { cost: EntityRef[]; durability: number | null } | null;
    upgrade: { to: EntityRef; cost: EntityRef[]; src: DataSource } | null;
    usedIn: UsedInEntry[];
    soldBy: SoldByEntry[];
    src: { base: DataSource; economy: DataSource };
}

export interface TraderOffer {
    offerId: string;
    items: EntityRef[];
    price: EntityRef[];
    dailyLimit: number | null;
    requires: EntityRef[];
    start: string | null;
    end: string | null;
    order: number | null;
}

export interface Trader {
    id: string;
    name: LocalizedText | null;
    offers: TraderOffer[];
    src: DataSource;
}

export interface DataManifest {
    version: string;
    builtAt: string;
    sources: Record<string, string>;
    locales: UiLocale[];
    localeNotes: Partial<Record<UiLocale, string>>;
    counts: Record<string, number>;
    files: { file: string; bytes: number; sha256: string }[];
}
