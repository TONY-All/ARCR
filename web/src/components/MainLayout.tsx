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

const SIDEBAR_COLLAPSED_STORAGE_KEY = "arcr-sidebar-collapsed";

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
        try {
            const saved = localStorage.getItem(SIDEBAR_COLLAPSED_STORAGE_KEY);
            if (saved !== null) {
                setIsDesktopCollapsed(saved === "true");
            }
        } catch {
            // ignore
        }
    }, []);

    const toggleDesktopSidebar = useCallback(() => {
        setIsDesktopCollapsed((prev) => {
            const next = !prev;
            try {
                localStorage.setItem(SIDEBAR_COLLAPSED_STORAGE_KEY, String(next));
            } catch {
                // ignore
            }
            return next;
        });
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
    const contentOffsetClasses = cn(
        "transition-[padding-left] duration-ar-standard ease-ar-standard",
        hasFilters
            ? isFilterOpen
                ? "lg:pl-[calc(var(--sidebar-w)+0.75rem)] xlarge:pl-[calc(var(--sidebar-w)+var(--filter-drawer-w))]"
                : "lg:pl-[calc(var(--sidebar-w)+0.75rem)] xlarge:pl-[calc(var(--sidebar-w)+5rem)]"
            : "lg:pl-[calc(var(--sidebar-w)+0.75rem)]",
    );

    return (
        <div
            style={{
                "--sidebar-w": isDesktopCollapsed ? "5.25rem" : "17.25rem",
            } as React.CSSProperties}
            className="relative flex min-h-screen flex-col bg-ar-bg text-ar-fg"
        >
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

            <div className={cn("flex min-h-screen flex-1 flex-col pt-[var(--app-bar-h)]", contentOffsetClasses)}>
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
