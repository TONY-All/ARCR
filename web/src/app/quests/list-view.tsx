"use client";

import React, { useMemo, useState } from "react";
import MainLayout from "@/components/MainLayout";
import { PageContainer, PageHeader } from "@/components/md3";
import { useI18n } from "@/contexts/I18nContext";
import type { QuestMapStorylines } from "@/lib/data/quests";

import { LocalizedName } from "../traders/shared";
import { matchesQuery, QuestRecords, type QuestCard } from "./records";

/** One map: its onboarding storyline, then the veteran one; each act in the server's order (questSceneDescriptions). */
function MapStorylines({ map, cards }: { map: QuestMapStorylines; cards: Record<string, QuestCard> }) {
    const { t } = useI18n();
    // The first 8 cards of the tab load eagerly: how many of them fall in each act.
    const eager = map.lines.flatMap((l) => l.acts).reduce<number[]>((acc, a, i) => {
        const used = acc.reduce((x, y) => x + y, 0);
        acc[i] = Math.max(0, Math.min(a.ids.length, 8 - used));
        return acc;
    }, []);
    let actIndex = 0;
    return (
        <div className="space-y-12">
            {map.lines.map((line) => (
                <section key={line.kind} className="space-y-8">
                    <h2 className="type-ar-h4">{t(`quests.list.lines.${line.kind}`)}</h2>
                    {line.acts.map((a) => {
                        const n = eager[actIndex++] ?? 0;
                        return (
                            <section key={a.id} className="ar-quest-act">
                                <header className="ar-quest-act-head">
                                    <h3 className="type-ar-h5">
                                        <LocalizedName value={a.title} fallback={`#${a.id}`} />
                                        {a.hidden && <span className="ar-quest-hidden-tag type-ar-caption">{t("quests.list.hiddenAct")}</span>}
                                    </h3>
                                    {a.description?.text && <p className="type-ar-body text-ar-fg-muted"><LocalizedName value={a.description} /></p>}
                                </header>
                                <QuestRecords ids={a.ids} cards={cards} eager={n} />
                            </section>
                        );
                    })}
                </section>
            ))}
        </div>
    );
}

/** Storylines: one tab per map; the onboarding and veteran storylines, act by act. */
export default function QuestsListView({
    cards,
    total,
    storylines,
}: {
    cards: Record<string, QuestCard>;
    total: number;
    storylines: QuestMapStorylines[];
}) {
    const { t } = useI18n();
    const [active, setActive] = useState<string>(storylines[0]?.id ?? "");
    const [query, setQuery] = useState("");

    const found = useMemo(() => {
        if (!query.trim()) return null;
        // Searching looks through every map.
        const ids = [...new Set(storylines.flatMap((m) => m.lines.flatMap((l) => l.acts.flatMap((a) => a.ids))))];
        return ids.filter((id) => matchesQuery(cards[id], query));
    }, [query, storylines, cards]);

    const map = storylines.find((m) => m.id === active);
    const shownCount = found ? found.length : (map?.lines.reduce((n, l) => n + l.acts.reduce((k, a) => k + a.ids.length, 0), 0) ?? 0);

    return (
        <MainLayout>
            <PageContainer>
                <div className="mx-auto max-w-[1440px] space-y-6">
                <PageHeader
                    eyebrow={`${shownCount} / ${total}`}
                    title={t("navigation.items.quests.children.storylines")}
                    description={t("quests.list.subtitle", { count: Object.keys(cards).length })}
                />
                {/* Database template: map tabs + search */}
                <div className="ar-db-tools">
                    <div className="ar-tabs" role="tablist" aria-label={t("quests.list.maps")}>
                        {storylines.map((m) => (
                            <button
                                key={m.id}
                                type="button"
                                role="tab"
                                aria-selected={!found && m.id === active}
                                onClick={() => {
                                    setActive(m.id);
                                    setQuery("");
                                }}
                                className="ar-tab"
                            >
                                {m.name}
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

                {found ? (
                    found.length === 0
                        ? <p className="py-16 text-center type-ar-h4 text-ar-fg-muted">{t("quests.list.empty")}</p>
                        : <QuestRecords ids={found} cards={cards} eager={8} />
                ) : map ? (
                    <MapStorylines key={map.id} map={map} cards={cards} />
                ) : null}
                </div>
            </PageContainer>
        </MainLayout>
    );
}
