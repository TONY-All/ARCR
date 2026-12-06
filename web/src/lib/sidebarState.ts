/**
 * Desktop sidebar collapsed state.
 *
 * The width lives on <html data-sidebar="collapsed"> (globals.css derives
 * --sidebar-w and its dependants from it), so every element, portals
 * included, reads the same value. The inline bootstrap in app/layout.tsx
 * seeds the attribute before first paint; this module keeps it in sync with
 * the stored preference when the user toggles the sidebar.
 *
 * Width / offset transitions only run while html[data-sidebar-animating] is
 * set, so remounts and first paint never animate.
 */

export const SIDEBAR_COLLAPSED_STORAGE_KEY = "arcr-sidebar-collapsed";

/** Long enough for --ar-dur-standard (300ms) plus a frame of slack. */
const ANIMATING_MS = 360;

let animatingTimer: ReturnType<typeof setTimeout> | null = null;

/** The stored preference (false on the server or when storage is unavailable). */
export function readSidebarCollapsed(): boolean {
    if (typeof window === "undefined") return false;
    try {
        return window.localStorage.getItem(SIDEBAR_COLLAPSED_STORAGE_KEY) === "true";
    } catch {
        return false;
    }
}

/**
 * Persist the preference and mirror it on <html data-sidebar>. With
 * `animate`, the width / padding transitions run for this change only.
 */
export function writeSidebarCollapsed(collapsed: boolean, { animate = false }: { animate?: boolean } = {}): void {
    if (typeof document === "undefined") return;
    try {
        window.localStorage.setItem(SIDEBAR_COLLAPSED_STORAGE_KEY, String(collapsed));
    } catch {
        // Storage may be unavailable; the attribute still updates.
    }
    const root = document.documentElement;
    if (animate) {
        root.dataset.sidebarAnimating = "";
        if (animatingTimer) clearTimeout(animatingTimer);
        animatingTimer = setTimeout(() => {
            delete root.dataset.sidebarAnimating;
            animatingTimer = null;
        }, ANIMATING_MS);
    }
    if (collapsed) root.dataset.sidebar = "collapsed";
    else delete root.dataset.sidebar;
}
