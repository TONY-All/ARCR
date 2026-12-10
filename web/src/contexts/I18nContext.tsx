"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";

import {
    DEFAULT_UI_LOCALE,
    UI_LOCALE_STORAGE_KEY,
    applyUiLocaleToDocument,
    getInitialUiMessages,
    loadUiMessages,
    normalizeUiLocale,
    translateMessage,
    type MessageInterpolationValues,
    type MessageTree,
    type UiLocale,
} from "@/lib/i18n";
import {
    getLocaleRouteConfig,
    stripRouteLocale,
    uiLocaleToRouteLocale,
    type RouteLocale,
} from "@/lib/locale-routing";
import { buildLocalizedPathname } from "@/lib/localized-path";

interface I18nContextValue {
    locale: UiLocale;
    routeLocale: RouteLocale;
    /** Switch the UI language and navigate to the same page under the new route locale; `replace` swaps the current history entry. */
    setLocale: (locale: UiLocale, options?: { replace?: boolean }) => void;
    t: (key: string, values?: MessageInterpolationValues) => string;
}

const I18nContext = createContext<I18nContextValue | undefined>(undefined);

function persistLocalePreference(locale: UiLocale) {
    if (typeof window === "undefined") return;
    try {
        localStorage.setItem(UI_LOCALE_STORAGE_KEY, locale);
    } catch {
        // Ignore storage restrictions
    }
    try {
        document.cookie = `${UI_LOCALE_STORAGE_KEY}=${encodeURIComponent(locale)}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
    } catch {
        // Ignore cookie write restrictions
    }
}

export function I18nProvider({
    children,
    initialLocale = DEFAULT_UI_LOCALE,
    initialRouteLocale,
}: {
    children: ReactNode;
    initialLocale?: UiLocale;
    initialRouteLocale?: RouteLocale;
}) {
    const pathname = usePathname() || "/";
    const router = useRouter();
    const parsedPath = useMemo(() => stripRouteLocale(pathname), [pathname]);

    const activeRouteLocale: RouteLocale = parsedPath.routeLocale
        ?? initialRouteLocale
        ?? uiLocaleToRouteLocale(initialLocale);

    const [locale, setLocaleState] = useState<UiLocale>(() => getLocaleRouteConfig(activeRouteLocale).uiLocale);
    const [messages, setMessages] = useState<MessageTree>(() => getInitialUiMessages(locale));

    useEffect(() => {
        const synced = getLocaleRouteConfig(activeRouteLocale).uiLocale;
        setLocaleState(synced);
        setMessages(getInitialUiMessages(synced));
        applyUiLocaleToDocument(synced);
        persistLocalePreference(synced);
    }, [activeRouteLocale]);

    const setLocale = useCallback((nextRaw: UiLocale, options?: { replace?: boolean }) => {
        const nextLocale = normalizeUiLocale(nextRaw);
        const nextRouteLocale = uiLocaleToRouteLocale(nextLocale);

        persistLocalePreference(nextLocale);
        applyUiLocaleToDocument(nextLocale);
        setLocaleState(nextLocale);
        void loadUiMessages(nextLocale).then(setMessages);

        const search = typeof window !== "undefined" ? window.location.search : "";
        const hash = typeof window !== "undefined" ? window.location.hash : "";
        const internal = parsedPath.internalPath || "/";
        const nextPath = buildLocalizedPathname(internal, nextRouteLocale);
        const withSlash = nextPath === "/" ? "/" : nextPath.endsWith("/") ? nextPath : `${nextPath}/`;
        const target = `${withSlash}${search}${hash}`;
        if (options?.replace) router.replace(target);
        else router.push(target);
    }, [parsedPath.internalPath, router]);

    const t = useCallback(
        (key: string, values?: MessageInterpolationValues) => translateMessage(messages, key, values),
        [messages],
    );

    const value = useMemo<I18nContextValue>(() => ({
        locale,
        routeLocale: activeRouteLocale,
        setLocale,
        t,
    }), [locale, activeRouteLocale, setLocale, t]);

    return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
    const ctx = useContext(I18nContext);
    if (!ctx) {
        return {
            locale: DEFAULT_UI_LOCALE,
            routeLocale: uiLocaleToRouteLocale(DEFAULT_UI_LOCALE),
            setLocale: () => {},
            t: (key, values) => translateMessage(getInitialUiMessages(DEFAULT_UI_LOCALE), key, values),
        };
    }
    return ctx;
}
