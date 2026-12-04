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
    EmptyState,
    Icon,
    LoadMore,
    PageContainer,
    PageHeader,
    SegmentedButton,
    cn,
} from "@/components/md3";
import {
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
import { NAV_GROUP_LABEL_KEYS, findNavInfo } from "@/lib/navigation";
import {
    SAMPLE_CATALOG_ITEMS,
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
import { CATEGORY_ICONS, ItemTile, RarityChip, TAG_TEXT, formatValue, formatWeight } from "./item-visuals";

const ALL_CATEGORIES: CatalogCategory[] = ["weapon", "shield", "gadget", "material", "consumable"];
const ALL_TIERS: RarityTier[] = [1, 2, 3, 4, 5];
const ITEM_SEARCH_FIELDS = [FIELD_ID, FIELD_TIER, FIELD_WEIGHT, FIELD_VALUE];
const ITEMS_GROUP_LABEL_KEY: string | undefined = NAV_GROUP_LABEL_KEYS[findNavInfo("/items")?.group.href ?? ""];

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
                <div className="space-y-2">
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

    const tierLabel = (tier: RarityTier) => t(`items.tiers.t${tier}`);
    const categoryLabel = (cat: CatalogCategory) => t(`items.categories.${cat}`);

    return (
        <MainLayout>
            <PageContainer>
                <div ref={listRootRef} className="mx-auto max-w-6xl space-y-6">
                    <PageHeader
                        eyebrow={ITEMS_GROUP_LABEL_KEY ? t(ITEMS_GROUP_LABEL_KEY) : undefined}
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

                    {/* Result count bar */}
                    <div className="flex min-h-[var(--ar-h-compact)] flex-wrap items-center justify-between gap-2 border-b border-ar-line-faint pb-2">
                        <span className="type-ar-h6 tabular-nums text-ar-fg-muted">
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
                        /* Inventory grid: square item tiles with a caption under each.
                           Gaps stay ≥ 16px so neighbouring hover glows (4px out) never touch. */
                        <ul
                            className={cn(
                                "grid gap-x-4 gap-y-6",
                                compactDensity
                                    ? "grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))]"
                                    : "grid-cols-[repeat(auto-fill,minmax(9rem,1fr))]",
                            )}
                        >
                            {visibleItems.map((entry) => (
                                <li key={entry.id} className="min-w-0">
                                    <button
                                        type="button"
                                        data-shortcut-item="true"
                                        onClick={() => setInspectedEntry(entry)}
                                        className="ar-glow flex w-full min-w-0 flex-col gap-2 rounded-ar-md text-left text-ar-fg"
                                    >
                                        <ItemTile entry={entry} fluid />
                                        <span className="flex min-w-0 flex-col gap-1 px-0.5 pb-0.5">
                                            <span className="line-clamp-2 min-h-[2.8em] type-ar-details font-bold text-ar-fg">
                                                {entry.names[locale]}
                                            </span>
                                            <span className="flex items-center justify-between gap-2 type-ar-caption text-ar-fg-muted">
                                                <span className="inline-flex min-w-0 items-center gap-1">
                                                    <Icon path={CATEGORY_ICONS[entry.category]} size={14} />
                                                    <span className="truncate">{categoryLabel(entry.category)}</span>
                                                </span>
                                                <span className="shrink-0 font-mono font-bold tabular-nums text-ar-fg-subtle">
                                                    {formatValue(entry.salvageValue)}
                                                </span>
                                            </span>
                                        </span>
                                        <span className="ar-glow-fx" aria-hidden="true" />
                                    </button>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        /* List rows (DESIGN.md 8.10): 1px faint separators, hover tints the row,
                           no glow. Numbers sit in right-aligned Mono columns. */
                        <div className="rounded-ar-lg border border-ar-line-faint bg-ar-layer-1 p-1">
                            {/* Column labels: visual only, every row button carries its own text. */}
                            <div
                                aria-hidden="true"
                                className="hidden grid-cols-[2.5rem_minmax(0,1fr)_8.5rem_7.5rem_5rem_6.5rem] items-center gap-x-3 border-b border-ar-line-faint px-3 pb-2 pt-1.5 type-ar-h6 text-ar-fg-muted sm:grid"
                            >
                                <span />
                                <span />
                                <span>{t("items.fields.tier")}</span>
                                <span>{t("items.fields.category")}</span>
                                <span className="text-right">{t("items.fields.weight")}</span>
                                <span className="text-right">{t("items.fields.value")}</span>
                            </div>
                            <ul className="divide-y divide-ar-line-faint">
                                {visibleItems.map((entry) => (
                                    <li key={entry.id}>
                                        <button
                                            type="button"
                                            data-shortcut-item="true"
                                            onClick={() => setInspectedEntry(entry)}
                                            className="grid min-h-[var(--ar-h-row)] w-full grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-x-3 rounded-ar-md px-3 py-2 text-left text-ar-fg transition-colors duration-ar-micro ease-ar-standard hover:bg-ar-layer-2 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ar-fg sm:grid-cols-[2.5rem_minmax(0,1fr)_8.5rem_7.5rem_5rem_6.5rem]"
                                        >
                                            <ItemTile entry={entry} bar={false} className="size-10" />
                                            <span className="min-w-0">
                                                <span className="block truncate type-ar-details font-bold">
                                                    {entry.names[locale]}
                                                </span>
                                                <span className="mt-0.5 flex min-w-0 items-center gap-2">
                                                    <span className="truncate font-mono text-xs font-bold tabular-nums text-ar-fg-muted">
                                                        #{entry.id} · {entry.code}
                                                    </span>
                                                    <RarityChip tier={entry.tier} label={tierLabel(entry.tier)} className="sm:hidden" />
                                                </span>
                                            </span>
                                            <span className="hidden sm:block">
                                                <RarityChip tier={entry.tier} label={tierLabel(entry.tier)} />
                                            </span>
                                            <span className="hidden min-w-0 items-center gap-1.5 type-ar-caption text-ar-fg-subtle sm:inline-flex">
                                                <Icon path={CATEGORY_ICONS[entry.category]} size={16} className="text-ar-fg-muted" />
                                                <span className="truncate">{categoryLabel(entry.category)}</span>
                                            </span>
                                            <span className="hidden text-right font-mono text-sm font-bold tabular-nums text-ar-fg-subtle sm:block">
                                                {formatWeight(entry.weightKg)}
                                            </span>
                                            <span className="text-right font-mono text-sm font-bold tabular-nums text-ar-fg">
                                                {formatValue(entry.salvageValue)}
                                            </span>
                                        </button>
                                    </li>
                                ))}
                            </ul>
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

            {/* Universal Detail Modal: laid out as an item tooltip card
                (tags → name → description → data rows → value bar). */}
            <Modal
                isOpen={Boolean(inspectedEntry)}
                onClose={() => setInspectedEntry(null)}
                title={inspectedEntry ? inspectedEntry.names[locale] : ""}
                subtitle={t("items.detailModal.subtitle")}
                size="lg"
                actions={
                    inspectedEntry && (
                        <>
                            <Button
                                variant="elevated"
                                size="m"
                                icon={mdImage}
                                onClick={() => setIsImageModalOpen(true)}
                            >
                                {t("items.detailModal.inspectIcon")}
                            </Button>
                            <Button
                                href="/loadout"
                                variant="filled"
                                size="m"
                                icon={mdTune}
                            >
                                {t("items.detailModal.equipInLoadout")}
                            </Button>
                        </>
                    )
                }
            >
                {inspectedEntry && (
                    <div className="space-y-5">
                        <div className="flex items-start gap-4">
                            <ItemTile entry={inspectedEntry} />
                            <div className="min-w-0 flex-1 space-y-2">
                                <RarityChip
                                    tier={inspectedEntry.tier}
                                    label={tierLabel(inspectedEntry.tier)}
                                    category={{ id: inspectedEntry.category, label: categoryLabel(inspectedEntry.category) }}
                                    className="flex-wrap"
                                />
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="inline-flex h-[var(--ar-h-tag)] items-center rounded-ar-xs border border-ar-line px-1.5 font-mono text-xs font-bold tabular-nums text-ar-fg-muted">
                                        #{inspectedEntry.id} · {inspectedEntry.code}
                                    </span>
                                    <span className={`inline-flex h-[var(--ar-h-tag)] items-center rounded-ar-xs bg-ar-accent-tint px-1.5 text-ar-accent-text ${TAG_TEXT}`}>
                                        {t("common.placeholder.sampleBadge")}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <section aria-labelledby="item-detail-notes" className="space-y-1.5">
                            <h3 id="item-detail-notes" className="type-ar-h6 text-ar-fg-muted">
                                {t("items.fields.notes")}
                            </h3>
                            <p className="type-ar-body text-ar-fg">
                                {inspectedEntry.schemaNotes[locale]}
                            </p>
                            <ul className="flex flex-wrap gap-1.5 pt-1">
                                {inspectedEntry.tags.map((tag) => (
                                    <li
                                        key={tag}
                                        className="inline-flex h-[var(--ar-h-tag)] items-center rounded-ar-xs bg-ar-layer-3 px-1.5 font-mono text-xs font-bold text-ar-fg-subtle"
                                    >
                                        #{tag}
                                    </li>
                                ))}
                            </ul>
                        </section>

                        <dl className="divide-y divide-ar-line border-y border-ar-line">
                            <div className="flex items-center justify-between gap-4 py-2.5">
                                <dt className="type-ar-h6 text-ar-fg-muted">{t("items.fields.category")}</dt>
                                <dd className="inline-flex items-center gap-1.5 type-ar-details font-bold text-ar-fg">
                                    <Icon path={CATEGORY_ICONS[inspectedEntry.category]} size={16} />
                                    {categoryLabel(inspectedEntry.category)}
                                </dd>
                            </div>
                            <div className="flex items-center justify-between gap-4 py-2.5">
                                <dt className="type-ar-h6 text-ar-fg-muted">{t("items.fields.stackSize")}</dt>
                                <dd className="font-mono text-sm font-bold tabular-nums text-ar-fg">
                                    ×{inspectedEntry.stackSize}
                                </dd>
                            </div>
                            <div className="flex items-center justify-between gap-4 py-2.5">
                                <dt className="type-ar-h6 text-ar-fg-muted">{t("items.fields.craftable")}</dt>
                                <dd className="type-ar-details font-bold text-ar-fg">
                                    {inspectedEntry.craftable ? t("items.fields.yes") : t("items.fields.no")}
                                </dd>
                            </div>
                        </dl>

                        {/* Value bar: the dark strip at the foot of an item tooltip. */}
                        <div
                            data-surface="inverse"
                            className="grid grid-cols-2 divide-x divide-ar-line-faint rounded-ar-md bg-ar-bg"
                        >
                            <div className="px-4 py-3">
                                <div className="type-ar-h6 text-ar-fg-muted">{t("items.fields.weight")}</div>
                                <div className="mt-1 font-mono text-lg font-bold tabular-nums text-ar-fg">
                                    {formatWeight(inspectedEntry.weightKg)}
                                </div>
                            </div>
                            <div className="px-4 py-3 text-right">
                                <div className="type-ar-h6 text-ar-fg-muted">{t("items.fields.value")}</div>
                                <div className="mt-1 font-mono text-lg font-bold tabular-nums text-ar-fg">
                                    {formatValue(inspectedEntry.salvageValue)}
                                </div>
                            </div>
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
