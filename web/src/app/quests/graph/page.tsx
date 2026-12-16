import React from "react";
import { loadQuestPage } from "@/lib/data/quests";
import { getRequestSeoLocale, withPageBreadcrumb } from "@/lib/seo-metadata";
import "@/styles/traders.css";
import "@/styles/quests.css";

import { questCards } from "../cards";
import type { QuestCard } from "../records";
import { layoutQuestGraph } from "./graph-layout";
import QuestsGraphView from "./view";

/** Dependency graph: every quest with a prerequisite or a follow-up, laid out left to right. */
async function QuestsGraphPage() {
    const data = await loadQuestPage(await getRequestSeoLocale());
    const layout = layoutQuestGraph(data);
    const all = questCards(data);
    const cards: Record<string, QuestCard> = {};
    for (const n of layout.nodes) if (all[n.id]) cards[n.id] = all[n.id];
    return <QuestsGraphView cards={cards} total={Object.keys(data.quests).length} layout={layout} />;
}

export default withPageBreadcrumb("quests", () => <QuestsGraphPage />);
