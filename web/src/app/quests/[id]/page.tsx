import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { loadCatalog } from "@/lib/data/catalog";
import { loadItemArt, rewardIconBox, tileEntry } from "@/lib/data/item-art";
import { getDataVersion } from "@/lib/data/load";
import { loadQuestPage, questRefIds } from "@/lib/data/quests";
import { buildLocalizedMetadata, getRequestSeoLocale } from "@/lib/seo-metadata";
import "@/styles/traders.css";
import "@/styles/quests.css";

import QuestDetailView, { type QuestRefInfo } from "./view";

type Params = { params: Promise<{ id: string }> };

function parseId(raw: string): string | null {
    return /^-?\d{1,12}$/.test(raw) ? raw : null;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
    const id = parseId((await params).id);
    const locale = await getRequestSeoLocale();
    const quest = id ? (await loadQuestPage(locale)).quests[id] : undefined;
    if (!id || !quest) return {};
    return buildLocalizedMetadata({
        locale,
        title: quest.title?.text ?? `#${id}`,
        description: quest.description?.text ?? quest.objectives.map((o) => o.text?.text).filter(Boolean).join(" · "),
        path: `/quests/${id}/`,
    });
}

export default async function QuestDetailPage({ params }: Params) {
    const id = parseId((await params).id);
    if (!id) notFound();
    const locale = await getRequestSeoLocale();
    const [data, catalog, version] = await Promise.all([loadQuestPage(locale), loadCatalog(), getDataVersion()]);
    const quest = data.quests[id];
    if (!quest) notFound();

    const ids = questRefIds(quest);
    const tooltipItems = catalog.filter((c) => ids.has(String(c.id)));
    const art = await loadItemArt();
    const byId = new Map(tooltipItems.map((c) => [String(c.id), c]));
    const refs: Record<string, QuestRefInfo> = {};
    for (const rid of ids) {
        // Tile art always from the shared item-art table (cosmetics included); catalog facts only for catalog items.
        const tile = tileEntry(art, rid);
        const c = byId.get(rid);
        if (!tile && !c) continue;
        refs[rid] = {
            ...(tile ?? { tier: c!.tier, category: c!.category, iconUrl: c!.iconUrl, typeIconUrl: c!.typeIconUrl }),
            level: c?.level,
            levelIconUrl: c?.levelIconUrl,
            stackSize: c?.stackSize ?? 1,
            inCatalog: !!c,
            iconBox: rewardIconBox(art, rid),
        };
    }
    // The section this quest is listed in, for the previous / next quest in that list.
    const section = data.sections.find((s) => s.ids.includes(id));
    const siblings = (section?.ids ?? []).map((sid) => ({ id: sid, title: data.quests[sid]?.title ?? null }));

    return (
        <QuestDetailView
            quest={quest}
            strings={data.strings}
            refs={refs}
            tooltipItems={tooltipItems}
            siblings={siblings}
            sectionKey={section?.key ?? null}
            dataVersion={version}
        />
    );
}
