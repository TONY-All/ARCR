import React from "react";
import { loadQuestPage, type QuestGroup } from "@/lib/data/quests";
import { getRequestSeoLocale, withPageBreadcrumb } from "@/lib/seo-metadata";
import "@/styles/traders.css";
import "@/styles/quests.css";

import { questCards, storylineIds } from "../cards";
import type { QuestCard } from "../records";
import QuestsOtherView, { type QuestTypeSection } from "./view";

const GROUP_ORDER: QuestGroup[] = ["narrative", "project", "milestone", "mastery", "bpSeason", "bpWeekly", "bpDaily", "other"];

/** Other quests: the ones outside the storylines, by quest type (each in the former chain order). */
async function QuestsOtherPage() {
    const data = await loadQuestPage(await getRequestSeoLocale());
    const inLines = storylineIds(data);
    const order = data.sections.flatMap((s) => s.ids).filter((id) => !inLines.has(id));
    const sections: QuestTypeSection[] = GROUP_ORDER.map((g) => ({ key: g, ids: order.filter((id) => data.quests[id]?.group === g) })).filter((s) => s.ids.length > 0);
    const all = questCards(data);
    const cards: Record<string, QuestCard> = {};
    for (const id of order) if (all[id]) cards[id] = all[id];
    return <QuestsOtherView cards={cards} total={Object.keys(data.quests).length} sections={sections} />;
}

export default withPageBreadcrumb("quests", () => <QuestsOtherPage />);
