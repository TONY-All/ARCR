import type { ItemTooltipData } from "@/lib/data/types";
import type { UiLocale } from "@/lib/i18n/locales";

/** Catalog categories (the site data's ItemCategory; the sample entries use a subset). */
export type CatalogCategory =
    | "material" | "weapon" | "blueprint" | "mod" | "augment" | "consumable" | "throwable"
    | "deployable" | "gadget" | "currency" | "shield" | "ammo" | "misc";
/** 0 = no quality level in the game data (blueprints, currencies, …). */
export type RarityTier = 0 | 1 | 2 | 3 | 4 | 5;
export type LoadoutSlotKind = "primary" | "secondary" | "shield" | "gadget" | "consumable";

export interface SampleCatalogEntry {
    id: number;
    code: string;
    category: CatalogCategory;
    slot?: LoadoutSlotKind;
    tier: RarityTier;
    weightKg: number;
    salvageValue: number;
    stackSize: number;
    craftable: boolean;
    spoiler?: boolean;
    names: Record<UiLocale, string>;
    tags: string[];
    schemaNotes: Record<UiLocale, string>;
    /** Item art (WebP under /assets/<data version>/icons/); the category glyph stands in without it. */
    iconUrl?: string;
    /** 底栏类型图标（游戏原图，白色单色，由 CSS 染成 Primary） */
    typeIconUrl?: string;
    /** Game tooltip content per UI language (category label, info boxes, stats, effects). */
    tooltips?: Partial<Record<UiLocale, ItemTooltipData | null>>;
    /** "Recycles into" tiles in the tooltip (workbench recycle outputs). */
    recycle?: { id: number; tier: RarityTier; iconUrl?: string }[];
    /** Blueprints: the materials of the recipe they unlock (tooltip "Required Resources"). */
    recipeInputs?: { id: number; category: CatalogCategory; tier: RarityTier; iconUrl?: string; names: Record<UiLocale, string>; qty: number }[];
    /** Rank in the game's stash category order (0 = first); items in none of its categories sort last. */
    stashCategoryRank?: number;
    /** 阶级图标（T_UI_Icon_System_Tiers 的第 level 格） */
    levelIconUrl?: string;
    /** Weapon tier I–IV, shown as a Roman numeral in the tile bar. */
    level?: number;
}

/**
 * Reserved placeholder dataset demonstrating ARCR.cc's universal filter drawer,
 * boolean query parser, URL filter sync, and universal detail / selector modals.
 * Replace with live ARC Raiders JSON / API loader when domain data is connected.
 */
export const SAMPLE_CATALOG_ITEMS: readonly SampleCatalogEntry[] = [
    {
        id: 101,
        code: "SLOT-WPN-01",
        category: "weapon",
        slot: "primary",
        tier: 3,
        weightKg: 4.2,
        salvageValue: 1850,
        stackSize: 1,
        craftable: true,
        names: {
            "zh-CN": "[占位] 突击步枪数据槽 A",
            "en-US": "[Placeholder] Assault Rifle Slot A",
            "ja-JP": "[予約枠] アサルトライフル A",
        },
        tags: ["rifle", "medium-ammo", "primary", "weapon"],
        schemaNotes: {
            "zh-CN": "预留主武器字段：弹药类型、射速、弹匣容量、配件槽位与工作台配方。",
            "en-US": "Reserved primary weapon schema: ammo type, RPM, magazine size, attachment slots, and recipe.",
            "ja-JP": "メイン武器データ枠：弾薬種別、連射速度、装弾数、アタッチメント枠、レシピ。",
        },
    },
    {
        id: 102,
        code: "SLOT-WPN-02",
        category: "weapon",
        slot: "primary",
        tier: 4,
        weightKg: 5.6,
        salvageValue: 3200,
        stackSize: 1,
        craftable: true,
        names: {
            "zh-CN": "[占位] 重型战斗步枪数据槽 B",
            "en-US": "[Placeholder] Heavy Battle Rifle Slot B",
            "ja-JP": "[予約枠] ヘビーバトルライフル B",
        },
        tags: ["rifle", "heavy-ammo", "armor-piercing", "primary", "weapon"],
        schemaNotes: {
            "zh-CN": "预留对 ARC 装甲穿透倍率、后坐力曲线与耐久消耗参数。",
            "en-US": "Reserved ARC armor penetration multiplier, recoil profile, and durability burn rate.",
            "ja-JP": "対 ARC 装甲貫通倍率、反動プロファイル、耐久消費パラメータ枠。",
        },
    },
    {
        id: 103,
        code: "SLOT-WPN-03",
        category: "weapon",
        slot: "secondary",
        tier: 2,
        weightKg: 1.8,
        salvageValue: 780,
        stackSize: 1,
        craftable: true,
        names: {
            "zh-CN": "[占位] 战术手枪数据槽 C",
            "en-US": "[Placeholder] Tactical Sidearm Slot C",
            "ja-JP": "[予約枠] タクティカルサイドアーム C",
        },
        tags: ["pistol", "sidearm", "light-ammo", "secondary", "weapon"],
        schemaNotes: {
            "zh-CN": "预留副武器快速拔枪时间与轻型弹药消耗参数。",
            "en-US": "Reserved sidearm draw speed, ADS handling, and light ammo economy fields.",
            "ja-JP": "サブ武器の取り回し速度・ADS 性能・軽量弾薬データ枠。",
        },
    },
    {
        id: 104,
        code: "SLOT-WPN-04",
        category: "weapon",
        slot: "primary",
        tier: 5,
        weightKg: 6.4,
        salvageValue: 5400,
        stackSize: 1,
        craftable: false,
        spoiler: true,
        names: {
            "zh-CN": "[前瞻占位] 原型磁轨武器槽 X",
            "en-US": "[Preview Slot] Prototype Rail Weapon X",
            "ja-JP": "[プレビュー枠] 試作レールウェポン X",
        },
        tags: ["railgun", "energy", "prototype", "primary", "weapon"],
        schemaNotes: {
            "zh-CN": "用于测试“显示未实装 / 前瞻条目”开关过滤逻辑的示例条目。",
            "en-US": "Sample preview entry used to verify the Show Unreleased / Preview toggle filter.",
            "ja-JP": "未実装・プレビュー表示切り替えフィルター検証用のサンプル項目。",
        },
    },
    {
        id: 201,
        code: "SLOT-SHD-01",
        category: "shield",
        slot: "shield",
        tier: 2,
        weightKg: 2.5,
        salvageValue: 950,
        stackSize: 1,
        craftable: true,
        names: {
            "zh-CN": "[占位] 轻型能量护盾模组 I",
            "en-US": "[Placeholder] Light Shield Module I",
            "ja-JP": "[予約枠] ライトシールドモジュール I",
        },
        tags: ["shield", "light", "defense"],
        schemaNotes: {
            "zh-CN": "预留护盾容量、充能延迟与伤害减免百分比字段。",
            "en-US": "Reserved shield charge capacity, recharge delay, and mitigation percentage.",
            "ja-JP": "シールド容量、リチャージ遅延、ダメージ軽減率データ枠。",
        },
    },
    {
        id: 202,
        code: "SLOT-SHD-02",
        category: "shield",
        slot: "shield",
        tier: 4,
        weightKg: 4.8,
        salvageValue: 2900,
        stackSize: 1,
        craftable: true,
        names: {
            "zh-CN": "[占位] 重型偏导护盾模组 III",
            "en-US": "[Placeholder] Heavy Deflector Shield III",
            "ja-JP": "[予約枠] ヘビーディフレクターシールド III",
        },
        tags: ["shield", "heavy", "defense"],
        schemaNotes: {
            "zh-CN": "预留高容量护盾对移动速度影响与充能电池消耗比。",
            "en-US": "Reserved heavy shield mobility penalty and shield recharger efficiency fields.",
            "ja-JP": "高容量シールドの移動速度補正およびバッテリー効率データ枠。",
        },
    },
    {
        id: 301,
        code: "SLOT-GDG-01",
        category: "gadget",
        slot: "gadget",
        tier: 3,
        weightKg: 0.9,
        salvageValue: 1100,
        stackSize: 3,
        craftable: true,
        names: {
            "zh-CN": "[占位] 滑索部署器战术槽",
            "en-US": "[Placeholder] Zipline Deployer Gadget",
            "ja-JP": "[予約枠] ジップライン展開ガジェット",
        },
        tags: ["gadget", "mobility", "zipline", "utility"],
        schemaNotes: {
            "zh-CN": "预留战术道具最大部署距离、冷却时间与可回收性字段。",
            "en-US": "Reserved deployment range, cooldown timer, and squad traversal properties.",
            "ja-JP": "最大展開距離、クールダウン、回収可否フラグのデータ枠。",
        },
    },
    {
        id: 302,
        code: "SLOT-GDG-02",
        category: "gadget",
        slot: "gadget",
        tier: 3,
        weightKg: 0.6,
        salvageValue: 1250,
        stackSize: 2,
        craftable: true,
        names: {
            "zh-CN": "[占位] EMP 脉冲诱饵装置",
            "en-US": "[Placeholder] EMP Decoy Emitter",
            "ja-JP": "[予約枠] EMP デコイ発生器",
        },
        tags: ["gadget", "emp", "arc", "decoy"],
        schemaNotes: {
            "zh-CN": "预留对 ARC 无人机与地面单位的瘫痪半径及持续秒数。",
            "en-US": "Reserved ARC sensor disruption radius and stun duration against aerial units.",
            "ja-JP": "対 ARC センサー妨害半径およびスタン持続時間データ枠。",
        },
    },
    {
        id: 401,
        code: "SLOT-MAT-01",
        category: "material",
        tier: 1,
        weightKg: 0.3,
        salvageValue: 240,
        stackSize: 20,
        craftable: false,
        names: {
            "zh-CN": "[占位] 基础金属零件样本",
            "en-US": "[Placeholder] Basic Metal Parts Sample",
            "ja-JP": "[予約枠] 基本金属パーツサンプル",
        },
        tags: ["material", "salvage", "parts", "common"],
        schemaNotes: {
            "zh-CN": "预留材料拆解来源（Recycle From）与工作台升级需求反查关联。",
            "en-US": "Reserved salvage source list and reverse lookup for workshop upgrade requirements.",
            "ja-JP": "分解元アイテム一覧およびワークショップ強化必要数の逆引きデータ枠。",
        },
    },
    {
        id: 402,
        code: "SLOT-MAT-02",
        category: "material",
        tier: 4,
        weightKg: 1.2,
        salvageValue: 2600,
        stackSize: 5,
        craftable: false,
        names: {
            "zh-CN": "[占位] ARC 核心伺服单元样本",
            "en-US": "[Placeholder] ARC Core Servo Sample",
            "ja-JP": "[予約枠] ARC コアサーボサンプル",
        },
        tags: ["material", "arc", "core", "epic"],
        schemaNotes: {
            "zh-CN": "预留掉落自哪些 ARC 机械单位及地表高危区域刷新权重。",
            "en-US": "Reserved drop-rate mapping from ARC machine classes and high-tier zones.",
            "ja-JP": "ドロップ元の ARC 機械クラスおよび高危険度エリア出現率データ枠。",
        },
    },
    {
        id: 501,
        code: "SLOT-CSM-01",
        category: "consumable",
        slot: "consumable",
        tier: 2,
        weightKg: 0.4,
        salvageValue: 420,
        stackSize: 5,
        craftable: true,
        names: {
            "zh-CN": "[占位] 快速战地医疗注射器",
            "en-US": "[Placeholder] Field Med Injector",
            "ja-JP": "[予約枠] フィールド医療インジェクター",
        },
        tags: ["consumable", "heal", "medical"],
        schemaNotes: {
            "zh-CN": "预留使用耗时、瞬时回复量与持续恢复速率参数。",
            "en-US": "Reserved activation time, instant HP restore, and heal-over-time rate.",
            "ja-JP": "使用時間、即時回復量、継続回復レートデータ枠。",
        },
    },
    {
        id: 502,
        code: "SLOT-CSM-02",
        category: "consumable",
        slot: "consumable",
        tier: 3,
        weightKg: 0.5,
        salvageValue: 860,
        stackSize: 5,
        craftable: true,
        names: {
            "zh-CN": "[占位] 高效护盾充能电芯",
            "en-US": "[Placeholder] Surge Shield Recharger",
            "ja-JP": "[予約枠] サージシールドリチャージャー",
        },
        tags: ["consumable", "shield", "battery", "recharge"],
        schemaNotes: {
            "zh-CN": "预留护盾充能数值与战斗中使用减速系数。",
            "en-US": "Reserved shield charge restoration amount and movement speed modifier while channeling.",
            "ja-JP": "シールド回復量および使用中の移動速度補正データ枠。",
        },
    },
];

/** Rarity block classes (DESIGN.md 2.2); always pair with a tier name or number. */
export const TIER_BADGE_CLASSES: Record<RarityTier, string> = {
    0: "ar-rarity-0",
    1: "ar-rarity-1",
    2: "ar-rarity-2",
    3: "ar-rarity-3",
    4: "ar-rarity-4",
    5: "ar-rarity-5",
};
