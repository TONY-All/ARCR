"use client";
import React, { createContext, useContext, useEffect, useState, useCallback, useMemo, useRef, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { useI18n } from "./I18nContext";
import { useIsXlScreen } from "@/hooks/useMediaQuery";
import { getInputModality } from "@/lib/inputModality";
import {
    FILTERS_OPEN_FOCUS_EVENT,
    PREFS_RESET_EVENT,
    listenUiEvent,
    type FiltersOpenFocusTarget,
} from "@/lib/uiEvents";

// ============================================================================
// Storage & Store
// ============================================================================

/**
 * The user's explicit DOCKED drawer preference (expanded / collapsed beside the
 * content at >= 1600px), remembered for the browser session.
 *
 * sessionStorage rather than localStorage, matching `sidebar_open` in
 * MainLayout: a collapsed filter drawer is a transient working posture ("I am
 * scrolling the grid right now"), not a durable setting.
 *
 * The MODAL drawer (side sheet / bottom sheet below 1600px) is never stored: it
 * is a temporary layer the user opens on purpose (README 13, tier 4), so a
 * reload or another page must not pop it open again (gap OVL-4).
 */
const FILTER_DRAWER_STORAGE_KEY = "filter_drawer_open";
const FILTER_DRAWER_EVENT = "arcr_filter_drawer_change";

/** `null` means "the user never touched the drawer in this session". */
type UserPreference = boolean | null;

// Module-level cache so every subscriber reads one identical snapshot.
// useSyncExternalStore compares snapshots by reference/value on each render, so
// re-reading sessionStorage per call would be both wasteful and (for objects)
// unstable.
let memoryPreference: UserPreference = null;
let hasInitializedMemory = false;

function readSessionPreference(): UserPreference {
    if (typeof window === "undefined") return null;
    if (!hasInitializedMemory) {
        hasInitializedMemory = true;
        try {
            const saved = sessionStorage.getItem(FILTER_DRAWER_STORAGE_KEY);
            memoryPreference = saved === null ? null : saved === "true";
        } catch {
            memoryPreference = null;
        }
    }
    return memoryPreference;
}

const listeners = new Set<() => void>();

function subscribePreference(callback: () => void) {
    listeners.add(callback);
    // `storage` only fires in *other* tabs, so it keeps duplicated tabs in sync;
    // the custom event covers same-tab writes, which `storage` never reports.
    const handleStorage = (e: StorageEvent) => {
        if (e.key === FILTER_DRAWER_STORAGE_KEY) {
            memoryPreference = e.newValue === null ? null : e.newValue === "true";
            callback();
        }
    };
    window.addEventListener("storage", handleStorage);
    window.addEventListener(FILTER_DRAWER_EVENT, callback);
    return () => {
        listeners.delete(callback);
        window.removeEventListener("storage", handleStorage);
        window.removeEventListener(FILTER_DRAWER_EVENT, callback);
    };
}

function writeSessionPreference(next: boolean) {
    memoryPreference = next;
    try {
        sessionStorage.setItem(FILTER_DRAWER_STORAGE_KEY, String(next));
    } catch {
        // Storage quota or Safari private-mode errors ignored.
    }
    if (typeof window !== "undefined") {
        window.dispatchEvent(new Event(FILTER_DRAWER_EVENT));
    }
}

/** Forget the docked preference (Settings → reset local state). */
function clearSessionPreference() {
    memoryPreference = null;
    hasInitializedMemory = true;
    try {
        sessionStorage.removeItem(FILTER_DRAWER_STORAGE_KEY);
    } catch {
        // Storage errors ignored.
    }
    if (typeof window !== "undefined") {
        window.dispatchEvent(new Event(FILTER_DRAWER_EVENT));
    }
}

// ============================================================================
// Keyboard route into the panel (gap OVL-5)
// ============================================================================

/** The drawer's id (FilterDrawer's FILTER_DRAWER_ID; a literal to avoid an import cycle). */
const FILTER_DRAWER_SELECTOR = "#filter-drawer";
/** Frames to wait for the panel to mount / become interactive before giving up. */
const FOCUS_RETRY_FRAMES = 12;

function isFocusable(node: HTMLElement): boolean {
    return !node.closest("[inert]") && !node.matches(":disabled") && node.getClientRects().length > 0;
}

/** The control `target` names inside the drawer, if it is rendered and interactive. */
function findFilterTarget(target: FiltersOpenFocusTarget): HTMLElement | null {
    const drawer = document.querySelector<HTMLElement>(FILTER_DRAWER_SELECTOR);
    if (!drawer) return null;
    const search = drawer.querySelector<HTMLElement>("[data-shortcut-search]");
    if (target === "search" && search && isFocusable(search)) return search;
    const filters = drawer.querySelector<HTMLElement>("[data-shortcut-filters]");
    if (!filters) return null;
    const first = Array.from(
        filters.querySelectorAll<HTMLElement>('a[href],button,input,select,textarea,[tabindex]:not([tabindex="-1"])'),
    ).find(isFocusable);
    return first ?? null;
}

// ============================================================================
// Types
// ============================================================================

interface QuickFilterContextValue {
    /** The filter content (ReactNode) registered by the current page. */
    filterContent: React.ReactNode | null;
    /** Whether filter content has been registered by the active page. */
    hasFilters: boolean;
    /** Title for the filter drawer. */
    filterTitle: string;
    /** Register filter content from a page. */
    registerFilters: (title: string, content: React.ReactNode) => void;
    /** Unregister filter content (usually on unmount). */
    unregisterFilters: () => void;
    /** Whether the filter drawer is currently expanded. */
    isOpen: boolean;
    /**
     * Whether the drawer is wide enough to sit beside the content instead of
     * floating over it. True at `>= 1600px (xlarge, 100rem)`.
     */
    isDocked: boolean;
    /** Expand the drawer. */
    open: () => void;
    /** Collapse the drawer. */
    close: () => void;
    /** Toggle the drawer. */
    toggle: () => void;
    /**
     * Keyboard route to the filters (shortcuts s / f): open the modal drawer or
     * expand the collapsed docked one, then focus its search field ("search")
     * or its first control ("filters"). Never closes the drawer.
     */
    openAndFocus: (target: FiltersOpenFocusTarget) => void;
    /** Number of active filters on the current page (0 when none or not reported). */
    activeCount: number;
    /** Secondary title-bar line for the drawer, e.g. "24 / 120". */
    filterSubtitle: string | undefined;
    /** Page-reported filter status (see useQuickFilter's `meta`). */
    setFilterMeta: (meta: QuickFilterMeta | null) => void;
}

/** Optional status a page reports with its filters (additive to useQuickFilter). */
export interface QuickFilterMeta {
    /** Number of active filters, shown as a badge on the entry points. */
    activeCount?: number;
    /** Drawer subtitle, e.g. the shown / total count. */
    subtitle?: string;
}

// ============================================================================
// Context
// ============================================================================

const QuickFilterContext = createContext<QuickFilterContextValue | null>(null);

/**
 * Just the stable registration callbacks, for pages. Kept apart from the drawer
 * state so opening or collapsing the drawer does not re-render the whole page
 * that registered the filters.
 */
type QuickFilterRegistry = Pick<QuickFilterContextValue, "registerFilters" | "unregisterFilters" | "setFilterMeta">;
const QuickFilterRegistryContext = createContext<QuickFilterRegistry | null>(null);

// ============================================================================
// Provider
// ============================================================================

export function QuickFilterProvider({ children }: { children: React.ReactNode }) {
    const { t } = useI18n();
    const defaultFilterTitle = t("common.filter.title");
    const [filterContent, setFilterContent] = useState<React.ReactNode | null>(null);
    const [filterTitle, setFilterTitle] = useState(defaultFilterTitle);
    const [filterMeta, setFilterMetaState] = useState<QuickFilterMeta | null>(null);

    // Docking state from the SSR-safe media query hook.
    const isDocked = useIsXlScreen();
    const pathname = usePathname();

    // Docked expand / collapse preference subscribed via useSyncExternalStore
    // (SSR safe, avoids setState cascades in effects).
    const userPreference = useSyncExternalStore(
        subscribePreference,
        readSessionPreference,
        () => null
    );

    // Modal open state: in memory only, and closed again whenever the page
    // changes or the window crosses the docking breakpoint (adjusted during
    // render, React's pattern for state derived from a changing input).
    const [modalOpen, setModalOpen] = useState(false);
    const [modalScope, setModalScope] = useState({ pathname, isDocked });
    if (modalScope.pathname !== pathname || modalScope.isDocked !== isDocked) {
        setModalScope({ pathname, isDocked });
        if (modalOpen) setModalOpen(false);
    }

    // Docked: an explicit preference wins, otherwise expanded. Modal: only
    // while the user has it open.
    const isOpen = isDocked ? (userPreference ?? true) : modalOpen;

    const registerFilters = useCallback((title: string, content: React.ReactNode) => {
        setFilterTitle(title);
        setFilterContent(content);
    }, []);

    const unregisterFilters = useCallback(() => {
        setFilterContent(null);
        setFilterTitle(defaultFilterTitle);
    }, [defaultFilterTitle]);

    const setFilterMeta = useCallback((meta: QuickFilterMeta | null) => {
        setFilterMetaState((prev) => {
            if (prev === meta) return prev;
            if (prev && meta && prev.activeCount === meta.activeCount && prev.subtitle === meta.subtitle) return prev;
            return meta;
        });
    }, []);

    const open = useCallback(() => {
        if (isDocked) writeSessionPreference(true);
        else setModalOpen(true);
    }, [isDocked]);

    const close = useCallback(() => {
        if (isDocked) writeSessionPreference(false);
        else setModalOpen(false);
    }, [isDocked]);

    const toggle = useCallback(() => {
        if (isDocked) writeSessionPreference(!isOpen);
        else setModalOpen((prev) => !prev);
    }, [isDocked, isOpen]);

    const hasFilters = filterContent !== null;

    // Settings → "reset local state": forget the docked preference.
    useEffect(() => listenUiEvent(PREFS_RESET_EVENT, clearSessionPreference), []);

    // Keyboard route into the panel. The panel mounts (modal) or turns
    // interactive (docked, collapsed → expanded) after this commit, so look for
    // the target over the next few frames.
    const focusFrameRef = useRef(0);
    useEffect(() => () => cancelAnimationFrame(focusFrameRef.current), []);
    const openAndFocus = useCallback(
        (target: FiltersOpenFocusTarget) => {
            if (!hasFilters) return;
            if (!isOpen) open();
            cancelAnimationFrame(focusFrameRef.current);
            let frames = 0;
            const attempt = () => {
                const node = findFilterTarget(target);
                if (node) {
                    // preventScroll: the modal panel may still be sliding in from off screen.
                    // A shortcut is keyboard input, but keep the pointer rule just in case.
                    node.focus({ preventScroll: true, ...(getInputModality() === "keyboard" ? {} : { focusVisible: false }) } as FocusOptions);
                    if (node instanceof HTMLInputElement) node.select();
                    return;
                }
                if (++frames < FOCUS_RETRY_FRAMES) focusFrameRef.current = requestAnimationFrame(attempt);
            };
            focusFrameRef.current = requestAnimationFrame(attempt);
        },
        [hasFilters, isOpen, open],
    );

    // Fallback route used by page list shortcuts whose own root has no filters.
    useEffect(() => listenUiEvent(FILTERS_OPEN_FOCUS_EVENT, (detail) => openAndFocus(detail?.target ?? "filters")), [openAndFocus]);

    const activeCount = hasFilters ? Math.max(0, filterMeta?.activeCount ?? 0) : 0;
    const filterSubtitle = hasFilters ? filterMeta?.subtitle : undefined;

    const value = useMemo<QuickFilterContextValue>(() => ({
        filterContent,
        hasFilters,
        filterTitle,
        registerFilters,
        unregisterFilters,
        isOpen,
        isDocked,
        open,
        close,
        toggle,
        openAndFocus,
        activeCount,
        filterSubtitle,
        setFilterMeta,
    }), [
        filterContent,
        hasFilters,
        filterTitle,
        registerFilters,
        unregisterFilters,
        isOpen,
        isDocked,
        open,
        close,
        toggle,
        openAndFocus,
        activeCount,
        filterSubtitle,
        setFilterMeta,
    ]);

    const registry = useMemo<QuickFilterRegistry>(
        () => ({ registerFilters, unregisterFilters, setFilterMeta }),
        [registerFilters, unregisterFilters, setFilterMeta],
    );

    return (
        <QuickFilterRegistryContext.Provider value={registry}>
            <QuickFilterContext.Provider value={value}>
                {children}
            </QuickFilterContext.Provider>
        </QuickFilterRegistryContext.Provider>
    );
}

// ============================================================================
// Hook
// ============================================================================

/**
 * Access the QuickFilter context (for the drawer / toggle button components).
 */
export function useQuickFilterContext() {
    const ctx = useContext(QuickFilterContext);
    if (!ctx) {
        throw new Error("useQuickFilterContext must be used within a QuickFilterProvider");
    }
    return ctx;
}

/**
 * Register filter content from a page component.
 * Automatically unregisters on unmount.
 *
 * Registration is unconditional at every viewport width: the drawer is now the
 * single home for page filters, docking beside the content at `xlarge` (1600px)
 * and floating over it below that. (It used to register only on mobile, back when desktop
 * pages rendered their own inline filter panel.)
 *
 * @param title  Drawer title
 * @param content  The filter JSX to show inside the filter drawer
 * @param deps  Dependency array — content is re-registered when deps change
 * @param meta  Optional status: `activeCount` (badge on the FAB and the
 *              collapsed rail) and `subtitle` (drawer title bar, e.g. "24 / 120")
 */
export function useQuickFilter(title: string, content: React.ReactNode, deps?: React.DependencyList, meta?: QuickFilterMeta) {
    const registry = useContext(QuickFilterRegistryContext);
    const registerFilters = registry?.registerFilters;
    const unregisterFilters = registry?.unregisterFilters;
    const setFilterMeta = registry?.setFilterMeta;
    const activeCount = meta?.activeCount;
    const subtitle = meta?.subtitle;

    React.useEffect(() => {
        if (!setFilterMeta) return;
        setFilterMeta(activeCount === undefined && subtitle === undefined ? null : { activeCount, subtitle });
    }, [setFilterMeta, activeCount, subtitle]);

    React.useEffect(() => {
        if (!setFilterMeta) return;
        return () => setFilterMeta(null);
    }, [setFilterMeta]);

    const effectDeps = deps
        ? [registerFilters, unregisterFilters, title, ...deps]
        : [registerFilters, unregisterFilters, title, content];

    React.useEffect(() => {
        if (!registerFilters || !unregisterFilters) return;
        registerFilters(title, content);
        // When `deps` is omitted, callers pass a memoized `content` element so
        // tracking `content` directly re-registers whenever filter state changes.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, effectDeps);

    // Separate effect so unmount cleanup does not run on every deps change.
    React.useEffect(() => {
        if (!unregisterFilters) return;
        return () => {
            unregisterFilters();
        };
    }, [unregisterFilters]);
}
