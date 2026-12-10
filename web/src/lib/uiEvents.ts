/**
 * App-wide UI events: names plus typed dispatch / listen helpers, so features
 * can talk without importing each other (settings reset → filters and home
 * layout; list shortcuts → filter panel). Events are dispatched on `window`.
 */

/** Settings "reset local state" finished; listeners clear their own stored state. */
export const PREFS_RESET_EVENT = "arcr:prefs-reset";
/** Open the filter panel (whatever its presentation) and focus its search field or first filter. */
export const FILTERS_OPEN_FOCUS_EVENT = "arcr:filters-open-focus";
/** Return keyboard focus from the filters to the result list (Esc / ArrowDown in the search field). */
export const LIST_RETURN_FOCUS_EVENT = "arcr:list-return-focus";
/**
 * Ask the shell to open the command palette. Dispatch it as a cancelable
 * CustomEvent: the shell calls preventDefault() when it handles it, so the
 * sender can fall back (e.g. navigate to /items) when nothing is mounted.
 */
export const OPEN_SEARCH_EVENT = "arcr:open-search";
/**
 * Open an item's detail on the items page that is already showing (the
 * command palette picking an entry while on /items). Dispatched cancelable:
 * the page calls preventDefault() when it handled it, otherwise the sender
 * navigates.
 */
export const INSPECT_ITEM_EVENT = "arcr:inspect-item";

export type FiltersOpenFocusTarget = "search" | "filters";

export interface FiltersOpenFocusDetail {
    target: FiltersOpenFocusTarget;
}

export interface ListReturnFocusDetail {
    /** "first" focuses the first result; "current" restores the last focused one (default). */
    target?: "first" | "current";
}

export interface InspectItemDetail {
    id: number;
}

export interface UiEventDetailMap {
    [PREFS_RESET_EVENT]: undefined;
    [FILTERS_OPEN_FOCUS_EVENT]: FiltersOpenFocusDetail;
    [LIST_RETURN_FOCUS_EVENT]: ListReturnFocusDetail;
    [OPEN_SEARCH_EVENT]: undefined;
    [INSPECT_ITEM_EVENT]: InspectItemDetail;
}

export type UiEventName = keyof UiEventDetailMap;

type DispatchArgs<K extends UiEventName> = UiEventDetailMap[K] extends undefined ? [] : [detail: UiEventDetailMap[K]];

/** Dispatch a UI event on window. No-op on the server. */
export function dispatchUiEvent<K extends UiEventName>(name: K, ...args: DispatchArgs<K>): void {
    if (typeof window === "undefined") return;
    window.dispatchEvent(new CustomEvent(name, { detail: args[0] }));
}

/**
 * Dispatch a cancelable UI event on window; true when a listener handled it
 * (called preventDefault). False on the server.
 */
export function dispatchCancelableUiEvent<K extends UiEventName>(name: K, ...args: DispatchArgs<K>): boolean {
    if (typeof window === "undefined") return false;
    return !window.dispatchEvent(new CustomEvent(name, { detail: args[0], cancelable: true }));
}

/** Listen for a UI event on window; returns the unsubscribe function. */
export function listenUiEvent<K extends UiEventName>(
    name: K,
    handler: (detail: UiEventDetailMap[K], event: CustomEvent<UiEventDetailMap[K]>) => void,
): () => void {
    if (typeof window === "undefined") return () => {};
    const listener = (event: Event) => {
        const custom = event as CustomEvent<UiEventDetailMap[K]>;
        handler(custom.detail, custom);
    };
    window.addEventListener(name, listener);
    return () => window.removeEventListener(name, listener);
}

/** True while any modal layer (dialog, sheet, drawer, palette) is open. */
export function hasOpenModal(): boolean {
    if (typeof document === "undefined") return false;
    return !!document.querySelector('[aria-modal="true"]');
}

/**
 * The top-most open modal: the last [aria-modal="true"] in document order,
 * since overlays are portalled to the end of <body> in the order they open.
 */
export function getTopModal(): HTMLElement | null {
    if (typeof document === "undefined") return null;
    const modals = document.querySelectorAll<HTMLElement>('[aria-modal="true"]');
    return modals.length > 0 ? modals[modals.length - 1] : null;
}
