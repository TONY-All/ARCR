"use client";

import React from "react";
import { useI18n } from "@/contexts/I18nContext";
import { localizePath } from "@/lib/localized-path";

const SAFE_DOMAINS = ["arcr.cc", "star.moe", "pjsk.moe", "localhost", "127.0.0.1", "0.0.0.0"];

function isSafeHref(href: string): boolean {
    if (
        href.startsWith("/")
        || href.startsWith("#")
        || href.startsWith("mailto:")
        || href.startsWith("tel:")
    ) {
        return true;
    }

    try {
        const parsed = new URL(href);
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return false;
        const host = parsed.hostname.toLowerCase();
        return SAFE_DOMAINS.some((safe) => host === safe || host.endsWith(`.${safe}`));
    } catch {
        return false;
    }
}

export interface ExternalLinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
    href: string;
    direct?: boolean;
}

export default function ExternalLink({
    href,
    direct = false,
    children,
    ...props
}: ExternalLinkProps) {
    const { routeLocale } = useI18n();

    const finalHref = direct || isSafeHref(href)
        ? href
        : `${localizePath("/leave/", routeLocale)}?to=${encodeURIComponent(href)}`;

    return (
        <a
            href={finalHref}
            target="_blank"
            rel="noopener noreferrer"
            {...props}
        >
            {children}
        </a>
    );
}
