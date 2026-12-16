/**
 * 把站点数据（items.index / items.detail）转成物品目录页用的条目。
 * 只在服务端调用；结果作为 props 传给客户端组件。
 */
import { SUPPORTED_UI_LOCALES, type UiLocale } from "@/lib/i18n/locales";
import type { RarityTier, SampleCatalogEntry } from "@/lib/sample-catalog";

import { loadIcons, loadItemDetails, loadItemIndex } from "./load";
import type { ItemIndexEntry } from "./types";

/** 目录条目：沿用示例条目的形状，id 为 gameAssetId（32 位整数）。 */
export type CatalogEntry = SampleCatalogEntry & {
    /** 每种语言的名称实际是哪种语言（缺日文时回退英文或中文） */
    nameLangs: Record<UiLocale, UiLocale | null>;
};

/** 分类标签的最后一段，如 UI.ItemClassification.Category.RiflePayload → RiflePayload */
function shortTag(entry: ItemIndexEntry): string {
    const tag = entry.tags[0];
    return tag ? tag.slice(tag.lastIndexOf(".") + 1) : entry.category;
}

/**
 * The stash's category order, UIInventoryUtils::GetPrimaryCategorySortOrder (0.2.137.147 bytecode).
 * An item's category is its first UI.ItemClassification.Category.* tag; it takes the rank of the
 * first entry here that the tag equals or is a child of (FGameplayTag::MatchesTag). No match = last.
 */
const STASH_CATEGORY_ORDER = [
    "Augment",
    "Armor",
    "Firearm",
    "RiflePayload",
    "Modification",
    "Gadget",
    "Utility.Grenade",
    "Utility.Mine",
    "Utility.Regenerative",
    "Utility.Key",
    "Utility",
    "CraftingMaterial",
    "Misc",
].map((c) => `UI.ItemClassification.Category.${c}`);

function stashCategoryRank(entry: ItemIndexEntry): number {
    const tag = entry.tags.find((t) => t.startsWith("UI.ItemClassification.Category."));
    if (!tag) return STASH_CATEGORY_ORDER.length;
    const rank = STASH_CATEGORY_ORDER.findIndex((c) => tag === c || tag.startsWith(`${c}.`));
    return rank < 0 ? STASH_CATEGORY_ORDER.length : rank;
}

export async function loadCatalog(): Promise<CatalogEntry[]> {
    const [icons, ...perLocale] = await Promise.all([
        loadIcons(),
        ...SUPPORTED_UI_LOCALES.map(async (locale) => ({
            locale,
            index: await loadItemIndex(locale),
            details: await loadItemDetails(locale),
        })),
    ]);
    const byLocale = new Map(perLocale.map((p) => [p.locale, p]));
    const base = byLocale.get("zh-CN")!.index;
    const baseById = new Map(base.map((e) => [e.id, e]));
    const lookup = new Map(perLocale.map((p) => [p.locale, new Map(p.index.map((e) => [e.id, e]))]));

    return base.map((entry) => {
        const names = {} as Record<UiLocale, string>;
        const nameLangs = {} as Record<UiLocale, UiLocale | null>;
        const notes = {} as Record<UiLocale, string>;
        const tooltips = {} as Record<UiLocale, ItemIndexEntry["tooltip"] | null>;
        for (const locale of SUPPORTED_UI_LOCALES) {
            const localized = lookup.get(locale)!.get(entry.id) ?? entry;
            const tip = localized.tooltip ?? null;
            const ic = (k: string | null | undefined) => (k ? icons[k] ?? null : null);
            tooltips[locale] = tip
                ? {
                      ...tip,
                      themes: tip.themes?.map((th) => ({ ...th, i: ic(th.i) })),
                      stats: tip.stats?.map((s) => (s.i ? { ...s, i: ic(s.i) } : s)),
                      mods: tip.mods?.map((m) => ic(m) ?? ""),
                      loadout: tip.loadout && (Object.fromEntries(
                          Object.entries(tip.loadout).map(([k, v]) => [k, k.endsWith("Icon") ? ic(v as string | null) : v]),
                      ) as typeof tip.loadout),
                  }
                : tip;
            names[locale] = localized.name?.text ?? `#${entry.id}`;
            nameLangs[locale] = localized.name?.lang ?? null;
            notes[locale] = byLocale.get(locale)!.details[entry.id]?.description?.text ?? "";
        }
        return {
            id: Number(entry.id),
            code: shortTag(entry),
            category: entry.category,
            tier: (entry.rarity ?? 0) as RarityTier,
            // 包体里没写重量的物品取引擎默认值 0
            weightKg: entry.weightKg ?? 0,
            // 0 = 数据里没有出售价，界面显示「—」
            salvageValue: entry.sellCoins ?? 0,
            stackSize: entry.stack ?? 1,
            craftable: entry.craftable,
            names,
            nameLangs,
            tags: [],
            schemaNotes: notes,
            iconUrl: entry.icon ? icons[entry.icon] : undefined,
            typeIconUrl: entry.typeIcon ? icons[entry.typeIcon] : undefined,
            stashCategoryRank: stashCategoryRank(entry),
            tooltips,
            recycle: (byLocale.get("zh-CN")!.details[entry.id]?.recycle ?? []).flatMap((r) => {
                const e = baseById.get(r.id);
                return e ? [{ id: Number(e.id), tier: (e.rarity ?? 0) as RarityTier, iconUrl: e.icon ? icons[e.icon] : undefined }] : [];
            }),
            recipeInputs: entry.recipe?.inputs.flatMap((r) => {
                const e = baseById.get(r.id);
                if (!e) return [];
                const names = {} as Record<UiLocale, string>;
                for (const locale of SUPPORTED_UI_LOCALES) names[locale] = lookup.get(locale)!.get(r.id)?.name?.text ?? `#${r.id}`;
                return [{ id: Number(e.id), category: e.category, tier: (e.rarity ?? 0) as RarityTier, iconUrl: e.icon ? icons[e.icon] : undefined, names, qty: r.qty }];
            }),
            levelIconUrl: entry.level ? icons[`T_UI_Icon_System_Tiers_${entry.level}`] : undefined,
            level: entry.level ?? undefined,
        };
    });
}
