"use client";

import React from "react";
import LocalizedLink from "@/components/LocalizedLink";
import Breadcrumb from "@/components/Breadcrumb";
import BrandLogo from "@/components/common/BrandLogo";
import { Icon, IconButton, cn } from "@/components/md3";
import { mdKeyboard, mdMenu, mdMenuOpen, mdSearch, mdSettings } from "@/components/md3/icons";
import { useI18n } from "@/contexts/I18nContext";

interface MainNavbarProps {
    onOpenMobileMenu: () => void;
    onOpenSettings: () => void;
    onOpenSearch: () => void;
    onOpenShortcutsHelp: () => void;
    isDesktopCollapsed: boolean;
    onToggleDesktopSidebar: () => void;
}

export default function MainNavbar({
    onOpenMobileMenu,
    onOpenSettings,
    onOpenSearch,
    onOpenShortcutsHelp,
    isDesktopCollapsed,
    onToggleDesktopSidebar,
}: MainNavbarProps) {
    const { t } = useI18n();

    return (
        <header className="pointer-events-none fixed inset-x-0 top-0 z-50 px-2 pt-2 sm:px-3">
            <nav className="glass pointer-events-auto flex h-14 items-center justify-between gap-2 rounded-full px-2 sm:px-3">
                {/* Left: sidebar toggle + theme-reactive ARCR wordmark + breadcrumb */}
                <div className="flex min-w-0 items-center gap-1 sm:gap-1.5">
                    <div className="lg:hidden">
                        <IconButton
                            icon={mdMenu}
                            label={t("layout.nav.openMenu")}
                            onClick={onOpenMobileMenu}
                        />
                    </div>
                    <div className="hidden lg:block">
                        <IconButton
                            icon={isDesktopCollapsed ? mdMenu : mdMenuOpen}
                            label={isDesktopCollapsed ? t("layout.nav.expandSidebar") : t("layout.nav.collapseSidebar")}
                            onClick={onToggleDesktopSidebar}
                        />
                    </div>

                    <LocalizedLink
                        href="/"
                        aria-label={t("layout.nav.home")}
                        className="focus-ring state-layer flex h-10 shrink-0 items-center gap-1.5 rounded-full px-2.5"
                    >
                        <BrandLogo className="h-[18px] w-auto text-primary sm:h-5" />
                        <span className="hidden rounded-full bg-secondary-container px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-on-secondary-container sm:inline-block">
                            .CC
                        </span>
                    </LocalizedLink>

                    <div className="hidden min-w-0 md:block">
                        <Breadcrumb />
                    </div>
                </div>

                {/* Right: search capsule + shortcuts + settings */}
                <div className="flex shrink-0 items-center gap-1">
                    <button
                        type="button"
                        onClick={onOpenSearch}
                        aria-label={t("layout.nav.searchShortcut")}
                        className={cn(
                            "state-layer focus-ring flex h-10 cursor-pointer items-center gap-2.5 rounded-full",
                            "bg-surface-container-high/75 px-3 text-on-surface-variant transition-colors hover:text-on-surface",
                            "sm:min-w-[12rem] sm:justify-between",
                        )}
                    >
                        <span className="flex items-center gap-2">
                            <Icon path={mdSearch} size={20} />
                            <span className="hidden type-body-m sm:inline">{t("layout.nav.search")}</span>
                        </span>
                        <kbd className="hidden rounded-md3-xs border border-outline-variant px-1.5 py-0.5 font-mono text-[11px] text-on-surface-variant sm:inline-block">
                            ⌘K
                        </kbd>
                    </button>

                    <div className="hidden sm:block">
                        <IconButton
                            icon={mdKeyboard}
                            label={t("layout.nav.shortcuts")}
                            onClick={onOpenShortcutsHelp}
                        />
                    </div>

                    <IconButton
                        icon={mdSettings}
                        label={t("layout.nav.settings")}
                        onClick={onOpenSettings}
                    />
                </div>
            </nav>
        </header>
    );
}
