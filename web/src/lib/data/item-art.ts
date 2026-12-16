/**
 * 共用物品图标表：web/data/<版本>/item-art.json，由
 * ArcSite/research/site_export/make_item_art.py 生成。图鉴物品与图鉴外的外观（头像、表情、家园摆件等）
 * 都在这一份表里；所有显示物品格子的地方都从这里取图标、品质、类型图标。只在服务端读取。
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { cache } from "react";

import type { ItemTileEntry } from "@/app/items/item-visuals";
import type { CatalogCategory } from "@/lib/sample-catalog";

import { getDataVersion } from "./load";

interface ItemArtRow {
    icon?: string;
    typeIcon?: string;
    tier: number;
    category?: CatalogCategory;
    kind: "item" | "cosmetic";
    /** 外观的类型标签（如 UI.CharacterCustomization.SkinType.Backpack.Charm） */
    type?: string;
}

export const loadItemArt = cache(async (): Promise<Record<string, ItemArtRow>> => {
    const file = path.join(process.cwd(), "data", await getDataVersion(), "item-art.json");
    return JSON.parse(await readFile(file, "utf8")) as Record<string, ItemArtRow>;
});

/**
 * 奖励格子（WBP_RewardItemTile）里外观的图标尺寸与上移量，见 FRewardTileInfo(UCosmeticRewardViewModel)：
 * 按 RelevantDisplayTags 分；外观选项用所属外观的类型标签。其余（物品、挂件、近战外观）72 / 12。
 */
const REWARD_ICON_BOX: [string[], number, number][] = [
    [["UI.CharacterCustomization.SkinType.Outfit"], 72, 6],
    [["UI.CharacterCustomization.SkinType.FaceStyle", "UI.CharacterCustomization.SkinType.Hair"], 96, 14],
    [["UI.CharacterCustomization.SkinType.Backpack.Container", "UI.CharacterCustomization.SkinType.Scrappy.Body"], 62, 12],
    [["UI.CharacterCustomization.SkinType.Scrappy.Outfit"], 96, 20],
    [["UI.CharacterCustomization.ExpressionType.Emote"], 66, 12],
];
export function rewardIconBox(art: Record<string, ItemArtRow>, id: string): ItemTileEntry["iconBox"] {
    const a = art[id];
    if (a?.kind !== "cosmetic" || !a.type) return undefined;
    const hit = REWARD_ICON_BOX.find(([tags]) => tags.includes(a.type!));
    return hit ? { size: hit[1], offset: hit[2] } : undefined;
}

/** 一个编号的格子数据（ItemTile 的 entry）；表里没有时为 undefined */
export function tileEntry(art: Record<string, ItemArtRow>, id: string): ItemTileEntry | undefined {
    const a = art[id];
    if (!a) return undefined;
    return {
        category: a.category ?? null, tier: a.tier, iconUrl: a.icon, typeIconUrl: a.typeIcon,
        // UOfferTileWidget: emotes set FOfferTileInfo.bInvertIconWhenSelected (white glyph on the Primary well)
        ...(a.type === "UI.CharacterCustomization.ExpressionType.Emote" ? { invertSelected: true } : {}),
    };
}
