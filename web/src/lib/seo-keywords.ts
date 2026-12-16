import type { UiLocale } from "@/lib/i18n/locales";
import type { SeoPageKey } from "@/lib/seo-routes";

export interface SeoPageConfig {
    path: string;
    title: string;
    description: string;
    keywords: readonly string[];
}

export interface SeoLocaleConfig {
    titleTemplate: string;
    openGraphLocale: string;
    alternateOpenGraphLocales: readonly string[];
}

const LOCALE_CONFIGS: Record<UiLocale, SeoLocaleConfig> = {
    "zh-CN": {
        titleTemplate: "%s - ARCR.cc",
        openGraphLocale: "zh_CN",
        alternateOpenGraphLocales: ["en_US", "ja_JP"],
    },
    "en-US": {
        titleTemplate: "%s - ARCR.cc",
        openGraphLocale: "en_US",
        alternateOpenGraphLocales: ["zh_CN", "ja_JP"],
    },
    "ja-JP": {
        titleTemplate: "%s - ARCR.cc",
        openGraphLocale: "ja_JP",
        alternateOpenGraphLocales: ["zh_CN", "en_US"],
    },
};

export function getSeoLocaleConfig(locale: UiLocale): SeoLocaleConfig {
    return LOCALE_CONFIGS[locale];
}

const ROOT_SEO: Record<UiLocale, { title: string; description: string; keywords: readonly string[] }> = {
    "zh-CN": {
        title: "ARCR.cc - ARC Raiders 战术资料库与配装工具",
        description: "ARCR.cc 是面向 ARC Raiders 的现代化资料查阅与战术工具前端基底，提供物品与武器检索、ARC 机械图鉴、地图区域与配装模拟。",
        keywords: ["ARCR", "ARCR.cc", "ARC Raiders", "资料站", "数据库", "配装工具"],
    },
    "en-US": {
        title: "ARCR.cc - ARC Raiders Database & Tactical Viewer",
        description: "Modern Material 3 Expressive database and tactical toolkit for ARC Raiders — items, weapons, ARC machines, maps, traders, and loadout tools.",
        keywords: ["ARCR", "ARCR.cc", "ARC Raiders", "database", "viewer", "loadout", "items"],
    },
    "ja-JP": {
        title: "ARCR.cc - ARC Raiders データベース＆戦術ビューア",
        description: "ARC Raiders 向けのモダンなデータベース＆戦術ツール。アイテム、武器、ARC 機械、マップ、トレーダー、ロードアウトに対応。",
        keywords: ["ARCR", "ARCR.cc", "ARC Raiders", "データベース", "ビューア", "ロードアウト"],
    },
};

export function getRootSeo(locale: UiLocale) {
    return ROOT_SEO[locale];
}

const PAGE_SEO: Record<UiLocale, Record<SeoPageKey, SeoPageConfig>> = {
    "zh-CN": {
        home: {
            path: "/",
            title: "ARCR.cc - ARC Raiders 战术资料库",
            description: ROOT_SEO["zh-CN"].description,
            keywords: ROOT_SEO["zh-CN"].keywords,
        },
        items: {
            path: "/items/",
            title: "物品",
            description: "ARC Raiders 国服物品图鉴：属性、制作、用途、出售与回收。",
            keywords: ["ARC Raiders 物品", "武器图鉴", "ARCR.cc"],
        },
        arcs: {
            path: "/arcs/",
            title: "ARC 敌人",
            description: "ARC Raiders 国服 ARC 敌人部位、弱点与出现地图（建设中）。",
            keywords: ["ARC 机械", "ARC Raiders 敌人", "ARCR.cc"],
        },
        maps: {
            path: "/maps/",
            title: "交互地图",
            description: "ARC Raiders 国服 7 张交互地图：撤离点、钥匙房、容器与刷怪点（建设中）。",
            keywords: ["ARC Raiders 地图", "撤离点", "ARCR.cc"],
        },
        traders: {
            path: "/traders/",
            title: "商人",
            description: "ARC Raiders 国服商人货架、价格、限购与解锁等级（建设中）。",
            keywords: ["Speranza", "ARC Raiders 任务", "ARCR.cc"],
        },
        loadout: {
            path: "/loadout/",
            title: "配装模拟",
            description: "ARC Raiders 出击配装槽位编成与通用选择器演示。",
            keywords: ["ARC Raiders 配装", "Loadout", "ARCR.cc"],
        },
        tracker: {
            path: "/tracker/",
            title: "工作台规划",
            description: "ARC Raiders 国服工作台与废品仔升级材料规划（建设中）。",
            keywords: ["ARC Raiders 进度", "蓝图追踪", "ARCR.cc"],
        },
        weapons: {
            path: "/weapons/",
            title: "武器与改装件",
            description: "ARC Raiders 国服武器数值、升级材料、改装件与核心词条组合（建设中）。",
            keywords: ["ARC Raiders 武器", "改装件", "武器升级", "ARCR.cc"],
        },
        quests: {
            path: "/quests/",
            title: "任务",
            description: "ARC Raiders 国服任务目标、前置、奖励与任务链（建设中）。",
            keywords: ["ARC Raiders 任务", "任务攻略", "任务链", "ARCR.cc"],
        },
        skills: {
            path: "/skills/",
            title: "技能树",
            description: "ARC Raiders 国服技能树节点、前置关系与逐级效果（建设中）。",
            keywords: ["ARC Raiders 技能树", "技能加点", "天赋", "ARCR.cc"],
        },
        progression: {
            path: "/progression/",
            title: "成长与奖励",
            description: "ARC Raiders 国服等级奖励、奖励册、项目、精通与成就（建设中）。",
            keywords: ["ARC Raiders 等级", "奖励册", "奇袭者项目", "ARCR.cc"],
        },
        ranked: {
            path: "/ranked/",
            title: "段位与商城",
            description: "ARC Raiders 国服数据猎取段位、PvP 段位计分与商城商品（建设中）。",
            keywords: ["ARC Raiders 段位", "PvP 段位", "商城", "ARCR.cc"],
        },
        conditions: {
            path: "/conditions/",
            title: "地图条件",
            description: "ARC Raiders 国服地图条件说明与出现地图（建设中）。",
            keywords: ["ARC Raiders 地图条件", "天气", "地图事件", "ARCR.cc"],
        },
        calendar: {
            path: "/calendar/",
            title: "日历",
            description: "ARC Raiders 国服地图条件排期、限时货架、商城与赛季日历（建设中）。",
            keywords: ["ARC Raiders 日历", "地图条件排期", "赛季", "ARCR.cc"],
        },
        crafting: {
            path: "/crafting/",
            title: "配方计算器",
            description: "ARC Raiders 国服制作配方计算器：材料树与基础材料汇总（建设中）。",
            keywords: ["ARC Raiders 配方", "制作计算器", "材料", "ARCR.cc"],
        },
        recycle: {
            path: "/recycle/",
            title: "回收与出售",
            description: "ARC Raiders 国服物品出售价与回收产出对比（建设中）。",
            keywords: ["ARC Raiders 回收", "出售价格", "拆解", "ARCR.cc"],
        },
        breadcrumbMaps: {
            path: "/breadcrumb-maps/",
            title: "地图与日历",
            description: "ARC Raiders 国服交互地图、地图条件与日历导航。",
            keywords: ["地图与日历", "ARCR.cc"],
        },
        designSystem: {
            path: "/design-system/",
            title: "组件与交互规范",
            description: "ARCR.cc Material 3 Expressive 通用弹窗、通用筛选器与基础组件总览。",
            keywords: ["Design System", "Material 3 Expressive", "ARCR.cc"],
        },
        about: {
            path: "/about/",
            title: "关于 ARCR.cc",
            description: "了解 ARCR.cc 项目架构、设计体系与后续内容规划。",
            keywords: ["关于 ARCR.cc", "ARC Raiders Viewer"],
        },
        leave: {
            path: "/leave/",
            title: "离开 ARCR.cc",
            description: "外部链接跳转安全确认。",
            keywords: ["ARCR.cc"],
        },
        breadcrumbDatabase: {
            path: "/breadcrumb-database/",
            title: "图鉴",
            description: "ARC Raiders 核心资料模块导航。",
            keywords: ["资料库", "ARCR.cc"],
        },
        breadcrumbTools: {
            path: "/breadcrumb-tools/",
            title: "工具",
            description: "ARC Raiders 战术辅助工具导航。",
            keywords: ["战术工具", "ARCR.cc"],
        },
        breadcrumbSystem: {
            path: "/breadcrumb-system/",
            title: "系统与设计",
            description: "ARCR.cc 设计系统与站点说明。",
            keywords: ["系统与设计", "ARCR.cc"],
        },
    },
    "en-US": {
        home: {
            path: "/",
            title: "ARCR.cc - ARC Raiders Tactical Database",
            description: ROOT_SEO["en-US"].description,
            keywords: ROOT_SEO["en-US"].keywords,
        },
        items: {
            path: "/items/",
            title: "Items",
            description: "ARC Raiders CN item database: stats, crafting, uses, sell prices, and recycling.",
            keywords: ["ARC Raiders items", "weapons", "ARCR.cc"],
        },
        arcs: {
            path: "/arcs/",
            title: "ARC Enemies",
            description: "ARC Raiders CN ARC enemy parts, weakpoints, and maps (in progress).",
            keywords: ["ARC machines", "ARC Raiders enemies", "ARCR.cc"],
        },
        maps: {
            path: "/maps/",
            title: "Interactive Maps",
            description: "ARC Raiders CN interactive maps: extracts, key rooms, containers, and spawns (in progress).",
            keywords: ["ARC Raiders maps", "extraction", "ARCR.cc"],
        },
        traders: {
            path: "/traders/",
            title: "Traders",
            description: "ARC Raiders CN trader stock, prices, limits, and unlock tiers (in progress).",
            keywords: ["Speranza", "ARC Raiders quests", "ARCR.cc"],
        },
        loadout: {
            path: "/loadout/",
            title: "Loadout Builder",
            description: "Interactive raid loadout slot builder powered by the universal selector modal.",
            keywords: ["ARC Raiders loadout", "builder", "ARCR.cc"],
        },
        tracker: {
            path: "/tracker/",
            title: "Workbench Planner",
            description: "ARC Raiders CN workbench and Scrappy upgrade planner (in progress).",
            keywords: ["ARC Raiders tracker", "blueprints", "ARCR.cc"],
        },
        weapons: {
            path: "/weapons/",
            title: "Weapons & Mods",
            description: "ARC Raiders CN weapon stats, upgrade materials, mods, and core affix combos (in progress).",
            keywords: ["ARC Raiders weapons", "weapon mods", "weapon upgrades", "ARCR.cc"],
        },
        quests: {
            path: "/quests/",
            title: "Quests",
            description: "ARC Raiders CN quest objectives, prerequisites, rewards, and chains (in progress).",
            keywords: ["ARC Raiders quests", "quest guide", "quest chain", "ARCR.cc"],
        },
        skills: {
            path: "/skills/",
            title: "Skill Tree",
            description: "ARC Raiders CN skill tree nodes, prerequisites, and per-level effects (in progress).",
            keywords: ["ARC Raiders skill tree", "skill build", "talents", "ARCR.cc"],
        },
        progression: {
            path: "/progression/",
            title: "Progression",
            description: "ARC Raiders CN level rewards, reward books, projects, mastery, and achievements (in progress).",
            keywords: ["ARC Raiders levels", "reward book", "raider projects", "ARCR.cc"],
        },
        ranked: {
            path: "/ranked/",
            title: "Ranked & Store",
            description: "ARC Raiders CN data hunt ranks, PvP tier scoring, and store products (in progress).",
            keywords: ["ARC Raiders ranked", "PvP tiers", "store", "ARCR.cc"],
        },
        conditions: {
            path: "/conditions/",
            title: "Map Conditions",
            description: "ARC Raiders CN map condition descriptions and maps (in progress).",
            keywords: ["ARC Raiders map conditions", "weather", "map events", "ARCR.cc"],
        },
        calendar: {
            path: "/calendar/",
            title: "Calendar",
            description: "ARC Raiders CN map condition schedule, limited stock, store, and season calendar (in progress).",
            keywords: ["ARC Raiders calendar", "map condition schedule", "seasons", "ARCR.cc"],
        },
        crafting: {
            path: "/crafting/",
            title: "Crafting Calculator",
            description: "ARC Raiders CN crafting calculator: material tree and base totals (in progress).",
            keywords: ["ARC Raiders recipes", "crafting calculator", "materials", "ARCR.cc"],
        },
        recycle: {
            path: "/recycle/",
            title: "Recycle & Sell",
            description: "ARC Raiders CN item sell prices and recycle yields compared (in progress).",
            keywords: ["ARC Raiders recycle", "sell prices", "salvage", "ARCR.cc"],
        },
        breadcrumbMaps: {
            path: "/breadcrumb-maps/",
            title: "Maps & Calendar",
            description: "ARC Raiders CN interactive maps, map conditions, and calendar.",
            keywords: ["Maps & Calendar", "ARCR.cc"],
        },
        designSystem: {
            path: "/design-system/",
            title: "Design System",
            description: "Interactive showcase of ARCR.cc Material 3 Expressive primitives, universal modals, and universal filters.",
            keywords: ["Design System", "Material 3 Expressive", "ARCR.cc"],
        },
        about: {
            path: "/about/",
            title: "About ARCR.cc",
            description: "Architecture, Material 3 Expressive design system, and roadmap for ARCR.cc.",
            keywords: ["About ARCR.cc", "ARC Raiders Viewer"],
        },
        leave: {
            path: "/leave/",
            title: "Leaving ARCR.cc",
            description: "External link confirmation.",
            keywords: ["ARCR.cc"],
        },
        breadcrumbDatabase: {
            path: "/breadcrumb-database/",
            title: "Database",
            description: "ARC Raiders database modules.",
            keywords: ["Database", "ARCR.cc"],
        },
        breadcrumbTools: {
            path: "/breadcrumb-tools/",
            title: "Tools",
            description: "ARC Raiders tactical tools.",
            keywords: ["Tools", "ARCR.cc"],
        },
        breadcrumbSystem: {
            path: "/breadcrumb-system/",
            title: "System & Design",
            description: "ARCR.cc design system and site info.",
            keywords: ["System", "ARCR.cc"],
        },
    },
    "ja-JP": {
        home: {
            path: "/",
            title: "ARCR.cc - ARC Raiders 戦術データベース",
            description: ROOT_SEO["ja-JP"].description,
            keywords: ROOT_SEO["ja-JP"].keywords,
        },
        items: {
            path: "/items/",
            title: "アイテム",
            description: "ARC Raiders 中国版アイテム図鑑：性能、クラフト、用途、売却、リサイクル。",
            keywords: ["ARC Raiders アイテム", "武器", "ARCR.cc"],
        },
        arcs: {
            path: "/arcs/",
            title: "ARC の敵",
            description: "ARC Raiders 中国版 ARC の部位、弱点、出現マップ（準備中）。",
            keywords: ["ARC 機械", "ARC Raiders 敵", "ARCR.cc"],
        },
        maps: {
            path: "/maps/",
            title: "インタラクティブマップ",
            description: "ARC Raiders 中国版インタラクティブマップ：脱出地点、鍵部屋、コンテナ（準備中）。",
            keywords: ["ARC Raiders マップ", "ARCR.cc"],
        },
        traders: {
            path: "/traders/",
            title: "商人",
            description: "ARC Raiders 中国版の商人の品揃え、価格、制限、解放ランク（準備中）。",
            keywords: ["Speranza", "ARC Raiders タスク", "ARCR.cc"],
        },
        loadout: {
            path: "/loadout/",
            title: "ロードアウト編成",
            description: "汎用セレクターモーダルを活用したレイド装備スロットシミュレーター。",
            keywords: ["ARC Raiders ロードアウト", "ARCR.cc"],
        },
        tracker: {
            path: "/tracker/",
            title: "作業台プランナー",
            description: "ARC Raiders 中国版の作業台・スクラッピー強化プランナー（準備中）。",
            keywords: ["ARC Raiders トラッカー", "ARCR.cc"],
        },
        weapons: {
            path: "/weapons/",
            title: "武器と改造パーツ",
            description: "ARC Raiders 中国版の武器性能、強化素材、改造パーツ、コア効果（準備中）。",
            keywords: ["ARC Raiders 武器", "改造パーツ", "武器強化", "ARCR.cc"],
        },
        quests: {
            path: "/quests/",
            title: "任務",
            description: "ARC Raiders 中国版の任務目標、前提条件、報酬、任務チェーン（準備中）。",
            keywords: ["ARC Raiders 任務", "任務攻略", "任務チェーン", "ARCR.cc"],
        },
        skills: {
            path: "/skills/",
            title: "スキルツリー",
            description: "ARC Raiders 中国版のスキルツリー、前提関係、レベル別効果（準備中）。",
            keywords: ["ARC Raiders スキルツリー", "スキル振り", "タレント", "ARCR.cc"],
        },
        progression: {
            path: "/progression/",
            title: "成長と報酬",
            description: "ARC Raiders 中国版のレベル報酬、報酬ブック、プロジェクト、熟練度、実績（準備中）。",
            keywords: ["ARC Raiders レベル", "報酬ブック", "レイダープロジェクト", "ARCR.cc"],
        },
        ranked: {
            path: "/ranked/",
            title: "ランクとストア",
            description: "ARC Raiders 中国版のデータハントランク、PvP スコア、ストア商品（準備中）。",
            keywords: ["ARC Raiders ランク", "PvP ランク", "ストア", "ARCR.cc"],
        },
        conditions: {
            path: "/conditions/",
            title: "マップ条件",
            description: "ARC Raiders 中国版のマップ条件と出現マップ（準備中）。",
            keywords: ["ARC Raiders マップ条件", "天候", "マップイベント", "ARCR.cc"],
        },
        calendar: {
            path: "/calendar/",
            title: "カレンダー",
            description: "ARC Raiders 中国版のマップ条件予定、期間限定品、ストア、シーズン（準備中）。",
            keywords: ["ARC Raiders カレンダー", "マップ条件", "シーズン", "ARCR.cc"],
        },
        crafting: {
            path: "/crafting/",
            title: "クラフト計算機",
            description: "ARC Raiders 中国版のクラフト計算機：素材ツリーと合計（準備中）。",
            keywords: ["ARC Raiders レシピ", "クラフト計算機", "素材", "ARCR.cc"],
        },
        recycle: {
            path: "/recycle/",
            title: "リサイクルと売却",
            description: "ARC Raiders 中国版の売却価格とリサイクル産出の比較（準備中）。",
            keywords: ["ARC Raiders リサイクル", "売却価格", "分解", "ARCR.cc"],
        },
        breadcrumbMaps: {
            path: "/breadcrumb-maps/",
            title: "マップとカレンダー",
            description: "ARC Raiders 中国版のマップ、マップ条件、カレンダー。",
            keywords: ["マップとカレンダー", "ARCR.cc"],
        },
        designSystem: {
            path: "/design-system/",
            title: "デザインシステム",
            description: "ARCR.cc Material 3 Expressive コンポーネント・汎用モーダル・汎用フィルター一覧。",
            keywords: ["Design System", "ARCR.cc"],
        },
        about: {
            path: "/about/",
            title: "ARCR.cc について",
            description: "ARCR.cc の設計思想、技術スタック、今後のロードマップ。",
            keywords: ["ARCR.cc について", "ARC Raiders Viewer"],
        },
        leave: {
            path: "/leave/",
            title: "外部サイトへ移動",
            description: "外部リンクの確認画面。",
            keywords: ["ARCR.cc"],
        },
        breadcrumbDatabase: {
            path: "/breadcrumb-database/",
            title: "図鑑",
            description: "ARC Raiders データベースモジュール一覧。",
            keywords: ["データベース", "ARCR.cc"],
        },
        breadcrumbTools: {
            path: "/breadcrumb-tools/",
            title: "ツール",
            description: "ARC Raiders 戦術支援ツール一覧。",
            keywords: ["戦術ツール", "ARCR.cc"],
        },
        breadcrumbSystem: {
            path: "/breadcrumb-system/",
            title: "システム＆デザイン",
            description: "ARCR.cc デザインシステムとサイト情報。",
            keywords: ["システム", "ARCR.cc"],
        },
    },
};

export function getPageSeo(pageKey: SeoPageKey, locale: UiLocale): SeoPageConfig {
    return PAGE_SEO[locale][pageKey];
}
