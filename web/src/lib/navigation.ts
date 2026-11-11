/**
 * ARCR.cc shared navigation configuration.
 * Used by Sidebar, Breadcrumb, BreadcrumbGroupPage, CommandPalette, and Home.
 */

import {
    mdBackpack,
    mdBuild,
    mdChecklist,
    mdInfo,
    mdMap,
    mdPalette,
    mdPrecisionManufacturing,
    mdStorefront,
    mdStorage,
    mdTune,
} from "@/components/md3/icons";

export interface NavItemData {
    href: string;
    iconPath?: string;
    reserved?: boolean;
}

export interface NavGroupData {
    href: string;
    iconPath?: string;
    items: NavItemData[];
}

export const NAV_GROUP_LABEL_KEYS: Record<string, string> = {
    "/breadcrumb-database": "navigation.groups.database",
    "/breadcrumb-tools": "navigation.groups.tools",
    "/breadcrumb-system": "navigation.groups.system",
};

export const NAV_ITEM_LABEL_KEYS: Record<string, string> = {
    "/items": "navigation.items.items.label",
    "/arcs": "navigation.items.arcs.label",
    "/maps": "navigation.items.maps.label",
    "/traders": "navigation.items.traders.label",
    "/loadout": "navigation.items.loadout.label",
    "/tracker": "navigation.items.tracker.label",
    "/design-system": "navigation.items.designSystem.label",
    "/about": "navigation.items.about.label",
};

export const NAV_ITEM_DESCRIPTION_KEYS: Record<string, string> = {
    "/items": "navigation.items.items.description",
    "/arcs": "navigation.items.arcs.description",
    "/maps": "navigation.items.maps.description",
    "/traders": "navigation.items.traders.description",
    "/loadout": "navigation.items.loadout.description",
    "/tracker": "navigation.items.tracker.description",
    "/design-system": "navigation.items.designSystem.description",
    "/about": "navigation.items.about.description",
};

export const NAV_GROUPS: NavGroupData[] = [
    {
        href: "/breadcrumb-database",
        iconPath: mdStorage,
        items: [
            { href: "/items", iconPath: mdBackpack },
            { href: "/arcs", iconPath: mdPrecisionManufacturing, reserved: true },
            { href: "/maps", iconPath: mdMap, reserved: true },
            { href: "/traders", iconPath: mdStorefront, reserved: true },
        ],
    },
    {
        href: "/breadcrumb-tools",
        iconPath: mdBuild,
        items: [
            { href: "/loadout", iconPath: mdTune },
            { href: "/tracker", iconPath: mdChecklist, reserved: true },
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
