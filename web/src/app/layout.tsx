import "@fontsource-variable/roboto-flex";
import "./globals.css";

import type { Viewport } from "next";
import React from "react";
import AppShell from "@/components/AppShell";
import RootHeadScripts from "@/components/RootHeadScripts";
import { UI_LOCALE_HTML_LANG } from "@/lib/i18n/locales";
import { serializeJsonLd } from "@/lib/json-ld";
import { uiLocaleToRouteLocale } from "@/lib/locale-routing";
import { MD3_DEFAULT_SURFACE } from "@/styles/md3-default-surface.generated";
import { generateRootMetadata, getRequestSeoLocale, getSiteBaseUrl } from "@/lib/seo-metadata";
import { generateWebsiteJsonLd } from "@/lib/structured-data";
import { DEFAULT_SEED_ID } from "@/lib/theme-seeds";

export const generateMetadata = generateRootMetadata;

export const viewport: Viewport = {
    width: "device-width",
    initialScale: 1,
    themeColor: [
        { media: "(prefers-color-scheme: light)", color: MD3_DEFAULT_SURFACE.light },
        { media: "(prefers-color-scheme: dark)", color: MD3_DEFAULT_SURFACE.dark },
    ],
};

/**
 * Synchronous inline bootstrap script preventing first-paint flash of wrong
 * theme or seed before React hydration completes.
 */
const THEME_BOOTSTRAP_SCRIPT = `(function(){try{var d=document.documentElement;var m=localStorage.getItem("arcr-color-scheme");var dark=m==="dark"||(m!=="light"&&window.matchMedia("(prefers-color-scheme: dark)").matches);var t=dark?"dark":"light";d.dataset.theme=t;d.style.colorScheme=t;var s=localStorage.getItem("arcr-theme-seed");if(s){d.dataset.seed=s;}var c=localStorage.getItem("arcr-theme-cursor");if(c==="false"){d.dataset.themeCursor="off";}}catch(e){}})();`;

export default async function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const initialLocale = await getRequestSeoLocale();
    const initialRouteLocale = uiLocaleToRouteLocale(initialLocale);
    const websiteJsonLd = serializeJsonLd(generateWebsiteJsonLd(getSiteBaseUrl(), initialLocale));

    return (
        <html
            lang={UI_LOCALE_HTML_LANG[initialLocale]}
            data-ui-locale={initialLocale}
            data-seed={DEFAULT_SEED_ID}
            data-theme="dark"
            suppressHydrationWarning
        >
            <body>
                <RootHeadScripts
                    themeScript={THEME_BOOTSTRAP_SCRIPT}
                    websiteJsonLd={websiteJsonLd}
                />
                <AppShell
                    initialLocale={initialLocale}
                    initialRouteLocale={initialRouteLocale}
                >
                    {children}
                </AppShell>
            </body>
        </html>
    );
}
