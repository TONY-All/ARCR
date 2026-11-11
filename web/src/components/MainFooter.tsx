"use client";

import React from "react";
import LocalizedLink from "@/components/LocalizedLink";
import BrandLogo from "@/components/common/BrandLogo";
import { useI18n } from "@/contexts/I18nContext";
import { getAppVersion, getGitCommitSha } from "@/lib/app-version";

export default function MainFooter() {
    const { t } = useI18n();
    const version = getAppVersion();
    const commit = getGitCommitSha();

    return (
        <footer className="mt-auto border-t border-outline-variant/60 bg-surface-container-lowest/70 px-4 py-8 sm:px-6">
            <div className="mx-auto flex max-w-6xl flex-col gap-6">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div className="flex flex-col gap-1.5">
                        <div className="flex items-center gap-2">
                            <BrandLogo className="h-4 w-auto text-primary" />
                            <span className="font-mono text-xs font-semibold text-on-surface-variant">
                                ARCR.CC
                            </span>
                        </div>
                        <p className="type-body-s text-on-surface-variant">
                            {t("layout.footer.tagline")}
                        </p>
                    </div>

                    <nav className="flex flex-wrap items-center gap-x-5 gap-y-2 type-label-m text-on-surface-variant">
                        <LocalizedLink href="/items" className="transition-colors hover:text-primary">
                            {t("layout.footer.links.items")}
                        </LocalizedLink>
                        <LocalizedLink href="/loadout" className="transition-colors hover:text-primary">
                            {t("layout.footer.links.loadout")}
                        </LocalizedLink>
                        <LocalizedLink href="/design-system" className="transition-colors hover:text-primary">
                            {t("layout.footer.links.designSystem")}
                        </LocalizedLink>
                        <LocalizedLink href="/about" className="transition-colors hover:text-primary">
                            {t("layout.footer.links.about")}
                        </LocalizedLink>
                    </nav>
                </div>

                <div className="flex flex-col justify-between gap-2 border-t border-outline-variant/50 pt-4 type-body-s text-on-surface-variant sm:flex-row sm:items-center">
                    <p>{t("layout.footer.disclaimer")}</p>
                    <p className="shrink-0 font-mono text-xs text-outline">
                        {version} · {commit}
                    </p>
                </div>
            </div>
        </footer>
    );
}
