"use client";
import React, { useCallback } from "react";
import Link from "@/components/LocalizedLink";
import { usePathname } from "next/navigation";
import { findNavInfo, findGroupByHref, NAV_GROUPS, NAV_GROUP_LABEL_KEYS, NAV_ITEM_LABEL_KEYS } from "@/lib/navigation";
import { useBreadcrumb } from "@/contexts/BreadcrumbContext";
import { useI18n } from "@/contexts/I18nContext";
import { stripRouteLocale } from "@/lib/localized-path";
import { Icon, Menu, cn } from "@/components/md3";
import { mdKeyboardArrowDown } from "@/components/md3/icons";

function ExpandButton({
    ref,
    onClick,
    "aria-haspopup": ariaHaspopup,
    "aria-expanded": ariaExpanded,
    "aria-controls": ariaControls,
    ariaLabel,
}: {
    ref?: React.Ref<HTMLButtonElement>;
    onClick: () => void;
    "aria-haspopup": "menu";
    "aria-expanded": boolean;
    "aria-controls": string;
    ariaLabel: string;
}) {
    return (
        <button
            ref={ref}
            type="button"
            onClick={onClick}
            className={cn(
                "focus-ring relative flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-ar-fg-muted",
                // Navigation hover only brightens the text (README 10.4): no fill.
                "transition-colors duration-ar-micro ease-ar-standard hover:text-ar-fg",
                // Touch: a transparent 40px hit area around the 24px button (DESIGN.md 5.3).
                "pointer-coarse:after:absolute pointer-coarse:after:-inset-2 pointer-coarse:after:content-['']",
            )}
            aria-label={ariaLabel}
            aria-haspopup={ariaHaspopup}
            aria-expanded={ariaExpanded}
            aria-controls={ariaControls}
        >
            <Icon path={mdKeyboardArrowDown} size={16} className={cn("transition-transform duration-ar-fast ease-ar-standard motion-reduce:transition-none", ariaExpanded && "rotate-180")} />
        </button>
    );
}

/** Divider between levels: a 1×12 vertical line (DESIGN.md 9.1). */
function Separator() {
    // mx-1.5 + the row's 2px gap = the 8px rhythm on each side of the line.
    return <span aria-hidden="true" className="mx-1.5 h-3 w-px shrink-0 bg-ar-line" />;
}

/*
 * Level text: uppercase caption; links brighten on hover, the current page is fg.
 *
 * Overflow (the top bar gives the breadcrumb whatever room is left): labels,
 * buttons and dividers sit in one flex row so only the labels can shrink, and
 * the "switch group" / "switch page" buttons always stay whole. The page /
 * detail levels shrink first (huge shrink weight); the group label only gives
 * way once those reach their 2em floor. Labels end in an ellipsis; the full
 * names stay in each level's dropdown.
 */
const LEVEL = "min-w-[2em] truncate type-ar-caption uppercase";
const LEVEL_GROUP = "shrink";
const LEVEL_PAGE = "shrink-[9999]";
const LEVEL_LINK = "focus-ring rounded-ar-sm px-1 text-ar-fg-muted transition-colors duration-ar-micro ease-ar-standard hover:text-ar-fg";
const LEVEL_CURRENT = "px-1 text-ar-fg";

/**
 * Inline breadcrumb shown next to the top-bar logo.
 * Returns null on home or unmatched routes.
 * Text navigates directly; arrows open sibling navigation dropdowns.
 */
export default function Breadcrumb() {
    const pathname = usePathname();
    const { detailName, detailNode } = useBreadcrumb();
    const { t } = useI18n();

    const getGroupLabel = useCallback((href: string) => {
        return t(NAV_GROUP_LABEL_KEYS[href] ?? href);
    }, [t]);

    const getItemLabel = useCallback((href: string) => {
        return t(NAV_ITEM_LABEL_KEYS[href] ?? href);
    }, [t]);

    const routePathname = stripRouteLocale(pathname);
    if (routePathname === "/") return null;

    // Normalize pathname for comparisons.
    const norm = routePathname.endsWith("/") && routePathname !== "/"
        ? routePathname.slice(0, -1)
        : routePathname;

    // Summary group page.
    const groupMatch = findGroupByHref(routePathname);
    if (groupMatch) {
        return (
            <div className="flex min-w-0 items-center gap-0.5">
                <Separator />
                <span className={cn(LEVEL, LEVEL_GROUP, LEVEL_CURRENT)}>
                    {getGroupLabel(groupMatch.href)}
                </span>
                <Menu
                    items={NAV_GROUPS.map((g) => ({
                        key: g.href,
                        label: getGroupLabel(g.href),
                        href: g.href,
                        ariaCurrent: g.href === groupMatch.href ? "page" : undefined,
                        selected: g.href === groupMatch.href,
                    }))}
                    anchor={(props) => <ExpandButton {...props} ariaLabel={t("layout.breadcrumb.expandGroup")} />}
                />

                {/* Secondary navigation shortcut */}
                <Separator />
                <span className="shrink-0 px-1 type-ar-caption uppercase text-ar-fg-muted">…</span>
                <Menu
                    items={groupMatch.items.map((navItem) => ({
                        key: navItem.href,
                        label: getItemLabel(navItem.href),
                        href: navItem.href,
                    }))}
                    anchor={(props) => <ExpandButton {...props} ariaLabel={t("layout.breadcrumb.expandItems")} />}
                />
            </div>
        );
    }

    // Concrete navigation item page.
    const match = findNavInfo(routePathname);
    if (!match) return null;

    const { group, item } = match;
    const isDetailPage = norm !== item.href;
    const detail = detailNode || detailName;

    return (
        <div className="flex min-w-0 items-center gap-0.5">
            {/* First level: group label with dropdown. */}
            <Separator />
            <Link
                href={group.href}
                className={cn(LEVEL, LEVEL_GROUP, LEVEL_LINK)}
            >
                {getGroupLabel(group.href)}
            </Link>
            <Menu
                items={NAV_GROUPS.map((g) => ({
                    key: g.href,
                    label: getGroupLabel(g.href),
                    href: g.href,
                    ariaCurrent: g.href === group.href ? "page" : undefined,
                    selected: g.href === group.href,
                }))}
                anchor={(props) => <ExpandButton {...props} ariaLabel={t("layout.breadcrumb.expandGroup")} />}
            />

            {/* Second level: item label with dropdown. */}
            <Separator />
            {isDetailPage ? (
                <Link
                    href={item.href}
                    className={cn(LEVEL, LEVEL_PAGE, LEVEL_LINK)}
                >
                    {getItemLabel(item.href)}
                </Link>
            ) : (
                <span className={cn(LEVEL, LEVEL_PAGE, LEVEL_CURRENT)}>
                    {getItemLabel(item.href)}
                </span>
            )}
            <Menu
                items={group.items.map((navItem) => ({
                    key: navItem.href,
                    label: getItemLabel(navItem.href),
                    href: navItem.href,
                    ariaCurrent: navItem.href === item.href ? "page" : undefined,
                    selected: navItem.href === item.href,
                }))}
                anchor={(props) => <ExpandButton {...props} ariaLabel={t("layout.breadcrumb.expandItems")} />}
            />

            {/* Third level: detail label without dropdown. */}
            {isDetailPage && detail && (
                <>
                    <Separator />
                    <span className={cn(LEVEL, LEVEL_PAGE, LEVEL_CURRENT, "max-w-[120px] sm:max-w-[200px]")}>
                        {detail}
                    </span>
                </>
            )}
        </div>
    );
}
