import { NextRequest, NextResponse } from "next/server";

import { UI_LOCALE_STORAGE_KEY, resolveAcceptLanguageUiLocale, resolveUiLocale } from "@/lib/i18n/locales";
import { getLocaleRouteConfig, stripRouteLocale, uiLocaleToRouteLocale, type RouteLocale } from "@/lib/locale-routing";
import { buildLocalizedPathname } from "@/lib/localized-path";
import { CLIENT_HTML_CACHE_CONTROL, getPublicPageCachePolicy, ORIGIN_HTML_CACHE_HEADER } from "@/lib/page-cache-policy";

export const SEO_ROUTE_LOCALE_HEADER = "x-arcr-route-locale";

const NON_LOCALIZED_EXACT_PATHS = new Set([
    "/apple-icon.png",
    "/favicon.ico",
    "/icon.png",
    "/icon.svg",
    "/internal-healthz",
    "/internal-healthz/",
    "/logo.png",
    "/logo.svg",
    "/manifest.webmanifest",
    "/robots.txt",
    "/sitemap.xml",
]);

function isBypassedPath(pathname: string): boolean {
    if (NON_LOCALIZED_EXACT_PATHS.has(pathname)) return true;
    if (
        pathname.startsWith("/_next/")
        || pathname.startsWith("/api/")
        || pathname.startsWith("/data/")
    ) {
        return true;
    }

    const lastSegment = pathname.split("/").filter(Boolean).pop() ?? "";
    return /\.[a-z0-9]+$/i.test(lastSegment);
}

function resolveRequestRouteLocale(request: NextRequest): RouteLocale {
    const cookieValue = request.cookies.get(UI_LOCALE_STORAGE_KEY)?.value;
    const cookieLocale = resolveUiLocale(cookieValue);
    if (cookieLocale) return uiLocaleToRouteLocale(cookieLocale);

    const acceptLocale = resolveAcceptLanguageUiLocale(request.headers.get("accept-language"));
    return uiLocaleToRouteLocale(acceptLocale);
}

function withTrailingSlash(pathname: string): string {
    if (pathname === "/") return "/";
    return pathname.endsWith("/") ? pathname : `${pathname}/`;
}

function isNextInternalPageDataRequest(request: NextRequest): boolean {
    return Boolean(
        request.headers.get("rsc")
        || request.headers.get("next-router-prefetch")
        || request.headers.get("next-router-state-tree")
        || request.headers.get("x-nextjs-data")
        || request.nextUrl.searchParams.has("_rsc"),
    );
}

/**
 * Redirect to a same-origin path without ever leaking an internal container port or
 * reflecting an untrusted Host header.
 *
 * Next.js 16 parses every `Location` as an absolute URL and only then relativises it
 * against the request, so the header must be origin-qualified; the origin below is the
 * probe's own `nextUrl.origin` (the host the browser actually used: arcr.cc, localhost,
 * or an E2B preview URL), and the path is always ours.
 */
function relativeRedirect(request: NextRequest, locationPathAndSearch: string, status: 307 | 308, extraHeaders?: Record<string, string>): NextResponse {
    const safePath = locationPathAndSearch.startsWith("/") && !locationPathAndSearch.startsWith("//")
        ? locationPathAndSearch
        : `/${locationPathAndSearch.replace(/^\/+/, "")}`;

    return new NextResponse(null, {
        status,
        headers: {
            Location: new URL(safePath, request.nextUrl.origin).toString(),
            ...extraHeaders,
        },
    });
}

export function proxy(request: NextRequest) {
    const { pathname, search } = request.nextUrl;
    if (isBypassedPath(pathname)) return NextResponse.next();

    const parsed = stripRouteLocale(pathname);
    if (!parsed.routeLocale) {
        const routeLocale = resolveRequestRouteLocale(request);
        const localizedPathname = withTrailingSlash(buildLocalizedPathname(pathname, routeLocale));
        return relativeRedirect(request, `${localizedPathname}${search}`, 307, {
            "Cache-Control": "private, no-store",
            Vary: "Cookie, Accept-Language",
        });
    }

    const canonicalLocalizedPathname = withTrailingSlash(buildLocalizedPathname(parsed.internalPath, parsed.routeLocale));
    if (pathname !== canonicalLocalizedPathname) {
        return relativeRedirect(request, `${canonicalLocalizedPathname}${search}`, 308);
    }

    const localeConfig = getLocaleRouteConfig(parsed.routeLocale);
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set(SEO_ROUTE_LOCALE_HEADER, parsed.routeLocale);

    const internalPath = parsed.internalPath === "/" ? "/" : withTrailingSlash(parsed.internalPath);
    const rewriteUrl = request.nextUrl.clone();
    rewriteUrl.pathname = internalPath;

    const response = NextResponse.rewrite(rewriteUrl, {
        request: {
            headers: requestHeaders,
        },
    });

    const isDocumentRequest = (request.method === "GET" || request.method === "HEAD")
        && !isNextInternalPageDataRequest(request);
    const cachePolicy = isDocumentRequest ? getPublicPageCachePolicy(internalPath) : null;
    if (cachePolicy) {
        response.headers.set("Cache-Control", CLIENT_HTML_CACHE_CONTROL);
        response.headers.set(ORIGIN_HTML_CACHE_HEADER, cachePolicy.originCacheControl);
    } else if (!isNextInternalPageDataRequest(request)) {
        response.headers.set("Cache-Control", "private, no-cache, no-store, max-age=0, must-revalidate");
        response.headers.delete(ORIGIN_HTML_CACHE_HEADER);
    }

    response.cookies.set(UI_LOCALE_STORAGE_KEY, localeConfig.uiLocale, {
        path: "/",
        maxAge: 60 * 60 * 24 * 365,
        sameSite: "lax",
    });

    return response;
}

export const config = {
    matcher: ["/:path*"],
};
