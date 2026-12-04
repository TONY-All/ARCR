"use client";

import React from "react";
import LocalizedLink from "@/components/LocalizedLink";
import BrandLogo from "@/components/common/BrandLogo";
import { useI18n } from "@/contexts/I18nContext";
import { getAppVersion, getGitCommitSha } from "@/lib/app-version";

/* Footer links behave like navigation tabs: no glow, hover brightens the text. */
const LINK_CLASS =
    "focus-ring rounded-ar-sm type-ar-h6 text-ar-fg-muted transition-colors duration-ar-micro ease-ar-standard hover:text-ar-fg";

/**
 * Site footer (DESIGN.md 9.1): wordmark and the unofficial / not-affiliated
 * disclaimer on the left, links on the right, build version in mono below.
 */
export default function MainFooter() {
    const { t } = useI18n();
    const version = getAppVersion();
    const commit = getGitCommitSha();

    return (
        <footer className="mt-auto border-t border-ar-line px-4 pb-8 pt-10 sm:px-6">
            <div className="mx-auto flex max-w-[1440px] flex-col gap-8">
                <div className="flex flex-col justify-between gap-6 md:flex-row md:items-start">
                    <div className="flex max-w-2xl flex-col gap-3">
                        <BrandLogo className="h-5 w-auto self-start text-ar-fg" />
                        <p className="type-ar-h6 text-ar-fg-subtle">
                            {t("layout.footer.tagline")}
                        </p>
                        <p className="type-ar-details text-ar-fg-muted">
                            {t("layout.footer.disclaimer")}
                        </p>
                    </div>

                    <nav className="flex flex-wrap items-center gap-x-6 gap-y-3 md:justify-end md:pt-1">
                        <LocalizedLink href="/items" className={LINK_CLASS}>
                            {t("layout.footer.links.items")}
                        </LocalizedLink>
                        <LocalizedLink href="/loadout" className={LINK_CLASS}>
                            {t("layout.footer.links.loadout")}
                        </LocalizedLink>
                        <LocalizedLink href="/design-system" className={LINK_CLASS}>
                            {t("layout.footer.links.designSystem")}
                        </LocalizedLink>
                        <LocalizedLink href="/about" className={LINK_CLASS}>
                            {t("layout.footer.links.about")}
                        </LocalizedLink>
                    </nav>
                </div>

                <div className="flex items-center border-t border-ar-line-faint pt-4">
                    <p className="type-ar-mono text-xs text-ar-fg-muted">
                        {version} · {commit}
                    </p>
                </div>
            </div>
        </footer>
    );
}
