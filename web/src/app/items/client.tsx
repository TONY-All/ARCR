"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import BaseFilters, { FilterButton, FilterSection, FilterToggle, type SortOption } from "@/components/common/BaseFilters";
import ImagePreviewModal from "@/components/common/ImagePreviewModal";
import Modal from "@/components/common/Modal";
import MainLayout from "@/components/MainLayout";
import SearchSyntaxHelp from "@/components/search/SearchSyntaxHelp";
import {
    Banner,
    Button,
    Card,
    Chip,
    EmptyState,
    Icon,
    LoadMore,
    PageContainer,
    PageHeader,
    SegmentedButton,
    cn,
} from "@/components/md3";
import {
    mdBackpack,
    mdFilterAltOff,
    mdFilterList,
    mdGridView,
    mdImage,
    mdInfo,
    mdTune,
    mdViewList,
} from "@/components/md3/icons";
import { useBreadcrumb } from "@/contexts/BreadcrumbContext";
import { useI18n } from "@/contexts/I18nContext";
import { useQuickFilter, useQuickFilterContext } from "@/contexts/QuickFilterContext";
import { useTheme } from "@/contexts/ThemeContext";
import { usePageListShortcuts } from "@/hooks/usePageListShortcuts";
import { useScrollRestore } from "@/hooks/useScrollRestore";
import {
    SAMPLE_CATALOG_ITEMS,
    TIER_BADGE_CLASSES,
    type CatalogCategory,
    type RarityTier,
    type SampleCatalogEntry,
} from "@/lib/sample-catalog";
import {
    FIELD_ID,
    FIELD_TIER,
    FIELD_VALUE,
    FIELD_WEIGHT,
    matchesSearchQuery,
    parseSearchQuery,
} from "@/lib/searchQuery";

const ALL_CATEGORIES: CatalogCategory[] = ["weapon", "shield", "gadget", "material", "consumable"];
const ALL_TIERS: RarityTier[] = [1, 2, 3, 4, 5];
const ITEM_SEARCH_FIELDS = [FIELD_ID, FIELD_TIER, FIELD_WEIGHT, FIELD_VALUE];

function ItemsCatalogContent() {
    const { locale, t } = useI18n();
    const { isShowSpoiler, compactDensity } = useTheme();
    const { setDetailName } = useBreadcrumb();
    const { open: openFilterDrawer, isDocked } = useQuickFilterContext();

    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const listRootRef = useRef<HTMLDivElement>(null);

    // Hydrate filter state from URL query parameters
    const [selectedCategories, setSelectedCategories] = useState<CatalogCategory[]>(() => {
        const raw = searchParams.get("cat");
        if (!raw) return [];
        return raw.split(",").filter((c): c is CatalogCategory => ALL_CATEGORIES.includes(c as CatalogCategory));
    });
    const [selectedTiers, setSelectedTiers] = useState<RarityTier[]>(() => {
        const raw = searchParams.get("tier");
        if (!raw) return [];
        return raw
            .split(",")
            .map(Number)
            .filter((n): n is RarityTier => ALL_TIERS.includes(n as RarityTier));
    });
    const [searchQuery, setSearchQuery] = useState(() => searchParams.get("q") ?? "");
    const [craftableOnly, setCraftableOnly] = useState(() => searchParams.get("craft") === "1");
    const [includeSpoiler, setIncludeSpoiler] = useState<boolean>(isShowSpoiler);
    const [sortBy, setSortBy] = useState<string>(() => searchParams.get("sort") ?? "id");
    const [sortOrder, setSortOrder] = useState<"asc" | "desc">(
        () => (searchParams.get("order") === "desc" ? "desc" : "asc"),
    );
    const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
    const [inspectedEntry, setInspectedEntry] = useState<SampleCatalogEntry | null>(() => {
        const inspectId = Number(searchParams.get("inspect"));
        return Number.isFinite(inspectId)
            ? SAMPLE_CATALOG_ITEMS.find((i) => i.id === inspectId) ?? null
            : null;
    });
    const [isImageModalOpen, setIsImageModalOpen] = useState(false);

    useEffect(() => {
        setIncludeSpoiler(isShowSpoiler);
    }, [isShowSpoiler]);

    useEffect(() => {
        setDetailName(inspectedEntry ? inspectedEntry.names[locale] : null);
    }, [inspectedEntry, locale, setDetailName]);

    // Sync active filter state to URL query string without triggering full navigation
    useEffect(() => {
        const params = new URLSearchParams();
        if (selectedCategories.length > 0) params.set("cat", selectedCategories.join(","));
        if (selectedTiers.length > 0) params.set("tier", selectedTiers.join(","));
        if (searchQuery.trim()) params.set("q", searchQuery.trim());
        if (craftableOnly) params.set("craft", "1");
        if (sortBy !== "id") params.set("sort", sortBy);
        if (sortOrder !== "asc") params.set("order", sortOrder);
        if (inspectedEntry) params.set("inspect", String(inspectedEntry.id));

        const qs = params.toString();
        const nextUrl = qs ? `${pathname}?${qs}` : pathname;
        router.replace(nextUrl, { scroll: false });
    }, [selectedCategories, selectedTiers, searchQuery, craftableOnly, sortBy, sortOrder, inspectedEntry, pathname, router]);

    const parsedQuery = useMemo(
        () => parseSearchQuery(searchQuery, { fields: ITEM_SEARCH_FIELDS }),
        [searchQuery],
    );

    const filteredItems = useMemo(() => {
        const filtered = SAMPLE_CATALOG_ITEMS.filter((item) => {
            if (!includeSpoiler && item.spoiler) return false;
            if (craftableOnly && !item.craftable) return false;
            if (selectedCategories.length > 0 && !selectedCategories.includes(item.category)) return false;
            if (selectedTiers.length > 0 && !selectedTiers.includes(item.tier)) return false;

            if (!parsedQuery.isEmpty) {
                return matchesSearchQuery(parsedQuery, {
                    id: item.id,
                    texts: [
                        item.code,
                        item.names["zh-CN"],
                        item.names["en-US"],
                        item.names["ja-JP"],
                        ...item.tags,
                    ],
                    fields: {
                        tier: item.tier,
                        weight: item.weightKg,
                        value: item.salvageValue,
                    },
                });
            }
            return true;
        });

        const dir = sortOrder === "asc" ? 1 : -1;
        return [...filtered].sort((a, b) => {
            switch (sortBy) {
                case "tier":
                    return (a.tier - b.tier) * dir || a.id - b.id;
                case "weight":
                    return (a.weightKg - b.weightKg) * dir || a.id - b.id;
                case "value":
                    return (a.salvageValue - b.salvageValue) * dir || a.id - b.id;
                default:
                    return (a.id - b.id) * dir;
            }
        });
    }, [includeSpoiler, craftableOnly, selectedCategories, selectedTiers, parsedQuery, sortBy, sortOrder]);

    const { displayCount, loadMore, resetDisplayCount } = useScrollRestore({
        storageKey: "arcr_items",
        defaultDisplayCount: 8,
        increment: 8,
        scrollOnReset: false,
    });

    const visibleItems = useMemo(
        () => filteredItems.slice(0, displayCount),
        [filteredItems, displayCount],
    );

    usePageListShortcuts({
        rootRef: listRootRef,
        disabled: Boolean(inspectedEntry) || isImageModalOpen,
    });

    const toggleCategory = useCallback((cat: CatalogCategory) => {
        setSelectedCategories((prev) =>
            prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
        );
        resetDisplayCount();
    }, [resetDisplayCount]);

    const toggleTier = useCallback((tier: RarityTier) => {
        setSelectedTiers((prev) =>
            prev.includes(tier) ? prev.filter((tItem) => tItem !== tier) : [...prev, tier]
        );
        resetDisplayCount();
    }, [resetDisplayCount]);

    const hasActiveFilters =
        selectedCategories.length > 0
        || selectedTiers.length > 0
        || searchQuery.trim().length > 0
        || craftableOnly
        || includeSpoiler !== isShowSpoiler
        || sortBy !== "id"
        || sortOrder !== "asc";

    const resetFilters = useCallback(() => {
        setSelectedCategories([]);
        setSelectedTiers([]);
        setSearchQuery("");
        setCraftableOnly(false);
        setIncludeSpoiler(isShowSpoiler);
        setSortBy("id");
        setSortOrder("asc");
        resetDisplayCount();
    }, [isShowSpoiler, resetDisplayCount]);

    const sortOptions: SortOption[] = useMemo(() => [
        { id: "id", label: t("items.sort.id") },
        { id: "tier", label: t("items.sort.tier") },
        { id: "weight", label: t("items.sort.weight") },
        { id: "value", label: t("items.sort.value") },
    ], [t]);

    const syntaxFields = useMemo(() => [
        { label: t("search.syntax.fieldId"), example: "id:101,201-302" },
        { label: t("search.syntax.fieldTier"), example: "tier:3-5" },
        { label: t("search.syntax.fieldWeight"), example: "weight:0-3.5" },
        { label: t("search.syntax.fieldValue"), example: "value:1000-5000" },
    ], [t]);

    const filterPanelNode = useMemo(() => (
        <BaseFilters
            variant="plain"
            filteredCount={filteredItems.length}
            totalCount={SAMPLE_CATALOG_ITEMS.length}
            countUnit="items"
            searchQuery={searchQuery}
            onSearchChange={(q) => {
                setSearchQuery(q);
                resetDisplayCount();
            }}
            searchPlaceholder={t("items.searchPlaceholder")}
            searchHelp={<SearchSyntaxHelp fieldItems={syntaxFields} />}
            sortOptions={sortOptions}
            sortBy={sortBy}
            sortOrder={sortOrder}
            onSortChange={(nextId, nextOrder) => {
                setSortBy(nextId);
                setSortOrder(nextOrder);
            }}
            hasActiveFilters={hasActiveFilters}
            onReset={resetFilters}
        >
            <FilterSection label={t("items.categories.label")}>
                <div className="flex flex-wrap gap-1.5">
                    {ALL_CATEGORIES.map((cat) => (
                        <FilterButton
                            key={cat}
                            selected={selectedCategories.includes(cat)}
                            onClick={() => toggleCategory(cat)}
                        >
                            {t(`items.categories.${cat}`)}
                        </FilterButton>
                    ))}
                </div>
            </FilterSection>

            <FilterSection label={t("items.tiers.label")}>
                <div className="flex flex-wrap gap-1.5">
                    {ALL_TIERS.map((tier) => (
                        <FilterButton
                            key={tier}
                            selected={selectedTiers.includes(tier)}
                            onClick={() => toggleTier(tier)}
                        >
                            {t(`items.tiers.t${tier}`)}
                        </FilterButton>
                    ))}
                </div>
            </FilterSection>

            <FilterSection label={t("items.options.label")}>
                <div className="space-y-1">
                    <FilterToggle
                        selected={craftableOnly}
                        onClick={() => {
                            setCraftableOnly((v) => !v);
                            resetDisplayCount();
                        }}
                        label={t("items.options.craftableOnly")}
                    />
                    <FilterToggle
                        selected={includeSpoiler}
                        onClick={() => {
                            setIncludeSpoiler((v) => !v);
                            resetDisplayCount();
                        }}
                        label={t("items.options.includeSpoiler")}
                    />
                </div>
            </FilterSection>
        </BaseFilters>
    ), [
        filteredItems.length,
        searchQuery,
        t,
        syntaxFields,
        sortOptions,
        sortBy,
        sortOrder,
        hasActiveFilters,
        resetFilters,
        selectedCategories,
        selectedTiers,
        craftableOnly,
        includeSpoiler,
        resetDisplayCount,
        toggleCategory,
        toggleTier,
    ]);

    useQuickFilter(t("common.filter.title"), filterPanelNode, [filterPanelNode]);

    return (
        <MainLayout>
            <PageContainer>
                <div ref={listRootRef} className="mx-auto max-w-6xl space-y-6">
                    <PageHeader
                        title={t("items.title")}
                        description={t("items.subtitle")}
                        actions={
                            <div className="flex flex-wrap items-center gap-2">
                                {!isDocked && (
                                    <Button
                                        variant="tonal"
                                        size="s"
                                        icon={mdFilterList}
                                        onClick={openFilterDrawer}
                                    >
                                        {t("common.filter.title")}
                                    </Button>
                                )}
                                <SegmentedButton
                                    density={-2}
                                    value={viewMode}
                                    onValueChange={(val) => setViewMode(val)}
                                    options={[
                                        { value: "grid", label: t("items.viewMode.grid"), icon: mdGridView },
                                        { value: "list", label: t("items.viewMode.list"), icon: mdViewList },
                                    ]}
                                />
                            </div>
                        }
                    />

                    <Banner tone="info" icon={mdInfo} title={t("common.placeholder.reservedTitle")}>
                        {t("common.placeholder.reservedDescription")}
                    </Banner>

                    {/* Active status bar */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="type-label-m text-on-surface-variant tabular-nums">
                            {t("common.filter.showingCount", {
                                filtered: filteredItems.length,
                                total: SAMPLE_CATALOG_ITEMS.length,
                            })}
                        </span>
                        {hasActiveFilters && (
                            <Button variant="text" size="xs" onClick={resetFilters}>
                                {t("common.filter.reset")}
                            </Button>
                        )}
                    </div>

                    {filteredItems.length === 0 ? (
                        <EmptyState
                            icon={mdFilterAltOff}
                            title={t("items.empty.title")}
                            description={t("items.empty.description")}
                            action={
                                <Button variant="filled" size="s" onClick={resetFilters}>
                                    {t("common.filter.reset")}
                                </Button>
                            }
                        />
                    ) : viewMode === "grid" ? (
                        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                            {visibleItems.map((entry) => (
                                <Card
                                    key={entry.id}
                                    variant="filled"
                                    interactive
                                    data-shortcut-item="true"
                                    onClick={() => setInspectedEntry(entry)}
                                    className={cn(
                                        "group flex flex-col justify-between text-left",
                                        compactDensity ? "gap-2.5 p-3.5" : "gap-4 p-5",
                                    )}
                                >
                                    <div className="space-y-2.5">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="font-mono text-xs text-on-surface-variant">
                                                #{entry.id} · {entry.code}
                                            </span>
                                            <span
                                                className={cn(
                                                    "rounded-full px-2.5 py-0.5 font-mono text-xs font-semibold",
                                                    TIER_BADGE_CLASSES[entry.tier],
                                                )}
                                            >
                                                T{entry.tier}
                                            </span>
                                        </div>

                                        <h3 className="type-title-m text-on-surface transition-colors group-hover:text-primary">
                                            {entry.names[locale]}
                                        </h3>

                                        <div className="flex flex-wrap gap-1.5">
                                            <Chip variant="suggestion">
                                                {t(`items.categories.${entry.category}`)}
                                            </Chip>
                                            {entry.craftable && (
                                                <Chip variant="suggestion">
                                                    {t("items.fields.craftable")}
                                                </Chip>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between border-t border-outline-variant/60 pt-3 font-mono text-xs text-on-surface-variant">
                                        <span>{entry.weightKg.toFixed(1)} kg</span>
                                        <span>¤ {entry.salvageValue.toLocaleString()}</span>
                                    </div>
                                </Card>
                            ))}
                        </div>
                    ) : (
                        <div className="space-y-2">
                            {visibleItems.map((entry) => (
                                <Card
                                    key={entry.id}
                                    variant="filled"
                                    interactive
                                    data-shortcut-item="true"
                                    onClick={() => setInspectedEntry(entry)}
                                    className="group flex flex-col justify-between gap-3 p-4 text-left sm:flex-row sm:items-center"
                                >
                                    <div className="flex min-w-0 items-center gap-3.5">
                                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md3-md bg-secondary-container text-on-secondary-container">
                                            <Icon path={mdBackpack} size={20} />
                                        </span>
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-2">
                                                <span className="font-mono text-xs text-on-surface-variant">
                                                    #{entry.id}
                                                </span>
                                                <span
                                                    className={cn(
                                                        "rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold",
                                                        TIER_BADGE_CLASSES[entry.tier],
                                                    )}
                                                >
                                                    T{entry.tier}
                                                </span>
                                            </div>
                                            <div className="truncate type-title-m text-on-surface group-hover:text-primary">
                                                {entry.names[locale]}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex shrink-0 items-center gap-4 font-mono text-xs text-on-surface-variant">
                                        <span>{t(`items.categories.${entry.category}`)}</span>
                                        <span>{entry.weightKg.toFixed(1)} kg</span>
                                        <span className="text-primary">¤ {entry.salvageValue.toLocaleString()}</span>
                                    </div>
                                </Card>
                            ))}
                        </div>
                    )}

                    {visibleItems.length < filteredItems.length && (
                        <LoadMore
                            label={t("items.loadMore")}
                            shown={visibleItems.length}
                            total={filteredItems.length}
                            onLoadMore={loadMore}
                            allLoadedLabel={t("items.allLoaded")}
                        />
                    )}
                </div>
            </PageContainer>

            {/* Universal Detail Modal */}
            <Modal
                isOpen={Boolean(inspectedEntry)}
                onClose={() => setInspectedEntry(null)}
                title={inspectedEntry ? inspectedEntry.names[locale] : ""}
                subtitle={t("items.detailModal.subtitle")}
                size="lg"
            >
                {inspectedEntry && (
                    <div className="space-y-5">
                        <div className="flex flex-wrap items-center gap-2">
                            <span
                                className={cn(
                                    "rounded-full px-3 py-1 font-mono text-xs font-semibold",
                                    TIER_BADGE_CLASSES[inspectedEntry.tier],
                                )}
                            >
                                {t(`items.tiers.t${inspectedEntry.tier}`)}
                            </span>
                            <span className="rounded-full bg-surface-container-highest px-3 py-1 font-mono text-xs text-on-surface-variant">
                                #{inspectedEntry.id} · {inspectedEntry.code}
                            </span>
                            <span className="rounded-full bg-secondary-container px-3 py-1 type-label-m text-on-secondary-container">
                                {t("common.placeholder.sampleBadge")}
                            </span>
                        </div>

                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                            <div className="rounded-md3-md bg-surface-container p-3">
                                <div className="type-label-s text-on-surface-variant">{t("items.fields.category")}</div>
                                <div className="mt-1 type-title-s text-on-surface">
                                    {t(`items.categories.${inspectedEntry.category}`)}
                                </div>
                            </div>
                            <div className="rounded-md3-md bg-surface-container p-3">
                                <div className="type-label-s text-on-surface-variant">{t("items.fields.weight")}</div>
                                <div className="mt-1 font-mono type-title-s text-on-surface">
                                    {inspectedEntry.weightKg.toFixed(1)} kg
                                </div>
                            </div>
                            <div className="rounded-md3-md bg-surface-container p-3">
                                <div className="type-label-s text-on-surface-variant">{t("items.fields.value")}</div>
                                <div className="mt-1 font-mono type-title-s text-primary">
                                    ¤ {inspectedEntry.salvageValue.toLocaleString()}
                                </div>
                            </div>
                            <div className="rounded-md3-md bg-surface-container p-3">
                                <div className="type-label-s text-on-surface-variant">{t("items.fields.craftable")}</div>
                                <div className="mt-1 type-title-s text-on-surface">
                                    {inspectedEntry.craftable ? t("items.fields.yes") : t("items.fields.no")}
                                </div>
                            </div>
                        </div>

                        <div className="rounded-md3-lg bg-surface-container p-4">
                            <div className="type-label-m text-on-surface-variant">{t("items.fields.notes")}</div>
                            <p className="mt-1.5 type-body-m text-on-surface">
                                {inspectedEntry.schemaNotes[locale]}
                            </p>
                            <div className="mt-3 flex flex-wrap gap-1.5">
                                {inspectedEntry.tags.map((tag) => (
                                    <span
                                        key={tag}
                                        className="rounded-md3-xs bg-surface-container-highest px-2 py-0.5 font-mono text-xs text-on-surface-variant"
                                    >
                                        #{tag}
                                    </span>
                                ))}
                            </div>
                        </div>

                        <div className="flex flex-wrap justify-end gap-2.5 pt-1">
                            <Button
                                variant="outlined"
                                size="s"
                                icon={mdImage}
                                onClick={() => setIsImageModalOpen(true)}
                            >
                                {t("items.detailModal.inspectIcon")}
                            </Button>
                            <Button
                                href="/loadout"
                                variant="filled"
                                size="s"
                                icon={mdTune}
                            >
                                {t("items.detailModal.equipInLoadout")}
                            </Button>
                        </div>
                    </div>
                )}
            </Modal>

            {/* Stacked Universal ImagePreviewModal */}
            <ImagePreviewModal
                isOpen={isImageModalOpen}
                onClose={() => setIsImageModalOpen(false)}
                title="ARCR.cc Brand Icon"
                imageUrl="/icon.svg"
                alt="ARCR.cc Icon"
                fileName="arcr-icon.png"
            />
        </MainLayout>
    );
}

export default function ItemsClient() {
    return (
        <Suspense fallback={<MainLayout showLoader isLoading><div /></MainLayout>}>
            <ItemsCatalogContent />
        </Suspense>
    );
}
