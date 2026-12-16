"use client";

import React from "react";
import LocalizedLink from "@/components/LocalizedLink";
import { useI18n } from "@/contexts/I18nContext";
import type { LocalizedText } from "@/lib/data/types";

import { LocalizedName, MaskIcon, UI_ICON } from "../traders/shared";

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

/** WBP_EG_Quest_RecordsEntryPreviewWidget: 288 square, image fills, H6 title bottom-left (20 / 10) */
export function QuestRecords({ ids, cards, eager = 0 }: { ids: string[]; cards: Record<string, QuestCard>; eager?: number }) {
    const { t } = useI18n();
    return (
        <ul className="ar-quest-records">
            {ids.map((id, i) => {
                const c = cards[id];
                if (!c) return null;
                return (
                    <li key={id}>
                        <LocalizedLink href={`/quests/${id}`} className="ar-quest-record">
                            {c.thumb ? (
                                <img src={c.thumb} alt="" loading={i < eager ? "eager" : "lazy"} decoding="async" draggable={false} />
                            ) : (
                                <span className="ar-quest-record-empty"><MaskIcon src={UI_ICON.quest} size={48} /></span>
                            )}
                            <span className="ar-quest-record-text">
                                {c.locations.length > 0 && <span className="block truncate type-ar-details text-ar-secondary-light">{c.locations.join(t("quests.list.locationSep"))}</span>}
                                <span className="block type-ar-h6"><LocalizedName value={c.title} fallback={`#${c.id}`} /></span>
                            </span>
                        </LocalizedLink>
                    </li>
                );
            })}
        </ul>
    );
}
