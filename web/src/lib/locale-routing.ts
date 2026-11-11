import { DEFAULT_UI_LOCALE, resolveUiLocale, type UiLocale } from "@/lib/i18n/locales";

export const SUPPORTED_ROUTE_LOCALES = [
    "zh-cn",
    "en-us",
    "ja-jp",
] as const;

export type RouteLocale = (typeof SUPPORTED_ROUTE_LOCALES)[number];

export const DEFAULT_ROUTE_LOCALE: RouteLocale = "zh-cn";

export interface LocaleRouteConfig {
    routeLocale: RouteLocale;
    uiLocale: UiLocale;
    htmlLang: string;
    openGraphLocale: string;
}

export const LOCALE_ROUTE_CONFIG: Record<RouteLocale, LocaleRouteConfig> = {
    "zh-cn": {
        routeLocale: "zh-cn",
        uiLocale: "zh-CN",
        htmlLang: "zh-CN",
        openGraphLocale: "zh_CN",
    },
    "en-us": {
        routeLocale: "en-us",
        uiLocale: "en-US",
        htmlLang: "en-US",
        openGraphLocale: "en_US",
    },
    "ja-jp": {
        routeLocale: "ja-jp",
        uiLocale: "ja-JP",
        htmlLang: "ja-JP",
        openGraphLocale: "ja_JP",
    },
};

export function isRouteLocale(value: unknown): value is RouteLocale {
    return typeof value === "string" && (SUPPORTED_ROUTE_LOCALES as readonly string[]).includes(value);
}

export function normalizeRouteLocale(value: unknown): RouteLocale | null {
    if (typeof value !== "string") return null;
    const normalized = value.trim().toLowerCase();
    return isRouteLocale(normalized) ? normalized : null;
}

export function uiLocaleToRouteLocale(locale: UiLocale = DEFAULT_UI_LOCALE): RouteLocale {
    switch (locale) {
        case "zh-CN":
            return "zh-cn";
        case "en-US":
            return "en-us";
        case "ja-JP":
            return "ja-jp";
    }
}

export function resolveRouteLocaleFromPreference(value: unknown, fallback: RouteLocale = DEFAULT_ROUTE_LOCALE): RouteLocale {
    const direct = normalizeRouteLocale(value);
    if (direct) return direct;

    const uiLocale = resolveUiLocale(value);
    return uiLocale ? uiLocaleToRouteLocale(uiLocale) : fallback;
}

export function getLocaleRouteConfig(routeLocale: RouteLocale): LocaleRouteConfig {
    return LOCALE_ROUTE_CONFIG[routeLocale];
}

export interface ParsedLocalePathname {
    routeLocale: RouteLocale | null;
    rawLocaleSegment: string | null;
    internalPath: string;
}

export function stripRouteLocale(pathname: string): ParsedLocalePathname {
    const clean = pathname || "/";
    const segments = clean.split("/");
    const candidate = segments[1] ?? "";
    const routeLocale = normalizeRouteLocale(candidate);
    if (!routeLocale) {
        return {
            routeLocale: null,
            rawLocaleSegment: null,
            internalPath: clean,
        };
    }

    const rest = `/${segments.slice(2).join("/")}`;
    return {
        routeLocale,
        rawLocaleSegment: candidate,
        internalPath: rest === "//" ? "/" : rest,
    };
}
