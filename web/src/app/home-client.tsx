"use client";

import React, { useEffect, useState } from "react";
import BrandLogo from "@/components/common/BrandLogo";
import MainLayout from "@/components/MainLayout";
import {
    Banner,
    Button,
    Card,
    Chip,
    Dialog,
    Icon,
    IconButton,
    PageContainer,
    SectionCard,
    Switch,
} from "@/components/md3";
import {
    mdArrowDownward,
    mdArrowForward,
    mdArrowUpward,
    mdBackpack,
    mdFilterList,
    mdInfo,
    mdLayers,
    mdPalette,
    mdRestartAlt,
    mdTune,
} from "@/components/md3/icons";
import { useI18n } from "@/contexts/I18nContext";
import { ALL_NAV_ITEMS, NAV_GROUP_LABEL_KEYS, NAV_ITEM_DESCRIPTION_KEYS, NAV_ITEM_LABEL_KEYS } from "@/lib/navigation";

type HomeSectionId = "modules" | "architecture" | "status";

interface HomeSectionPref {
    id: HomeSectionId;
    visible: boolean;
}

const HOME_SECTIONS_STORAGE_KEY = "arcr_home_sections_v1";

const DEFAULT_SECTIONS: HomeSectionPref[] = [
    { id: "modules", visible: true },
    { id: "architecture", visible: true },
    { id: "status", visible: true },
];

export default function HomeClient() {
    const { t } = useI18n();
    const [sections, setSections] = useState<HomeSectionPref[]>(DEFAULT_SECTIONS);
    const [isCustomizeOpen, setIsCustomizeOpen] = useState(false);

    useEffect(() => {
        try {
            const raw = localStorage.getItem(HOME_SECTIONS_STORAGE_KEY);
            if (!raw) return;
            const parsed = JSON.parse(raw) as HomeSectionPref[];
            if (Array.isArray(parsed) && parsed.length === DEFAULT_SECTIONS.length) {
                setSections(parsed);
            }
        } catch {
            // ignore
        }
    }, []);

    const updateSections = (next: HomeSectionPref[]) => {
        setSections(next);
        try {
            localStorage.setItem(HOME_SECTIONS_STORAGE_KEY, JSON.stringify(next));
        } catch {
            // ignore
        }
    };

    const moveSection = (index: number, delta: -1 | 1) => {
        const target = index + delta;
        if (target < 0 || target >= sections.length) return;
        const copy = [...sections];
        const [item] = copy.splice(index, 1);
        copy.splice(target, 0, item);
        updateSections(copy);
    };

    const toggleSection = (id: HomeSectionId, visible: boolean) => {
        updateSections(sections.map((s) => (s.id === id ? { ...s, visible } : s)));
    };

    const renderSection = (id: HomeSectionId) => {
        switch (id) {
            case "modules":
                return (
                    <section key="modules" className="space-y-4">
                        <div className="flex items-end justify-between gap-4">
                            <div>
                                <h2 className="type-title-l text-on-surface">{t("home.sections.modules.title")}</h2>
                                <p className="type-body-m text-on-surface-variant">
                                    {t("home.sections.modules.subtitle")}
                                </p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                            {ALL_NAV_ITEMS.map((item) => (
                                <Card
                                    key={item.href}
                                    href={item.href}
                                    variant="filled"
                                    interactive
                                    className="group flex flex-col justify-between gap-4 p-5"
                                >
                                    <div className="space-y-2.5">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="flex h-10 w-10 items-center justify-center rounded-md3-md bg-secondary-container text-on-secondary-container transition-colors group-hover:bg-primary-container group-hover:text-on-primary-container">
                                                <Icon path={item.iconPath ?? mdBackpack} size={22} />
                                            </span>
                                            {item.reserved && (
                                                <span className="rounded-full bg-surface-container-highest px-2.5 py-0.5 type-label-s text-on-surface-variant">
                                                    {t("common.placeholder.badge")}
                                                </span>
                                            )}
                                        </div>
                                        <div>
                                            <div className="type-label-s text-on-surface-variant">
                                                {t(NAV_GROUP_LABEL_KEYS[item.groupHref] ?? item.groupHref)}
                                            </div>
                                            <h3 className="mt-0.5 type-title-m text-on-surface transition-colors group-hover:text-primary">
                                                {t(NAV_ITEM_LABEL_KEYS[item.href] ?? item.href)}
                                            </h3>
                                            <p className="mt-1 type-body-s text-on-surface-variant">
                                                {t(NAV_ITEM_DESCRIPTION_KEYS[item.href] ?? "")}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-1 type-label-m text-primary">
                                        <span>{t("common.action.open")}</span>
                                        <Icon path={mdArrowForward} size={16} />
                                    </div>
                                </Card>
                            ))}
                        </div>
                    </section>
                );

            case "architecture":
                return (
                    <section key="architecture" className="space-y-4">
                        <div>
                            <h2 className="type-title-l text-on-surface">{t("home.sections.architecture.title")}</h2>
                            <p className="type-body-m text-on-surface-variant">
                                {t("home.sections.architecture.subtitle")}
                            </p>
                        </div>

                        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                            <SectionCard
                                title={t("home.highlights.universalFilter.title")}
                                icon={mdFilterList}
                            >
                                <p className="type-body-m text-on-surface-variant">
                                    {t("home.highlights.universalFilter.description")}
                                </p>
                                <div className="mt-4">
                                    <Button href="/items" variant="tonal" size="s" trailingIcon={mdArrowForward}>
                                        {t("home.highlights.universalFilter.cta")}
                                    </Button>
                                </div>
                            </SectionCard>

                            <SectionCard
                                title={t("home.highlights.universalModal.title")}
                                icon={mdLayers}
                            >
                                <p className="type-body-m text-on-surface-variant">
                                    {t("home.highlights.universalModal.description")}
                                </p>
                                <div className="mt-4">
                                    <Button href="/design-system" variant="tonal" size="s" trailingIcon={mdArrowForward}>
                                        {t("home.highlights.universalModal.cta")}
                                    </Button>
                                </div>
                            </SectionCard>

                            <SectionCard
                                title={t("home.highlights.dynamicTheme.title")}
                                icon={mdPalette}
                            >
                                <p className="type-body-m text-on-surface-variant">
                                    {t("home.highlights.dynamicTheme.description")}
                                </p>
                                <div className="mt-4">
                                    <Button href="/design-system" variant="outlined" size="s" trailingIcon={mdArrowForward}>
                                        {t("home.highlights.dynamicTheme.cta")}
                                    </Button>
                                </div>
                            </SectionCard>
                        </div>
                    </section>
                );

            case "status":
                return (
                    <section key="status" className="space-y-3">
                        <Banner
                            tone="info"
                            icon={mdInfo}
                            title={t("home.statusBanner.title")}
                        >
                            {t("home.statusBanner.description")}
                        </Banner>
                    </section>
                );
        }
    };

    return (
        <MainLayout>
            <PageContainer>
                <div className="mx-auto max-w-6xl space-y-10">
                    {/* Hero Card */}
                    <div className="relative overflow-hidden rounded-md3-xl bg-surface-container-low p-6 sm:p-10">
                        {/* Subtle ARC Raiders 4-stripe cassette-futurism top ribbon */}
                        <div className="mb-6 flex items-center gap-1.5" aria-hidden="true">
                            <span className="h-1.5 w-10 rounded-full bg-[#00B8C8]" />
                            <span className="h-1.5 w-7 rounded-full bg-[#F5B301]" />
                            <span className="h-1.5 w-7 rounded-full bg-[#F96322]" />
                            <span className="h-1.5 w-10 rounded-full bg-[#E53935]" />
                        </div>

                        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
                            <div className="max-w-2xl space-y-4">
                                <div className="flex flex-wrap items-center gap-3">
                                    <BrandLogo className="h-9 w-auto text-primary sm:h-12" />
                                    <Chip variant="assist" selected>
                                        ARCR.CC · BASE v0.1
                                    </Chip>
                                </div>

                                <h1 className="type-headline-m text-on-surface">
                                    {t("home.hero.subtitle")}
                                </h1>

                                <p className="type-body-l text-on-surface-variant">
                                    {t("home.hero.description")}
                                </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-3">
                                <Button
                                    href="/items"
                                    variant="filled"
                                    size="m"
                                    icon={mdFilterList}
                                >
                                    {t("home.hero.browseItems")}
                                </Button>
                                <Button
                                    href="/design-system"
                                    variant="tonal"
                                    size="m"
                                    icon={mdLayers}
                                >
                                    {t("home.hero.openDesignSystem")}
                                </Button>
                                <Button
                                    variant="outlined"
                                    size="m"
                                    icon={mdTune}
                                    onClick={() => setIsCustomizeOpen(true)}
                                >
                                    {t("home.customize.button")}
                                </Button>
                            </div>
                        </div>
                    </div>

                    {/* Dynamic Reorderable Sections */}
                    <div className="space-y-10">
                        {sections
                            .filter((s) => s.visible)
                            .map((s) => renderSection(s.id))}
                    </div>
                </div>
            </PageContainer>

            {/* Home Section Customizer Dialog */}
            <Dialog
                isOpen={isCustomizeOpen}
                onClose={() => setIsCustomizeOpen(false)}
                title={t("home.customize.title")}
                supportingText={t("home.customize.description")}
                size="md"
                actions={
                    <>
                        <Button
                            variant="text"
                            icon={mdRestartAlt}
                            onClick={() => updateSections(DEFAULT_SECTIONS)}
                        >
                            {t("home.customize.reset")}
                        </Button>
                        <Button variant="filled" onClick={() => setIsCustomizeOpen(false)}>
                            {t("common.action.confirm")}
                        </Button>
                    </>
                }
            >
                <div className="space-y-2.5">
                    {sections.map((sec, idx) => (
                        <div
                            key={sec.id}
                            className="flex items-center justify-between gap-3 rounded-md3-md bg-surface-container p-3"
                        >
                            <div className="min-w-0">
                                <div className="type-title-s text-on-surface">
                                    {t(`home.sections.${sec.id}.title`)}
                                </div>
                                <div className="truncate type-body-s text-on-surface-variant">
                                    {t(`home.sections.${sec.id}.subtitle`)}
                                </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-1">
                                <IconButton
                                    icon={mdArrowUpward}
                                    label={t("home.customize.moveUp")}
                                    disabled={idx === 0}
                                    onClick={() => moveSection(idx, -1)}
                                />
                                <IconButton
                                    icon={mdArrowDownward}
                                    label={t("home.customize.moveDown")}
                                    disabled={idx === sections.length - 1}
                                    onClick={() => moveSection(idx, 1)}
                                />
                                <Switch
                                    checked={sec.visible}
                                    onCheckedChange={(v) => toggleSection(sec.id, v)}
                                    aria-label={t(`home.sections.${sec.id}.title`)}
                                />
                            </div>
                        </div>
                    ))}
                </div>
            </Dialog>
        </MainLayout>
    );
}
