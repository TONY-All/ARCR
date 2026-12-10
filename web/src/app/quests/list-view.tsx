"use client";

import React, { useMemo, useState } from "react";
import LocalizedLink from "@/components/LocalizedLink";
import MainLayout from "@/components/MainLayout";
import { Icon, PageContainer, PageHeader, cn } from "@/components/md3";
import { mdSearch } from "@/components/md3/icons";
import { useI18n } from "@/contexts/I18nContext";
import type { QuestOwner, QuestSection } from "@/lib/data/quests";
import type { LocalizedText } from "@/lib/data/types";
import { NAV_GROUP_LABEL_KEYS, findNavInfo } from "@/lib/navigation";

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

const GROUP_LABEL_KEY: string | undefined = NAV_GROUP_LABEL_KEYS[findNavInfo("/quests")?.group.href ?? ""];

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
    const [active, setActive] = useState<string>(sectionKey(sections[0]));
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
                <div className="mx-auto max-w-[1440px] space-y-8">
                    <PageHeader
                        eyebrow={GROUP_LABEL_KEY ? t(GROUP_LABEL_KEY) : undefined}
                        title={t("navigation.items.quests.label")}
                        description={t("quests.list.subtitle", { count: Object.keys(cards).length })}
                    />
                    <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
                        <nav aria-label={t("quests.list.sections")} className="ar-quest-rail lg:sticky lg:top-24 lg:w-[260px] lg:shrink-0">
                            <label className="ar-quest-search">
                                <Icon path={mdSearch} size={20} className="opacity-60" />
                                <input
                                    type="search"
                                    value={query}
                                    onChange={(e) => setQuery(e.target.value)}
                                    placeholder={t("quests.list.search")}
                                    aria-label={t("quests.list.search")}
                                />
                            </label>
                            <ul className="flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
                                {sections.map((s) => {
                                    const key = sectionKey(s);
                                    const owner = s.owner ? owners[s.owner] : undefined;
                                    const on = !query && key === active;
                                    return (
                                        <li key={key} className="shrink-0">
                                            <button
                                                type="button"
                                                aria-pressed={on}
                                                onClick={() => {
                                                    setActive(key);
                                                    setQuery("");
                                                }}
                                                className={cn("ar-quest-rail-btn", on && "is-active")}
                                            >
                                                {owner?.portrait ? (
                                                    <span className="ar-npc-portrait size-8"><img src={owner.portrait.url} alt="" /></span>
                                                ) : (
                                                    <span className="grid size-8 place-items-center"><MaskIcon src={UI_ICON.quest} size={20} /></span>
                                                )}
                                                <span className="min-w-0 flex-1 truncate text-left">{label(s)}</span>
                                                <span className="font-mono type-ar-caption opacity-70">{s.ids.length}</span>
                                            </button>
                                        </li>
                                    );
                                })}
                            </ul>
                        </nav>

                        <div className="min-w-0 flex-1">
                            {query && <p className="mb-3 type-ar-caption text-ar-fg-muted">{t("quests.list.results", { count: shown.length })}</p>}
                            {shown.length === 0 ? (
                                <p className="py-16 text-center type-ar-h4 text-ar-fg-muted">{t("quests.list.empty")}</p>
                            ) : (
                                <ul className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
                                    {shown.map((id, i) => {
                                        const c = cards[id];
                                        return (
                                            <li key={id}>
                                                <LocalizedLink href={`/quests/${id}`} className="ar-quest-card">
                                                    <span className="ar-quest-card-image">
                                                        {c.thumb ? (
                                                            <img src={c.thumb} alt="" loading={i < 6 ? "eager" : "lazy"} decoding="async" draggable={false} />
                                                        ) : (
                                                            <span className="grid size-full place-items-center text-[#606676]"><MaskIcon src={UI_ICON.quest} size={48} /></span>
                                                        )}
                                                    </span>
                                                    <span className="ar-quest-card-info">
                                                        {c.locations.length > 0 && <span className="block truncate type-ar-details opacity-70">{c.locations.join("、")}</span>}
                                                        <span className="block type-ar-h6"><LocalizedName value={c.title} fallback={`#${c.id}`} /></span>
                                                        <span className="mt-1 flex flex-wrap gap-x-3 type-ar-caption text-[#606676]">
                                                            <span>{t("traders.page.objectives", { count: c.objectives })}</span>
                                                            {c.after > 0 && <span>{t("traders.page.questAfter", { count: c.after })}</span>}
                                                        </span>
                                                    </span>
                                                </LocalizedLink>
                                            </li>
                                        );
                                    })}
                                </ul>
                            )}
                        </div>
                    </div>
                </div>
            </PageContainer>
        </MainLayout>
    );
}
