import type { UiLocale } from "@/lib/i18n/locales";
import { uiLocaleToRouteLocale } from "@/lib/locale-routing";
import { getPageSeo, getRootSeo } from "@/lib/seo-keywords";
import { normalizeSeoPath, type SeoPageKey } from "@/lib/seo-routes";

function localizedUrl(baseUrl: string, path: string, locale: UiLocale): string {
    const routeLocale = uiLocaleToRouteLocale(locale);
    const normalized = normalizeSeoPath(path);
    const localized = normalizeSeoPath(`/${routeLocale}${normalized === "/" ? "" : normalized}`);
    return new URL(localized, baseUrl).toString();
}

export function generateWebsiteJsonLd(baseUrl: string, locale: UiLocale) {
    const root = getRootSeo(locale);
    return {
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: "ARCR.cc",
        alternateName: ["ARCR", "ARC Raiders Viewer"],
        url: localizedUrl(baseUrl, "/", locale),
        description: root.description,
        inLanguage: locale,
    };
}

export function generatePageBreadcrumbJsonLd(baseUrl: string, pageKey: SeoPageKey, locale: UiLocale) {
    const page = getPageSeo(pageKey, locale);
    const items = [
        {
            "@type": "ListItem",
            position: 1,
            name: "ARCR.cc",
            item: localizedUrl(baseUrl, "/", locale),
        },
    ];

    if (pageKey !== "home") {
        items.push({
            "@type": "ListItem",
            position: 2,
            name: page.title,
            item: localizedUrl(baseUrl, page.path, locale),
        });
    }

    return {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: items,
    };
}
