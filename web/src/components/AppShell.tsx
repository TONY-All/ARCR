"use client";

import React from "react";
import { BreadcrumbProvider } from "@/contexts/BreadcrumbContext";
import { I18nProvider } from "@/contexts/I18nContext";
import { QuickFilterProvider } from "@/contexts/QuickFilterContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import type { UiLocale } from "@/lib/i18n/locales";
import type { RouteLocale } from "@/lib/locale-routing";

interface AppShellProps {
    children: React.ReactNode;
    initialLocale: UiLocale;
    initialRouteLocale: RouteLocale;
}

export default function AppShell({
    children,
    initialLocale,
    initialRouteLocale,
}: AppShellProps) {
    return (
        <I18nProvider initialLocale={initialLocale} initialRouteLocale={initialRouteLocale}>
            <ThemeProvider>
                <BreadcrumbProvider>
                    <QuickFilterProvider>{children}</QuickFilterProvider>
                </BreadcrumbProvider>
            </ThemeProvider>
        </I18nProvider>
    );
}
