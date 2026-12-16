import React from "react";
import { loadQuestPage, type QuestGroup } from "@/lib/data/quests";
import { getRequestSeoLocale, withPageBreadcrumb } from "@/lib/seo-metadata";
import "@/styles/traders.css";
import "@/styles/quests.css";

import { questCards, storylineIds } from "../cards";
import QuestsOtherView, { type OtherQuest } from "./view";

const GROUP_ORDER: QuestGroup[] = ["narrative", "project", "milestone", "mastery", "bpSeason", "bpWeekly", "bpDaily", "other"];

/** Other quests: the ones outside the storylines, filtered with the site's filter panel (type, trader, map). */
async function QuestsOtherPage() {
    const data = await loadQuestPage(await getRequestSeoLocale());
    const inLines = storylineIds(data);
    // Default order: by type, each in the former chain order.
    const chain = data.sections.flatMap((s) => s.ids).filter((id) => !inLines.has(id));
    const order = GROUP_ORDER.flatMap((g) => chain.filter((id) => data.quests[id]?.group === g));
    const cards = questCards(data);
    const quests: OtherQuest[] = order.map((id) => ({
        ...cards[id],
        group: data.quests[id].group,
        owner: data.quests[id].owner?.slug ?? null,
    }));
    const owners = Object.values(data.owners).filter((o) => quests.some((q) => q.owner === o.slug)).map((o) => ({ slug: o.slug, name: o.name?.text ?? o.slug }));
    const maps = data.storylines.map((m) => m.name);
    return <QuestsOtherView quests={quests} total={Object.keys(data.quests).length} groups={GROUP_ORDER.filter((g) => quests.some((q) => q.group === g))} owners={owners} maps={maps} />;
}

export default withPageBreadcrumb("quests", () => <QuestsOtherPage />);
