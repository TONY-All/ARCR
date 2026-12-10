/**
 * Leaving a history-synced overlay for another page (gap OVL-3).
 *
 * useOverlay calls history.back() when a synced layer closes, to drop the
 * entry it pushed. Navigating in the same task would race that back() and
 * could land on the previous page, so the overlay closes first and the
 * follow-up runs once its entry has unwound (the popstate, or a short
 * timeout when the layer had not pushed one yet).
 *
 * The follow-up learns whether the entry it lands on still belongs to a
 * parent overlay (the layer was opened over an item detail, a filter sheet…).
 * A navigation from there should replace that entry: the parent unmounts with
 * the old page, and Back from the new page then returns to the page under the
 * overlays in one step instead of to a dead overlay entry.
 */

/** Wait this long for the closing layer's history entry to unwind before going on anyway. */
const HISTORY_UNWIND_TIMEOUT_MS = 500;

/** True while the current history entry is owned by an open overlay (useOverlay's modalToken). */
export function isOverlayHistoryEntry(): boolean {
    if (typeof window === "undefined") return false;
    return (window.history.state as { modalToken?: unknown } | null)?.modalToken != null;
}

/**
 * Close an overlay (its `onClose`), wait for its history entry to unwind, then
 * run `next`. `overParentEntry` is true when the entry it landed on belongs to
 * a parent overlay: navigate with replace in that case.
 */
export function closeOverlayThen(close: () => void, next: (overParentEntry: boolean) => void): void {
    const pendingBack = isOverlayHistoryEntry();
    close();
    if (!pendingBack || typeof window === "undefined") {
        next(false);
        return;
    }
    let done = false;
    let timer = 0;
    const finish = () => {
        if (done) return;
        done = true;
        window.removeEventListener("popstate", finish);
        window.clearTimeout(timer);
        // Let the router (and useOverlay) finish handling the popstate first.
        window.setTimeout(() => next(isOverlayHistoryEntry()), 0);
    };
    window.addEventListener("popstate", finish);
    timer = window.setTimeout(finish, HISTORY_UNWIND_TIMEOUT_MS);
}
