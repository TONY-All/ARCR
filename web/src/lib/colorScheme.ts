export type ColorSchemePreference = "system" | "light" | "dark";
export type ResolvedColorScheme = "light" | "dark";

export const COLOR_SCHEME_STORAGE_KEY = "arcr-color-scheme";
export const THEME_SEED_STORAGE_KEY = "arcr-theme-seed";
export const THEME_CURSOR_STORAGE_KEY = "arcr-theme-cursor";
export const SHOW_SPOILER_STORAGE_KEY = "arcr-show-spoiler";
export const COMPACT_DENSITY_STORAGE_KEY = "arcr-compact-density";
export const DARK_MEDIA_QUERY = "(prefers-color-scheme: dark)";

export function isValidColorSchemePreference(value: string | null): value is ColorSchemePreference {
    return value === "system" || value === "light" || value === "dark";
}

export function resolveColorSchemePreference(
    preference: ColorSchemePreference,
    prefersDark: boolean
): ResolvedColorScheme {
    if (preference === "system") {
        return prefersDark ? "dark" : "light";
    }
    return preference;
}
