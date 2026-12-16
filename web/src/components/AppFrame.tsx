"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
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
import { toggleSidebarCollapsed, useSidebarCollapsed } from "@/lib/sidebarState";
import { OPEN_SEARCH_EVENT } from "@/lib/uiEvents";

interface AppFrameProps {
    children: React.ReactNode;
}

/**
 * ARCR.cc primary application shell (DESIGN.md 9.1):
 * - Blue-black page with the full-width top bar and its fading backplate
 * - Docked glass sidebar (collapsible on desktop) / modal drawer on mobile
 * - Responsive 3-mode universal FilterDrawer + FilterTabHandle as its only entry
 * - Unified CommandPalette, SettingsPanel, and KeyboardShortcutsHelp overlays
 *
 * Mounted once in the root layout (AppShell) and kept across navigations:
 * only the page inside <main> changes, so the bars, their icons and the
 * sidebar's selection frame are never torn down and rebuilt.
 */
export default function AppFrame({ children }: AppFrameProps) {
    const router = useRouter();
    const { routeLocale } = useI18n();
    const { hasFilters, isOpen: isFilterOpen } = useQuickFilterContext();

    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [isSearchOpen, setIsSearchOpen] = useState(false);
    const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
    // html[data-sidebar] (written by the bootstrap script before first paint)
    // is the source of truth, read through an external store, so the first
    // render is already collapsed, with no expand-then-collapse. Only an explicit toggle animates the width.
    const isDesktopCollapsed = useSidebarCollapsed();

    const navigateTo = useCallback((path: string) => {
        const localized = localizePath(path, routeLocale);
        const withSlash = localized === "/" ? "/" : localized.endsWith("/") ? localized : `${localized}/`;
        router.push(withSlash);
    }, [routeLocale, router]);

    // Pages (e.g. the 404) ask the shell to open the command palette; cancelling
    // the event tells the sender it was handled, so it skips its fallback.
    useEffect(() => {
        const onOpenSearch = (event: Event) => {
            event.preventDefault();
            setIsSearchOpen(true);
        };
        window.addEventListener(OPEN_SEARCH_EVENT, onOpenSearch);
        return () => window.removeEventListener(OPEN_SEARCH_EVENT, onOpenSearch);
    }, []);

    useKeyboardShortcuts(
        {
            onToggleSidebar: toggleSidebarCollapsed,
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
            // The shell's own overlays toggle themselves; any other modal (item
            // detail, filter sheet) is handled inside the hook.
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
            <MainNavbar
                onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
                onOpenSettings={() => setIsSettingsOpen(true)}
                onOpenSearch={() => setIsSearchOpen(true)}
                onOpenShortcutsHelp={() => setIsShortcutsOpen(true)}
                onToggleDesktopSidebar={toggleSidebarCollapsed}
            />

            <Sidebar
                isOpen={isMobileMenuOpen}
                onClose={() => setIsMobileMenuOpen(false)}
            />

            <FilterDrawer isSidebarOpen={true} />
            <FilterTabHandle isSidebarOpen={!isDesktopCollapsed} />
            <ScrollToTop />

            <div data-sidebar-offset className={cn("flex min-h-screen flex-1 flex-col pt-[var(--app-bar-h)]", contentOffsetClasses)}>
                <main className="flex-1">{children}</main>
                <MainFooter />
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
