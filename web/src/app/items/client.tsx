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
    Banner,
    Button,
    EmptyState,
    Icon,
    LoadMore,
    LoadingState,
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
import { announce } from "@/lib/announce";
import { INSPECT_ITEM_EVENT, listenUiEvent } from "@/lib/uiEvents";
import { localizePath } from "@/lib/localized-path";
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
import { ItemTooltipCard, ItemTooltipLayer, itemTooltipProps } from "./ItemTooltip";
import { CATEGORY_ICONS, ItemTile, RarityChip, TAG_TEXT, formatNumber, formatValue, formatWeight } from "./item-visuals";

const ALL_CATEGORIES: CatalogCategory[] = ["weapon", "shield", "gadget", "material", "consumable"];
const ALL_TIERS: RarityTier[] = [1, 2, 3, 4, 5];
const ITEM_SEARCH_FIELDS = [FIELD_ID, FIELD_TIER, FIELD_WEIGHT, FIELD_VALUE];
const ITEMS_GROUP_LABEL_KEY: string | undefined = NAV_GROUP_LABEL_KEYS[findNavInfo("/items")?.group.href ?? ""];
/** id of the filter panel (FilterDrawer), for the header button's aria-controls. */
const FILTER_DRAWER_ID = "filter-drawer";
/** Pressed sound of an item tile (README 14): the small button press. */
const TILE_SOUND = "UI.Sound.Button.Small";
/** Hover sound of the glow host (fine pointers only, played by lib/uiSound). */
const TILE_HOVER_SOUND = "UI.Sound.Button.Highlight";
/** View switch (MOT-11): the new container fades in over 0.25s, no movement; ar-fade-in is off under reduced motion. */
const SWAP_FADE_STYLE: React.CSSProperties = { animationDuration: "250ms" };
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

function ItemsCatalogContent() {
    const { locale, routeLocale, t } = useI18n();
    const { isShowSpoiler, compactDensity } = useTheme();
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
    const [sortBy, setSortBy] = useState<string>(() => searchParams.get("sort") ?? "id");
    const [sortOrder, setSortOrder] = useState<"asc" | "desc">(
        () => (searchParams.get("order") === "desc" ? "desc" : "asc"),
    );
    const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
    /** Set once the user switches views: the new container fades in (first paint does not). */
    const [viewSwapped, setViewSwapped] = useState(false);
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
        if (sortBy !== "id") params.set("sort", sortBy);
        if (sortOrder !== "asc") params.set("order", sortOrder);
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
                const entry = SAMPLE_CATALOG_ITEMS.find((i) => i.id === id);
                if (!entry) return;
                event.preventDefault();
                setIsImageModalOpen(false);
                setInspectedEntry(entry);
            }),
        [],
    );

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
            t("feedback.resultsCount", { shown: filteredItems.length, total: SAMPLE_CATALOG_ITEMS.length }),
            "polite",
            { key: RESULTS_ANNOUNCE_KEY, debounceMs: 500 },
        );
    }, [filteredItems, t]);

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
        || sortBy !== "id"
        || sortOrder !== "asc";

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
        setSortBy("id");
        setSortOrder("asc");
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
    const goToLoadout = useCallback((event: React.MouseEvent<HTMLElement>) => {
        // Modified clicks keep the link's own behaviour (new tab / window).
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        const href = localizePath("/loadout", routeLocale);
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
    const filterSubtitle = `${formatNumber(filteredItems.length)} / ${formatNumber(SAMPLE_CATALOG_ITEMS.length)}`;
    useQuickFilter(t("common.filter.title"), filterPanelNode, [filterPanelNode], {
        activeCount: activeFilterCount,
        subtitle: filterSubtitle,
    });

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
                                        aria-controls={FILTER_DRAWER_ID}
                                        aria-expanded={isFilterOpen}
                                    >
                                        {t("common.filter.title")}
                                    </Button>
                                )}
                                {/* Sized (w-auto), so both segments take the widest label instead of
                                    halving the summed widths and cutting off the selected one. */}
                                <SegmentedButton
                                    density={-2}
                                    className="w-auto"
                                    aria-label={t("items.viewMode.label")}
                                    value={viewMode}
                                    onValueChange={(val) => {
                                        if (val === viewMode) return;
                                        setViewMode(val);
                                        setViewSwapped(true);
                                    }}
                                    options={[
                                        { value: "grid", label: t("items.viewMode.grid"), icon: mdGridView },
                                        { value: "list", label: t("items.viewMode.list"), icon: mdViewList },
                                    ]}
                                />
                            </div>
                        }
                    />

                    <Banner
                        tone="info"
                        icon={mdInfo}
                        title={t("common.placeholder.reservedTitle")}
                        className="ar-enter [--i:4]"
                    >
                        {t("common.placeholder.reservedDescription")}
                    </Banner>

                    {/* Result count bar. The count takes focus after a reset button removes itself. */}
                    <div className="ar-enter flex min-h-[var(--ar-h-compact)] flex-wrap items-center justify-between gap-2 border-b border-ar-line-faint pb-2 [--i:4]">
                        <p
                            ref={resultCountRef}
                            tabIndex={-1}
                            className="type-ar-h6 tabular-nums text-ar-fg-muted outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ar-fg"
                        >
                            {t("common.filter.showingCount", {
                                filtered: filteredItems.length,
                                total: SAMPLE_CATALOG_ITEMS.length,
                            })}
                        </p>
                        {hasActiveFilters && (
                            <Button variant="text" size="xs" onClick={resetFiltersFromPage}>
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
                                <Button variant="filled" size="s" onClick={resetFiltersFromPage}>
                                    {t("common.filter.reset")}
                                </Button>
                            }
                        />
                    ) : viewMode === "grid" ? (
                        /* Inventory grid: square item tiles with a caption under each. The
                           tile is the glow host, so only the tile lights up (TILE-1); arrow
                           keys move in two dimensions (data-shortcut-grid). Gaps stay ≥ 16px
                           so neighbouring hover glows (4px out) never touch. */
                        <ul
                            ref={gridRef}
                            data-shortcut-grid="true"
                            className={cn(
                                "grid gap-x-4 gap-y-6",
                                compactDensity
                                    ? "grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))]"
                                    : "grid-cols-[repeat(auto-fill,minmax(9rem,1fr))]",
                                viewSwapped && "ar-fade-in",
                            )}
                            style={viewSwapped ? SWAP_FADE_STYLE : undefined}
                        >
                            {visibleItems.map((entry) => {
                                const inspected = inspectedEntry?.id === entry.id;
                                return (
                                    <li key={entry.id} className="min-w-0">
                                        <button
                                            type="button"
                                            data-shortcut-item="true"
                                            data-ar-sound={TILE_SOUND}
                                            data-ar-hover-sound={TILE_HOVER_SOUND}
                                            aria-current={inspected ? "true" : undefined}
                                            {...itemTooltipProps(entry.id)}
                                            onClick={() => setInspectedEntry(entry)}
                                            className="flex w-full min-w-0 flex-col gap-2 rounded-ar-md text-left text-ar-fg"
                                        >
                                            <ItemTile entry={entry} fluid glow selected={inspected} />
                                            <span className="flex min-w-0 flex-col gap-1 px-0.5 pb-0.5">
                                                <span className="line-clamp-2 min-h-[2.8em] type-ar-details font-bold text-ar-fg">
                                                    {entry.names[locale]}
                                                </span>
                                                {/* A two-word category wraps to a second line rather than being cut off. */}
                                                <span className="flex items-start justify-between gap-2 type-ar-caption text-ar-fg-muted">
                                                    <span className="inline-flex min-w-0 items-start gap-1">
                                                        <Icon path={CATEGORY_ICONS[entry.category]} size={14} className="mt-[calc((1lh-14px)/2)]" />
                                                        <span className="line-clamp-2 min-w-0 break-words">{categoryLabel(entry.category)}</span>
                                                    </span>
                                                    <span className="shrink-0 font-mono font-bold tabular-nums text-ar-fg-subtle">
                                                        {formatValue(entry.salvageValue)}
                                                    </span>
                                                </span>
                                            </span>
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    ) : (
                        /* List rows (DESIGN.md 8.10): 1px faint separators, no glow. Hover,
                           keyboard focus and the j / k cursor all tint the row the same
                           way (KB-9). Numbers sit in right-aligned Mono columns. */
                        <div
                            className={cn(
                                "rounded-ar-lg border border-ar-line-faint bg-ar-layer-1 p-1",
                                viewSwapped && "ar-fade-in",
                            )}
                            style={viewSwapped ? SWAP_FADE_STYLE : undefined}
                        >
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
                                {visibleItems.map((entry) => {
                                    const inspected = inspectedEntry?.id === entry.id;
                                    return (
                                        <li key={entry.id}>
                                            <button
                                                type="button"
                                                data-shortcut-item="true"
                                                data-ar-sound={TILE_SOUND}
                                                aria-current={inspected ? "true" : undefined}
                                                {...itemTooltipProps(entry.id)}
                                                onClick={() => setInspectedEntry(entry)}
                                                className="grid min-h-[var(--ar-h-row)] w-full grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-x-3 rounded-ar-md px-3 py-2 text-left text-ar-fg transition-colors duration-ar-micro ease-ar-standard hover:bg-ar-layer-2 focus-visible:bg-ar-layer-2 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ar-fg data-[shortcut-focused=true]:bg-ar-layer-2 sm:grid-cols-[2.5rem_minmax(0,1fr)_8.5rem_7.5rem_5rem_6.5rem]"
                                            >
                                                <ItemTile entry={entry} bar={false} selected={inspected} className="size-10" />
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
                                                    <span className="line-clamp-2 min-w-0 break-words">{categoryLabel(entry.category)}</span>
                                                </span>
                                                <span className="hidden text-right font-mono text-sm font-bold tabular-nums text-ar-fg-subtle sm:block">
                                                    {formatWeight(entry.weightKg)}
                                                </span>
                                                <span className="text-right font-mono text-sm font-bold tabular-nums text-ar-fg">
                                                    {formatValue(entry.salvageValue)}
                                                </span>
                                            </button>
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>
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
            </PageContainer>

            {/* Item tooltip on hover (fine pointers) and keyboard focus; touch never (TT-1). */}
            <ItemTooltipLayer items={SAMPLE_CATALOG_ITEMS} disabled={Boolean(inspectedEntry) || isImageModalOpen} />

            {/* Universal Detail Modal: the item tooltip card, embedded (same sections,
                same order), under the tile and the id / sample tags. */}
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
                                onClick={goToLoadout}
                            >
                                {t("items.detail.goToLoadout")}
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
                                <span className={`inline-flex h-[var(--ar-h-tag)] items-center rounded-ar-xs bg-ar-accent-tint px-1.5 text-ar-accent-text ${TAG_TEXT}`}>
                                    {t("common.placeholder.sampleBadge")}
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
                title="ARCR.cc Brand Icon"
                imageUrl="/icon.svg"
                alt="ARCR.cc Icon"
                fileName="arcr-icon.png"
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

export default function ItemsClient() {
    return (
        <Suspense fallback={<ItemsCatalogFallback />}>
            <ItemsCatalogContent />
        </Suspense>
    );
}
