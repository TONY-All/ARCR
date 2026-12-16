"use client";

import React from "react";
import MainLayout from "@/components/MainLayout";
import { Button, Card } from "@/components/md3";
import { useI18n } from "@/contexts/I18nContext";
import { NAV_GROUPS, NAV_GROUP_LABEL_KEYS, NAV_ITEM_DESCRIPTION_KEYS, NAV_ITEM_LABEL_KEYS } from "@/lib/navigation";

/** Hero art: a game loading screen (T_UI_FE_LoadingScreen_005, from the client files). */
const HERO_BG = "url(/assets/backgrounds/T_UI_FE_LoadingScreen_005.webp)";

/** Sections listed on the home page; "系统与设计" stays in the footer. */
const HOME_GROUPS = NAV_GROUPS.filter((g) => g.href !== "/breadcrumb-system");

/**
 * Home (design system GUIDELINES 7, home template): site head → hero (H1 + one Body paragraph
 * + one amber button + one ghost button, 56 capsules) → sections (.ar-section, eyebrow + H3,
 * a --sm tertiary button on the right) holding cream cards on a 4-column grid → footer.
 * Phase 1 has no news, so the template's article and subscribe blocks are left out.
 */
export default function HomeClient() {
    const { t } = useI18n();

    return (
        <MainLayout>
            <section className="ar-hero" style={{ ["--bg" as string]: HERO_BG }} aria-labelledby="home-hero-title">
                <div className="ar-wrap">
                    <div className="ar-hero__body">
                        <span className="ar-eyebrow">{t("home.hero.eyebrow")}</span>
                        <h1 id="home-hero-title" className="type-ar-h1 text-ar-fg">{t("home.hero.title")}</h1>
                        <p className="type-ar-body">{t("home.hero.lead")}</p>
                        <div className="ar-hero__actions">
                            <Button href="/items" variant="filled" size="m">
                                {t("home.hero.ctaItems")}
                            </Button>
                            <Button href="/breadcrumb-database" variant="elevated" size="m">
                                {t("home.hero.ctaAll")}
                            </Button>
                        </div>
                    </div>
                </div>
            </section>

            {HOME_GROUPS.map((group, index) => (
                <section key={group.href} className="ar-section" aria-labelledby={`home-${group.href.slice(12)}`}>
                    <div className="ar-wrap">
                        <div className="ar-section__head">
                            <div>
                                <span className="ar-eyebrow">{String(index + 1).padStart(2, "0")}</span>
                                <h2 id={`home-${group.href.slice(12)}`} className="type-ar-h3 text-ar-fg">
                                    {t(NAV_GROUP_LABEL_KEYS[group.href])}
                                </h2>
                            </div>
                            <Button href={group.href} variant="tonal" size="s">
                                {t("common.action.open")}
                            </Button>
                        </div>
                        <div className="ar-grid ar-grid--4">
                            {group.items.map((item) => (
                                <Card key={item.href} href={item.href} variant="elevated" className="flex flex-col gap-2 px-5 pb-5 pt-4">
                                    {item.reserved && (
                                        <span className="type-ar-h6 text-ar-fg-muted">{t("common.placeholder.badge")}</span>
                                    )}
                                    <h3 className="type-ar-h4 text-ar-fg">{t(NAV_ITEM_LABEL_KEYS[item.href] ?? item.href)}</h3>
                                    <p className="type-ar-details text-ar-fg-subtle">{t(NAV_ITEM_DESCRIPTION_KEYS[item.href] ?? "")}</p>
                                </Card>
                            ))}
                        </div>
                    </div>
                </section>
            ))}
        </MainLayout>
    );
}
