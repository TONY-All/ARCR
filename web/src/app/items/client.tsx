"use client";

import React, { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import BaseFilters, {
    FilterButton,
    FilterSection,
    FilterToggle,
    RESULTS_ANNOUNCE_KEY,
    type SortOption,
} from "@/components/common/BaseFilters";
import ImagePreviewModal from "@/components/common/ImagePreviewModal";
import Modal from "@/components/common/Modal";
import MainLayout from "@/components/MainLayout";
import SearchSyntaxHelp from "@/components/search/SearchSyntaxHelp";
import {
    Button,
    EmptyState,
    LoadMore,
    LoadingState,
    PageContainer,
    PageHeader,
} from "@/components/md3";
import {
    mdFilterAltOff,
    mdFilterList,
    mdImage,
    mdOpenInNew,
} from "@/components/md3/icons";
import { useBreadcrumb } from "@/contexts/BreadcrumbContext";
import { useI18n } from "@/contexts/I18nContext";
import { useQuickFilter, useQuickFilterContext } from "@/contexts/QuickFilterContext";
import { useTheme } from "@/contexts/ThemeContext";
import { usePageListShortcuts } from "@/hooks/usePageListShortcuts";
import { useScrollRestore } from "@/hooks/useScrollRestore";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { announce } from "@/lib/announce";
import { INSPECT_ITEM_EVENT, listenUiEvent } from "@/lib/uiEvents";
import { localizePath } from "@/lib/localized-path";
import {
    type CatalogCategory,
    type RarityTier,
} from "@/lib/sample-catalog";
import type { CatalogEntry } from "@/lib/data/catalog";
import {
    FIELD_ID,
    FIELD_TIER,
    FIELD_VALUE,
    FIELD_WEIGHT,
    matchesSearchQuery,
    parseSearchQuery,
} from "@/lib/searchQuery";
import { ItemTooltipCard, ItemTooltipLayer, itemTooltipProps } from "./ItemTooltip";
import { ItemTile, ROMAN, formatNumber } from "./item-visuals";

const ALL_CATEGORIES: CatalogCategory[] = [
    "weapon", "mod", "ammo", "shield", "augment", "consumable", "throwable", "deployable",
    "gadget", "material", "blueprint", "currency", "misc",
];
const ALL_TIERS: RarityTier[] = [1, 2, 3, 4, 5, 0];
const ITEM_SEARCH_FIELDS = [FIELD_ID, FIELD_TIER, FIELD_WEIGHT, FIELD_VALUE];
/** id of the filter panel (FilterDrawer), for the header button's aria-controls. */
const FILTER_DRAWER_ID = "filter-drawer";
/** Pressed sound of an item tile (README 14): the small button press. */
const TILE_SOUND = "UI.Sound.Button.Small";
/** Hover sound of the glow host (fine pointers only, played by lib/uiSound). */
const TILE_HOVER_SOUND = "UI.Sound.Button.Highlight";
/** URL writes are coalesced (typing in the search field, Safari's replaceState limit). */
const URL_WRITE_DELAY_MS = 120;

/**
 * Write the page's query into the current history entry without a navigation.
 * Next.js patches history.replaceState and, for a state without its own
 * markers, copies its router fields back and updates useSearchParams; every
 * other field (useOverlay's modalToken) is kept as it is.
 */
function writeUrl(nextUrl: string) {
    const state = { ...((window.history.state as Record<string, unknown> | null) ?? {}) };
    delete state.__NA;
    delete state._N;
    delete state.__PRIVATE_NEXTJS_INTERNALS_TREE;
    try {
        window.history.replaceState(state, "", nextUrl);
    } catch {
        // A lost URL sync must never break the page.
    }
}

function ItemsCatalogContent({ items }: { items: readonly CatalogEntry[] }) {
    const { locale, routeLocale, t } = useI18n();
    const { isShowSpoiler } = useTheme();
    const { setDetailName } = useBreadcrumb();
    const { open: openFilterDrawer, isDocked, isOpen: isFilterOpen } = useQuickFilterContext();

    const router = useRouter();
    const searchParams = useSearchParams();
    const listRootRef = useRef<HTMLDivElement>(null);
    const gridRef = useRef<HTMLUListElement>(null);
    const resultCountRef = useRef<HTMLParagraphElement>(null);
    /** The query the URL should carry; read when leaving the page from the detail dialog. */
    const desiredUrlRef = useRef<string | null>(null);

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
    const [sortBy, setSortBy] = useState<string>(() => normalizeSort(searchParams.get("sort")));
    const [sortOrder, setSortOrder] = useState<"asc" | "desc">(
        () => (searchParams.get("order") === "asc" ? "asc" : "desc"),
    );
    /** Below 980px the detail card is a dialog instead of the sticky side card. */
    const isNarrow = useMediaQuery("(max-width: 980px)");
    const [inspectedEntry, setInspectedEntry] = useState<CatalogEntry | null>(() => {
        const inspectId = Number(searchParams.get("inspect"));
        return Number.isFinite(inspectId)
            ? items.find((i) => i.id === inspectId) ?? null
            : null;
    });
    const [isImageModalOpen, setIsImageModalOpen] = useState(false);

    useEffect(() => {
        setIncludeSpoiler(isShowSpoiler);
    }, [isShowSpoiler]);

    useEffect(() => {
        setDetailName(inspectedEntry ? inspectedEntry.names[locale] : null);
    }, [inspectedEntry, locale, setDetailName]);

    // Sync the filter state into the URL (OVL-2). The state is the source of
    // truth: whenever the URL differs from it, including after useOverlay steps
    // back over the detail dialog's history entry, the current entry is
    // replaced again. replaceState keeps useOverlay's modalToken, which a
    // router.replace would drop. Param names are unchanged; ?inspect follows
    // the inspected entry.
    const searchParamsKey = searchParams.toString();
    useEffect(() => {
        const params = new URLSearchParams();
        if (selectedCategories.length > 0) params.set("cat", selectedCategories.join(","));
        if (selectedTiers.length > 0) params.set("tier", selectedTiers.join(","));
        if (searchQuery.trim()) params.set("q", searchQuery.trim());
        if (craftableOnly) params.set("craft", "1");
        if (sortBy !== DEFAULT_SORT) params.set("sort", sortBy);
        if (sortOrder !== "desc") params.set("order", sortOrder);
        if (inspectedEntry) params.set("inspect", String(inspectedEntry.id));

        const qs = params.toString();
        const pagePath = window.location.pathname;
        const nextUrl = qs ? `${pagePath}?${qs}` : pagePath;
        desiredUrlRef.current = nextUrl;

        const timer = window.setTimeout(() => {
            // Navigated away in the meantime: the URL is no longer this page's.
            if (window.location.pathname !== pagePath) return;
            if (`${window.location.pathname}${window.location.search}` === nextUrl) return;
            writeUrl(nextUrl);
        }, URL_WRITE_DELAY_MS);
        return () => window.clearTimeout(timer);
    }, [selectedCategories, selectedTiers, searchQuery, craftableOnly, sortBy, sortOrder, inspectedEntry, searchParamsKey]);

    // The command palette picking an entry while this page is showing: open it
    // here (a same-page navigation would not remount the page, and the URL sync
    // above would write the old query straight back).
    useEffect(
        () =>
            listenUiEvent(INSPECT_ITEM_EVENT, ({ id }, event) => {
                const entry = items.find((i) => i.id === id);
                if (!entry) return;
                event.preventDefault();
                setIsImageModalOpen(false);
                setInspectedEntry(entry);
            }),
        [items],
    );

    const parsedQuery = useMemo(
        () => parseSearchQuery(searchQuery, { fields: ITEM_SEARCH_FIELDS }),
        [searchQuery],
    );

    const dataOrder = useMemo(() => new Map(items.map((entry, index) => [entry.id, index])), [items]);

    const filteredItems = useMemo(() => {
        const filtered = items.filter((item) => {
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

        // The sort chips start a newly picked option at "desc" (arrow down) and show that arrow by
        // default, so "desc" is the game's own order and "asc" its reverse.
        const dir = sortOrder === "desc" ? 1 : -1;
        const collator = new Intl.Collator(locale);
        const byData = (a: CatalogEntry, b: CatalogEntry) =>
            (dataOrder.get(a.id) ?? 0) - (dataOrder.get(b.id) ?? 0);
        return [...filtered].sort((a, b) => {
            if (sortBy === "weight") return (b.weightKg - a.weightKg) * dir || byData(a, b);
            if (sortBy === "unsorted") return byData(a, b) * dir;
            return compareStash(a, b, sortBy as StashSort, locale, collator) * dir || byData(a, b);
        });
    }, [items, dataOrder, includeSpoiler, craftableOnly, selectedCategories, selectedTiers, parsedQuery, sortBy, sortOrder, locale]);

    const { displayCount, loadMore, resetDisplayCount } = useScrollRestore({
        storageKey: "arcr_items",
        defaultDisplayCount: 60,
        increment: 60,
        scrollOnReset: false,
    });

    const visibleItems = useMemo(
        () => filteredItems.slice(0, displayCount),
        [filteredItems, displayCount],
    );

    usePageListShortcuts({
        rootRef: listRootRef,
        // Also off while the floating filter panel is a modal layer: keys belong to it.
        disabled: Boolean(inspectedEntry) || isImageModalOpen || (isFilterOpen && !isDocked),
    });

    // Load more: announce the new count; keyboard focus moves to the first new
    // item through usePageListShortcuts (FB-12).
    const loadMoreRequestedRef = useRef(false);
    const handleLoadMore = useCallback(() => {
        loadMoreRequestedRef.current = true;
        loadMore();
    }, [loadMore]);
    useEffect(() => {
        if (!loadMoreRequestedRef.current) return;
        loadMoreRequestedRef.current = false;
        announce(
            t("feedback.loadedMore", { shown: visibleItems.length, total: filteredItems.length }),
            "polite",
            { key: "arcr:load-more" },
        );
    }, [visibleItems.length, filteredItems.length, t]);

    // Result count: one polite, debounced announcement per filter change (FB-06),
    // on BaseFilters' channel, so a change made in the panel is read only once.
    const resultsAnnouncedRef = useRef(false);
    useEffect(() => {
        if (!resultsAnnouncedRef.current) {
            resultsAnnouncedRef.current = true;
            return;
        }
        announce(
            t("feedback.resultsCount", { shown: filteredItems.length, total: items.length }),
            "polite",
            { key: RESULTS_ANNOUNCE_KEY, debounceMs: 500 },
        );
    }, [filteredItems, items.length, t]);

    // First mount only: the first three grid rows rise in, row by row, after the
    // header (MOT-1). Filter, sort, URL and load-more changes never replay it.
    useLayoutEffect(() => {
        const grid = gridRef.current;
        if (!grid) return;
        const cells = Array.from(grid.children).filter((el): el is HTMLElement => el instanceof HTMLElement);
        let row = 0;
        let rowTop = cells[0]?.offsetTop ?? 0;
        for (const cell of cells) {
            if (cell.offsetTop !== rowTop) {
                row += 1;
                rowTop = cell.offsetTop;
            }
            if (row > 2) break;
            cell.style.setProperty("--i", String(4 + row));
            cell.classList.add("ar-enter");
            // Drop the class once played: a cell moved by a re-sort must not replay it.
            cell.addEventListener(
                "animationend",
                () => {
                    cell.classList.remove("ar-enter");
                    cell.style.removeProperty("--i");
                },
                { once: true },
            );
        }
        // Mount only, by design.
    }, []);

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
        || sortBy !== DEFAULT_SORT
        || sortOrder !== "desc";

    const activeFilterCount =
        selectedCategories.length
        + selectedTiers.length
        + (searchQuery.trim() ? 1 : 0)
        + (craftableOnly ? 1 : 0)
        + (includeSpoiler !== isShowSpoiler ? 1 : 0);

    const resetFilters = useCallback(() => {
        setSelectedCategories([]);
        setSelectedTiers([]);
        setSearchQuery("");
        setCraftableOnly(false);
        setIncludeSpoiler(isShowSpoiler);
        setSortBy(DEFAULT_SORT);
        setSortOrder("desc");
        resetDisplayCount();
    }, [isShowSpoiler, resetDisplayCount]);

    // The page's own reset buttons unmount themselves once nothing is filtered:
    // focus lands on the result count rather than <body> (FB-06).
    const resetFiltersFromPage = useCallback(() => {
        resetFilters();
        requestAnimationFrame(() => resultCountRef.current?.focus());
    }, [resetFilters]);

    // Leaving the page from the detail dialog (OVL-3): close it first, let
    // useOverlay step back over the dialog's history entry, then push the new
    // page, so Back from there returns to the list in one step.
    const goToPage = useCallback((event: React.MouseEvent<HTMLElement>, path: string) => {
        // Modified clicks keep the link's own behaviour (new tab / window).
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        const href = localizePath(path, routeLocale);
        let done = false;
        let fallback = 0;
        const go = () => {
            if (done) return;
            done = true;
            window.removeEventListener("popstate", onPopState);
            window.clearTimeout(fallback);
            // The entry we are back on keeps the list's URL (no ?inspect) behind the new page.
            const listUrl = desiredUrlRef.current;
            if (listUrl && `${window.location.pathname}${window.location.search}` !== listUrl) writeUrl(listUrl);
            router.push(href);
        };
        const onPopState = () => window.setTimeout(go, 0);
        window.addEventListener("popstate", onPopState);
        // No history entry to unwind (or it already went): go anyway.
        fallback = window.setTimeout(go, 400);
        setInspectedEntry(null);
    }, [routeLocale, router]);

    const sortOptions: SortOption[] = useMemo(() => [
        // The stash's sort button, in the game's order and with its names (EInventorySortingMode).
        { id: "category", label: t("items.sort.category") },
        { id: "rarity", label: t("items.sort.rarity") },
        { id: "name", label: t("items.sort.name") },
        { id: "value", label: t("items.sort.value") },
        { id: "unsorted", label: t("items.sort.unsorted") },
        // Not in the game.
        { id: "weight", label: t("items.sort.weight") },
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
            totalCount={items.length}
            countUnit={t("items.countUnit")}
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
        items.length,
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

    // The drawer title bar's subtitle is the bare "shown / total" count (DESIGN.md 14.4): a
    // sentence does not fit beside the title in the 20rem pane and would be cut off.
    const filterSubtitle = `${formatNumber(filteredItems.length)} / ${formatNumber(items.length)}`;
    useQuickFilter(t("common.filter.title"), filterPanelNode, [filterPanelNode], {
        activeCount: activeFilterCount,
        subtitle: filterSubtitle,
    });


    /** The detail card shows the picked item, else the first one in the current order. */
    const cardEntry = inspectedEntry ?? visibleItems[0] ?? null;
    const selectCategory = (cat: CatalogCategory | null) => {
        setSelectedCategories(cat ? [cat] : []);
        resetDisplayCount();
    };

    return (
        <MainLayout>
            {/* Database template (design system GUIDELINES 7): title bar + description → category
                tabs + search field → tile grid (left) + sticky 380 detail card (right). */}
            <PageContainer>
                <div ref={listRootRef}>
                    <PageHeader
                        title={t("items.title")}
                        eyebrow={
                            <span ref={resultCountRef as unknown as React.Ref<HTMLSpanElement>} tabIndex={-1} className="tabular-nums outline-none">
                                {formatNumber(filteredItems.length)} / {formatNumber(items.length)}
                            </span>
                        }
                        description={t("items.subtitle")}
                    />

                    <div className="ar-db-tools ar-enter [--i:2]">
                        <div className="ar-tabs" role="tablist" aria-label={t("items.categories.label")}>
                            <button
                                type="button"
                                role="tab"
                                className="ar-tab"
                                aria-selected={selectedCategories.length === 0}
                                onClick={() => selectCategory(null)}
                            >
                                {t("items.categories.all")}
                            </button>
                            {ALL_CATEGORIES.map((cat) => (
                                <button
                                    key={cat}
                                    type="button"
                                    role="tab"
                                    className="ar-tab"
                                    aria-selected={selectedCategories.length === 1 && selectedCategories[0] === cat}
                                    onClick={() => selectCategory(cat)}
                                >
                                    {t(`items.categories.${cat}`)}
                                </button>
                            ))}
                        </div>
                        <div className="ar-db-tools__search">
                            <label className="sr-only" htmlFor="items-search">{t("items.searchPlaceholder")}</label>
                            <input
                                id="items-search"
                                className="ar-field"
                                type="search"
                                autoComplete="off"
                                placeholder={t("items.searchPlaceholder")}
                                value={searchQuery}
                                onChange={(e) => {
                                    setSearchQuery(e.target.value);
                                    resetDisplayCount();
                                }}
                            />
                            {!isDocked && (
                            <Button
                                variant="tonal"
                                size="m"
                                icon={mdFilterList}
                                onClick={openFilterDrawer}
                                aria-controls={FILTER_DRAWER_ID}
                                aria-expanded={isFilterOpen}
                            >
                                {t("common.filter.title")}
                                {activeFilterCount > 0 ? ` ${activeFilterCount}` : ""}
                            </Button>
                            )}
                        </div>
                    </div>

                    <div className="ar-db">
                        <div className="min-w-0">
                            {filteredItems.length === 0 ? (
                                <EmptyState
                                    icon={mdFilterAltOff}
                                    title={t("items.empty.title")}
                                    description={t("items.empty.description")}
                                    action={
                                        <Button variant="filled" size="s" onClick={resetFiltersFromPage}>
                                            {t("common.filter.reset")}
                                        </Button>
                                    }
                                />
                            ) : (
                                /* Stash grid: 96 × scale tiles, 8 apart, no captions (the game's stash). The
                                   tile is the glow host; arrow keys move in two dimensions. */
                                <ul ref={gridRef} data-shortcut-grid="true" className="ar-tile-grid">
                                    {visibleItems.map((entry) => {
                                        const inspected = cardEntry?.id === entry.id;
                                        return (
                                            <li key={entry.id}>
                                                <button
                                                    type="button"
                                                    data-shortcut-item="true"
                                                    data-ar-sound={TILE_SOUND}
                                                    data-ar-hover-sound={TILE_HOVER_SOUND}
                                                    aria-current={inspected ? "true" : undefined}
                                                    aria-label={entry.category === "weapon" && entry.level ? `${entry.names[locale]} ${ROMAN[entry.level] ?? entry.level}` : entry.names[locale]}
                                                    {...itemTooltipProps(entry.id)}
                                                    onClick={() => setInspectedEntry(entry)}
                                                    className="ar-tile-grid__btn"
                                                >
                                                    <ItemTile entry={entry} fluid glow selected={inspected} />
                                                </button>
                                            </li>
                                        );
                                    })}
                                </ul>
                            )}

                            {visibleItems.length < filteredItems.length && (
                                <LoadMore
                                    label={t("items.loadMore")}
                                    shown={visibleItems.length}
                                    total={filteredItems.length}
                                    onLoadMore={handleLoadMore}
                                    allLoadedLabel={t("items.allLoaded")}
                                />
                            )}
                        </div>

                        {/* Detail card: the game's item info pane, wide screens only; below 980px a
                            tap opens the same card in the detail dialog. */}
                        <aside className="ar-db-detail max-[980px]:hidden" aria-live="polite">
                            {cardEntry && (
                                <div className="flex flex-col gap-3">
                                    <ItemTooltipCard entry={cardEntry} className="ar-tooltip--static" />
                                    <Button
                                        href={`/items/${cardEntry.id}`}
                                        variant="tonal"
                                        size="s"
                                        trailingIcon={mdOpenInNew}
                                        className="self-start"
                                    >
                                        {t("items.detailModal.openPage")}
                                    </Button>
                                </div>
                            )}
                        </aside>
                    </div>
                </div>
            </PageContainer>

            {/* Item tooltip on hover (fine pointers) and keyboard focus; touch never (TT-1). */}
            <ItemTooltipLayer items={items} disabled={(isNarrow && Boolean(inspectedEntry)) || isImageModalOpen} />

            {/* Universal Detail Modal: the item tooltip card, embedded (same sections,
                same order), under the tile and the id / sample tags. */}
            <Modal
                isOpen={isNarrow && Boolean(inspectedEntry)}
                onClose={() => setInspectedEntry(null)}
                title={inspectedEntry ? inspectedEntry.names[locale] : ""}
                subtitle={t("items.detailModal.subtitle")}
                size="lg"
                actions={
                    inspectedEntry && (
                        <>
                            {inspectedEntry.iconUrl && (
                                <Button
                                    variant="elevated"
                                    size="m"
                                    icon={mdImage}
                                    onClick={() => setIsImageModalOpen(true)}
                                >
                                    {t("items.detailModal.inspectIcon")}
                                </Button>
                            )}
                            <Button
                                href={`/items/${inspectedEntry.id}`}
                                variant="filled"
                                size="m"
                                icon={mdOpenInNew}
                                onClick={(event) => goToPage(event, `/items/${inspectedEntry.id}`)}
                            >
                                {t("items.detailModal.openPage")}
                            </Button>
                        </>
                    )
                }
            >
                {inspectedEntry && (
                    <div className="space-y-4">
                        <div className="flex items-start gap-4">
                            <ItemTile entry={inspectedEntry} />
                            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                                <span className="inline-flex h-[var(--ar-h-tag)] items-center rounded-ar-xs border border-ar-line px-1.5 font-mono text-xs font-bold tabular-nums text-ar-fg-muted">
                                    #{inspectedEntry.id} · {inspectedEntry.code}
                                </span>
                            </div>
                        </div>

                        <ItemTooltipCard entry={inspectedEntry} embedded />
                    </div>
                )}
            </Modal>

            {/* Stacked Universal ImagePreviewModal */}
            <ImagePreviewModal
                isOpen={isImageModalOpen}
                onClose={() => setIsImageModalOpen(false)}
                title={inspectedEntry ? inspectedEntry.names[locale] : ""}
                imageUrl={inspectedEntry?.iconUrl ?? "/icon.svg"}
                alt={inspectedEntry ? inspectedEntry.names[locale] : ""}
                fileName={inspectedEntry ? `arcr-item-${inspectedEntry.id}.webp` : "arcr-item.webp"}
            />
        </MainLayout>
    );
}

/**
 * Suspense fallback (FB-03 / MOT-10): the app shell with a content-area
 * spinner, not the full-screen splash. It must not read search params.
 */
function ItemsCatalogFallback() {
    return (
        <MainLayout>
            <PageContainer>
                <LoadingState />
            </PageContainer>
        </MainLayout>
    );
}


/* Stash sorting, as the game's FSortableInventorySlotViewModel::opCmp (0.2.137.147 bytecode).
   Each mode falls through to the next key on a tie:
     value    → total value, high first → rarity chain
     category → stash category order (STASH_CATEGORY_ORDER in lib/data/catalog) → rarity chain
     rarity   → quality level, high first → name chain
     name     → display name, A→Z (FText::CompareTo, culture collation) → stack size, large first
   The catalog has no owned stacks, so value is the unit sell price and the stack-size key is a tie;
   the data order breaks the rest. Unsorted keeps the data order. */
type StashSort = "category" | "rarity" | "name" | "value";
const STASH_SORTS = ["category", "rarity", "name", "value", "unsorted", "weight"] as const;
const DEFAULT_SORT = "category";

/** URL value → sort id; old links (id, tier) map to their nearest game mode. */
function normalizeSort(raw: string | null): string {
    if (raw === "id") return "unsorted";
    if (raw === "tier") return "rarity";
    return raw && (STASH_SORTS as readonly string[]).includes(raw) ? raw : DEFAULT_SORT;
}

function compareStash(
    a: CatalogEntry,
    b: CatalogEntry,
    mode: StashSort,
    locale: string,
    collator: Intl.Collator,
): number {
    if (mode === "value" && a.salvageValue !== b.salvageValue) return b.salvageValue - a.salvageValue;
    if (mode === "category") {
        const ra = a.stashCategoryRank ?? Number.MAX_SAFE_INTEGER;
        const rb = b.stashCategoryRank ?? Number.MAX_SAFE_INTEGER;
        if (ra !== rb) return ra - rb;
    }
    if (mode !== "name" && a.tier !== b.tier) return b.tier - a.tier;
    const byName = collator.compare(a.names[locale as keyof typeof a.names] ?? "", b.names[locale as keyof typeof b.names] ?? "");
    if (byName !== 0) return byName;
    return b.stackSize - a.stackSize;
}

export default function ItemsClient({ items }: { items: readonly CatalogEntry[] }) {
    return (
        <Suspense fallback={<ItemsCatalogFallback />}>
            <ItemsCatalogContent items={items} />
        </Suspense>
    );
}
