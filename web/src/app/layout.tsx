// ARC typefaces (DESIGN.md 3.1): latin subset only, just the weights in use.
// CJK comes from the platform fonts (see styles/arc-tokens.css).
import "@fontsource/prompt/latin-700.css";
import "@fontsource/prompt/latin-900.css";
import "@fontsource/urbanist/latin-500.css";
import "@fontsource/urbanist/latin-700.css";
import "@fontsource/urbanist/latin-900.css";
import "@fontsource/barlow/latin-500.css";
import "@fontsource/barlow/latin-600.css";
import "@fontsource/barlow/latin-700.css";
import "@fontsource/jetbrains-mono/latin-700.css";
import "./globals.css";

import type { Viewport } from "next";
import React from "react";
import AppShell from "@/components/AppShell";
import RootHeadScripts from "@/components/RootHeadScripts";
import { UI_LOCALE_HTML_LANG } from "@/lib/i18n/locales";
import { serializeJsonLd } from "@/lib/json-ld";
import { uiLocaleToRouteLocale } from "@/lib/locale-routing";
import { generateRootMetadata, getRequestSeoLocale, getSiteBaseUrl } from "@/lib/seo-metadata";
import { generateWebsiteJsonLd } from "@/lib/structured-data";
import { ARC_PAGE_BACKGROUND } from "@/lib/colorScheme";

export const generateMetadata = generateRootMetadata;

export const viewport: Viewport = {
    width: "device-width",
    initialScale: 1,
    themeColor: [
        { media: "(prefers-color-scheme: light)", color: ARC_PAGE_BACKGROUND.light },
        { media: "(prefers-color-scheme: dark)", color: ARC_PAGE_BACKGROUND.dark },
    ],
};

/**
 * Synchronous inline bootstrap script preventing a first-paint flash of the
 * wrong theme, density or sidebar width before React hydration completes. It
 * also seeds html[data-input] (pointer | touch) so keyboard-only hints stay
 * hidden until lib/inputModality takes over.
 */
const THEME_BOOTSTRAP_SCRIPT = `(function(){try{var d=document.documentElement;var m=localStorage.getItem("arcr-color-scheme");var dark=m==="dark"||(m!=="light"&&window.matchMedia("(prefers-color-scheme: dark)").matches);var t=dark?"dark":"light";d.dataset.theme=t;d.style.colorScheme=t;if(localStorage.getItem("arcr-compact-density")==="true"){d.dataset.density="compact";}var c=localStorage.getItem("arcr-theme-cursor");if(c==="false"){d.dataset.themeCursor="off";}if(localStorage.getItem("arcr-sidebar-collapsed")==="true"){d.dataset.sidebar="collapsed";}}catch(e){}try{document.documentElement.dataset.input=window.matchMedia("(pointer: coarse)").matches?"touch":"pointer";}catch(e){}})();`;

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
