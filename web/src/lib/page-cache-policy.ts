const PUBLIC_CACHE_ROOTS = new Set([
    "about",
    "arcs",
    "calendar",
    "conditions",
    "crafting",
    "design-system",
    "items",
    "loadout",
    "maps",
    "progression",
    "quests",
    "ranked",
    "recycle",
    "skills",
    "tracker",
    "traders",
    "weapons",
]);

const PUBLIC_DETAIL_CACHE_ROOTS = new Set([
    "arcs",
    "items",
    "maps",
    "quests",
    "traders",
    "weapons",
]);

const LIST_ORIGIN_MAX_AGE_SECONDS = 3600;
const DETAIL_ORIGIN_MAX_AGE_SECONDS = 86400;
const STALE_WHILE_REVALIDATE_SECONDS = 604800;

export const CLIENT_HTML_CACHE_CONTROL = "public, max-age=60, s-maxage=3600";
export const ORIGIN_HTML_CACHE_HEADER = "X-Arcr-Origin-Cache";

export interface PublicPageCachePolicy {
    originCacheControl: string;
    kind: "list" | "detail";
}

export function getPublicPageCachePolicy(internalPath: string): PublicPageCachePolicy | null {
    const segments = internalPath.split("/").filter(Boolean);

    if (segments.length === 0) {
        return {
            kind: "list",
            originCacheControl: formatOriginCacheControl(LIST_ORIGIN_MAX_AGE_SECONDS),
        };
    }

    const root = segments[0];
    if (!PUBLIC_CACHE_ROOTS.has(root)) return null;
    if (segments.length > 1 && !PUBLIC_DETAIL_CACHE_ROOTS.has(root)) return null;

    const kind = segments.length > 1 ? "detail" : "list";
    const maxAge = kind === "detail" ? DETAIL_ORIGIN_MAX_AGE_SECONDS : LIST_ORIGIN_MAX_AGE_SECONDS;

    return {
        kind,
        originCacheControl: formatOriginCacheControl(maxAge),
    };
}

function formatOriginCacheControl(maxAge: number): string {
    return `max-age=${maxAge}, stale-while-revalidate=${STALE_WHILE_REVALIDATE_SECONDS}`;
}
