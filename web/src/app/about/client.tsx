"use client";

import React from "react";
import BrandLogo from "@/components/common/BrandLogo";
import MainLayout from "@/components/MainLayout";
import { Button, PageContainer, PageHeader, SectionCard } from "@/components/md3";
import { mdFilterList, mdInfo, mdLayers, mdPalette } from "@/components/md3/icons";
import { useI18n } from "@/contexts/I18nContext";

export default function AboutClient() {
    const { t } = useI18n();

    return (
        <MainLayout>
            <PageContainer>
                <div className="mx-auto max-w-4xl space-y-6">
                    <PageHeader
                        title={t("about.title")}
                        description={t("about.subtitle")}
                    />

                    <SectionCard title={t("about.overviewTitle")} icon={mdInfo}>
                        <div className="space-y-4">
                            <BrandLogo className="h-8 w-auto text-primary" />
                            <p className="type-body-l text-on-surface-variant">
                                {t("about.overviewBody")}
                            </p>
                        </div>
                    </SectionCard>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                        <SectionCard title={t("about.pillars.shell.title")} icon={mdPalette}>
                            <p className="type-body-m text-on-surface-variant">
                                {t("about.pillars.shell.body")}
                            </p>
                        </SectionCard>

                        <SectionCard title={t("about.pillars.filter.title")} icon={mdFilterList}>
                            <p className="type-body-m text-on-surface-variant">
                                {t("about.pillars.filter.body")}
                            </p>
                        </SectionCard>

                        <SectionCard title={t("about.pillars.overlay.title")} icon={mdLayers}>
                            <p className="type-body-m text-on-surface-variant">
                                {t("about.pillars.overlay.body")}
                            </p>
                        </SectionCard>
                    </div>

                    <div className="flex flex-wrap gap-3">
                        <Button href="/items" variant="filled" icon={mdFilterList}>
                            {t("home.hero.browseItems")}
                        </Button>
                        <Button href="/design-system" variant="tonal" icon={mdLayers}>
                            {t("home.hero.openDesignSystem")}
                        </Button>
                    </div>
                </div>
            </PageContainer>
        </MainLayout>
    );
}
