/**
 * Screen reader announcements through one persistent, visually hidden live
 * region (README 13: every result gets feedback). Used for result counts,
 * load-more, reorders and snackbars, so no component needs its own live role.
 *
 * - Calls are debounced per channel key (default: the politeness), so a burst
 *   of filter changes is read once with the final count.
 * - While a modal is open everything outside it is hidden from assistive tech,
 *   so the region is moved into the top-most [aria-modal="true"] before it
 *   speaks, and back to <body> once no modal is left. Closing layers drop
 *   aria-modal as their exit starts (md3/useReleaseModalOnExit), and the
 *   placement is checked again right before writing.
 */

import { getTopModal } from "@/lib/uiEvents";

export type AnnouncePoliteness = "polite" | "assertive";

export interface AnnounceOptions {
    /** Debounce channel; calls with the same key replace each other. Defaults to the politeness. */
    key?: string;
    /** Wait this long (ms) for later calls on the same key before speaking. Default 150. */
    debounceMs?: number;
}

const DEFAULT_DEBOUNCE_MS = 150;
/** A region that just moved needs a moment before screen readers watch it. */
const REPARENT_SETTLE_MS = 100;
/** Text is cleared after this long, so the same message can be announced again. */
const CLEAR_AFTER_MS = 5000;

const HIDDEN_STYLE: Partial<CSSStyleDeclaration> = {
    position: "absolute",
    width: "1px",
    height: "1px",
    margin: "-1px",
    padding: "0",
    border: "0",
    overflow: "hidden",
    clip: "rect(0 0 0 0)",
    clipPath: "inset(50%)",
    whiteSpace: "nowrap",
};

let container: HTMLDivElement | null = null;
const regions: Partial<Record<AnnouncePoliteness, HTMLDivElement>> = {};
const pending = new Map<string, ReturnType<typeof setTimeout>>();
const clearTimers: Partial<Record<AnnouncePoliteness, ReturnType<typeof setTimeout>>> = {};

function ensureContainer(): HTMLDivElement {
    if (!container) {
        container = document.createElement("div");
        container.setAttribute("data-arcr-announcer", "");
        Object.assign(container.style, HIDDEN_STYLE);
        (["polite", "assertive"] as const).forEach((politeness) => {
            const region = document.createElement("div");
            region.setAttribute("aria-live", politeness);
            region.setAttribute("aria-atomic", "true");
            region.setAttribute("role", politeness === "assertive" ? "alert" : "status");
            container!.appendChild(region);
            regions[politeness] = region;
        });
    }
    return container;
}

/**
 * Put the region where assistive tech can hear it: inside the top-most modal
 * if there is one, otherwise at the end of <body>. Returns true if it moved.
 */
function placeContainer(): boolean {
    const node = ensureContainer();
    const parent = getTopModal() ?? document.body;
    if (node.parentNode === parent) return false;
    parent.appendChild(node);
    return true;
}

/** Times the region may be re-placed before writing (a layer closed while it settled). */
const MAX_REPLACEMENTS = 3;

function speak(message: string, politeness: AnnouncePoliteness, attempt = 0): void {
    const moved = placeContainer();
    const region = regions[politeness];
    if (!region) return;

    const write = () => {
        // The layer it moved into may have closed while it settled (its exit
        // animation ended and took the region out of the document): place it
        // again rather than speak into a detached node.
        if (!container?.isConnected || (getTopModal() ?? document.body) !== container.parentNode) {
            if (attempt < MAX_REPLACEMENTS) speak(message, politeness, attempt + 1);
            return;
        }
        // Clear first so an identical message is still a change.
        region.textContent = "";
        requestAnimationFrame(() => {
            region.textContent = message;
        });
        if (clearTimers[politeness]) clearTimeout(clearTimers[politeness]);
        clearTimers[politeness] = setTimeout(() => {
            region.textContent = "";
        }, CLEAR_AFTER_MS);
    };

    if (moved) setTimeout(write, REPARENT_SETTLE_MS);
    else write();
}

/** Announce `message` to screen readers. No-op on the server or for empty text. */
export function announce(message: string, politeness: AnnouncePoliteness = "polite", options: AnnounceOptions = {}): void {
    if (typeof document === "undefined") return;
    const text = message.trim();
    if (!text) return;

    const key = options.key ?? politeness;
    const delay = options.debounceMs ?? DEFAULT_DEBOUNCE_MS;
    const previous = pending.get(key);
    if (previous) clearTimeout(previous);

    pending.set(
        key,
        setTimeout(() => {
            pending.delete(key);
            speak(text, politeness);
        }, Math.max(0, delay)),
    );
}

/** Drop queued announcements (for example when the page they describe unmounts). */
export function cancelAnnouncements(key?: string): void {
    if (key === undefined) {
        pending.forEach((timer) => clearTimeout(timer));
        pending.clear();
        return;
    }
    const timer = pending.get(key);
    if (timer) clearTimeout(timer);
    pending.delete(key);
}
