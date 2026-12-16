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
        // 「其他」：不在任何任务线里的任务，仍按原来的分组（商人、项目、通行证…）
    const inLines = new Set(data.storylines.flatMap((m) => m.lines.flatMap((l) => l.acts.flatMap((a) => a.ids))));
    const rest = data.sections.map((s) => ({ ...s, ids: s.ids.filter((id) => !inLines.has(id)) })).filter((s) => s.ids.length > 0);
    return <QuestsListView cards={cards} storylines={data.storylines} sections={rest} owners={data.owners} />;
}

export default withPageBreadcrumb("quests", () => <QuestsPage />);
