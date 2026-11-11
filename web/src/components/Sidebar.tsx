"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import LocalizedLink from "@/components/LocalizedLink";
import BrandLogo from "@/components/common/BrandLogo";
import { Icon, IconButton, NavigationDrawerItem, NavigationRailItem, cn } from "@/components/md3";
import { mdClose, mdHome } from "@/components/md3/icons";
import { useI18n } from "@/contexts/I18nContext";
import { stripRouteLocale } from "@/lib/locale-routing";
import { md3EffectsDefault, md3SpatialDefault, reducedMotionFade } from "@/lib/motion";
import { NAV_GROUPS, NAV_GROUP_LABEL_KEYS, NAV_ITEM_LABEL_KEYS } from "@/lib/navigation";
import { useOverlay } from "@/components/md3/useOverlay";

interface SidebarProps {
    isOpen: boolean;
    onClose: () => void;
    isDesktopCollapsed: boolean;
}

export default function Sidebar({ isOpen, onClose, isDesktopCollapsed }: SidebarProps) {
    const pathname = usePathname() || "/";
    const { t } = useI18n();
    const reduced = useReducedMotion();
    const { overlayRef } = useOverlay(isOpen, onClose, { syncHistory: false });

    const internalPath = stripRouteLocale(pathname).internalPath.replace(/\/$/, "") || "/";

    const isActive = (href: string) => {
        const clean = href.replace(/\/$/, "") || "/";
        if (clean === "/") return internalPath === "/";
        return internalPath === clean || internalPath.startsWith(clean + "/");
    };

    return (
        <>
            {/* Desktop fixed glass rail / drawer */}
            <aside
                aria-label="Primary navigation"
                className={cn(
                    "glass fixed bottom-3 left-3 top-[calc(var(--app-bar-h)+0.75rem)] z-40 hidden flex-col overflow-hidden rounded-md3-xl lg:flex",
                    "w-[calc(var(--sidebar-w)-0.75rem)] transition-[width] duration-300 ease-md3-spatial",
                )}
            >
                <div className="scroll-edge flex-1 overflow-y-auto overflow-x-hidden px-2 py-3">
                    {isDesktopCollapsed ? (
                        <div className="flex flex-col items-center gap-1.5">
                            <NavigationRailItem
                                href="/"
                                icon={mdHome}
                                label={t("layout.breadcrumb.home")}
                                active={isActive("/")}
                            />
                            {NAV_GROUPS.flatMap((group) => group.items).map((item) => (
                                <NavigationRailItem
                                    key={item.href}
                                    href={item.href}
                                    icon={item.iconPath ?? mdHome}
                                    label={t(NAV_ITEM_LABEL_KEYS[item.href] ?? item.href)}
                                    active={isActive(item.href)}
                                />
                            ))}
                        </div>
                    ) : (
                        <div className="space-y-4">
                            <NavigationDrawerItem
                                href="/"
                                icon={mdHome}
                                label={t("layout.breadcrumb.home")}
                                active={isActive("/")}
                            />

                            {NAV_GROUPS.map((group) => (
                                <div key={group.href} className="space-y-0.5">
                                    <div className="px-4 pb-1 pt-2 type-label-m text-on-surface-variant">
                                        {t(NAV_GROUP_LABEL_KEYS[group.href] ?? group.href)}
                                    </div>
                                    {group.items.map((item) => (
                                        <NavigationDrawerItem
                                            key={item.href}
                                            href={item.href}
                                            icon={item.iconPath}
                                            label={t(NAV_ITEM_LABEL_KEYS[item.href] ?? item.href)}
                                            active={isActive(item.href)}
                                            badge={
                                                item.reserved ? (
                                                    <span className="rounded-full bg-surface-container-highest px-2 py-0.5 type-label-s text-on-surface-variant">
                                                        {t("common.placeholder.badge")}
                                                    </span>
                                                ) : undefined
                                            }
                                        />
                                    ))}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </aside>

            {/* Mobile modal navigation drawer */}
            <AnimatePresence>
                {isOpen && (
                    <div className="fixed inset-0 z-[75] lg:hidden">
                        <motion.div
                            aria-hidden="true"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={reduced ? reducedMotionFade : md3EffectsDefault}
                            onClick={onClose}
                            className="absolute inset-0 bg-scrim/40"
                        />
                        <motion.aside
                            ref={overlayRef}
                            role="dialog"
                            aria-modal="true"
                            aria-label="Mobile navigation"
                            tabIndex={-1}
                            initial={reduced ? { opacity: 0 } : { x: "-100%" }}
                            animate={reduced ? { opacity: 1 } : { x: 0 }}
                            exit={reduced ? { opacity: 0 } : { x: "-100%" }}
                            transition={reduced ? reducedMotionFade : md3SpatialDefault}
                            className="relative flex h-full w-72 max-w-[85vw] flex-col rounded-r-md3-xl bg-surface-container-low shadow-elev-3 outline-none"
                        >
                            <div className="flex h-16 shrink-0 items-center justify-between border-b border-outline-variant px-4">
                                <LocalizedLink
                                    href="/"
                                    onClick={onClose}
                                    className="flex items-center gap-2"
                                >
                                    <BrandLogo className="h-5 w-auto text-primary" />
                                    <span className="rounded-full bg-secondary-container px-1.5 py-0.5 font-mono text-[10px] font-semibold text-on-secondary-container">
                                        .CC
                                    </span>
                                </LocalizedLink>
                                <IconButton
                                    icon={mdClose}
                                    label={t("common.action.close")}
                                    onClick={onClose}
                                />
                            </div>

                            <div className="scroll-edge flex-1 space-y-4 overflow-y-auto px-3 py-4">
                                <NavigationDrawerItem
                                    href="/"
                                    icon={mdHome}
                                    label={t("layout.breadcrumb.home")}
                                    active={isActive("/")}
                                    onClick={onClose}
                                />
                                {NAV_GROUPS.map((group) => (
                                    <div key={group.href} className="space-y-0.5">
                                        <div className="flex items-center gap-2 px-4 pb-1 pt-2 type-label-m text-on-surface-variant">
                                            {group.iconPath && <Icon path={group.iconPath} size={16} />}
                                            <span>{t(NAV_GROUP_LABEL_KEYS[group.href] ?? group.href)}</span>
                                        </div>
                                        {group.items.map((item) => (
                                            <NavigationDrawerItem
                                                key={item.href}
                                                href={item.href}
                                                icon={item.iconPath}
                                                label={t(NAV_ITEM_LABEL_KEYS[item.href] ?? item.href)}
                                                active={isActive(item.href)}
                                                onClick={onClose}
                                                badge={
                                                    item.reserved ? (
                                                        <span className="rounded-full bg-surface-container-highest px-2 py-0.5 type-label-s text-on-surface-variant">
                                                            {t("common.placeholder.badge")}
                                                        </span>
                                                    ) : undefined
                                                }
                                            />
                                        ))}
                                    </div>
                                ))}
                            </div>
                        </motion.aside>
                    </div>
                )}
            </AnimatePresence>
        </>
    );
}
