"use client";

import React, { useMemo, useState } from "react";
import LocalizedLink from "@/components/LocalizedLink";
import MainLayout from "@/components/MainLayout";
import { PageContainer, PageHeader } from "@/components/md3";
import { useI18n } from "@/contexts/I18nContext";
import type { QuestMapStorylines, QuestOwner, QuestSection } from "@/lib/data/quests";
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

const OTHER = "other";

function sectionKey(s: QuestSection): string {
    return s.key === "trader" ? `trader:${s.owner}` : s.key;
}

/** WBP_EG_Quest_RecordsEntryPreviewWidget: 288 square, image fills, H6 title bottom-left (20 / 10) */
function QuestRecords({ ids, cards, eager = 0 }: { ids: string[]; cards: Record<string, QuestCard>; eager?: number }) {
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

/**
 * The quest list: one tab per map (story quests by storyline and act), then "Other" with the quests
 * outside the storylines in the former sections (traders, then the other quest kinds).
 */
export default function QuestsListView({
    cards,
    storylines,
    sections,
    owners,
}: {
    cards: Record<string, QuestCard>;
    storylines: QuestMapStorylines[];
    sections: QuestSection[];
    owners: Record<string, QuestOwner>;
}) {
    const { t } = useI18n();
    const [active, setActive] = useState<string>(storylines[0]?.id ?? OTHER);
    const [otherSection, setOtherSection] = useState<string>(sections[0] ? sectionKey(sections[0]) : "");
    const [query, setQuery] = useState("");

    const label = (s: QuestSection) =>
        s.key === "trader" ? (owners[s.owner ?? ""]?.name?.text ?? s.owner ?? "") : t(`quests.groups.${s.key}`);

    const allIds = useMemo(() => {
        const ids = storylines.flatMap((m) => m.lines.flatMap((l) => l.acts.flatMap((a) => a.ids)));
        return [...new Set([...ids, ...sections.flatMap((s) => s.ids)])];
    }, [storylines, sections]);

    const found = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return null;
        // Searching looks through every map and section.
        return allIds.filter((id) => {
            const c = cards[id];
            return c && ((c.title?.text ?? "").toLowerCase().includes(q) || c.id.includes(q) || c.locations.some((l) => l.toLowerCase().includes(q)));
        });
    }, [query, allIds, cards]);

    const map = storylines.find((m) => m.id === active);
    const otherIds = sections.find((s) => sectionKey(s) === otherSection)?.ids ?? [];
    const shownCount = found ? found.length : map ? map.lines.reduce((n, l) => n + l.acts.reduce((k, a) => k + a.ids.length, 0), 0) : otherIds.length;

    const tab = (key: string, text: React.ReactNode) => (
        <button
            key={key}
            type="button"
            role="tab"
            aria-selected={!found && key === active}
            onClick={() => {
                setActive(key);
                setQuery("");
            }}
            className="ar-tab"
        >
            {text}
        </button>
    );

    return (
        <MainLayout>
            <PageContainer>
                <div className="mx-auto max-w-[1440px] space-y-6">
                <PageHeader
                    eyebrow={`${shownCount} / ${Object.keys(cards).length}`}
                    title={t("navigation.items.quests.label")}
                    description={t("quests.list.subtitle", { count: Object.keys(cards).length })}
                />
                {/* Database template: map tabs (storylines) + Other + search */}
                <div className="ar-db-tools">
                    <div className="ar-tabs" role="tablist" aria-label={t("quests.list.maps")}>
                        {storylines.map((m) => tab(m.id, m.name))}
                        {sections.length > 0 && tab(OTHER, t("quests.list.other"))}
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
                ) : (
                    <div className="space-y-6">
                        {/* The former sections (WBP_QuestsQuickNavigationList order: traders, then the other quest kinds) */}
                        <div className="ar-tabs" role="tablist" aria-label={t("quests.list.sections")}>
                            {sections.map((s) => {
                                const key = sectionKey(s);
                                const owner = s.owner ? owners[s.owner] : undefined;
                                return (
                                    <button key={key} type="button" role="tab" aria-selected={key === otherSection} onClick={() => setOtherSection(key)} className="ar-tab">
                                        {owner?.portrait && <span className="ar-npc-portrait size-6"><img src={owner.portrait.url} alt="" /></span>}
                                        {label(s)}
                                    </button>
                                );
                            })}
                        </div>
                        <QuestRecords ids={otherIds} cards={cards} eager={8} />
                    </div>
                )}
                </div>
            </PageContainer>
        </MainLayout>
    );
}
