"use client";

import React, { useEffect, useState } from "react";
import LocalizedLink from "@/components/LocalizedLink";
import Breadcrumb from "@/components/Breadcrumb";
import BrandLogo from "@/components/common/BrandLogo";
import { Icon, IconButton, KeyHint } from "@/components/md3";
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

/* Backplate (DESIGN.md 6.3): a band the height of the bar that fades out over
   the next 20px. Once content scrolls under the bar a deeper band fades in
   on top of it. */
const BAR_FADE = "1.25rem";
const bandStyle = (color: string): React.CSSProperties => ({
    backgroundImage: `linear-gradient(to bottom, ${color}, ${color} calc(100% - ${BAR_FADE}), transparent)`,
});

/**
 * Full-width top bar: sidebar toggle + wordmark + breadcrumb on the left, the
 * search pill in the middle, shortcut and settings buttons on the right.
 */
export default function MainNavbar({
    onOpenMobileMenu,
    onOpenSettings,
    onOpenSearch,
    onOpenShortcutsHelp,
    isDesktopCollapsed,
    onToggleDesktopSidebar,
}: MainNavbarProps) {
    const { t } = useI18n();
    const [isScrolled, setIsScrolled] = useState(false);

    useEffect(() => {
        const onScroll = () => setIsScrolled(window.scrollY > 0);
        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, []);

    return (
        <header
            data-scrolled={isScrolled ? "true" : "false"}
            className="group/bar pointer-events-none fixed inset-x-0 top-0 z-50"
        >
            {/* Backplate: decorative, lets clicks in the fade through to the page. */}
            <div
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-[calc(var(--app-bar-h)+1.25rem)]"
                style={bandStyle("var(--ar-c-bar-band)")}
            />
            <div
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-[calc(var(--app-bar-h)+1.25rem)] opacity-0 transition-opacity duration-ar-fast ease-ar-standard motion-reduce:transition-none group-data-[scrolled=true]/bar:opacity-100"
                style={bandStyle("var(--ar-c-bar-fade)")}
            />

            <nav className="pointer-events-auto relative flex h-[var(--app-bar-h)] items-center gap-2 px-2 sm:px-4">
                {/* Left: sidebar toggle + wordmark + breadcrumb */}
                <div className="flex min-w-0 flex-1 items-center gap-1 sm:basis-0 sm:gap-2">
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
                            tooltipShortcut="["
                            onClick={onToggleDesktopSidebar}
                        />
                    </div>

                    <LocalizedLink
                        href="/"
                        aria-label={t("layout.nav.home")}
                        className="focus-ring flex h-10 shrink-0 items-center rounded-ar-pill px-2 text-ar-fg"
                    >
                        <BrandLogo className="h-[18px] w-auto text-ar-fg sm:h-5" />
                    </LocalizedLink>

                    <div className="hidden min-w-0 overflow-hidden lg:block">
                        <Breadcrumb />
                    </div>
                </div>

                {/* Middle: search pill with the ⌘K keycap: the platform's modifier
                    (⌘K on Apple, Ctrl+K elsewhere), shown on fine pointers and
                    keyboards, hidden on touch input (README 12). */}
                <button
                    type="button"
                    onClick={onOpenSearch}
                    aria-label={t("layout.nav.searchShortcut")}
                    className="ar-glow ar-glow-pill focus-ring flex h-[var(--ar-h-button)] shrink-0 cursor-pointer items-center gap-3 rounded-ar-pill bg-ar-layer-2 pl-3 pr-3 text-ar-fg-muted shadow-[inset_0_0_0_1px_var(--ar-c-line-faint)] sm:w-[clamp(13rem,24vw,22rem)] sm:pl-4 sm:pr-2"
                >
                    <Icon path={mdSearch} size={20} className="text-ar-fg" />
                    <span className="hidden flex-1 truncate text-left type-ar-details sm:inline">{t("layout.nav.search")}</span>
                    <KeyHint combo="Mod+K" when="no-touch" className="hidden sm:inline-flex" />
                    <span className="ar-glow-fx" aria-hidden="true" />
                </button>

                {/* Right: shortcuts + settings */}
                <div className="flex items-center justify-end gap-1 sm:flex-1 sm:basis-0 sm:gap-2">
                    <div className="hidden sm:block">
                        <IconButton
                            icon={mdKeyboard}
                            variant="tonal"
                            label={t("layout.nav.shortcuts")}
                            onClick={onOpenShortcutsHelp}
                        />
                    </div>

                    <IconButton
                        icon={mdSettings}
                        variant="tonal"
                        label={t("layout.nav.settings")}
                        tooltipShortcut="Mod+,"
                        onClick={onOpenSettings}
                    />
                </div>
            </nav>
        </header>
    );
}
