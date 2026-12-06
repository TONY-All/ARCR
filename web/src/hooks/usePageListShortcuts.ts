"use client";

import { useCallback, useEffect, useRef, type RefObject } from "react";
import {
    clampIndex,
    getShortcutById,
    isEditableEventTarget,
    isKeyboardEventComposing,
    matchesShortcutCombo,
    parseShortcutCombos,
    type ParsedShortcutCombo,
} from "@/lib/shortcuts";
import {
    FILTERS_OPEN_FOCUS_EVENT,
    LIST_RETURN_FOCUS_EVENT,
    dispatchUiEvent,
    getTopModal,
    hasOpenModal,
    listenUiEvent,
    type ListReturnFocusDetail,
} from "@/lib/uiEvents";

/* ==========================================================================
   Page list shortcuts (README 12; gaps KB-3, KB-4, GRID-1, KB-10, OVL-5, FB-12)
   - j / k move through the [data-shortcut-item] entries and stop at the ends.
   - Arrow keys only take over once focus is on an item, so with nothing
     focused they still scroll the page. Inside a [data-shortcut-grid]
     container ←/→ move by one and ↑/↓ by a row (columns counted from the
     items that share the first item's top edge); in a plain list ↑/↓ act
     like j / k. All of them stop at the edges and never load more.
   - Every item keeps its own tab stop (no roving tabindex).
   - s / f focus the page's search field / filters; when those live outside
     the root (the filter drawer) they ask the filter panel to open and focus
     itself (FILTERS_OPEN_FOCUS_EVENT).
   - The filters hand focus back with LIST_RETURN_FOCUS_EVENT; focusList()
     does the same for the page.
   - Load more activated from the keyboard (M, or Enter / Space on the
     button: a click with detail 0) focuses the first newly shown item.
   ========================================================================== */

export interface UsePageListShortcutsResult {
    /** Focus the last focused item ("current", default) or the first one. */
    focusList: (target?: ListReturnFocusDetail["target"]) => void;
}

interface UsePageListShortcutsOptions {
    rootRef: RefObject<HTMLElement | null>;
    disabled?: boolean;
    /** Changing it (e.g. on navigation, when the root outlives the page) forgets the focused item. */
    resetKey?: string;
}

const LIST_ITEM_FALLBACK_SELECTOR = "a.group.block[href], a.block.group[href]";
const INTERACTIVE_SELECTOR = "input, select, textarea, button, a[href], [tabindex]";

function getParsedShortcutCombosById(shortcutId: string): ParsedShortcutCombo[] {
    const combos = getShortcutById(shortcutId)?.combos ?? [];
    return parseShortcutCombos(combos);
}

const LIST_FOCUS_NEXT_COMBOS = getParsedShortcutCombosById("list-focus-next");
const LIST_FOCUS_PREV_COMBOS = getParsedShortcutCombosById("list-focus-prev");
const LIST_OPEN_COMBOS = getParsedShortcutCombosById("list-open-focused");
const LIST_CLEAR_COMBOS = getParsedShortcutCombosById("list-clear-focus");
const LIST_SEARCH_COMBOS = getParsedShortcutCombosById("list-focus-search");
const LIST_FILTERS_COMBOS = getParsedShortcutCombosById("list-focus-filters");
const LIST_LOAD_MORE_COMBOS = getParsedShortcutCombosById("list-load-more");
const LIST_ARROW_COMBOS = getParsedShortcutCombosById("list-arrows");

const GRID_SELECTOR = "[data-shortcut-grid]";
const LOAD_MORE_SELECTOR = "button[data-shortcut-load-more='true']";

function isElementVisible(element: HTMLElement): boolean {
    if (element.getClientRects().length === 0) return false;
    const style = window.getComputedStyle(element);
    return style.display !== "none" && style.visibility !== "hidden";
}

function isElementDisabled(element: HTMLElement): boolean {
    if (
        element instanceof HTMLButtonElement ||
        element instanceof HTMLInputElement ||
        element instanceof HTMLTextAreaElement ||
        element instanceof HTMLSelectElement
    ) {
        return element.disabled;
    }

    return element.getAttribute("aria-disabled") === "true";
}

function isElementEligible(element: HTMLElement): boolean {
    if (!isElementVisible(element)) return false;
    if (isElementDisabled(element)) return false;
    if (element.closest("[data-shortcut-ignore='true']")) return false;
    return true;
}

function ensureFocusable(element: HTMLElement) {
    if (
        element instanceof HTMLAnchorElement ||
        element instanceof HTMLButtonElement ||
        element instanceof HTMLInputElement ||
        element instanceof HTMLTextAreaElement ||
        element instanceof HTMLSelectElement
    ) {
        return;
    }

    if (element.tabIndex < 0) {
        element.tabIndex = 0;
    }
}

function getListItems(root: HTMLElement): HTMLElement[] {
    const explicit = Array.from(root.querySelectorAll<HTMLElement>("[data-shortcut-item='true']"));
    const source = explicit.length > 0
        ? explicit
        : Array.from(root.querySelectorAll<HTMLElement>(LIST_ITEM_FALLBACK_SELECTOR));

    const deduped = Array.from(new Set(source));
    return deduped.filter((element) => isElementEligible(element));
}

function getSearchInput(root: HTMLElement): HTMLInputElement | null {
    return Array.from(
        root.querySelectorAll<HTMLInputElement>("input[data-shortcut-search='true']")
    ).find((input) => isElementEligible(input) && !input.readOnly) ?? null;
}

function getFilterTarget(root: HTMLElement): HTMLElement | null {
    const panel = Array.from(root.querySelectorAll<HTMLElement>("[data-shortcut-filters='true']"))
        .find((element) => isElementEligible(element));
    if (!panel) return null;

    const firstInteractive = Array.from(panel.querySelectorAll<HTMLElement>(INTERACTIVE_SELECTOR))
        .find((element) => isElementEligible(element));

    return firstInteractive ?? panel;
}

function getLoadMoreButton(root: HTMLElement): HTMLButtonElement | null {
    return Array.from(
        root.querySelectorAll<HTMLButtonElement>(LOAD_MORE_SELECTOR)
    ).find((button) => isElementEligible(button)) ?? null;
}

/** Items per row in a grid: how many share the first item's top edge. */
function getGridColumns(items: HTMLElement[]): number {
    if (items.length === 0) return 1;
    const firstTop = items[0].getBoundingClientRect().top;
    let columns = 0;
    for (const item of items) {
        if (Math.abs(item.getBoundingClientRect().top - firstTop) > 2) break;
        columns += 1;
    }
    return Math.max(columns, 1);
}

/** Target index for an arrow key in a grid, or the same index at an edge. */
function getGridTargetIndex(index: number, count: number, columns: number, key: string): number {
    switch (key) {
        case "arrowleft":
            return clampIndex(index - 1, count);
        case "arrowright":
            return clampIndex(index + 1, count);
        case "arrowup":
            return index - columns >= 0 ? index - columns : index;
        case "arrowdown": {
            if (index + columns < count) return index + columns;
            // A shorter last row below: land on its last item; on the last row, stay.
            const lastRow = Math.floor((count - 1) / columns);
            return Math.floor(index / columns) < lastRow ? count - 1 : index;
        }
        default:
            return index;
    }
}

function getCurrentFocusedIndex(items: HTMLElement[], focusedItem: HTMLElement | null): number {
    if (items.length === 0) return -1;

    const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (active) {
        const activeIdx = items.indexOf(active);
        if (activeIdx >= 0) return activeIdx;
    }

    if (focusedItem) {
        const focusedIdx = items.indexOf(focusedItem);
        if (focusedIdx >= 0) return focusedIdx;
    }

    return -1;
}

export function usePageListShortcuts({
    rootRef,
    disabled = false,
    resetKey,
}: UsePageListShortcutsOptions): UsePageListShortcutsResult {
    const focusedItemRef = useRef<HTMLElement | null>(null);
    const lastFocusedIndexRef = useRef<number>(-1);

    const clearFocusedItem = useCallback((resetHistory = false) => {
        const focused = focusedItemRef.current;
        if (focused) {
            delete focused.dataset.shortcutFocused;
            if (document.activeElement === focused) {
                focused.blur();
            }
        }

        focusedItemRef.current = null;
        if (resetHistory) {
            lastFocusedIndexRef.current = -1;
        }
    }, []);

    const focusElement = useCallback((element: HTMLElement, index: number | null = null) => {
        clearFocusedItem();

        ensureFocusable(element);
        element.dataset.shortcutFocused = "true";
        focusedItemRef.current = element;
        if (typeof index === "number") {
            lastFocusedIndexRef.current = index;
        }

        element.focus({ preventScroll: true });
        element.scrollIntoView({ block: "nearest", inline: "nearest" });
    }, [clearFocusedItem]);

    const moveFocus = useCallback((direction: 1 | -1) => {
        const root = rootRef.current;
        if (!root) return;

        const items = getListItems(root);
        if (items.length === 0) return;

        const currentIdx = getCurrentFocusedIndex(items, focusedItemRef.current);
        const baseIdx = currentIdx >= 0
            ? currentIdx
            : (lastFocusedIndexRef.current >= 0
                ? Math.min(lastFocusedIndexRef.current, items.length - 1)
                : -1);

        // Stop at the ends (README 12): no wrapping from the last item to the first.
        const nextIdx = baseIdx < 0
            ? (direction === 1 ? 0 : items.length - 1)
            : clampIndex(baseIdx + direction, items.length);

        const nextItem = items[nextIdx];
        if (!nextItem) return;
        if (nextIdx === currentIdx && document.activeElement === nextItem) return;

        focusElement(nextItem, nextIdx);
    }, [focusElement, rootRef]);

    /**
     * Arrow keys, only while an item has focus. Returns true when the key was
     * consumed (moved, or held at an edge).
     */
    const moveFocusByArrow = useCallback((key: string): boolean => {
        const root = rootRef.current;
        if (!root) return false;

        const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        if (!active || !root.contains(active) || active.dataset.shortcutItem !== "true") return false;

        const grid = active.closest<HTMLElement>(GRID_SELECTOR);
        if (!grid || !root.contains(grid)) {
            // Plain list: ↑ / ↓ are j / k; ← / → stay with the browser.
            if (key === "arrowdown") {
                moveFocus(1);
                return true;
            }
            if (key === "arrowup") {
                moveFocus(-1);
                return true;
            }
            return false;
        }

        const allItems = getListItems(root);
        const gridItems = allItems.filter((item) => grid.contains(item));
        const index = gridItems.indexOf(active);
        if (index < 0) return false;

        const nextIdx = getGridTargetIndex(index, gridItems.length, getGridColumns(gridItems), key);
        const nextItem = gridItems[nextIdx];
        if (nextItem && nextItem !== active) {
            focusElement(nextItem, allItems.indexOf(nextItem));
        }
        return true;
    }, [focusElement, moveFocus, rootRef]);

    const focusList = useCallback((target: ListReturnFocusDetail["target"] = "current") => {
        const root = rootRef.current;
        if (!root) return;

        const items = getListItems(root);
        if (items.length === 0) return;

        const idx = target === "first" || lastFocusedIndexRef.current < 0
            ? 0
            : Math.min(lastFocusedIndexRef.current, items.length - 1);
        const item = items[idx];
        if (item) focusElement(item, idx);
    }, [focusElement, rootRef]);

    const openFocusedItem = useCallback(() => {
        const root = rootRef.current;
        if (!root) return;

        const items = getListItems(root);
        if (items.length === 0) return;

        const currentIdx = getCurrentFocusedIndex(items, focusedItemRef.current);
        const resolvedIdx = currentIdx >= 0
            ? currentIdx
            : (lastFocusedIndexRef.current >= 0
                ? Math.min(lastFocusedIndexRef.current, items.length - 1)
                : -1);
        const target = resolvedIdx >= 0 ? items[resolvedIdx] : null;
        if (!target) return;

        lastFocusedIndexRef.current = resolvedIdx;
        target.click();
    }, [rootRef]);

    const focusSearchInput = useCallback(() => {
        const root = rootRef.current;
        if (!root) return;

        const input = getSearchInput(root);
        if (!input) {
            // The search field lives in the filter drawer, outside the page root.
            clearFocusedItem();
            dispatchUiEvent(FILTERS_OPEN_FOCUS_EVENT, { target: "search" });
            return;
        }

        clearFocusedItem();
        input.focus({ preventScroll: true });
        input.select();
        input.scrollIntoView({ block: "nearest" });
    }, [clearFocusedItem, rootRef]);

    const focusFilters = useCallback(() => {
        const root = rootRef.current;
        if (!root) return;

        const filterTarget = getFilterTarget(root);
        if (!filterTarget) {
            clearFocusedItem();
            dispatchUiEvent(FILTERS_OPEN_FOCUS_EVENT, { target: "filters" });
            return;
        }

        clearFocusedItem();
        ensureFocusable(filterTarget);
        filterTarget.focus({ preventScroll: true });
        filterTarget.scrollIntoView({ block: "nearest" });
    }, [clearFocusedItem, rootRef]);

    const triggerLoadMore = useCallback(() => {
        const root = rootRef.current;
        if (!root) return;

        const button = getLoadMoreButton(root);
        if (!button) return;

        // A programmatic click has detail 0: the load-more listener below moves
        // focus to the first new item, exactly as for Enter / Space on the button.
        button.click();
    }, [rootRef]);

    // Load more from the keyboard: focus the first newly shown item once it renders.
    // Capture phase on the root, so the item count is read before React handles the click.
    useEffect(() => {
        const root = rootRef.current;
        if (!root || disabled) return;

        let frame = 0;
        const handleClick = (event: MouseEvent) => {
            if (event.detail !== 0) return;
            const button = event.target instanceof Element ? event.target.closest(LOAD_MORE_SELECTOR) : null;
            if (!button || !root.contains(button)) return;

            const countBefore = getListItems(root).length;
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(() => {
                const nextRoot = rootRef.current;
                if (!nextRoot) return;
                const itemsAfter = getListItems(nextRoot);
                const firstNew = itemsAfter[countBefore];
                if (firstNew) focusElement(firstNew, countBefore);
            });
        };

        root.addEventListener("click", handleClick, true);
        return () => {
            cancelAnimationFrame(frame);
            root.removeEventListener("click", handleClick, true);
        };
    }, [disabled, focusElement, rootRef]);

    // The filters hand focus back (Esc / ↓ in the search field).
    useEffect(() => {
        if (disabled) return;
        return listenUiEvent(LIST_RETURN_FOCUS_EVENT, (detail) => {
            focusList(detail?.target ?? "current");
        });
    }, [disabled, focusList]);

    useEffect(() => {
        if (disabled) {
            clearFocusedItem(true);
        }
    }, [clearFocusedItem, disabled]);

    useEffect(() => () => clearFocusedItem(true), [clearFocusedItem, resetKey]);

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            const root = rootRef.current;
            if (!root || disabled) return;
            // A modal layer over the list owns the keys (Esc closes it), even when focus
            // was left on <body> or on a list item behind its scrim (touch opens it without
            // autofocus), unless the list itself lives inside that layer.
            if (hasOpenModal() && !getTopModal()?.contains(root)) return;

            if (event.defaultPrevented || isKeyboardEventComposing(event)) return;
            if (isEditableEventTarget(event.target)) return;

            if (
                event.target instanceof Node &&
                event.target !== document.body &&
                event.target !== document.documentElement &&
                !root.contains(event.target)
            ) {
                return;
            }

            if (event.metaKey || event.ctrlKey || event.altKey) return;

            const isFocusNext = LIST_FOCUS_NEXT_COMBOS.some((combo) => matchesShortcutCombo(event, combo));
            if (isFocusNext) {
                event.preventDefault();
                moveFocus(1);
                return;
            }

            const isFocusPrev = LIST_FOCUS_PREV_COMBOS.some((combo) => matchesShortcutCombo(event, combo));
            if (isFocusPrev) {
                event.preventDefault();
                moveFocus(-1);
                return;
            }

            const isArrow = LIST_ARROW_COMBOS.some((combo) => matchesShortcutCombo(event, combo));
            if (isArrow) {
                if (moveFocusByArrow(event.key.toLowerCase())) event.preventDefault();
                return;
            }

            const isOpenItem = LIST_OPEN_COMBOS.some((combo) => matchesShortcutCombo(event, combo));
            if (isOpenItem) {
                event.preventDefault();
                openFocusedItem();
                return;
            }

            const isClearFocus = LIST_CLEAR_COMBOS.some((combo) => matchesShortcutCombo(event, combo));
            if (isClearFocus) {
                // Only a focused item claims Escape: with none, it stays free for whatever else is open.
                if (focusedItemRef.current) event.preventDefault();
                clearFocusedItem(true);
                return;
            }

            const isFocusSearch = LIST_SEARCH_COMBOS.some((combo) => matchesShortcutCombo(event, combo));
            if (isFocusSearch) {
                event.preventDefault();
                focusSearchInput();
                return;
            }

            const isFocusFilter = LIST_FILTERS_COMBOS.some((combo) => matchesShortcutCombo(event, combo));
            if (isFocusFilter) {
                event.preventDefault();
                focusFilters();
                return;
            }

            const isLoadMore = LIST_LOAD_MORE_COMBOS.some((combo) => matchesShortcutCombo(event, combo));
            if (isLoadMore) {
                event.preventDefault();
                triggerLoadMore();
            }
        };

        document.addEventListener("keydown", handleKeyDown);
        return () => {
            document.removeEventListener("keydown", handleKeyDown);
            clearFocusedItem(true);
        };
    }, [
        clearFocusedItem,
        disabled,
        focusFilters,
        focusSearchInput,
        moveFocus,
        moveFocusByArrow,
        openFocusedItem,
        rootRef,
        triggerLoadMore,
    ]);

    return { focusList };
}
