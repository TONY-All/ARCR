import React from "react";
import { loadQuestPage } from "@/lib/data/quests";
import { getRequestSeoLocale, withPageBreadcrumb } from "@/lib/seo-metadata";
import "@/styles/traders.css";
import "@/styles/quests.css";

import { questCards, storylineIds } from "./cards";
import QuestsListView from "./list-view";
import type { QuestCard } from "./records";

/** Storylines: story quests by map, storyline and act (server questSceneDescriptions). */
async function QuestsPage() {
    const data = await loadQuestPage(await getRequestSeoLocale());
    const all = questCards(data);
    const cards: Record<string, QuestCard> = {};
    for (const id of storylineIds(data)) if (all[id]) cards[id] = all[id];
    return <QuestsListView cards={cards} total={Object.keys(data.quests).length} storylines={data.storylines} />;
}

export default withPageBreadcrumb("quests", () => <QuestsPage />);
