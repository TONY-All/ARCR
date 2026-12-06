"use client";
import React, { useEffect, useState, useRef, useCallback } from "react";
import { usePathname } from "next/navigation";
import { useI18n } from "@/contexts/I18nContext";
import { announce } from "@/lib/announce";
import { getInputModality } from "@/lib/inputModality";
import { isKeyboardEventComposing } from "@/lib/shortcuts";
import { dispatchUiEvent, LIST_RETURN_FOCUS_EVENT } from "@/lib/uiEvents";
import { Icon } from "@/components/md3/Icon";
import { cn, withOverrides } from "@/components/md3/cn";
import { mdFilterList, mdKeyboardArrowDown, mdRestartAlt, mdSearch, mdArrowDownward, mdCheck, mdClose } from "@/components/md3/icons";

// ============================================================================
// Types
// ============================================================================

export interface SortOption {
    id: string;
    label: string;
}

export interface BaseFiltersProps {
    /** Visual style variant: "card" (standalone panel with own header/card) or "plain" (flat content for drawer/modal, default: "plain") */
    variant?: "card" | "plain";
    /** Title shown in the header (default: t("common.filter.title")) */
    title?: string;
    /** Count display format: "filtered / total" or just "total" */
    filteredCount: number;
    totalCount: number;
    /** Unit name for count display (e.g., cards, songs, items) */
    countUnit?: string;

    /** Compact inline layout: one reset action and visually hidden search label. */
    compact?: boolean;

    // Search
    /** Search query value */
    searchQuery?: string;
    /** Search change handler */
    onSearchChange?: (query: string) => void;
    /** Placeholder text for search input */
    searchPlaceholder?: string;
    /** Whether to show search box (default: true if onSearchChange provided) */
    showSearch?: boolean;
    /** Optional advanced-search syntax help panel (shown via the "?" button next to the input) */
    searchHelp?: React.ReactNode;

    // Sort
    /** Available sort options */
    sortOptions?: SortOption[];
    /** Current sort field */
    sortBy?: string;
    /** Current sort order */
    sortOrder?: "asc" | "desc";
    /** Sort change handler */
    onSortChange?: (sortBy: string, sortOrder: "asc" | "desc") => void;

    // Reset
    /** Whether to show reset button */
    hasActiveFilters?: boolean;
    /** Reset handler */
    onReset?: () => void;

    // Children (custom filter sections)
    children?: React.ReactNode;
}

// ============================================================================
// Shared filter styles
// ============================================================================

interface FilterSearchInputProps {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
}

function FilterSearchInput({ value, onChange, placeholder }: FilterSearchInputProps) {
    const [localValue, setLocalValue] = useState(value);
    const [prevValue, setPrevValue] = useState(value);
    const isComposingRef = useRef(false);

    if (value !== prevValue) {
        setPrevValue(value);
        setLocalValue(value);
    }

    const handleCompositionStart = useCallback(() => {
        isComposingRef.current = true;
    }, []);

    const handleCompositionEnd = useCallback((e: React.CompositionEvent<HTMLInputElement>) => {
        isComposingRef.current = false;
        const nextValue = e.currentTarget.value;
        setLocalValue(nextValue);
        onChange(nextValue);
    }, [onChange]);

    const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        const nextValue = e.target.value;
        setLocalValue(nextValue);
        if (!isComposingRef.current) {
            onChange(nextValue);
        }
    }, [onChange]);

    const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
        if (
            isComposingRef.current ||
            isKeyboardEventComposing(e.nativeEvent) ||
            e.nativeEvent.isComposing ||
            e.key === "Process" ||
            (e as unknown as { keyCode?: number }).keyCode === 229
        ) {
            e.stopPropagation();
            return;
        }
        if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
        // Inside a modal layer (the floating filter drawer) the list is behind the
        // scrim: Esc on an empty field keeps bubbling to useOverlay and closes the
        // layer, and ↓ stays a caret key.
        const inModal = Boolean(e.currentTarget.closest('[aria-modal="true"]'));
        if (e.key === "Escape") {
            if (localValue) {
                // First Esc: clear the query.
                e.preventDefault();
                e.stopPropagation();
                setLocalValue("");
                onChange("");
            } else if (!inModal) {
                // Second Esc (docked / inline): back to the result list (README 12).
                e.preventDefault();
                e.currentTarget.blur();
                dispatchUiEvent(LIST_RETURN_FOCUS_EVENT, { target: "current" });
            }
        } else if (e.key === "ArrowDown" && !inModal) {
            e.preventDefault();
            dispatchUiEvent(LIST_RETURN_FOCUS_EVENT, { target: "first" });
        }
    }, [localValue, onChange]);

    return (
        <input
            data-shortcut-search="true"
            type="text"
            placeholder={placeholder}
            value={localValue}
            onChange={handleChange}
            onCompositionStart={handleCompositionStart}
            onCompositionEnd={handleCompositionEnd}
            onKeyDown={handleKeyDown}
            // Search capsule (DESIGN.md 8.4): field fill, 1px line; focus thickens it to a 2px fg
            // line (border + inset shadow, so the text does not shift).
            className="h-[var(--ar-h-button)] w-full rounded-ar-pill border border-ar-line bg-ar-field pl-11 pr-11 type-ar-details text-ar-fg caret-ar-fg outline-none transition-[border-color,box-shadow] duration-ar-micro ease-ar-standard placeholder:text-ar-fg-muted focus:border-ar-fg focus:shadow-[inset_0_0_0_1px_var(--ar-c-fg)]"
        />
    );
}

/**
 * Filter chip state classes (DESIGN.md 8.3), shared by filter panels across pages.
 * 28px tall in filter panels so they are easy to hit, 2px corners, uppercase
 * caption text. Unselected: 1px line, muted text. Selected: the game's selected
 * fill (#CEC1B0) with blue-black text in both themes. Hover is the glow ring, so
 * the chip needs an `ar-glow-fx` child (FilterButton and the sort chips add one).
 */
const MD3_CHIP_BASE =
    "ar-glow focus-ring relative inline-flex min-h-7 cursor-pointer items-center justify-center gap-1.5 rounded-ar-xs border px-2.5 py-1 font-body text-[length:var(--ar-text-caption)] font-semibold leading-[var(--ar-lh-caption)] uppercase [--ar-glow-host-radius:var(--ar-radius-xs)] transition-[color,background-color,border-color,filter] duration-ar-micro ease-ar-standard active:brightness-[0.85]";
const MD3_CHIP_SELECTED = `${MD3_CHIP_BASE} border-transparent bg-ar-secondary-light text-ar-secondary`;
const MD3_CHIP_UNSELECTED = `${MD3_CHIP_BASE} border-ar-line bg-transparent text-ar-fg-muted`;

export function getFilterChipStateClasses(
    selected: boolean,
    selectedClassName?: string,
    unselectedClassName?: string
) {
    const selectedState = selectedClassName ?? MD3_CHIP_SELECTED;
    const unselectedState = unselectedClassName ?? MD3_CHIP_UNSELECTED;

    return selected ? selectedState : unselectedState;
}

export function getFilterIconStateClasses(
    selected: boolean,
    selectedClassName?: string,
    unselectedClassName?: string
) {
    // Selected icon chips add the 2px fg frame of a selected item tile (DESIGN.md 8.11).
    const selectedState = selectedClassName ?? cn(MD3_CHIP_SELECTED, "ring-2 ring-ar-fg");
    const unselectedState = unselectedClassName ?? MD3_CHIP_UNSELECTED;

    return selected ? selectedState : unselectedState;
}

/** Setting-row label color: full fg when on, one step down when off (hover is the glow). */
export function getFilterToggleStateClasses(selected: boolean) {
    return selected ? "text-ar-fg" : "text-ar-fg-subtle";
}

/** Counts: Mono digits, thousands always grouped with commas (DESIGN.md 3.2). */
function formatCount(value: number) {
    return value.toLocaleString("en-US");
}

/** "12/300 items" or "300 items", digits in Mono. */
function FilterCount({ filtered, total, unit }: { filtered: number; total: number; unit?: string }) {
    return (
        <span>
            <span className="type-ar-mono">
                {filtered === total ? formatCount(total) : `${formatCount(filtered)}/${formatCount(total)}`}
            </span>
            {unit ? ` ${unit}` : ""}
        </span>
    );
}

/** Group heading in the settings style: text, then a 1px rule filling the row (DESIGN.md 9.1). */
function FilterGroupLabel({ children, className }: { children: React.ReactNode; className?: string }) {
    return (
        <label className={cn("mb-3 flex items-center gap-3 type-ar-subheader text-ar-fg", className)}>
            <span className="shrink-0">{children}</span>
            <span aria-hidden="true" className="h-px min-w-4 flex-1 bg-ar-line-faint" />
        </label>
    );
}

export const FilterDrawerContext = React.createContext<boolean>(false);

/**
 * Debounce channel for spoken result counts. Pages that also announce their
 * count (while the drawer is closed) should use the same key, so one change is
 * read once.
 */
export const RESULTS_ANNOUNCE_KEY = "filter-results";

// ============================================================================
// Component
// ============================================================================

export default function BaseFilters({
    variant,
    compact = false,
    title,
    filteredCount,
    totalCount,
    countUnit = "",
    searchQuery = "",
    onSearchChange,
    searchPlaceholder,
    showSearch = true,
    searchHelp,
    sortOptions,
    sortBy,
    sortOrder,
    onSortChange,
    hasActiveFilters = false,
    onReset,
    children,
}: BaseFiltersProps) {
    const isInsideDrawer = React.useContext(FilterDrawerContext);
    const resolvedVariant = variant ?? (isInsideDrawer ? "plain" : "card");
    const { t } = useI18n();
    const resolvedTitle = title ?? t("common.filter.title");
    const resolvedSearchPlaceholder = searchPlaceholder ?? t("common.filter.search") + "...";
    const pathname = usePathname();
    const STORAGE_KEY = `filters_collapsed:${pathname}`;
    const [mobileCollapsed, setMobileCollapsed] = useState(true);
    const [showSearchHelp, setShowSearchHelp] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);

    // Result counts are spoken once the filters settle (README 13: filtering is
    // quiet, so no snackbar), never on mount (e.g. when the drawer opens).
    const lastCountRef = useRef<string | null>(null);
    useEffect(() => {
        const key = `${filteredCount}/${totalCount}`;
        if (lastCountRef.current !== null && lastCountRef.current !== key && totalCount > 0) {
            announce(t("feedback.resultsCount", { shown: filteredCount, total: totalCount }), "polite", {
                key: RESULTS_ANNOUNCE_KEY,
                debounceMs: 500,
            });
        }
        lastCountRef.current = key;
    }, [filteredCount, totalCount, t]);

    // The reset buttons only render while filters are active, so pressing one
    // removes it from under the focus: hand focus to the search field (or the
    // first control left in this panel) instead of letting it drop to <body>.
    const handleReset = useCallback(() => {
        onReset?.();
        // Not on touch screens: focusing the search field would pop the keyboard up.
        if (getInputModality() === "touch") return;
        requestAnimationFrame(() => {
            const root = rootRef.current;
            const active = document.activeElement;
            if (!root || (active && active !== document.body)) return;
            const target =
                root.querySelector<HTMLElement>("[data-shortcut-search]") ??
                root.querySelector<HTMLElement>('button:not(:disabled),input:not(:disabled),select,textarea,a[href],[tabindex]:not([tabindex="-1"])');
            target?.focus({ preventScroll: true });
        });
    }, [onReset]);

    useEffect(() => {
        if (resolvedVariant !== "card") return;
        const frameId = window.requestAnimationFrame(() => {
            try {
                const saved = localStorage.getItem(STORAGE_KEY);
                setMobileCollapsed(saved === null ? true : saved === "true");
            } catch {
                setMobileCollapsed(true);
            }
        });

        return () => window.cancelAnimationFrame(frameId);
    }, [STORAGE_KEY, resolvedVariant]);

    const toggleCollapsed = () => {
        setMobileCollapsed(prev => {
            const next = !prev;
            try { localStorage.setItem(STORAGE_KEY, String(next)); } catch {}
            return next;
        });
    };

    const handleSortClick = (optionId: string) => {
        if (!onSortChange) return;
        const newOrder = sortBy === optionId && sortOrder === "desc" ? "asc" : "desc";
        onSortChange(optionId, newOrder);
    };

    // Shared filter inner content (Search, Sort, Custom sections, Reset)
    const filterControls = (
        <div className={compact ? "space-y-3 workspace-compact-filters" : "space-y-6"}>
            {/* Filter item count summary if provided */}
            {totalCount > 0 && (
                <div className="flex min-h-[var(--ar-h-compact)] items-center justify-between type-ar-details text-ar-fg-muted">
                    <FilterCount filtered={filteredCount} total={totalCount} unit={countUnit} />
                    {hasActiveFilters && onReset && (
                        // Text button (DESIGN.md 8.1): muted, fg on hover, no glow.
                        <button
                            type="button"
                            onClick={handleReset}
                            className="focus-ring -mr-3 h-[var(--ar-h-compact)] cursor-pointer rounded-ar-pill px-3 type-ar-button text-ar-fg-muted transition-colors duration-ar-micro ease-ar-standard hover:text-ar-fg"
                        >
                            {t("common.filter.reset")}
                        </button>
                    )}
                </div>
            )}

            {/* Search */}
            {showSearch && onSearchChange && (
                <div>
                    {compact ? (
                        <label className="sr-only">{t("common.filter.search")}</label>
                    ) : (
                        <FilterGroupLabel>{t("common.filter.search")}</FilterGroupLabel>
                    )}
                    <div className="relative">
                        <Icon path={mdSearch} size={20} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ar-fg-muted" />
                        <FilterSearchInput
                            placeholder={resolvedSearchPlaceholder}
                            value={searchQuery ?? ""}
                            onChange={onSearchChange}
                        />
                        {searchHelp && (
                            <button
                                type="button"
                                onClick={() => setShowSearchHelp(v => !v)}
                                aria-label={t("search.syntax.title")}
                                aria-expanded={showSearchHelp}
                                className={cn(
                                    "ar-glow ar-glow-pill focus-ring absolute right-1.5 top-1/2 flex size-[var(--ar-h-compact)] -translate-y-1/2 cursor-pointer items-center justify-center rounded-ar-pill type-ar-button transition-colors duration-ar-micro ease-ar-standard",
                                    // Open: the selected fill, the same in both themes.
                                    showSearchHelp ? "bg-ar-secondary-light text-ar-secondary" : "text-ar-fg-muted hover:text-ar-fg",
                                )}
                            >
                                ?
                                <span className="ar-glow-fx" aria-hidden="true" />
                            </button>
                        )}
                    </div>
                    {showSearchHelp && searchHelp && (
                        <div data-search-help="true" className="mt-2">
                            {searchHelp}
                        </div>
                    )}
                </div>
            )}

            {/* Sort Options */}
            {sortOptions && sortOptions.length > 0 && onSortChange && (
                <div>
                    <FilterGroupLabel>{t("common.filter.sort")}</FilterGroupLabel>
                    <div className={`grid gap-2 ${sortOptions.length <= 2 ? "grid-cols-2" : sortOptions.length === 3 ? "grid-cols-3" : "grid-cols-2"}`}>
                        {sortOptions.map((opt) => {
                            const active = sortBy === opt.id;
                            return (
                                <button
                                    key={opt.id}
                                    type="button"
                                    aria-pressed={active}
                                    onClick={() => handleSortClick(opt.id)}
                                    className={withOverrides(getFilterChipStateClasses(active), "gap-0")}
                                >
                                    {/* The arrow grows in rather than popping, so the centred label glides aside. */}
                                    <span
                                        aria-hidden
                                        className={cn(
                                            "grid transition-[grid-template-columns,opacity] duration-ar-fast ease-ar-standard motion-reduce:transition-none",
                                            active ? "grid-cols-[1fr] opacity-100" : "grid-cols-[0fr] opacity-0",
                                        )}
                                    >
                                        <span className="overflow-hidden">
                                            <Icon
                                                path={mdArrowDownward}
                                                size={16}
                                                className={cn("mr-1 transition-transform duration-ar-standard ease-ar-standard motion-reduce:transition-none", sortOrder === "asc" && "rotate-180")}
                                            />
                                        </span>
                                    </span>
                                    <span className="truncate">{opt.label}</span>
                                    <span className="ar-glow-fx" aria-hidden="true" />
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* Custom Filter Sections */}
            {children}

            {/* Reset Button */}
            {!compact && hasActiveFilters && onReset && (
                // Outlined button (DESIGN.md 8.1): transparent, 1px line, fg text, glow on hover.
                <button
                    type="button"
                    onClick={handleReset}
                    data-ar-sound="UI.Sound.Button.Small.Dark"
                    data-ar-hover-sound="UI.Sound.Button.Highlight"
                    className="ar-glow ar-glow-pill focus-ring flex h-[var(--ar-h-button)] w-full cursor-pointer items-center justify-center gap-2 rounded-ar-pill border border-ar-line type-ar-button text-ar-fg transition-[filter] duration-100 ease-ar-standard active:brightness-[0.85]"
                >
                    <Icon path={mdRestartAlt} size={20} />
                    {t("common.filter.reset")}
                    <span className="ar-glow-fx" aria-hidden="true" />
                </button>
            )}
        </div>
    );

    // 1. Plain flat variant (Used seamlessly inside FilterDrawer without nested card container)
    if (resolvedVariant === "plain") {
        return (
            <div ref={rootRef} data-shortcut-filters="true" className="w-full">
                {filterControls}
            </div>
        );
    }

    // 2. Standalone Card variant (For in-page static layouts like Information page).
    // Outlined dark panel (DESIGN.md 8.2): layer-1 fill, 1px line, 12px corners. No
    // overflow-hidden, so the chips inside keep their hover glow.
    return (
        <div ref={rootRef} data-shortcut-filters="true" className="rounded-ar-lg border border-ar-line bg-ar-layer-1 text-ar-fg">
            {/* Header — clickable on mobile to toggle collapse */}
            <div
                className="flex cursor-pointer select-none items-center justify-between gap-2 px-5 py-4 lg:cursor-default"
                onClick={toggleCollapsed}
            >
                <h2 className="flex items-center gap-2 type-ar-h4 text-ar-fg">
                    <Icon path={mdFilterList} size={24} className="text-ar-fg-subtle" />
                    {resolvedTitle}
                    {hasActiveFilters && mobileCollapsed && (
                        // Amber dot: the one "something changed here" marker.
                        <span className="h-2 w-2 rounded-full bg-ar-complementary lg:hidden" />
                    )}
                </h2>
                <div className="flex items-center gap-2">
                    <span className="type-ar-caption text-ar-fg-muted">
                        <FilterCount filtered={filteredCount} total={totalCount} unit={countUnit} />
                    </span>
                    <Icon
                        path={mdKeyboardArrowDown}
                        size={24}
                        className={cn("text-ar-fg-muted transition-transform duration-ar-standard ease-ar-standard motion-reduce:transition-none lg:hidden", !mobileCollapsed && "rotate-180")}
                    />
                </div>
            </div>

            {/* Collapsible section */}
            <div data-filter-collapsible="true" className={`${mobileCollapsed ? "hidden" : "block"} lg:!block`}>
                <div className="px-5 pb-5">
                    {filterControls}
                </div>
            </div>

            {/* "Tap to expand" hint bar — mobile only, shown when collapsed. A list-row style
                button: the fill changes on hover, no glow. */}
            {mobileCollapsed && (
                <button
                    type="button"
                    data-filter-collapse-pad="true"
                    className="focus-ring flex h-[var(--ar-h-row)] w-full cursor-pointer select-none items-center justify-center gap-1 rounded-b-ar-lg border-t border-ar-line-faint type-ar-button text-ar-fg-muted transition-colors duration-ar-micro ease-ar-standard hover:bg-ar-layer-2 hover:text-ar-fg lg:hidden"
                    onClick={toggleCollapsed}
                >
                    <Icon path={mdKeyboardArrowDown} size={20} />
                    {t("common.filter.expand")}
                </button>
            )}
        </div>
    );
}

// ============================================================================
// Helper Components for custom filter sections
// ============================================================================

interface FilterSectionProps {
    label: string;
    children: React.ReactNode;
}

export function FilterSection({ label, children }: FilterSectionProps) {
    return (
        <div>
            <FilterGroupLabel>{label}</FilterGroupLabel>
            {children}
        </div>
    );
}

interface FilterButtonProps {
    selected: boolean;
    onClick: () => void;
    children: React.ReactNode;
    className?: string;
    style?: React.CSSProperties;
}

export function FilterButton({ selected, onClick, children, className = "", style }: FilterButtonProps) {
    return (
        <button
            type="button"
            aria-pressed={selected}
            onClick={onClick}
            className={cn(getFilterChipStateClasses(selected), className)}
            style={style}
        >
            {/* Leading check when selected (DESIGN.md 8.3). It grows in rather than
                popping, so the neighbours in a wrapped row slide aside. */}
            <span
                aria-hidden
                className={cn(
                    "-mr-1.5 grid transition-[grid-template-columns,opacity] duration-ar-micro ease-ar-standard motion-reduce:transition-none",
                    selected ? "grid-cols-[1fr] opacity-100" : "grid-cols-[0fr] opacity-0",
                )}
            >
                <span className="overflow-hidden">
                    <Icon path={mdCheck} size={16} className="mr-1.5" />
                </span>
            </span>
            {children}
            <span className="ar-glow-fx" aria-hidden="true" />
        </button>
    );
}

interface FilterToggleProps {
    selected: boolean;
    onClick: () => void;
    label: string;
}

/**
 * Setting row with a trailing switch (DESIGN.md 8.5): a 44px capsule on the field
 * fill with a 1px line, the name on the left, the switch on the right, and the
 * hover glow around the row. The switch is 52×32 game units (42×26 by default):
 * track `control` when off and `switch-on` when on, a knob that slides in 100ms
 * linear, and a 16px ✕ / ✓ in the free end of the track.
 */
export function FilterToggle({ selected, onClick, label }: FilterToggleProps) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={selected}
            onClick={onClick}
            className={cn(
                "ar-glow ar-glow-pill focus-ring flex min-h-[var(--ar-h-row)] w-full cursor-pointer items-center justify-between gap-3 rounded-ar-pill border border-ar-line bg-ar-field py-1 pl-4 pr-2.5 text-left transition-colors duration-ar-micro ease-ar-standard",
                getFilterToggleStateClasses(selected),
            )}
        >
            <span className="type-ar-details">{label}</span>
            <span
                aria-hidden
                className={cn(
                    "relative inline-flex h-[calc(32px*var(--ar-scale))] w-[calc(52px*var(--ar-scale))] shrink-0 items-center rounded-ar-pill transition-colors duration-100 ease-linear",
                    selected ? "bg-ar-switch-on" : "bg-ar-control",
                )}
            >
                <span
                    className={cn(
                        "absolute inset-y-0 flex items-center",
                        selected
                            ? "left-[calc(4px*var(--ar-scale))] text-ar-switch-knob"
                            : "right-[calc(4px*var(--ar-scale))] text-ar-fg-muted",
                    )}
                >
                    <Icon path={selected ? mdCheck : mdClose} size={16} />
                </span>
                <span
                    className={cn(
                        "absolute top-1/2 size-[calc(24px*var(--ar-scale))] -translate-y-1/2 rounded-full transition-[left,background-color] duration-100 ease-linear motion-reduce:transition-none",
                        selected
                            ? "left-[calc(24px*var(--ar-scale))] bg-ar-switch-knob"
                            : "left-[calc(4px*var(--ar-scale))] bg-ar-fg",
                    )}
                />
            </span>
            <span className="ar-glow-fx" aria-hidden="true" />
        </button>
    );
}
