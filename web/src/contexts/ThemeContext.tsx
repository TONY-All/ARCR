"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import {
    COLOR_SCHEME_STORAGE_KEY,
    COMPACT_DENSITY_STORAGE_KEY,
    DARK_MEDIA_QUERY,
    SHOW_SPOILER_STORAGE_KEY,
    THEME_CURSOR_STORAGE_KEY,
    THEME_SEED_STORAGE_KEY,
    isValidColorSchemePreference,
    resolveColorSchemePreference,
    type ColorSchemePreference,
    type ResolvedColorScheme,
} from "@/lib/colorScheme";
import { MD3_DEFAULT_SURFACE } from "@/styles/md3-default-surface.generated";
import { DEFAULT_SEED_ID, THEME_SEEDS, resolveSeedId, type ThemeSeedId } from "@/lib/theme-seeds";
import { applyThemeCursors, clearThemeCursors } from "@/lib/themeCursor";

interface ThemeContextType {
    colorMode: ColorSchemePreference;
    resolvedColorScheme: ResolvedColorScheme;
    isDark: boolean;
    seedId: ThemeSeedId;
    themeColor: string;
    isThemeCursorEnabled: boolean;
    isShowSpoiler: boolean;
    compactDensity: boolean;
    setColorMode: (mode: ColorSchemePreference) => void;
    setSeedId: (seedId: ThemeSeedId) => void;
    setThemeCursorEnabled: (enabled: boolean) => void;
    setShowSpoiler: (show: boolean) => void;
    setCompactDensity: (compact: boolean) => void;
    resetPreferences: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

function applyDocumentTheme(resolved: ResolvedColorScheme, seedId: ThemeSeedId) {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    root.dataset.theme = resolved;
    root.dataset.seed = seedId;
    root.style.colorScheme = resolved;

    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
        meta.setAttribute("content", resolved === "dark" ? MD3_DEFAULT_SURFACE.dark : MD3_DEFAULT_SURFACE.light);
    }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
    const [colorMode, setColorModeState] = useState<ColorSchemePreference>("dark");
    const [prefersDark, setPrefersDark] = useState<boolean>(true);
    const [seedId, setSeedIdState] = useState<ThemeSeedId>(DEFAULT_SEED_ID);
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

            const savedSeed = localStorage.getItem(THEME_SEED_STORAGE_KEY);
            if (savedSeed) {
                setSeedIdState(resolveSeedId(savedSeed));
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
    const themeColor = THEME_SEEDS[seedId] ?? THEME_SEEDS[DEFAULT_SEED_ID];

    useEffect(() => {
        if (!hydrated) return;
        applyDocumentTheme(resolvedColorScheme, seedId);
    }, [hydrated, resolvedColorScheme, seedId]);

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

    const setSeedId = useCallback((nextSeed: ThemeSeedId) => {
        const resolved = resolveSeedId(nextSeed);
        setSeedIdState(resolved);
        try {
            localStorage.setItem(THEME_SEED_STORAGE_KEY, resolved);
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
        setSeedIdState(DEFAULT_SEED_ID);
        setThemeCursorState(true);
        setShowSpoilerState(true);
        setCompactDensityState(false);
        try {
            localStorage.removeItem(COLOR_SCHEME_STORAGE_KEY);
            localStorage.removeItem(THEME_SEED_STORAGE_KEY);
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
        seedId,
        themeColor,
        isThemeCursorEnabled,
        isShowSpoiler,
        compactDensity,
        setColorMode,
        setSeedId,
        setThemeCursorEnabled,
        setShowSpoiler,
        setCompactDensity,
        resetPreferences,
    }), [
        colorMode,
        resolvedColorScheme,
        seedId,
        themeColor,
        isThemeCursorEnabled,
        isShowSpoiler,
        compactDensity,
        setColorMode,
        setSeedId,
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
