/**
 * Desktop sidebar collapsed state.
 *
 * The width lives on <html data-sidebar="collapsed"> (globals.css derives
 * --sidebar-w and its dependants from it), so every element, portals
 * included, reads the same value. The inline bootstrap in app/layout.tsx
 * seeds the attribute before first paint; this module keeps it in sync with
 * the stored preference when the user toggles the sidebar, and exposes it as
 * an external store (useSidebarCollapsed) so a remounted shell starts from
 * the right state instead of expanding and collapsing again.
 *
 * Width / offset transitions only run while html[data-sidebar-animating] is
 * set, so remounts and first paint never animate.
 */

import { useSyncExternalStore } from "react";
import { PREFS_RESET_EVENT } from "@/lib/uiEvents";

export const SIDEBAR_COLLAPSED_STORAGE_KEY = "arcr-sidebar-collapsed";

/** Long enough for --ar-dur-standard (300ms) plus a frame of slack. */
const ANIMATING_MS = 360;

let animatingTimer: ReturnType<typeof setTimeout> | null = null;
const listeners = new Set<() => void>();
let removeWindowListeners: (() => void) | null = null;

/** The stored preference (false on the server or when storage is unavailable). */
export function readSidebarCollapsed(): boolean {
    if (typeof window === "undefined") return false;
    try {
        return window.localStorage.getItem(SIDEBAR_COLLAPSED_STORAGE_KEY) === "true";
    } catch {
        return false;
    }
}

function emit(): void {
    listeners.forEach((listener) => listener());
}

/** Mirror a state on <html data-sidebar>; `animate` lets the width transition run for this change. */
function applyAttribute(collapsed: boolean, animate: boolean): void {
    const root = document.documentElement;
    if ((root.dataset.sidebar === "collapsed") === collapsed) return;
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
    applyAttribute(collapsed, animate);
    emit();
}

/** Flip the sidebar (the '[' shortcut and the top-bar button); always animated. */
export function toggleSidebarCollapsed(): void {
    writeSidebarCollapsed(!getSidebarCollapsed(), { animate: true });
}

/** Client snapshot: the attribute the bootstrap script wrote, so the first client render is already right. */
export function getSidebarCollapsed(): boolean {
    if (typeof document === "undefined") return false;
    return document.documentElement.dataset.sidebar === "collapsed";
}

/** Re-read storage: another tab changed it, or "reset local state" cleared it. */
function syncFromStorage(): void {
    applyAttribute(readSidebarCollapsed(), false);
    emit();
}

function onStorage(event: StorageEvent): void {
    if (event.key === null || event.key === SIDEBAR_COLLAPSED_STORAGE_KEY) syncFromStorage();
}

export function subscribeSidebarCollapsed(listener: () => void): () => void {
    listeners.add(listener);
    if (!removeWindowListeners && typeof window !== "undefined") {
        window.addEventListener("storage", onStorage);
        window.addEventListener(PREFS_RESET_EVENT, syncFromStorage);
        removeWindowListeners = () => {
            window.removeEventListener("storage", onStorage);
            window.removeEventListener(PREFS_RESET_EVENT, syncFromStorage);
        };
    }
    return () => {
        listeners.delete(listener);
        if (listeners.size === 0) {
            removeWindowListeners?.();
            removeWindowListeners = null;
        }
    };
}

const getServerSnapshot = () => false;

/** Collapsed state for React: the html attribute on the client, expanded on the server. */
export function useSidebarCollapsed(): boolean {
    return useSyncExternalStore(subscribeSidebarCollapsed, getSidebarCollapsed, getServerSnapshot);
}
