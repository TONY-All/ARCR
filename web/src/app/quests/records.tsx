"use client";

import React from "react";
import LocalizedLink from "@/components/LocalizedLink";
import { useI18n } from "@/contexts/I18nContext";
import type { LocalizedText } from "@/lib/data/types";

import { LocalizedName } from "../traders/shared";

export interface QuestCard {
    id: string;
    title: LocalizedText | null;
    thumb: string | null;
    locations: string[];
}

export function matchesQuery(c: QuestCard | undefined, query: string): boolean {
    const q = query.trim().toLowerCase();
    if (!c) return false;
    return !q || (c.title?.text ?? "").toLowerCase().includes(q) || c.id.includes(q) || c.locations.some((l) => l.toLowerCase().includes(q));
}

/**
 * WBP_EG_Quest_RecordsEntryPreviewWidget: 288 square, image fills, H6 title bottom-left (20 / 10).
 * Quests without an image are narrow text rows instead; a run of three or more, in list order, spans
 * the grid's width in the same columns; shorter runs stay in the grid flow.
 */
/** Runs of text quests at least this long get their own full-width block. */
const SPAN_RUN = 3;

export function QuestRecords({ ids, cards, eager = 0 }: { ids: string[]; cards: Record<string, QuestCard>; eager?: number }) {
    const { t } = useI18n();
    const runs: { thumb: boolean; ids: string[] }[] = [];
    for (const id of ids) {
        const c = cards[id];
        if (!c) continue;
        const thumb = Boolean(c.thumb);
        const last = runs[runs.length - 1];
        if (last && !thumb && !last.thumb) last.ids.push(id);
        else runs.push({ thumb, ids: [id] });
    }
    const locations = (c: QuestCard) =>
        c.locations.length > 0 && <span className="block truncate type-ar-details text-ar-secondary-light">{c.locations.join(t("quests.list.locationSep"))}</span>;
    let index = 0;
    return (
        <ul className="ar-quest-records">
            {runs.map((run) => {
                if (!run.thumb && run.ids.length < SPAN_RUN) {
                    // A lone text quest among image cards stays in the grid flow, top-aligned in its cell.
                    return run.ids.map((id) => {
                        const c = cards[id];
                        index++;
                        return (
                            <li key={id} className="self-start">
                                <LocalizedLink href={`/quests/${id}`} className="ar-quest-record ar-quest-record--text">
                                    <span className="ar-quest-record-text">
                                        {locations(c)}
                                        <span className="block truncate type-ar-h6"><LocalizedName value={c.title} fallback={`#${c.id}`} /></span>
                                    </span>
                                </LocalizedLink>
                            </li>
                        );
                    });
                }
                if (!run.thumb) {
                    return (
                        <li key={`text-${run.ids[0]}`} className="ar-quest-records-text">
                            <ul className="ar-quest-records">
                                {run.ids.map((id) => {
                                    const c = cards[id];
                                    index++;
                                    return (
                                        <li key={id}>
                                            <LocalizedLink href={`/quests/${id}`} className="ar-quest-record ar-quest-record--text">
                                                <span className="ar-quest-record-text">
                                                    {locations(c)}
                                                    <span className="block truncate type-ar-h6"><LocalizedName value={c.title} fallback={`#${c.id}`} /></span>
                                                </span>
                                            </LocalizedLink>
                                        </li>
                                    );
                                })}
                            </ul>
                        </li>
                    );
                }
                const id = run.ids[0];
                const c = cards[id];
                const i = index++;
                return (
                    <li key={id}>
                        <LocalizedLink href={`/quests/${id}`} className="ar-quest-record">
                            <img src={c.thumb!} alt="" loading={i < eager ? "eager" : "lazy"} decoding="async" draggable={false} />
                            <span className="ar-quest-record-text">
                                {locations(c)}
                                <span className="block type-ar-h6"><LocalizedName value={c.title} fallback={`#${c.id}`} /></span>
                            </span>
                        </LocalizedLink>
                    </li>
                );
            })}
        </ul>
    );
}
