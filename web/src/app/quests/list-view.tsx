"use client";

import React, { useMemo, useState } from "react";
import LocalizedLink from "@/components/LocalizedLink";
import MainLayout from "@/components/MainLayout";
import { PageContainer, PageHeader } from "@/components/md3";
import { useI18n } from "@/contexts/I18nContext";
import type { QuestOwner, QuestSection } from "@/lib/data/quests";
import type { LocalizedText } from "@/lib/data/types";

import { LocalizedName, MaskIcon, UI_ICON } from "../traders/shared";

export interface QuestCard {
    id: string;
    title: LocalizedText | null;
    thumb: string | null;
    locations: string[];
    objectives: number;
    after: number;
    hasRewards: boolean;
}

function sectionKey(s: QuestSection): string {
    return s.key === "trader" ? `trader:${s.owner}` : s.key;
}

/** The quest list: a section rail (WBP_QuestsQuickNavigationList — traders, then the other quest kinds) and quest cards. */
export default function QuestsListView({
    cards,
    sections,
    owners,
}: {
    cards: Record<string, QuestCard>;
    sections: QuestSection[];
    owners: Record<string, QuestOwner>;
}) {
    const { t } = useI18n();
    const [active, setActive] = useState<string>(sections[0] ? sectionKey(sections[0]) : "");
    const [query, setQuery] = useState("");

    const label = (s: QuestSection) =>
        s.key === "trader" ? (owners[s.owner ?? ""]?.name?.text ?? s.owner ?? "") : t(`quests.groups.${s.key}`);

    const shown = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (q) {
            // Searching looks through every section.
            return sections.flatMap((s) => s.ids).filter((id) => {
                const c = cards[id];
                return (c.title?.text ?? "").toLowerCase().includes(q) || c.id.includes(q) || c.locations.some((l) => l.toLowerCase().includes(q));
            });
        }
        return sections.find((s) => sectionKey(s) === active)?.ids ?? [];
    }, [query, sections, active, cards]);

    return (
        <MainLayout>
            <PageContainer>
                <div className="mx-auto max-w-[1440px] space-y-6">
                <PageHeader
                    eyebrow={`${shown.length} / ${Object.keys(cards).length}`}
                    title={t("navigation.items.quests.label")}
                    description={t("quests.list.subtitle", { count: Object.keys(cards).length })}
                />
                {/* Database template: section tabs (the NPC quick-navigation order: traders, then the other quest kinds) + search */}
                <div className="ar-db-tools">
                    <div className="ar-tabs" role="tablist" aria-label={t("quests.list.sections")}>
                        {sections.map((s) => {
                            const key = sectionKey(s);
                            const owner = s.owner ? owners[s.owner] : undefined;
                            return (
                                <button
                                    key={key}
                                    type="button"
                                    role="tab"
                                    aria-selected={!query && key === active}
                                    onClick={() => {
                                        setActive(key);
                                        setQuery("");
                                    }}
                                    className="ar-tab"
                                >
                                    {owner?.portrait && <span className="ar-npc-portrait size-6"><img src={owner.portrait.url} alt="" /></span>}
                                    {label(s)}
                                </button>
                            );
                        })}
                    </div>
                    <div className="ar-db-tools__search">
                        <input
                            className="ar-field"
                            type="search"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder={t("quests.list.search")}
                            aria-label={t("quests.list.search")}
                        />
                    </div>
                </div>

                {shown.length === 0 ? (
                    <p className="py-16 text-center type-ar-h4 text-ar-fg-muted">{t("quests.list.empty")}</p>
                ) : (
                    /* WBP_EG_Quest_RecordsEntryPreviewWidget: 288 square, image fills, H6 title bottom-left (20 / 10) */
                    <ul className="ar-quest-records">
                        {shown.map((id, i) => {
                            const c = cards[id];
                            return (
                                <li key={id}>
                                    <LocalizedLink href={`/quests/${id}`} className="ar-quest-record">
                                        {c.thumb ? (
                                            <img src={c.thumb} alt="" loading={i < 8 ? "eager" : "lazy"} decoding="async" draggable={false} />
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
                )}
                </div>
            </PageContainer>
        </MainLayout>
    );
}
