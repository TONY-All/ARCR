"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import {
    ARC_PAGE_BACKGROUND,
    COLOR_SCHEME_STORAGE_KEY,
    COMPACT_DENSITY_STORAGE_KEY,
    DARK_MEDIA_QUERY,
    LEGACY_THEME_SEED_STORAGE_KEY,
    SHOW_SPOILER_STORAGE_KEY,
    THEME_CURSOR_STORAGE_KEY,
    isValidColorSchemePreference,
    resolveColorSchemePreference,
    type ColorSchemePreference,
    type ResolvedColorScheme,
} from "@/lib/colorScheme";
import { THEME_CURSOR_COLORS, applyThemeCursors, clearThemeCursors } from "@/lib/themeCursor";
import { PREFS_RESET_EVENT, dispatchUiEvent } from "@/lib/uiEvents";

/** Home section order / visibility (home-client.tsx), cleared by "reset local state". */
export const HOME_SECTIONS_STORAGE_KEY = "arcr_home_sections_v1";
/**
 * The filter drawer's session preference (QuickFilterContext.tsx). Only read
 * here to tell whether a reset would change anything; QuickFilterContext
 * clears it itself when PREFS_RESET_EVENT fires.
 */
const FILTER_DRAWER_SESSION_KEY = "filter_drawer_open";

export interface PreferenceValues {
    colorMode: ColorSchemePreference;
    themeCursor: boolean;
    showSpoiler: boolean;
    compactDensity: boolean;
}

export type PreferenceKey = keyof PreferenceValues;

/**
 * What every preference returns to on "reset local state", and the baseline
 * the settings panel's "changed" dots compare against (README 10.8). The UI
 * sound toggle keeps its own default (off) in lib/uiSound.ts.
 */
export const PREFERENCE_DEFAULTS: Readonly<PreferenceValues> = {
    colorMode: "system",
    themeCursor: true,
    showSpoiler: true,
    compactDensity: false,
};

/** True when `value` differs from the default of `key`. */
export function isPreferenceChanged<K extends PreferenceKey>(key: K, value: PreferenceValues[K]): boolean {
    return value !== PREFERENCE_DEFAULTS[key];
}

/**
 * True when "reset local state" would clear something stored outside the
 * theme preferences: a saved home layout, the filter drawer's session state
 * or the pre-ARC theme seed. Reads storage, so call it on the client only.
 */
export function hasStoredLocalState(): boolean {
    if (typeof window === "undefined") return false;
    try {
        return (
            localStorage.getItem(HOME_SECTIONS_STORAGE_KEY) !== null ||
            localStorage.getItem(LEGACY_THEME_SEED_STORAGE_KEY) !== null ||
            sessionStorage.getItem(FILTER_DRAWER_SESSION_KEY) !== null
        );
    } catch {
        return false;
    }
}

interface ThemeContextType {
    colorMode: ColorSchemePreference;
    resolvedColorScheme: ResolvedColorScheme;
    isDark: boolean;
    /** Theme cursor accent: fixed per resolved color scheme. */
    themeColor: string;
    isThemeCursorEnabled: boolean;
    isShowSpoiler: boolean;
    compactDensity: boolean;
    setColorMode: (mode: ColorSchemePreference) => void;
    setThemeCursorEnabled: (enabled: boolean) => void;
    setShowSpoiler: (show: boolean) => void;
    setCompactDensity: (compact: boolean) => void;
    resetPreferences: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

/** How long :root.theme-switching stays on: the 250ms color fade plus a frame of slack. */
const THEME_SWITCH_MS = 300;
let themeSwitchTimer = 0;

/**
 * Apply the resolved scheme to <html>. With `animate` (a real user or system
 * change, never the first apply after hydration) every color fades together
 * over 250ms while :root.theme-switching is set (GUIDELINES 8, globals.css);
 * skipped under reduced motion, where the switch is instant.
 */
function applyDocumentTheme(resolved: ResolvedColorScheme, animate = false) {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    if (animate && root.dataset.theme !== resolved && !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
        // Set together with data-theme: transitions read the after-change style,
        // so the class and the new colors land in the same style recalc.
        root.classList.add("theme-switching");
        window.clearTimeout(themeSwitchTimer);
        themeSwitchTimer = window.setTimeout(() => root.classList.remove("theme-switching"), THEME_SWITCH_MS);
    }
    root.dataset.theme = resolved;
    root.style.colorScheme = resolved;

    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
        meta.setAttribute("content", ARC_PAGE_BACKGROUND[resolved]);
    }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
    // "dark" until hydration matches the bootstrap script's first paint; a
    // missing stored value then resolves to the default ("system").
    const [colorMode, setColorModeState] = useState<ColorSchemePreference>("dark");
    const [prefersDark, setPrefersDark] = useState<boolean>(true);
    const [isThemeCursorEnabled, setThemeCursorState] = useState<boolean>(PREFERENCE_DEFAULTS.themeCursor);
    const [isShowSpoiler, setShowSpoilerState] = useState<boolean>(PREFERENCE_DEFAULTS.showSpoiler);
    const [compactDensity, setCompactDensityState] = useState<boolean>(PREFERENCE_DEFAULTS.compactDensity);
    const [hydrated, setHydrated] = useState<boolean>(false);
    /** Whether the hydrated scheme has been applied once; later applies are real changes. */
    const themeAppliedRef = useRef(false);

    // Hydrate user preferences once on mount
    useEffect(() => {
        try {
            const savedScheme = localStorage.getItem(COLOR_SCHEME_STORAGE_KEY);
            if (isValidColorSchemePreference(savedScheme)) {
                setColorModeState(savedScheme);
            } else {
                setColorModeState(PREFERENCE_DEFAULTS.colorMode);
            }

            const savedCursor = localStorage.getItem(THEME_CURSOR_STORAGE_KEY);
            if (savedCursor !== null) {
                setThemeCursorState(savedCursor === "true");
            }

            const savedSpoiler = localStorage.getItem(SHOW_SPOILER_STORAGE_KEY);
            if (savedSpoiler !== null) {
                setShowSpoilerState(savedSpoiler === "true");
            }

            const savedCompact = localStorage.getItem(COMPACT_DENSITY_STORAGE_KEY);
            if (savedCompact !== null) {
                setCompactDensityState(savedCompact === "true");
            }
        } catch {
            // Storage restricted
        }

        if (typeof window !== "undefined" && window.matchMedia) {
            const mql = window.matchMedia(DARK_MEDIA_QUERY);
            setPrefersDark(mql.matches);
            const onChange = (event: MediaQueryListEvent) => setPrefersDark(event.matches);
            mql.addEventListener("change", onChange);
            setHydrated(true);
            return () => mql.removeEventListener("change", onChange);
        }

        setHydrated(true);
    }, []);

    const resolvedColorScheme = useMemo(
        () => resolveColorSchemePreference(colorMode, prefersDark),
        [colorMode, prefersDark]
    );
    const themeColor = THEME_CURSOR_COLORS[resolvedColorScheme];

    useEffect(() => {
        if (!hydrated) return;
        // The first apply only confirms what the bootstrap script painted: no fade.
        applyDocumentTheme(resolvedColorScheme, themeAppliedRef.current);
        themeAppliedRef.current = true;
    }, [hydrated, resolvedColorScheme]);

    // Compact density drives --ar-scale through <html data-density="compact">;
    // the bootstrap script sets it before first paint.
    useEffect(() => {
        if (!hydrated) return;
        const root = document.documentElement;
        if (compactDensity) {
            root.dataset.density = "compact";
        } else {
            delete root.dataset.density;
        }
    }, [hydrated, compactDensity]);

    useEffect(() => {
        if (!hydrated) return;
        document.documentElement.dataset.themeCursor = isThemeCursorEnabled ? "on" : "off";
        if (isThemeCursorEnabled) {
            applyThemeCursors(themeColor);
        } else {
            clearThemeCursors();
        }
    }, [hydrated, isThemeCursorEnabled, themeColor]);

    const setColorMode = useCallback((mode: ColorSchemePreference) => {
        setColorModeState(mode);
        try {
            localStorage.setItem(COLOR_SCHEME_STORAGE_KEY, mode);
        } catch {
            // ignore
        }
    }, []);

    const setThemeCursorEnabled = useCallback((enabled: boolean) => {
        setThemeCursorState(enabled);
        try {
            localStorage.setItem(THEME_CURSOR_STORAGE_KEY, String(enabled));
        } catch {
            // ignore
        }
    }, []);

    const setShowSpoiler = useCallback((show: boolean) => {
        setShowSpoilerState(show);
        try {
            localStorage.setItem(SHOW_SPOILER_STORAGE_KEY, String(show));
        } catch {
            // ignore
        }
    }, []);

    const setCompactDensity = useCallback((compact: boolean) => {
        setCompactDensityState(compact);
        try {
            localStorage.setItem(COMPACT_DENSITY_STORAGE_KEY, String(compact));
        } catch {
            // ignore
        }
    }, []);

    /**
     * "Reset local state": appearance preferences back to PREFERENCE_DEFAULTS
     * and their keys removed, the saved home layout dropped, then
     * PREFS_RESET_EVENT tells the rest to follow: lib/uiSound.ts turns UI sound
     * off, QuickFilterContext forgets the filter drawer's session state and the
     * home page (if mounted) returns to the default section layout.
     */
    const resetPreferences = useCallback(() => {
        setColorModeState(PREFERENCE_DEFAULTS.colorMode);
        setThemeCursorState(PREFERENCE_DEFAULTS.themeCursor);
        setShowSpoilerState(PREFERENCE_DEFAULTS.showSpoiler);
        setCompactDensityState(PREFERENCE_DEFAULTS.compactDensity);
        try {
            localStorage.removeItem(COLOR_SCHEME_STORAGE_KEY);
            localStorage.removeItem(LEGACY_THEME_SEED_STORAGE_KEY);
            localStorage.removeItem(THEME_CURSOR_STORAGE_KEY);
            localStorage.removeItem(SHOW_SPOILER_STORAGE_KEY);
            localStorage.removeItem(COMPACT_DENSITY_STORAGE_KEY);
            localStorage.removeItem(HOME_SECTIONS_STORAGE_KEY);
        } catch {
            // ignore
        }
        dispatchUiEvent(PREFS_RESET_EVENT);
    }, []);

    const value = useMemo<ThemeContextType>(() => ({
        colorMode,
        resolvedColorScheme,
        isDark: resolvedColorScheme === "dark",
        themeColor,
        isThemeCursorEnabled,
        isShowSpoiler,
        compactDensity,
        setColorMode,
        setThemeCursorEnabled,
        setShowSpoiler,
        setCompactDensity,
        resetPreferences,
    }), [
        colorMode,
        resolvedColorScheme,
        themeColor,
        isThemeCursorEnabled,
        isShowSpoiler,
        compactDensity,
        setColorMode,
        setThemeCursorEnabled,
        setShowSpoiler,
        setCompactDensity,
        resetPreferences,
    ]);

    return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextType {
    const context = useContext(ThemeContext);
    if (!context) {
        throw new Error("useTheme must be used within a ThemeProvider");
    }
    return context;
}
