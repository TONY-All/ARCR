"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Dialog } from "@/components/md3/Dialog";
import { Button, Chip, EmptyState, Icon, TextField, cn } from "@/components/md3";
import { mdCheck, mdFilterAltOff, mdSearch } from "@/components/md3/icons";
import { useI18n } from "@/contexts/I18nContext";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { announce } from "@/lib/announce";
import { matchesSearchQuery, parseSearchQuery, type SearchFieldConfig } from "@/lib/searchQuery";

export interface SelectorFilterOption {
    value: string;
    label: string;
}

export interface SelectorModalProps<T extends { id: number }> {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    subtitle?: string;
    items: readonly T[];
    selectedId?: number | null;
    onSelect: (item: T) => void;
    onClearSelection?: () => void;
    /** Label of the clear action, named after its consequence (e.g. "Unequip"). Default common.action.clear. */
    clearLabel?: string;
    getSearchTexts: (item: T) => (string | undefined | null)[];
    getSearchFields?: (item: T) => Record<string, number | number[] | Date | string | undefined>;
    searchFieldsConfig?: SearchFieldConfig[];
    searchPlaceholder?: string;
    filterOptions?: readonly SelectorFilterOption[];
    matchesFilterOption?: (item: T, filterValue: string) => boolean;
    renderItem: (item: T, isSelected: boolean) => React.ReactNode;
    size?: "md" | "lg" | "xl";
}

/* The sticky search bar spans the dialog's full width: bleed through the body's
   side padding (Dialog's PAD_X) and pad back in. */
const STICKY_BLEED = "-mx-5 px-5 sm:-mx-[calc(40px*var(--ar-scale))] sm:px-[calc(40px*var(--ar-scale))]";

/** Debounce channel for the result count, shared by every picker. */
const RESULTS_ANNOUNCE_KEY = "selector-results";

/**
 * Universal searchable & filterable item picker modal for builders, comparators, and planners.
 * A two-part Dialog with a dark top (DESIGN.md 8.8): pinned search and filters
 * over a scrolling list of rows, and a button bar with the result count and
 * the clear action. Shares the global Dialog / useOverlay stack (Escape, focus
 * trap, and History Back).
 *
 * On fine pointers the search field takes focus when the picker opens (on
 * touch screens it does not, so no keyboard pops up and the view does not
 * jump). Result-count changes are announced once the typing settles.
 */
export default function SelectorModal<T extends { id: number }>({
    isOpen,
    onClose,
    title,
    subtitle,
    items,
    selectedId,
    onSelect,
    onClearSelection,
    clearLabel,
    getSearchTexts,
    getSearchFields,
    searchFieldsConfig,
    searchPlaceholder,
    filterOptions,
    matchesFilterOption,
    renderItem,
    size = "lg",
}: SelectorModalProps<T>) {
    const { t } = useI18n();
    const [queryText, setQueryText] = useState("");
    const [activeFilter, setActiveFilter] = useState<string>("all");

    const parsedQuery = useMemo(
        () => parseSearchQuery(queryText, { fields: searchFieldsConfig }),
        [queryText, searchFieldsConfig],
    );

    const filteredItems = useMemo(() => {
        return items.filter((item) => {
            if (activeFilter !== "all" && matchesFilterOption && !matchesFilterOption(item, activeFilter)) {
                return false;
            }
            if (!parsedQuery.isEmpty) {
                return matchesSearchQuery(parsedQuery, {
                    id: item.id,
                    texts: getSearchTexts(item),
                    fields: getSearchFields?.(item),
                });
            }
            return true;
        });
    }, [items, activeFilter, matchesFilterOption, parsedQuery, getSearchTexts, getSearchFields]);

    const hasActiveFilters = queryText.trim().length > 0 || activeFilter !== "all";

    const searchRef = useRef<HTMLInputElement>(null);
    const finePointer = useMediaQuery("(pointer: fine)", false);

    // Announce the count when the filters change it, not when the picker opens.
    const shownCount = filteredItems.length;
    const totalCount = items.length;
    const lastCountRef = useRef<string | null>(null);
    useEffect(() => {
        const key = `${shownCount}/${totalCount}`;
        if (!isOpen) {
            lastCountRef.current = null;
            return;
        }
        if (lastCountRef.current !== null && lastCountRef.current !== key) {
            announce(t("feedback.resultsCount", { shown: shownCount, total: totalCount }), "polite", {
                key: RESULTS_ANNOUNCE_KEY,
                debounceMs: 500,
            });
        }
        lastCountRef.current = key;
    }, [isOpen, shownCount, totalCount, t]);

    const resetFilters = () => {
        setQueryText("");
        setActiveFilter("all");
    };

    const clearAction = selectedId != null && onClearSelection ? (
        <Button
            variant="elevated"
            size="s"
            onClick={() => {
                onClearSelection();
                onClose();
            }}
        >
            {clearLabel ?? t("common.action.clear")}
        </Button>
    ) : null;

    return (
        <Dialog
            isOpen={isOpen}
            onClose={onClose}
            title={title}
            supportingText={subtitle}
            size={size}
            tone="panel"
            // A picker's button bar holds the count and the clear action, not a way
            // out, so it keeps the header × (and its keyboard-only Esc hint).
            showClose
            initialFocus={finePointer ? searchRef : undefined}
            fullscreenOnMobile={size === "lg" || size === "xl"}
            bodyClassName="pt-0"
            actions={
                <>
                    {/* Spoken through announce() (debounced), not a live region of its own. */}
                    <span className="mr-auto min-w-0 type-ar-caption text-ar-fg-muted tabular-nums">
                        {t("common.filter.showingCount", {
                            filtered: filteredItems.length,
                            total: items.length,
                        })}
                    </span>
                    {clearAction}
                </>
            }
        >
            {/* Search and filters stay pinned to the top of the scrolling list. */}
            <div className={cn("sticky top-0 z-10 space-y-3 border-b border-ar-line-faint bg-ar-layer-1 pb-4 pt-4", STICKY_BLEED)}>
                <TextField
                    ref={searchRef}
                    variant="outlined"
                    type="search"
                    icon={mdSearch}
                    value={queryText}
                    onValueChange={setQueryText}
                    clearable
                    placeholder={searchPlaceholder ?? `${t("common.filter.search")}…`}
                />

                {/* Filter tags in a picker are 28 tall, as in the filter panel (DESIGN.md 8.3). */}
                {filterOptions && filterOptions.length > 0 && (
                    <div className="flex flex-wrap gap-2 [&_button]:h-7 [&_button]:px-2.5">
                        <Chip
                            variant="filter"
                            selected={activeFilter === "all"}
                            onClick={() => setActiveFilter("all")}
                        >
                            {t("items.categories.all")}
                        </Chip>
                        {filterOptions.map((opt) => (
                            <Chip
                                key={opt.value}
                                variant="filter"
                                selected={activeFilter === opt.value}
                                onClick={() => setActiveFilter(opt.value)}
                            >
                                {opt.label}
                            </Chip>
                        ))}
                    </div>
                )}
            </div>

            <div className="pt-4">
                {filteredItems.length === 0 ? (
                    <EmptyState
                        icon={mdFilterAltOff}
                        title={t("items.empty.title")}
                        description={t("items.empty.description")}
                        action={
                            hasActiveFilters ? (
                                <Button variant="tonal" size="s" onClick={resetFilters}>
                                    {t("common.filter.reset")}
                                </Button>
                            ) : undefined
                        }
                    />
                ) : (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {filteredItems.map((item) => {
                            const isSelected = selectedId === item.id;
                            return (
                                <button
                                    key={item.id}
                                    type="button"
                                    aria-current={isSelected ? "true" : undefined}
                                    onClick={() => {
                                        onSelect(item);
                                        onClose();
                                    }}
                                    className={cn(
                                        // List row (DESIGN.md 8.10): rows change fill on hover instead of glowing;
                                        // the focus ring sits inside so the scrolling list never clips it.
                                        "relative flex min-h-[var(--ar-h-row)] w-full cursor-pointer items-center justify-between gap-3 rounded-ar-md border px-4 py-3 text-left text-ar-fg",
                                        "transition-colors duration-ar-micro ease-ar-standard",
                                        "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ar-fg",
                                        isSelected
                                            ? "border-ar-line bg-ar-layer-3"
                                            : "border-ar-line-faint bg-transparent hover:bg-ar-layer-2",
                                    )}
                                >
                                    {isSelected && (
                                        <span aria-hidden="true" className="absolute inset-y-2 left-0 w-0.5 rounded-ar-pill bg-ar-complementary" />
                                    )}
                                    <div className="min-w-0 flex-1">{renderItem(item, isSelected)}</div>
                                    {isSelected && (
                                        <span className="flex size-6 shrink-0 items-center justify-center text-ar-fg">
                                            <Icon path={mdCheck} size={20} />
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>
        </Dialog>
    );
}
