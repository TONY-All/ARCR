"use client";

import React, { useMemo, useState } from "react";
import MainLayout from "@/components/MainLayout";
import { PageContainer, PageHeader } from "@/components/md3";
import { useI18n } from "@/contexts/I18nContext";
import type { QuestGroup } from "@/lib/data/quests";

import { matchesQuery, QuestRecords, type QuestCard } from "../records";

export interface QuestTypeSection {
    key: QuestGroup;
    ids: string[];
}

/** Quests outside the storylines: one tab per quest type, plus search. */
export default function QuestsOtherView({ cards, total, sections }: { cards: Record<string, QuestCard>; total: number; sections: QuestTypeSection[] }) {
    const { t } = useI18n();
    const [active, setActive] = useState<string>(sections[0]?.key ?? "");
    const [query, setQuery] = useState("");

    const shown = useMemo(() => {
        if (query.trim()) return sections.flatMap((s) => s.ids).filter((id) => matchesQuery(cards[id], query));
        return sections.find((s) => s.key === active)?.ids ?? [];
    }, [query, sections, active, cards]);
    const searching = query.trim() !== "";

    return (
        <MainLayout>
            <PageContainer>
                <div className="mx-auto max-w-[1440px] space-y-6">
                <PageHeader
                    eyebrow={`${shown.length} / ${total}`}
                    title={t("navigation.items.quests.children.other")}
                    description={t("quests.other.subtitle", { count: Object.keys(cards).length })}
                />
                <div className="ar-db-tools">
                    <div className="ar-tabs" role="tablist" aria-label={t("quests.list.sections")}>
                        {sections.map((s) => (
                            <button
                                key={s.key}
                                type="button"
                                role="tab"
                                aria-selected={!searching && s.key === active}
                                onClick={() => {
                                    setActive(s.key);
                                    setQuery("");
                                }}
                                className="ar-tab"
                            >
                                {t(`quests.groups.${s.key}`)}
                            </button>
                        ))}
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
                {shown.length === 0
                    ? <p className="py-16 text-center type-ar-h4 text-ar-fg-muted">{t("quests.list.empty")}</p>
                    : <QuestRecords ids={shown} cards={cards} eager={8} />}
                </div>
            </PageContainer>
        </MainLayout>
    );
}
