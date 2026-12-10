/**
 * 工作台数据：配方计算器（/crafting）与回收出售（/recycle）共用。
 * 只在服务端调用。全部取自站点数据 items.detail（build_site_data.py 的输出）：
 *   - craft：服务端下发的工作台 / 局内制作配方（src = server@日期）
 *   - upgrade：武器升阶（上一阶 + 材料 → 下一阶），同为服务端下发
 *   - recycle / salvage / sellCoins：工作台回收产出、局内拆解产出、出售价，同为服务端下发
 * 这里不补任何第三方数值；数据里没有的字段保持空，由界面标「需游戏内采集」。
 */
import { SUPPORTED_UI_LOCALES, type UiLocale } from "@/lib/i18n/locales";

import { getDataVersion, loadItemDetails } from "./load";
import type { DataSource } from "./types";

export interface Qty {
    id: string;
    qty: number;
}

/** 一种工作台（同名不同等级的工作台在服务端是不同 id，这里按名称合并）。 */
export interface WorkshopStation {
    key: string;
    names: Record<UiLocale, string>;
    /** 局内制作（Field craft）：不在工坊里，不计入工作台等级 */
    field: boolean;
    /** 数据里出现过的最高等级 */
    maxLevel: number;
}

export interface WorkshopRecipe {
    offerId: string;
    output: string;
    outQty: number;
    /** 工作台 key；武器升阶为 "upgrade" */
    station: string;
    /** 所需工作台等级；局内制作与升阶为 null */
    level: number | null;
    inputs: Qty[];
    /** 解锁该配方的蓝图（物品 id），没有则为 null */
    blueprint: string | null;
    /** 解锁标记存在但数据里找不到对应蓝图 */
    lockedUnknown: boolean;
    src: DataSource;
}

export interface WorkshopData {
    version: string;
    /** 服务端快照日期（server@YYYY-MM-DD 的日期部分），没有则为 null */
    serverDate: string | null;
    stations: WorkshopStation[];
    recipes: WorkshopRecipe[];
    /** 工作台回收产出 */
    recycle: Record<string, Qty[]>;
    /** 局内拆解产出 */
    salvage: Record<string, Qty[]>;
    /** 出售价（钱币）；数据里没有的物品不在表里 */
    sell: Record<string, number>;
}

/** 游戏里工作台的排列顺序（工坊界面从左到右），没列出的排在后面。键为中文名。 */
const STATION_ORDER = ["工作台", "武器工作台", "装备工作台", "医疗实验室", "爆炸物工作台", "工具工作台", "精加工机", "局内制作"];
const FIELD_STATION = "局内制作";

const toQty = (refs: { id: string; qty?: number }[]): Qty[] => refs.map((r) => ({ id: r.id, qty: r.qty ?? 0 }));

export async function loadWorkshopData(): Promise<WorkshopData> {
    const [version, ...perLocale] = await Promise.all([
        getDataVersion(),
        ...SUPPORTED_UI_LOCALES.map(async (locale) => ({ locale, details: await loadItemDetails(locale) })),
    ]);
    const zh = perLocale.find((p) => p.locale === "zh-CN")!.details;

    const stations = new Map<string, WorkshopStation>();
    const recipes: WorkshopRecipe[] = [];
    const recycle: Record<string, Qty[]> = {};
    const salvage: Record<string, Qty[]> = {};
    const sell: Record<string, number> = {};
    let serverDate: string | null = null;
    const noteSrc = (src: DataSource) => {
        if (!serverDate && src.startsWith("server@")) serverDate = src.slice(7);
    };

    for (const [id, detail] of Object.entries(zh)) {
        detail.craft.forEach((recipe, index) => {
            const key = recipe.station.name?.text ?? recipe.station.id;
            if (!stations.has(key)) {
                const names = {} as Record<UiLocale, string>;
                for (const { locale, details } of perLocale) {
                    names[locale] = details[id]?.craft[index]?.station.name?.text ?? key;
                }
                stations.set(key, { key, names, field: key === FIELD_STATION, maxLevel: 0 });
            }
            const station = stations.get(key)!;
            if (recipe.stationLevel) station.maxLevel = Math.max(station.maxLevel, recipe.stationLevel);
            const out = recipe.outputs[0];
            if (!out) return;
            const unlock = recipe.requires.find((r) => r.unlockedBy);
            const blueprint = unlock?.unlockedBy?.cost[0]?.id ?? null;
            recipes.push({
                offerId: recipe.offerId,
                output: out.id,
                outQty: out.qty ?? 1,
                station: key,
                level: recipe.stationLevel,
                inputs: toQty(recipe.inputs),
                blueprint,
                lockedUnknown: recipe.requires.length > 0 && !blueprint,
                src: recipe.src,
            });
            noteSrc(recipe.src);
        });
        // 武器升阶：本阶 ×1 + 材料 → 下一阶
        if (detail.upgrade) {
            recipes.push({
                offerId: `upgrade:${id}`,
                output: detail.upgrade.to.id,
                outQty: 1,
                station: "upgrade",
                level: null,
                inputs: [{ id, qty: 1 }, ...toQty(detail.upgrade.cost)],
                blueprint: null,
                lockedUnknown: false,
                src: detail.upgrade.src,
            });
            noteSrc(detail.upgrade.src);
        }
        if (detail.recycle.length) recycle[id] = toQty(detail.recycle);
        if (detail.salvage.length) salvage[id] = toQty(detail.salvage);
        if (detail.sellCoins) sell[id] = detail.sellCoins;
        noteSrc(detail.src.economy);
    }

    const rank = (key: string) => {
        const i = STATION_ORDER.indexOf(key);
        return i < 0 ? STATION_ORDER.length : i;
    };
    return {
        version,
        serverDate,
        stations: [...stations.values()].sort((a, b) => rank(a.key) - rank(b.key)),
        recipes,
        recycle,
        salvage,
        sell,
    };
}
