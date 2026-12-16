/**
 * 商人页数据：web/data/<版本>/traders.page.<locale>.json，由
 * ArcSite/research/site_export/build_traders_data.py 生成。只在服务端读取。
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { cache } from "react";

import type { UiLocale } from "@/lib/i18n/locales";

import { getDataVersion } from "./load";
import type { DataSource, EntityRef, LocalizedText } from "./types";

export interface TraderImage {
    url: string;
    w: number;
    h: number;
}

/** 不在物品图鉴里的货架商品（头像、表情、外观等）：包体 UI 元数据的图标与品质 */
export interface OfferArt {
    iconUrl: string;
    tier: number;
}

/** 「物品价值」价格（服务端 cost.itemScrapValue）：交出符合条件的物品，物品价值合计达到 value */
export interface OfferValueCost {
    value: number;
    items: EntityRef[];
    /** 按物品分类标签限定（name 为游戏显示名） */
    tags: { tag: string; name: string | null; iconUrl?: string | null }[];
}

export interface TraderPageOffer {
    offerId: string;
    items: (EntityRef & { art?: OfferArt })[];
    valueCost: OfferValueCost | null;
    price: EntityRef[];
    /** 限购：max 件；refreshS = 86400 为每日刷新，null 为总量限购 */
    limit: { max: number; refreshS: number | null } | null;
    /** 商人等级门槛（Online.Item.Unlock.UnlockOffersTier{n}_Level），所需经验不在数据里 */
    tier: number | null;
    /** 其他解锁条件（如契约道具） */
    requires: EntityRef[];
    /** 上下架时间，北京时间 YYYY-MM-DD HH:mm */
    start: string | null;
    end: string | null;
    /** 在服务端快照 offers.json 里的下标（客户端按这个顺序遍历报价） */
    serverOrder?: number | null;
    /** 窗口满 7 天（EndDate − StartDate ≥ 604800 s）：参与「每周限定」倒计时 */
    weeklyTimer?: boolean;
}

/** 储备箱扩容一级：当前装的 BonusStashContainer、它的格数、升到下一级的物品价值价格 */
export interface StashLevel {
    assetId: string;
    slots: number;
    upgradeCost: OfferValueCost | null;
}

/** 埃尔马尔的「服务」：储备箱扩容（UStashUpgradeOfferViewData） */
export interface StashService {
    title: string | null;
    description: string | null;
    /** 「储备箱栏位+{0}」 */
    effectFormat: string | null;
    iconUrl: string | null;
    maxLevel: number;
    levels: StashLevel[];
}

export interface TraderQuestRef {
    id: string;
    title: LocalizedText | null;
    cadence: number | null;
    objectives: number;
    after: string[];
}

export interface TraderPageEntry {
    id: string;
    slug: string;
    name: LocalizedText | null;
    location: string | null;
    description: string | null;
    portrait: TraderImage | null;
    preview: TraderImage | null;
    offers: TraderPageOffer[];
    /** 只有埃尔马尔有：储备箱扩容 */
    services?: { stash?: StashService } | null;
    quests: TraderQuestRef[];
    src: { base: DataSource; offers: DataSource; quests: DataSource };
}

/** 游戏界面文字（包体字符串表，已按本语言取好） */
export interface TraderStrings {
    limitedStock: string;
    requiredResources: string;
    price: string;
    requiredItemValue: string;
    eligibleItems: string;
    dailyOffers: string;
    weeklyOffers: string;
    /** 「服务」分区标题（ID_OFFERS_SECTION_SERVICES） */
    services?: string;
    trade: string;
    purchase: string;
    /** TradeButton label, shown instead of PurchaseButton for an item-value price */
    selectItems?: string;
    locked: string;
    remainingTime: string;
    noTrades: string;
}

export interface TraderPageData {
    traders: TraderPageEntry[];
    strings: TraderStrings;
}

export const loadTraderPage = cache(async (locale: UiLocale): Promise<TraderPageData> => {
    const file = path.join(process.cwd(), "data", await getDataVersion(), `traders.page.${locale}.json`);
    return JSON.parse(await readFile(file, "utf8")) as TraderPageData;
});

/** 货架里出现的所有编号（物品格、价格、条件） */
export function offerRefIds(offers: TraderPageOffer[], services?: TraderPageEntry["services"]): Set<string> {
    const ids = new Set<string>();
    for (const o of offers) {
        [...o.items, ...o.price, ...o.requires, ...(o.valueCost?.items ?? [])].forEach((r) => ids.add(r.id));
    }
    for (const lv of services?.stash?.levels ?? []) lv.upgradeCost?.items.forEach((r) => ids.add(r.id));
    return ids;
}
