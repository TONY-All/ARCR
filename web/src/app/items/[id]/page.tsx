import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { loadCatalog } from "@/lib/data/catalog";
import { getDataVersion, loadIcons, loadItemDetail, loadItemIndex } from "@/lib/data/load";
import type { EntityRef, ItemDetail, ItemIndexEntry } from "@/lib/data/types";
import { buildLocalizedMetadata, getRequestSeoLocale } from "@/lib/seo-metadata";

import ItemDetailView, { type RefInfo } from "./view";

type Params = { params: Promise<{ id: string }> };

/** 只接受 gameAssetId（可为负的 32 位整数） */
function parseId(raw: string): string | null {
    return /^-?\d{1,10}$/.test(raw) ? raw : null;
}

/** 详情里出现的所有物品编号（用于链接与小图标） */
function referencedIds(detail: ItemDetail, entry: ItemIndexEntry): Set<string> {
    const ids = new Set<string>();
    if (entry.recipe) [entry.recipe.produces, ...entry.recipe.inputs.map((i) => i.id)].forEach((x) => ids.add(x));
    const add = (ref: EntityRef | null | undefined) => {
        if (!ref) return;
        ids.add(ref.id);
        ref.unlockedBy?.cost.forEach((c) => ids.add(c.id));
    };
    detail.craft.forEach((r) => [r.station, ...r.inputs, ...r.outputs, ...r.requires].forEach(add));
    [...detail.recycle, ...detail.salvage].forEach(add);
    detail.repair?.cost.forEach(add);
    if (detail.upgrade) [detail.upgrade.to, ...detail.upgrade.cost].forEach(add);
    detail.usedIn.forEach((u) => [u.target, u.trader].forEach(add));
    detail.soldBy.forEach((s) => [s.trader, ...s.price, ...s.requires].forEach(add));
    return ids;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
    const id = parseId((await params).id);
    const locale = await getRequestSeoLocale();
    const entry = id ? (await loadItemIndex(locale)).find((e) => e.id === id) : undefined;
    if (!id || !entry) return {};
    const detail = await loadItemDetail(locale, id);
    return buildLocalizedMetadata({
        locale,
        title: entry.name?.text ?? `#${id}`,
        description: detail?.description?.text ?? "",
        path: `/items/${id}/`,
    });
}

export default async function ItemDetailPage({ params }: Params) {
    const id = parseId((await params).id);
    if (!id) notFound();
    const locale = await getRequestSeoLocale();
    const [index, detail, icons, version, catalog] = await Promise.all([
        loadItemIndex(locale),
        loadItemDetail(locale, id),
        loadIcons(),
        getDataVersion(),
        loadCatalog(),
    ]);
    const entry = index.find((e) => e.id === id);
    if (!entry || !detail) notFound();

    const byId = new Map(index.map((e) => [e.id, e]));
    const refs: Record<string, RefInfo> = {};
    for (const refId of referencedIds(detail, entry)) {
        const e = byId.get(refId);
        if (!e) continue;
        refs[refId] = {
            name: e.name,
            tier: e.rarity ?? 0,
            category: e.category,
            iconUrl: e.icon ? icons[e.icon] : undefined,
            typeIconUrl: e.typeIcon ? icons[e.typeIcon] : undefined,
            level: e.level ?? undefined,
            levelIconUrl: e.level ? icons[`T_UI_Icon_System_Tiers_${e.level}`] : undefined,
        };
    }

    return (
        <ItemDetailView
            entry={entry}
            iconUrl={entry.icon ? icons[entry.icon] : undefined}
            typeIconUrl={entry.typeIcon ? icons[entry.typeIcon] : undefined}
            levelIconUrl={entry.level ? icons[`T_UI_Icon_System_Tiers_${entry.level}`] : undefined}
            detail={detail}
            refs={refs}
            tooltipItems={catalog.filter((c) => String(c.id) in refs)}
            card={catalog.find((c) => String(c.id) === String(entry.id)) ?? null}
            dataVersion={version}
            themes={(entry.tooltip?.themes ?? []).map((th) => ({ label: th.l, iconUrl: th.i ? icons[th.i] : undefined }))}
        />
    );
}
