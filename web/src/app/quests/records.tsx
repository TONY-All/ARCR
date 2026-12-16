"use client";

import React, { useLayoutEffect, useRef, useState } from "react";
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

const CARD_MIN = 256;
const GAP = 8;
/** Text rows: 72 high (two lines: map + title). */
const TEXT_H = 72;

function scaleOf(el: HTMLElement): number {
    const v = parseFloat(getComputedStyle(el).getPropertyValue("--ar-scale"));
    return Number.isFinite(v) && v > 0 ? v : 1;
}

/** Column count of the board, from its width (the old auto-fill grid's columns: min 256 + gap 8, scaled). */
function useColumns() {
    const ref = useRef<HTMLDivElement>(null);
    const [cols, setCols] = useState(4);
    useLayoutEffect(() => {
        const el = ref.current;
        if (!el) return;
        const measure = () => {
            const k = scaleOf(el);
            setCols(Math.max(1, Math.floor((el.clientWidth + GAP * k) / ((CARD_MIN + GAP) * k))));
        };
        measure();
        const ro = new ResizeObserver(measure);
        ro.observe(el);
        return () => ro.disconnect();
    }, []);
    return { ref, cols };
}

/**
 * WBP_EG_Quest_RecordsEntryPreviewWidget: 288 square, image fills, H6 title bottom-left (20 / 10).
 * Quests without an image are narrow text rows. Both share a masonry board: in list order, each quest
 * goes into the shortest column (heights in column widths: a card is 1, a text row 72 / column width).
 */
export function QuestRecords({ ids, cards, eager = 0 }: { ids: string[]; cards: Record<string, QuestCard>; eager?: number }) {
    const { t } = useI18n();
    const { ref, cols } = useColumns();
    const [colW, setColW] = useState(CARD_MIN);
    useLayoutEffect(() => {
        const el = ref.current;
        if (!el) return;
        const k = scaleOf(el);
        setColW((el.clientWidth - GAP * k * (cols - 1)) / cols / k);
    }, [cols, ref]);

    const columns: string[][] = Array.from({ length: cols }, () => []);
    const heights = new Array<number>(cols).fill(0);
    for (const id of ids) {
        const c = cards[id];
        if (!c) continue;
        let best = 0;
        for (let j = 1; j < cols; j++) if (heights[j] < heights[best] - 0.5) best = j;
        columns[best].push(id);
        heights[best] += (c.thumb ? colW : TEXT_H) + GAP;
    }
    const order = new Map(ids.map((id, i) => [id, i]));

    const locations = (c: QuestCard) =>
        c.locations.length > 0 && <span className="block truncate type-ar-details text-ar-secondary-light">{c.locations.join(t("quests.list.locationSep"))}</span>;
    return (
        <div ref={ref} className="ar-quest-board" style={{ ["--ar-quest-cols" as string]: cols }}>
            {columns.map((col, j) => (
                <ul key={j} className="ar-quest-board-col">
                    {col.map((id) => {
                        const c = cards[id];
                        return (
                            <li key={id}>
                                {c.thumb ? (
                                    <LocalizedLink href={`/quests/${id}`} className="ar-quest-record">
                                        <img src={c.thumb} alt="" loading={(order.get(id) ?? 0) < eager ? "eager" : "lazy"} decoding="async" draggable={false} />
                                        <span className="ar-quest-record-text">
                                            {locations(c)}
                                            <span className="block type-ar-h6"><LocalizedName value={c.title} fallback={`#${c.id}`} /></span>
                                        </span>
                                    </LocalizedLink>
                                ) : (
                                    <LocalizedLink href={`/quests/${id}`} className="ar-quest-textrow">
                                        <MaskIcon src={UI_ICON.quest} size={24} className="shrink-0 text-ar-fg-muted" />
                                        <span className="min-w-0">
                                            {c.locations.length > 0 && <span className="block truncate type-ar-details text-ar-fg-muted">{c.locations.join(t("quests.list.locationSep"))}</span>}
                                            <span className="block truncate type-ar-h6"><LocalizedName value={c.title} fallback={`#${c.id}`} /></span>
                                        </span>
                                    </LocalizedLink>
                                )}
                            </li>
                        );
                    })}
                </ul>
            ))}
        </div>
    );
}
