export type SeoPageKey =
    | "home"
    | "items"
    | "arcs"
    | "maps"
    | "traders"
    | "loadout"
    | "tracker"
    | "weapons"
    | "quests"
    | "skills"
    | "progression"
    | "ranked"
    | "conditions"
    | "calendar"
    | "crafting"
    | "recycle"
    | "designSystem"
    | "about"
    | "leave"
    | "breadcrumbDatabase"
    | "breadcrumbMaps"
    | "breadcrumbTools"
    | "breadcrumbSystem";

export interface SeoRouteDefinition {
    path: string;
    pageKey: SeoPageKey;
    indexable: boolean;
}

export function normalizeSeoPath(path: string): string {
    const clean = (path || "/").trim();
    if (clean === "/") return "/";
    return `/${clean.replace(/^\/+|\/+$/g, "")}/`;
}

export const SEO_ROUTES: readonly SeoRouteDefinition[] = [
    { path: "/", pageKey: "home", indexable: true },
    { path: "/items/", pageKey: "items", indexable: true },
    { path: "/arcs/", pageKey: "arcs", indexable: true },
    { path: "/maps/", pageKey: "maps", indexable: true },
    { path: "/traders/", pageKey: "traders", indexable: true },
    { path: "/loadout/", pageKey: "loadout", indexable: true },
    { path: "/tracker/", pageKey: "tracker", indexable: true },
    { path: "/weapons/", pageKey: "weapons", indexable: true },
    { path: "/quests/", pageKey: "quests", indexable: true },
    { path: "/skills/", pageKey: "skills", indexable: true },
    { path: "/progression/", pageKey: "progression", indexable: true },
    { path: "/ranked/", pageKey: "ranked", indexable: true },
    { path: "/conditions/", pageKey: "conditions", indexable: true },
    { path: "/calendar/", pageKey: "calendar", indexable: true },
    { path: "/crafting/", pageKey: "crafting", indexable: true },
    { path: "/recycle/", pageKey: "recycle", indexable: true },
    { path: "/design-system/", pageKey: "designSystem", indexable: false },
    { path: "/about/", pageKey: "about", indexable: true },
    { path: "/leave/", pageKey: "leave", indexable: false },
    { path: "/breadcrumb-database/", pageKey: "breadcrumbDatabase", indexable: false },
    { path: "/breadcrumb-maps/", pageKey: "breadcrumbMaps", indexable: false },
    { path: "/breadcrumb-tools/", pageKey: "breadcrumbTools", indexable: false },
    { path: "/breadcrumb-system/", pageKey: "breadcrumbSystem", indexable: false },
];

export function findSeoRouteByPageKey(pageKey: SeoPageKey): SeoRouteDefinition | undefined {
    return SEO_ROUTES.find((route) => route.pageKey === pageKey);
}

export function findSeoRouteByPath(path: string): SeoRouteDefinition | undefined {
    const normalized = normalizeSeoPath(path);
    return SEO_ROUTES.find((route) => route.path === normalized);
}

export function isIndexableSeoPath(path: string): boolean {
    return findSeoRouteByPath(path)?.indexable ?? false;
}
