/**
 * ARCR.cc shared navigation configuration.
 * Used by Sidebar, Breadcrumb, BreadcrumbGroupPage, CommandPalette, and Home.
 */

import {
    mdAccountTree,
    mdAssignment,
    mdBackpack,
    mdBuild,
    mdCalculate,
    mdCalendarMonth,
    mdChecklist,
    mdInfo,
    mdLeaderboard,
    mdMap,
    mdMenuBook,
    mdMilitaryTech,
    mdPalette,
    mdPrecisionManufacturing,
    mdRecycling,
    mdStorefront,
    mdSwords,
    mdThunderstorm,
    mdTune,
} from "@/components/md3/icons";

export interface NavSubItemData {
    href: string;
    labelKey: string;
}

export interface NavItemData {
    href: string;
    iconPath?: string;
    reserved?: boolean;
    /** Second-level entries, shown under the item while its section is open. */
    children?: NavSubItemData[];
}

export interface NavGroupData {
    href: string;
    iconPath?: string;
    items: NavItemData[];
}

export const NAV_GROUP_LABEL_KEYS: Record<string, string> = {
    "/breadcrumb-database": "navigation.groups.database",
    "/breadcrumb-maps": "navigation.groups.maps",
    "/breadcrumb-tools": "navigation.groups.tools",
    "/breadcrumb-system": "navigation.groups.system",
};

export const NAV_ITEM_LABEL_KEYS: Record<string, string> = {
    "/items": "navigation.items.items.label",
    "/weapons": "navigation.items.weapons.label",
    "/arcs": "navigation.items.arcs.label",
    "/quests": "navigation.items.quests.label",
    "/traders": "navigation.items.traders.label",
    "/skills": "navigation.items.skills.label",
    "/progression": "navigation.items.progression.label",
    "/ranked": "navigation.items.ranked.label",
    "/maps": "navigation.items.maps.label",
    "/conditions": "navigation.items.conditions.label",
    "/calendar": "navigation.items.calendar.label",
    "/crafting": "navigation.items.crafting.label",
    "/tracker": "navigation.items.tracker.label",
    "/recycle": "navigation.items.recycle.label",
    "/loadout": "navigation.items.loadout.label",
    "/design-system": "navigation.items.designSystem.label",
    "/about": "navigation.items.about.label",
};

export const NAV_ITEM_DESCRIPTION_KEYS: Record<string, string> = {
    "/items": "navigation.items.items.description",
    "/weapons": "navigation.items.weapons.description",
    "/arcs": "navigation.items.arcs.description",
    "/quests": "navigation.items.quests.description",
    "/traders": "navigation.items.traders.description",
    "/skills": "navigation.items.skills.description",
    "/progression": "navigation.items.progression.description",
    "/ranked": "navigation.items.ranked.description",
    "/maps": "navigation.items.maps.description",
    "/conditions": "navigation.items.conditions.description",
    "/calendar": "navigation.items.calendar.description",
    "/crafting": "navigation.items.crafting.description",
    "/tracker": "navigation.items.tracker.description",
    "/recycle": "navigation.items.recycle.description",
    "/loadout": "navigation.items.loadout.description",
    "/design-system": "navigation.items.designSystem.description",
    "/about": "navigation.items.about.description",
};

export const NAV_GROUPS: NavGroupData[] = [
    {
        href: "/breadcrumb-database",
        iconPath: mdMenuBook,
        items: [
            { href: "/items", iconPath: mdBackpack },
            { href: "/weapons", iconPath: mdSwords, reserved: true },
            { href: "/arcs", iconPath: mdPrecisionManufacturing, reserved: true },
            {
                href: "/quests",
                iconPath: mdAssignment,
                children: [
                    { href: "/quests", labelKey: "navigation.items.quests.children.storylines" },
                    { href: "/quests/graph", labelKey: "navigation.items.quests.children.graph" },
                    { href: "/quests/other", labelKey: "navigation.items.quests.children.other" },
                ],
            },
            { href: "/traders", iconPath: mdStorefront },
            { href: "/skills", iconPath: mdAccountTree },
            { href: "/progression", iconPath: mdMilitaryTech, reserved: true },
            { href: "/ranked", iconPath: mdLeaderboard, reserved: true },
        ],
    },
    {
        href: "/breadcrumb-maps",
        iconPath: mdMap,
        items: [
            { href: "/maps", iconPath: mdMap, reserved: true },
            { href: "/conditions", iconPath: mdThunderstorm, reserved: true },
            { href: "/calendar", iconPath: mdCalendarMonth, reserved: true },
        ],
    },
    {
        href: "/breadcrumb-tools",
        iconPath: mdBuild,
        items: [
            { href: "/crafting", iconPath: mdCalculate, reserved: true },
            { href: "/tracker", iconPath: mdChecklist, reserved: true },
            { href: "/recycle", iconPath: mdRecycling, reserved: true },
            { href: "/loadout", iconPath: mdTune },
        ],
    },
    {
        href: "/breadcrumb-system",
        iconPath: mdPalette,
        items: [
            { href: "/design-system", iconPath: mdPalette },
            { href: "/about", iconPath: mdInfo },
        ],
    },
];

export const ALL_NAV_ITEMS: (NavItemData & { groupHref: string })[] = NAV_GROUPS.flatMap((group) =>
    group.items.map((item) => ({
        ...item,
        groupHref: group.href,
    }))
);

export function findNavInfo(pathname: string): { group: NavGroupData; item: NavItemData } | null {
    const clean = pathname.replace(/\/$/, "") || "/";
    for (const group of NAV_GROUPS) {
        for (const item of group.items) {
            if (clean === item.href || clean.startsWith(item.href + "/")) {
                return { group, item };
            }
        }
    }
    return null;
}

export function findGroupByHref(pathname: string): NavGroupData | null {
    const clean = pathname.replace(/\/$/, "");
    return NAV_GROUPS.find((g) => g.href === clean) || null;
}

/** The navigation group a path belongs to: one of its pages, or the group's own hub page. */
export function currentNavGroup(pathname: string): NavGroupData | null {
    return findNavInfo(pathname)?.group ?? findGroupByHref(pathname);
}

/** Where a page's title-bar back button leads: a group page → its hub, a hub → home. */
export function parentHref(pathname: string): string {
    const clean = pathname.replace(/\/$/, "") || "/";
    const info = findNavInfo(clean);
    if (info) return clean === info.item.href ? info.group.href : info.item.href;
    return "/";
}

function hrefMatches(path: string, href: string): boolean {
    const clean = href.replace(/\/$/, "") || "/";
    return clean === "/" ? path === "/" : path === clean || path.startsWith(clean + "/");
}

/** The second-level entry a path belongs to: the longest matching child href (quest details fall under the first). */
export function navChildFor(item: NavItemData, path: string): string | null {
    if (!item.children || !hrefMatches(path, item.href)) return null;
    let best: string | null = null;
    for (const c of item.children) if (hrefMatches(path, c.href) && (!best || c.href.length > best.length)) best = c.href;
    return best;
}
