import type { Metadata } from "next";
import { createElement, Fragment, type ReactNode } from "react";
import { cookies, headers } from "next/headers";

import {
    DEFAULT_UI_LOCALE,
    UI_LOCALE_STORAGE_KEY,
    resolveAcceptLanguageUiLocale,
    resolveUiLocale,
    type UiLocale,
} from "@/lib/i18n/locales";
import {
    getLocaleRouteConfig,
    isRouteLocale,
    SUPPORTED_ROUTE_LOCALES,
    uiLocaleToRouteLocale,
    type RouteLocale,
} from "@/lib/locale-routing";
import { serializeJsonLd } from "@/lib/json-ld";
import { getPageSeo, getRootSeo, getSeoLocaleConfig } from "@/lib/seo-keywords";
import { findSeoRouteByPageKey, isIndexableSeoPath, normalizeSeoPath, type SeoPageKey } from "@/lib/seo-routes";
import { getCanonicalOrigin } from "@/lib/site-origin";
import { generatePageBreadcrumbJsonLd } from "@/lib/structured-data";
import { SEO_ROUTE_LOCALE_HEADER } from "@/proxy";

const SITE_BASE_URL = getCanonicalOrigin();
const DEFAULT_ICON_URL = "/icon.svg";

export function getSiteBaseUrl(): string {
    return SITE_BASE_URL;
}

export async function getRequestSeoLocale(): Promise<UiLocale> {
    try {
        const requestHeaders = await headers();
        const routeLocale = requestHeaders.get(SEO_ROUTE_LOCALE_HEADER);
        if (isRouteLocale(routeLocale)) return getLocaleRouteConfig(routeLocale).uiLocale;

        const cookieStore = await cookies();
        const cookieLocale = resolveUiLocale(cookieStore.get(UI_LOCALE_STORAGE_KEY)?.value);
        if (cookieLocale) return cookieLocale;

        return resolveAcceptLanguageUiLocale(requestHeaders.get("accept-language"), DEFAULT_UI_LOCALE);
    } catch {
        return DEFAULT_UI_LOCALE;
    }
}

export function localizeSeoPath(path: string, routeLocale: RouteLocale): string {
    const normalized = normalizeSeoPath(path);
    return normalizeSeoPath(`/${routeLocale}${normalized === "/" ? "" : normalized}`);
}

function absolutePath(path: string): string {
    return new URL(normalizeSeoPath(path), SITE_BASE_URL).toString();
}

export function noIndexRobots(): Metadata["robots"] {
    return {
        index: false,
        follow: false,
        googleBot: {
            index: false,
            follow: false,
        },
    };
}

interface BuildMetadataOptions {
    locale: UiLocale;
    title: string | Metadata["title"];
    description?: string;
    keywords?: readonly string[];
    path?: string;
    robots?: Metadata["robots"];
}

export function buildLocalizedMetadata({
    locale,
    title,
    description,
    keywords,
    path = "/",
    robots,
}: BuildMetadataOptions): Metadata {
    const localeConfig = getSeoLocaleConfig(locale);
    const titleText = typeof title === "string"
        ? title
        : title && typeof title === "object" && "default" in title && typeof title.default === "string"
            ? title.default
            : undefined;
    const routeLocale = uiLocaleToRouteLocale(locale);
    const localizedPath = localizeSeoPath(path, routeLocale);
    const canonical = absolutePath(localizedPath);
    const languages = Object.fromEntries([
        ...SUPPORTED_ROUTE_LOCALES.map((alternateLocale) => {
            const config = getLocaleRouteConfig(alternateLocale);
            return [config.uiLocale, absolutePath(localizeSeoPath(path, alternateLocale))] as const;
        }),
        ["x-default", absolutePath("/")],
    ]);

    const metadata: Metadata = {
        metadataBase: new URL(SITE_BASE_URL),
        title,
        alternates: {
            canonical,
            languages,
        },
        icons: {
            icon: DEFAULT_ICON_URL,
            shortcut: DEFAULT_ICON_URL,
        },
        openGraph: {
            title: titleText,
            description,
            url: canonical,
            type: "website",
            siteName: "ARCR.cc",
            locale: localeConfig.openGraphLocale,
            alternateLocale: [...localeConfig.alternateOpenGraphLocales],
            images: [DEFAULT_ICON_URL],
        },
        twitter: {
            card: "summary",
            title: titleText,
            description,
            images: [DEFAULT_ICON_URL],
        },
    };

    if (description) metadata.description = description;
    if (keywords?.length) metadata.keywords = [...keywords];
    if (robots) metadata.robots = robots;

    return metadata;
}

export async function generateRootMetadata(): Promise<Metadata> {
    const locale = await getRequestSeoLocale();
    const root = getRootSeo(locale);
    const localeConfig = getSeoLocaleConfig(locale);

    return buildLocalizedMetadata({
        locale,
        title: {
            default: root.title,
            template: localeConfig.titleTemplate,
        },
        description: root.description,
        keywords: root.keywords,
        path: "/",
    });
}

export async function createPageMetadata(pageKey: SeoPageKey): Promise<Metadata> {
    const locale = await getRequestSeoLocale();
    const page = getPageSeo(pageKey, locale);
    const route = findSeoRouteByPageKey(pageKey);
    const path = route?.path ?? page.path;

    return buildLocalizedMetadata({
        locale,
        title: page.title,
        description: page.description,
        keywords: page.keywords,
        path,
        robots: route?.indexable === false || !isIndexableSeoPath(path) ? noIndexRobots() : undefined,
    });
}

export function pageMetadata(pageKey: SeoPageKey) {
    return () => createPageMetadata(pageKey);
}

export function withPageBreadcrumb(pageKey: SeoPageKey, render: () => ReactNode) {
    const Page = async () => {
        const locale = await getRequestSeoLocale();
        const breadcrumbJsonLd = generatePageBreadcrumbJsonLd(SITE_BASE_URL, pageKey, locale);

        return createElement(
            Fragment,
            null,
            createElement("script", {
                id: `page-breadcrumb-${pageKey}`,
                type: "application/ld+json",
                dangerouslySetInnerHTML: { __html: serializeJsonLd(breadcrumbJsonLd) },
            }),
            render(),
        );
    };

    return Object.assign(Page, {
        generateMetadata: pageMetadata(pageKey),
    });
}
