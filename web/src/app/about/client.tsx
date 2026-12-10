"use client";

import React from "react";
import BrandLogo from "@/components/common/BrandLogo";
import StarMoeLogo from "@/components/common/StarMoeLogo";
import ExternalLink from "@/components/ExternalLink";
import MainLayout from "@/components/MainLayout";
import { Button, Icon, PageContainer, PageHeader, cn } from "@/components/md3";
import { arEnter } from "@/components/md3/Patterns";
import { mdFilterList, mdLayers, mdPalette } from "@/components/md3/icons";
import { useI18n } from "@/contexts/I18nContext";

/* ==========================================================================
   About (DESIGN.md 9.2): article layout. Body copy capped at 720px, a sticky
   table of contents on the right from 1200px up. The header enters staggered
   (steps 0–2), then the first-screen blocks: the overview (3) and the table of
   contents (4). Nothing below the fold animates.
   ========================================================================== */

const PILLARS = [
    { id: "about-pillar-shell", key: "shell", icon: mdPalette },
    { id: "about-pillar-filter", key: "filter", icon: mdFilterList },
    { id: "about-pillar-overlay", key: "overlay", icon: mdLayers },
] as const;

/** Anchored headings clear the top bar when jumped to. */
const ANCHOR_OFFSET = "scroll-mt-[calc(var(--app-bar-h)+24px)]";

export default function AboutClient() {
    const { t } = useI18n();
    const overviewEnter = arEnter(3);
    const tocEnter = arEnter(4);

    return (
        <MainLayout>
            <PageContainer>
                <PageHeader
                    eyebrow={t("navigation.groups.system")}
                    title={t("about.title")}
                    description={t("about.subtitle")}
                />

                <div className="large:grid large:grid-cols-[minmax(0,720px)_minmax(0,220px)] large:justify-between large:gap-16">
                    <article className="max-w-[720px] space-y-12">
                        <section aria-labelledby="about-overview" className={cn("space-y-5", overviewEnter.className)} style={overviewEnter.style}>
                            <h2 id="about-overview" className={`type-ar-h3 text-ar-fg ${ANCHOR_OFFSET}`}>
                                {t("about.overviewTitle")}
                            </h2>
                            <BrandLogo className="h-8 w-auto text-ar-fg" />
                            <p className="type-ar-body-long text-ar-fg-subtle">{t("about.overviewBody")}</p>
                        </section>

                        <section aria-labelledby="about-pillars" className="space-y-6">
                            <h2 id="about-pillars" className={`type-ar-h3 text-ar-fg ${ANCHOR_OFFSET}`}>
                                {t("about.pillarsTitle")}
                            </h2>
                            <div className="divide-y divide-ar-line-faint border-y border-ar-line-faint">
                                {PILLARS.map((pillar) => (
                                    <div key={pillar.id} className="flex gap-4 py-6">
                                        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-ar-control text-ar-control-fg">
                                            <Icon path={pillar.icon} size={20} />
                                        </span>
                                        <div className="min-w-0 space-y-2">
                                            <h3 id={pillar.id} className={`type-ar-h4 text-ar-fg ${ANCHOR_OFFSET}`}>
                                                {t(`about.pillars.${pillar.key}.title`)}
                                            </h3>
                                            <p className="type-ar-body-long text-ar-fg-subtle">
                                                {t(`about.pillars.${pillar.key}.body`)}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </section>

                        <footer className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
                            <div className="flex flex-wrap gap-3">
                                <Button href="/items" variant="filled" size="m" icon={mdFilterList}>
                                    {t("home.hero.browseItems")}
                                </Button>
                                <Button href="/design-system" variant="elevated" size="m" icon={mdLayers}>
                                    {t("home.hero.openDesignSystem")}
                                </Button>
                            </div>

                            <div className="inline-flex items-center gap-2 type-ar-caption uppercase text-ar-fg-muted">
                                <span>{t("about.uiDesign")}</span>
                                <ExternalLink
                                    href="https://star.moe"
                                    className="focus-ring inline-flex items-center gap-1.5 rounded-ar-sm text-ar-fg-subtle transition-colors duration-ar-micro ease-ar-standard hover:text-ar-fg"
                                >
                                    <StarMoeLogo className="h-4 w-auto" />
                                    <span>StarMoe</span>
                                </ExternalLink>
                            </div>
                        </footer>
                    </article>

                    {/* Table of contents: wide windows only. */}
                    <aside className={cn("hidden large:block", tocEnter.className)} style={tocEnter.style}>
                        <nav aria-label={t("about.tocTitle")} className="sticky top-[calc(var(--app-bar-h)+24px)]">
                            <p className="mb-3 type-ar-h6 text-ar-fg-muted">{t("about.tocTitle")}</p>
                            <ol className="space-y-1 border-l border-ar-line-faint">
                                <li>
                                    <TocLink href="#about-overview">{t("about.overviewTitle")}</TocLink>
                                </li>
                                <li>
                                    <TocLink href="#about-pillars">{t("about.pillarsTitle")}</TocLink>
                                    <ol className="space-y-1">
                                        {PILLARS.map((pillar) => (
                                            <li key={pillar.id}>
                                                <TocLink href={`#${pillar.id}`} nested>
                                                    {t(`about.pillars.${pillar.key}.title`)}
                                                </TocLink>
                                            </li>
                                        ))}
                                    </ol>
                                </li>
                            </ol>
                        </nav>
                    </aside>
                </div>
            </PageContainer>
        </MainLayout>
    );
}

/** TOC entry: muted text that brightens on hover, like the navigation tabs (no glow). */
function TocLink({ href, nested, children }: { href: string; nested?: boolean; children: React.ReactNode }) {
    return (
        <a
            href={href}
            className={`-ml-px block border-l-2 border-transparent py-1 pr-2 text-ar-fg-muted transition-colors duration-ar-micro ease-ar-standard hover:border-ar-fg hover:text-ar-fg focus-visible:text-ar-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ar-fg ${
                nested ? "pl-7 type-ar-caption" : "pl-4 type-ar-details"
            }`}
        >
            {children}
        </a>
    );
}
