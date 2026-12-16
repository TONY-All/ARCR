"use client";

import React, { useCallback, useMemo, useState } from "react";
import BaseFilters, { FilterButton, FilterSection, type SortOption } from "@/components/common/BaseFilters";
import MainLayout from "@/components/MainLayout";
import { Button, PageContainer, PageHeader } from "@/components/md3";
import { mdFilterList } from "@/components/md3/icons";
import { useI18n } from "@/contexts/I18nContext";
import { useQuickFilter, useQuickFilterContext } from "@/contexts/QuickFilterContext";
import type { QuestGroup } from "@/lib/data/quests";

import { matchesQuery, QuestRecords, type QuestCard } from "../records";

export interface OtherQuest extends QuestCard {
    group: QuestGroup;
    owner: string | null;
}

type SortId = "default" | "name";

const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

/** Quests outside the storylines: one grid, narrowed with the site's filter panel (type, trader, map) and sorted. */
export default function QuestsOtherView({
    quests,
    total,
    groups,
    owners,
    maps,
}: {
    quests: OtherQuest[];
    total: number;
    groups: QuestGroup[];
    owners: { slug: string; name: string }[];
    maps: string[];
}) {
    const { t, locale } = useI18n();
    const { open: openFilterDrawer, isDocked, isOpen: isFilterOpen } = useQuickFilterContext();
    const [query, setQuery] = useState("");
    const [types, setTypes] = useState<QuestGroup[]>([]);
    const [traders, setTraders] = useState<string[]>([]);
    const [mapSel, setMapSel] = useState<string[]>([]);
    const [sortBy, setSortBy] = useState<SortId>("default");
    const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");

    const shown = useMemo(() => {
        const list = quests.filter(
            (q) =>
                matchesQuery(q, query) &&
                (types.length === 0 || types.includes(q.group)) &&
                (traders.length === 0 || (q.owner !== null && traders.includes(q.owner))) &&
                (mapSel.length === 0 || q.locations.some((l) => mapSel.includes(l))),
        );
        if (sortBy === "name") {
            const collator = new Intl.Collator(locale);
            list.sort((a, b) => collator.compare(a.title?.text ?? "", b.title?.text ?? ""));
        }
        if (sortOrder === "desc") list.reverse();
        return list.map((q) => q.id);
    }, [quests, query, types, traders, mapSel, sortBy, sortOrder, locale]);

    const cards = useMemo(() => Object.fromEntries(quests.map((q) => [q.id, q])), [quests]);
    const activeCount = types.length + traders.length + mapSel.length + (query.trim() ? 1 : 0);
    const reset = useCallback(() => {
        setQuery("");
        setTypes([]);
        setTraders([]);
        setMapSel([]);
        setSortBy("default");
        setSortOrder("asc");
    }, []);

    const sortOptions: SortOption[] = useMemo(
        () => [
            { id: "default", label: t("quests.other.sort.default") },
            { id: "name", label: t("quests.other.sort.name") },
        ],
        [t],
    );

    const panel = useMemo(
        () => (
            <BaseFilters
                variant="plain"
                filteredCount={shown.length}
                totalCount={quests.length}
                countUnit={t("quests.other.countUnit")}
                searchQuery={query}
                onSearchChange={setQuery}
                searchPlaceholder={t("quests.list.search")}
                sortOptions={sortOptions}
                sortBy={sortBy}
                sortOrder={sortOrder}
                onSortChange={(id, order) => {
                    setSortBy(id as SortId);
                    setSortOrder(order);
                }}
                hasActiveFilters={activeCount > 0 || sortBy !== "default" || sortOrder !== "asc"}
                onReset={reset}
            >
                <FilterSection label={t("quests.other.filters.type")}>
                    <div className="flex flex-wrap gap-1.5">
                        {groups.map((g) => (
                            <FilterButton key={g} selected={types.includes(g)} onClick={() => setTypes((v) => toggle(v, g))}>
                                {t(`quests.groups.${g}`)}
                            </FilterButton>
                        ))}
                    </div>
                </FilterSection>
                <FilterSection label={t("quests.other.filters.trader")}>
                    <div className="flex flex-wrap gap-1.5">
                        {owners.map((o) => (
                            <FilterButton key={o.slug} selected={traders.includes(o.slug)} onClick={() => setTraders((v) => toggle(v, o.slug))}>
                                {o.name}
                            </FilterButton>
                        ))}
                    </div>
                </FilterSection>
                <FilterSection label={t("quests.other.filters.map")}>
                    <div className="flex flex-wrap gap-1.5">
                        {maps.map((m) => (
                            <FilterButton key={m} selected={mapSel.includes(m)} onClick={() => setMapSel((v) => toggle(v, m))}>
                                {m}
                            </FilterButton>
                        ))}
                    </div>
                </FilterSection>
            </BaseFilters>
        ),
        [shown.length, quests.length, t, query, sortOptions, sortBy, sortOrder, activeCount, reset, groups, types, owners, traders, maps, mapSel],
    );

    useQuickFilter(t("common.filter.title"), panel, [panel], {
        activeCount,
        subtitle: `${shown.length} / ${quests.length}`,
    });

    return (
        <MainLayout>
            <PageContainer>
                <div className="mx-auto max-w-[1440px] space-y-6">
                <PageHeader
                    eyebrow={`${shown.length} / ${total}`}
                    title={t("navigation.items.quests.children.other")}
                    description={t("quests.other.subtitle", { count: quests.length })}
                    actions={
                        !isDocked && (
                            <Button variant="tonal" size="s" icon={mdFilterList} onClick={openFilterDrawer} aria-controls="filter-drawer" aria-expanded={isFilterOpen}>
                                {t("common.filter.title")}
                            </Button>
                        )
                    }
                />
                {shown.length === 0
                    ? <p className="py-16 text-center type-ar-h4 text-ar-fg-muted">{t("quests.list.empty")}</p>
                    : <QuestRecords ids={shown} cards={cards} eager={8} />}
                </div>
            </PageContainer>
        </MainLayout>
    );
}
