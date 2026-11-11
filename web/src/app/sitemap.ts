import type { MetadataRoute } from "next";

import { getLocaleRouteConfig, SUPPORTED_ROUTE_LOCALES } from "@/lib/locale-routing";
import { SEO_ROUTES } from "@/lib/seo-routes";
import { getCanonicalOrigin } from "@/lib/site-origin";

export const dynamic = "force-static";

type ChangeFrequency = NonNullable<MetadataRoute.Sitemap[number]["changeFrequency"]>;

const CHANGE_FREQUENCY: Record<string, ChangeFrequency> = {
    home: "weekly",
    items: "daily",
    arcs: "weekly",
    maps: "weekly",
    traders: "weekly",
    loadout: "weekly",
    tracker: "weekly",
    about: "monthly",
};

export default function sitemap(): MetadataRoute.Sitemap {
    const origin = getCanonicalOrigin();
    const lastModified = new Date();

    return SEO_ROUTES.filter((route) => route.indexable).flatMap((route) =>
        SUPPORTED_ROUTE_LOCALES.map((routeLocale) => {
            const localizedPath = route.path === "/" ? `/${routeLocale}/` : `/${routeLocale}${route.path}`;
            return {
                url: new URL(localizedPath, origin).toString(),
                lastModified,
                changeFrequency: CHANGE_FREQUENCY[route.pageKey] ?? "monthly",
                priority: route.pageKey === "home" ? 1 : route.pageKey === "items" ? 0.9 : 0.7,
                alternates: {
                    languages: Object.fromEntries(
                        SUPPORTED_ROUTE_LOCALES.map((alternate) => [
                            getLocaleRouteConfig(alternate).htmlLang,
                            new URL(
                                route.path === "/" ? `/${alternate}/` : `/${alternate}${route.path}`,
                                origin,
                            ).toString(),
                        ]),
                    ),
                },
            };
        }),
    );
}
