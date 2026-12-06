"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import ArcrLoader from "@/components/ArcrLoader";
import CommandPalette from "@/components/CommandPalette";
import FilterDrawer from "@/components/FilterDrawer";
import FilterTabHandle from "@/components/FilterTabHandle";
import KeyboardShortcutsHelp from "@/components/KeyboardShortcutsHelp";
import MainFooter from "@/components/MainFooter";
import MainNavbar from "@/components/MainNavbar";
import ScrollToTop from "@/components/ScrollToTop";
import SettingsPanel from "@/components/SettingsPanel";
import Sidebar from "@/components/Sidebar";
import { cn } from "@/components/md3";
import { useI18n } from "@/contexts/I18nContext";
import { useQuickFilterContext } from "@/contexts/QuickFilterContext";
import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts";
import { localizePath } from "@/lib/localized-path";
import { readSidebarCollapsed, writeSidebarCollapsed } from "@/lib/sidebarState";

interface MainLayoutProps {
    children: React.ReactNode;
    isLoading?: boolean;
    showLoader?: boolean;
    hideFooter?: boolean;
}

/**
 * ARCR.cc primary application shell (DESIGN.md 9.1):
 * - Blue-black page with the full-width top bar and its fading backplate
 * - Docked glass sidebar (collapsible on desktop) / modal drawer on mobile
 * - Responsive 3-mode universal FilterDrawer + FilterTabHandle as its only entry
 * - Unified CommandPalette, SettingsPanel, and KeyboardShortcutsHelp overlays
 */
export default function MainLayout({
    children,
    isLoading = false,
    showLoader = false,
    hideFooter = false,
}: MainLayoutProps) {
    const router = useRouter();
    const { routeLocale } = useI18n();
    const { hasFilters, isOpen: isFilterOpen } = useQuickFilterContext();

    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [isSearchOpen, setIsSearchOpen] = useState(false);
    const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
    const [isDesktopCollapsed, setIsDesktopCollapsed] = useState(false);

    useEffect(() => {
        // The width itself already follows html[data-sidebar] (bootstrap script);
        // this only syncs the rail / full content and the toggle's label.
        if (readSidebarCollapsed()) {
            setIsDesktopCollapsed(true);
        }
    }, []);

    const toggleDesktopSidebar = useCallback(() => {
        // html[data-sidebar] is the source of truth for the width, so derive the
        // next state from it, then persist and animate this one change.
        const next = document.documentElement.dataset.sidebar !== "collapsed";
        writeSidebarCollapsed(next, { animate: true });
        setIsDesktopCollapsed(next);
    }, []);

    const navigateTo = useCallback((path: string) => {
        const localized = localizePath(path, routeLocale);
        const withSlash = localized === "/" ? "/" : localized.endsWith("/") ? localized : `${localized}/`;
        router.push(withSlash);
    }, [routeLocale, router]);

    useKeyboardShortcuts(
        {
            onToggleSidebar: toggleDesktopSidebar,
            onToggleSettings: () => setIsSettingsOpen((v) => !v),
            onToggleSearch: () => setIsSearchOpen((v) => !v),
            onToggleShortcutsHelp: () => setIsShortcutsOpen((v) => !v),
            onNavigateBack: () => window.history.back(),
            onNavigateForward: () => window.history.forward(),
            onNavigateHome: () => navigateTo("/"),
            onNavigateItems: () => navigateTo("/items"),
            onNavigateArcs: () => navigateTo("/arcs"),
            onNavigateMaps: () => navigateTo("/maps"),
            onNavigateLoadout: () => navigateTo("/loadout"),
        },
        {
            disabled: isMobileMenuOpen || isSettingsOpen || isSearchOpen || isShortcutsOpen,
        },
    );

    // Compute xlarge (>= 1600px) left offset when the docked filter rail is mounted alongside Sidebar
    // The docked filter rail opening / closing animates the offset; sidebar
    // toggles animate it through html[data-sidebar-animating] (globals.css).
    const contentOffsetClasses = cn(
        "transition-[padding-left] duration-ar-standard ease-ar-standard motion-reduce:transition-none",
        hasFilters
            ? isFilterOpen
                ? "lg:pl-[calc(var(--sidebar-w)+0.75rem)] xlarge:pl-[calc(var(--sidebar-w)+var(--filter-drawer-w))]"
                : "lg:pl-[calc(var(--sidebar-w)+0.75rem)] xlarge:pl-[calc(var(--sidebar-w)+5rem)]"
            : "lg:pl-[calc(var(--sidebar-w)+0.75rem)]",
    );

    return (
        <div className="relative flex min-h-screen flex-col bg-ar-bg text-ar-fg">
            {showLoader && <ArcrLoader isLoading={isLoading} />}

            <MainNavbar
                onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
                onOpenSettings={() => setIsSettingsOpen(true)}
                onOpenSearch={() => setIsSearchOpen(true)}
                onOpenShortcutsHelp={() => setIsShortcutsOpen(true)}
                isDesktopCollapsed={isDesktopCollapsed}
                onToggleDesktopSidebar={toggleDesktopSidebar}
            />

            <Sidebar
                isOpen={isMobileMenuOpen}
                onClose={() => setIsMobileMenuOpen(false)}
                isDesktopCollapsed={isDesktopCollapsed}
            />

            <FilterDrawer isSidebarOpen={true} />
            <FilterTabHandle isSidebarOpen={!isDesktopCollapsed} />
            <ScrollToTop />

            <div data-sidebar-offset className={cn("flex min-h-screen flex-1 flex-col pt-[var(--app-bar-h)]", contentOffsetClasses)}>
                <main className="flex-1">{children}</main>
                {!hideFooter && <MainFooter />}
            </div>

            <SettingsPanel
                isOpen={isSettingsOpen}
                onClose={() => setIsSettingsOpen(false)}
            />
            <CommandPalette
                isOpen={isSearchOpen}
                onClose={() => setIsSearchOpen(false)}
            />
            <KeyboardShortcutsHelp
                isOpen={isShortcutsOpen}
                onClose={() => setIsShortcutsOpen(false)}
            />
        </div>
    );
}
