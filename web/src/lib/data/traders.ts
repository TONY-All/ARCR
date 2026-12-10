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

export interface TraderPageOffer {
    offerId: string;
    items: EntityRef[];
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
    quests: TraderQuestRef[];
    src: { base: DataSource; offers: DataSource; quests: DataSource };
}

/** 游戏界面文字（包体字符串表，已按本语言取好） */
export interface TraderStrings {
    limitedStock: string;
    requiredResources: string;
    price: string;
    dailyOffers: string;
    weeklyOffers: string;
    trade: string;
    purchase: string;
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
export function offerRefIds(offers: TraderPageOffer[]): Set<string> {
    const ids = new Set<string>();
    for (const o of offers) {
        [...o.items, ...o.price, ...o.requires].forEach((r) => ids.add(r.id));
    }
    return ids;
}
