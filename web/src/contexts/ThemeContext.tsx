"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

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

function applyDocumentTheme(resolved: ResolvedColorScheme) {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    root.dataset.theme = resolved;
    root.style.colorScheme = resolved;

    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
        meta.setAttribute("content", ARC_PAGE_BACKGROUND[resolved]);
    }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
    const [colorMode, setColorModeState] = useState<ColorSchemePreference>("dark");
    const [prefersDark, setPrefersDark] = useState<boolean>(true);
    const [isThemeCursorEnabled, setThemeCursorState] = useState<boolean>(true);
    const [isShowSpoiler, setShowSpoilerState] = useState<boolean>(true);
    const [compactDensity, setCompactDensityState] = useState<boolean>(false);
    const [hydrated, setHydrated] = useState<boolean>(false);

    // Hydrate user preferences once on mount
    useEffect(() => {
        try {
            const savedScheme = localStorage.getItem(COLOR_SCHEME_STORAGE_KEY);
            if (isValidColorSchemePreference(savedScheme)) {
                setColorModeState(savedScheme);
            } else {
                setColorModeState("system");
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
        applyDocumentTheme(resolvedColorScheme);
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

    const resetPreferences = useCallback(() => {
        setColorModeState("system");
        setThemeCursorState(true);
        setShowSpoilerState(true);
        setCompactDensityState(false);
        try {
            localStorage.removeItem(COLOR_SCHEME_STORAGE_KEY);
            localStorage.removeItem(LEGACY_THEME_SEED_STORAGE_KEY);
            localStorage.removeItem(THEME_CURSOR_STORAGE_KEY);
            localStorage.removeItem(SHOW_SPOILER_STORAGE_KEY);
            localStorage.removeItem(COMPACT_DENSITY_STORAGE_KEY);
            localStorage.removeItem("arcr_home_sections_v1");
            localStorage.removeItem("quick-filter-drawer-open");
        } catch {
            // ignore
        }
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
