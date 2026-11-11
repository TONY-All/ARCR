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
            title: "物品与武器",
            description: "ARC Raiders 武器、装备、战术道具与制作材料多维筛选目录。",
            keywords: ["ARC Raiders 物品", "武器图鉴", "ARCR.cc"],
        },
        arcs: {
            path: "/arcs/",
            title: "ARC 机械",
            description: "ARC 机械单位威胁等级、弱点部位与掉落物索引（预留模块）。",
            keywords: ["ARC 机械", "ARC Raiders 敌人", "ARCR.cc"],
        },
        maps: {
            path: "/maps/",
            title: "地图与区域",
            description: "铁锈地带地表战区、撤离点与资源点分布视图（预留模块）。",
            keywords: ["ARC Raiders 地图", "撤离点", "ARCR.cc"],
        },
        traders: {
            path: "/traders/",
            title: "商人与任务",
            description: "Speranza 地下据点商人、契约任务与兑换目录（预留模块）。",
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
            title: "进度追踪",
            description: "工作台升级、蓝图收集与任务进度追踪（预留模块）。",
            keywords: ["ARC Raiders 进度", "蓝图追踪", "ARCR.cc"],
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
            title: "资料库",
            description: "ARC Raiders 核心资料模块导航。",
            keywords: ["资料库", "ARCR.cc"],
        },
        breadcrumbTools: {
            path: "/breadcrumb-tools/",
            title: "战术工具",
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
            title: "Items & Weapons",
            description: "Multi-dimensional filterable catalog of ARC Raiders weapons, gear, gadgets, and salvage materials.",
            keywords: ["ARC Raiders items", "weapons", "ARCR.cc"],
        },
        arcs: {
            path: "/arcs/",
            title: "ARC Machines",
            description: "Threat classes, weakpoints, and loot tables for ARC machines (reserved module).",
            keywords: ["ARC machines", "ARC Raiders enemies", "ARCR.cc"],
        },
        maps: {
            path: "/maps/",
            title: "Maps & Zones",
            description: "Rust Belt surface zones, extraction points, and Points of Interest (reserved module).",
            keywords: ["ARC Raiders maps", "extraction", "ARCR.cc"],
        },
        traders: {
            path: "/traders/",
            title: "Traders & Quests",
            description: "Speranza traders, contracts, and crafting recipes (reserved module).",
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
            title: "Progress Tracker",
            description: "Workshop upgrades, blueprint checklist, and contract progression tracker (reserved module).",
            keywords: ["ARC Raiders tracker", "blueprints", "ARCR.cc"],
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
            title: "Tactical Tools",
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
            title: "アイテム＆武器",
            description: "ARC Raiders の武器・装備・ガジェット・素材の汎用フィルター対応カタログ。",
            keywords: ["ARC Raiders アイテム", "武器", "ARCR.cc"],
        },
        arcs: {
            path: "/arcs/",
            title: "ARC 機械",
            description: "ARC 機械ユニットの脅威度、弱点、ドロップ情報（予約モジュール）。",
            keywords: ["ARC 機械", "ARC Raiders 敵", "ARCR.cc"],
        },
        maps: {
            path: "/maps/",
            title: "マップ＆エリア",
            description: "ラストベルト地表エリア、脱出地点、POI ビューア（予約モジュール）。",
            keywords: ["ARC Raiders マップ", "ARCR.cc"],
        },
        traders: {
            path: "/traders/",
            title: "トレーダー＆タスク",
            description: "Speranza のトレーダー、契約タスク、クラフトレシピ（予約モジュール）。",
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
            title: "進行トラッカー",
            description: "ワークショップ強化、設計図収集、タスク進行管理（予約モジュール）。",
            keywords: ["ARC Raiders トラッカー", "ARCR.cc"],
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
            title: "データベース",
            description: "ARC Raiders データベースモジュール一覧。",
            keywords: ["データベース", "ARCR.cc"],
        },
        breadcrumbTools: {
            path: "/breadcrumb-tools/",
            title: "戦術ツール",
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
