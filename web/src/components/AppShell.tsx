"use client";

import React, { useEffect } from "react";
import AppFrame from "@/components/AppFrame";
import { BreadcrumbProvider } from "@/contexts/BreadcrumbContext";
import { I18nProvider } from "@/contexts/I18nContext";
import { QuickFilterProvider } from "@/contexts/QuickFilterContext";
import { SnackbarProvider } from "@/contexts/SnackbarContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import type { UiLocale } from "@/lib/i18n/locales";
import { installInputModality } from "@/lib/inputModality";
import type { RouteLocale } from "@/lib/locale-routing";
import { installUiSoundDelegation } from "@/lib/uiSound";

interface AppShellProps {
    children: React.ReactNode;
    initialLocale: UiLocale;
    initialRouteLocale: RouteLocale;
}

/**
 * Installs the document-level listeners shared by the whole app exactly once:
 * input modality (html[data-input]) and the UI sound delegation (silent unless
 * the user enables "UI sound" in Settings).
 */
function useGlobalInteractionListeners(): void {
    useEffect(() => {
        const uninstallModality: unknown = installInputModality();
        const uninstallSound = installUiSoundDelegation();
        return () => {
            if (typeof uninstallModality === "function") uninstallModality();
            uninstallSound();
        };
    }, []);
}

export default function AppShell({
    children,
    initialLocale,
    initialRouteLocale,
}: AppShellProps) {
    useGlobalInteractionListeners();

    return (
        <I18nProvider initialLocale={initialLocale} initialRouteLocale={initialRouteLocale}>
            <ThemeProvider>
                <SnackbarProvider>
                    <BreadcrumbProvider>
                        <QuickFilterProvider>
                            <AppFrame>{children}</AppFrame>
                        </QuickFilterProvider>
                    </BreadcrumbProvider>
                </SnackbarProvider>
            </ThemeProvider>
        </I18nProvider>
    );
}
