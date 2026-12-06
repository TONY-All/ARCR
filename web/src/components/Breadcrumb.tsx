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
                "focus-ring relative flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-ar-fg-muted",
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
    return <span aria-hidden="true" className="mx-1 h-3 w-px shrink-0 bg-ar-line" />;
}

/* Level text: uppercase caption; links brighten on hover, the current page is fg. */
const LEVEL = "shrink-0 type-ar-caption uppercase";
const LEVEL_LINK = cn(LEVEL, "focus-ring rounded-ar-sm px-1 text-ar-fg-muted transition-colors duration-ar-micro ease-ar-standard hover:text-ar-fg");
const LEVEL_CURRENT = cn(LEVEL, "px-1 text-ar-fg");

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
            <div className="flex items-center min-w-0 gap-1">
                <Separator />
                <div className="relative flex items-center gap-0.5">
                    <span className={LEVEL_CURRENT}>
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
                </div>

                {/* Secondary navigation shortcut */}
                <Separator />
                <div className="relative flex items-center gap-0.5">
                    <span className={cn(LEVEL, "px-1 text-ar-fg-muted")}>…</span>
                    <Menu
                        items={groupMatch.items.map((navItem) => ({
                            key: navItem.href,
                            label: getItemLabel(navItem.href),
                            href: navItem.href,
                        }))}
                        anchor={(props) => <ExpandButton {...props} ariaLabel={t("layout.breadcrumb.expandItems")} />}
                    />
                </div>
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
        <div className="flex items-center min-w-0 gap-1">
            {/* First level: group label with dropdown. */}
            <Separator />
            <div className="relative flex items-center gap-0.5">
                    <Link
                        href={group.href}
                        className={LEVEL_LINK}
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
            </div>

            {/* Second level: item label with dropdown. */}
            <Separator />
            <div className="relative flex items-center gap-0.5">
                {isDetailPage ? (
                    <Link
                        href={item.href}
                        className={LEVEL_LINK}
                    >
                        {getItemLabel(item.href)}
                    </Link>
                ) : (
                    <span className={LEVEL_CURRENT}>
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
            </div>

            {/* Third level: detail label without dropdown. */}
            {isDetailPage && detail && (
                <>
                    <Separator />
                    <span className="inline-block max-w-[120px] truncate px-1 align-middle type-ar-caption uppercase text-ar-fg sm:max-w-[200px]">
                        {detail}
                    </span>
                </>
            )}
        </div>
    );
}
