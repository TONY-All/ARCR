import type { QuestPageData } from "@/lib/data/quests";

import type { QuestCard } from "./records";

/** The list cards of every quest (server data is trimmed to what the cards show). */
export function questCards(data: QuestPageData): Record<string, QuestCard> {
    const cards: Record<string, QuestCard> = {};
    for (const q of Object.values(data.quests)) {
        cards[q.id] = {
            id: q.id,
            title: q.title,
            thumb: q.thumb?.url ?? null,
            locations: q.locations ?? [],
        };
    }
    return cards;
}

/** Quests listed in a storyline (server questSceneDescriptions). */
export function storylineIds(data: QuestPageData): Set<string> {
    return new Set(data.storylines.flatMap((m) => m.lines.flatMap((l) => l.acts.flatMap((a) => a.ids))));
}
