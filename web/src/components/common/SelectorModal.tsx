"use client";

import React, { useMemo, useState } from "react";
import Modal from "@/components/common/Modal";
import { Button, Chip, EmptyState, Icon, TextField, cn } from "@/components/md3";
import { mdCheck, mdFilterAltOff, mdSearch } from "@/components/md3/icons";
import { useI18n } from "@/contexts/I18nContext";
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
    getSearchTexts: (item: T) => (string | undefined | null)[];
    getSearchFields?: (item: T) => Record<string, number | number[] | Date | string | undefined>;
    searchFieldsConfig?: SearchFieldConfig[];
    searchPlaceholder?: string;
    filterOptions?: readonly SelectorFilterOption[];
    matchesFilterOption?: (item: T, filterValue: string) => boolean;
    renderItem: (item: T, isSelected: boolean) => React.ReactNode;
    size?: "md" | "lg" | "xl";
}

/**
 * Universal searchable & filterable item picker modal for builders, comparators, and planners.
 * Shares the global MD3 Dialog / useOverlay stack (Escape, focus trap, and History Back).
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

    const resetFilters = () => {
        setQueryText("");
        setActiveFilter("all");
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={title}
            subtitle={subtitle}
            size={size}
            headerActions={
                selectedId != null && onClearSelection ? (
                    <Button
                        variant="text"
                        size="xs"
                        onClick={() => {
                            onClearSelection();
                            onClose();
                        }}
                    >
                        {t("common.action.clear")}
                    </Button>
                ) : undefined
            }
        >
            <div className="space-y-4">
                <div className="space-y-3">
                    <TextField
                        variant="outlined"
                        type="search"
                        icon={mdSearch}
                        value={queryText}
                        onValueChange={setQueryText}
                        clearable
                        placeholder={searchPlaceholder ?? `${t("common.filter.search")}…`}
                    />

                    {filterOptions && filterOptions.length > 0 && (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap gap-1.5">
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
                            <span className="type-label-s text-on-surface-variant tabular-nums">
                                {t("common.filter.showingCount", {
                                    filtered: filteredItems.length,
                                    total: items.length,
                                })}
                            </span>
                        </div>
                    )}
                </div>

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
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        {filteredItems.map((item) => {
                            const isSelected = selectedId === item.id;
                            return (
                                <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => {
                                        onSelect(item);
                                        onClose();
                                    }}
                                    className={cn(
                                        "state-layer focus-ring relative flex w-full cursor-pointer items-center justify-between gap-3 rounded-md3-lg p-3.5 text-left transition-colors",
                                        isSelected
                                            ? "bg-secondary-container text-on-secondary-container ring-2 ring-primary"
                                            : "bg-surface-container-low text-on-surface hover:bg-surface-container",
                                    )}
                                >
                                    <div className="min-w-0 flex-1">{renderItem(item, isSelected)}</div>
                                    {isSelected && (
                                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-on-primary">
                                            <Icon path={mdCheck} size={16} />
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>
        </Modal>
    );
}
