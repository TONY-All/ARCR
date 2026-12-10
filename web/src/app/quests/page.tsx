import React from "react";
import { loadQuestPage } from "@/lib/data/quests";
import { getRequestSeoLocale, withPageBreadcrumb } from "@/lib/seo-metadata";
import "@/styles/traders.css";
import "@/styles/quests.css";

import QuestsListView, { type QuestCard } from "./list-view";

async function QuestsPage() {
    const data = await loadQuestPage(await getRequestSeoLocale());
    const cards: Record<string, QuestCard> = {};
    for (const q of Object.values(data.quests)) {
        cards[q.id] = {
            id: q.id,
            title: q.title,
            thumb: q.thumb?.url ?? null,
            locations: q.locations ?? [],
            objectives: q.objectives.length,
            after: q.after?.length ?? 0,
            hasRewards: (q.rewards?.length ?? 0) > 0,
        };
    }
    return <QuestsListView cards={cards} sections={data.sections} owners={data.owners} />;
}

export default withPageBreadcrumb("quests", () => <QuestsPage />);
