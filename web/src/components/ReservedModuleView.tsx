"use client";

import React, { useMemo, useState } from "react";
import BaseFilters, { FilterButton, FilterSection } from "@/components/common/BaseFilters";
import Modal from "@/components/common/Modal";
import MainLayout from "@/components/MainLayout";
import {
    Banner,
    Button,
    Chip,
    EmptyState,
    PageContainer,
    PageHeader,
    SectionCard,
} from "@/components/md3";
import { mdFilterList, mdInfo, mdLayers, mdStorage } from "@/components/md3/icons";
import { useI18n } from "@/contexts/I18nContext";
import { useQuickFilter, useQuickFilterContext } from "@/contexts/QuickFilterContext";

interface ReservedModuleViewProps {
    moduleKey: "arcs" | "maps" | "traders" | "tracker";
    iconPath: string;
}

export default function ReservedModuleView({ moduleKey, iconPath }: ReservedModuleViewProps) {
    const { t } = useI18n();
    const { open: openFilterDrawer, isDocked } = useQuickFilterContext();
    const [searchQuery, setSearchQuery] = useState("");
    const [activeTag, setActiveTag] = useState<string | null>(null);
    const [isSchemaModalOpen, setIsSchemaModalOpen] = useState(false);

    const filterNode = useMemo(() => (
        <BaseFilters
            variant="plain"
            filteredCount={0}
            totalCount={0}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            hasActiveFilters={Boolean(searchQuery.trim() || activeTag)}
            onReset={() => {
                setSearchQuery("");
                setActiveTag(null);
            }}
        >
            <FilterSection label={t("reservedPage.statusChip")}>
                <div className="flex flex-wrap gap-1.5">
                    {["Slot A", "Slot B", "Slot C"].map((slot) => (
                        <FilterButton
                            key={slot}
                            selected={activeTag === slot}
                            onClick={() => setActiveTag((prev) => (prev === slot ? null : slot))}
                        >
                            {slot}
                        </FilterButton>
                    ))}
                </div>
            </FilterSection>
        </BaseFilters>
    ), [activeTag, searchQuery, t]);

    useQuickFilter(t("common.filter.title"), filterNode, [filterNode]);

    return (
        <MainLayout>
            <PageContainer>
                <div className="mx-auto max-w-5xl space-y-6">
                    <PageHeader
                        title={t(`navigation.items.${moduleKey}.label`)}
                        description={t(`navigation.items.${moduleKey}.description`)}
                        actions={
                            <div className="flex flex-wrap items-center gap-2">
                                {!isDocked && (
                                    <Button
                                        variant="tonal"
                                        size="s"
                                        icon={mdFilterList}
                                        onClick={openFilterDrawer}
                                    >
                                        {t("common.filter.title")}
                                    </Button>
                                )}
                                <Button
                                    variant="filled"
                                    size="s"
                                    icon={mdLayers}
                                    onClick={() => setIsSchemaModalOpen(true)}
                                >
                                    {t("reservedPage.previewModalButton")}
                                </Button>
                            </div>
                        }
                    />

                    <div className="flex flex-wrap gap-2">
                        <Chip variant="assist" selected>
                            {t("reservedPage.statusChip")}
                        </Chip>
                        <Chip variant="suggestion">
                            {t("reservedPage.filterReady")}
                        </Chip>
                        <Chip variant="suggestion">
                            {t("reservedPage.modalReady")}
                        </Chip>
                    </div>

                    <Banner tone="info" icon={mdInfo} title={t("common.placeholder.reservedTitle")}>
                        {t("common.placeholder.reservedDescription")}
                    </Banner>

                    <SectionCard title={t("reservedPage.schemaTitle")} icon={mdStorage}>
                        <p className="type-body-m text-on-surface-variant">
                            {t(`reservedPage.${moduleKey}.schemaHint`)}
                        </p>
                    </SectionCard>

                    <EmptyState
                        icon={iconPath}
                        title={t(`navigation.items.${moduleKey}.label`)}
                        description={t(`reservedPage.${moduleKey}.schemaHint`)}
                        action={
                            <Button
                                variant="tonal"
                                icon={mdLayers}
                                onClick={() => setIsSchemaModalOpen(true)}
                            >
                                {t("reservedPage.previewModalButton")}
                            </Button>
                        }
                    />
                </div>
            </PageContainer>

            <Modal
                isOpen={isSchemaModalOpen}
                onClose={() => setIsSchemaModalOpen(false)}
                title={t("reservedPage.previewModalTitle")}
                subtitle={t(`navigation.items.${moduleKey}.label`)}
                size="md"
            >
                <div className="space-y-4">
                    <p className="type-body-m text-on-surface">
                        {t(`reservedPage.${moduleKey}.schemaHint`)}
                    </p>
                    <pre className="overflow-x-auto rounded-md3-md bg-surface-container p-4 font-mono text-xs text-on-surface-variant">
{`// src/app/${moduleKey}/client.tsx — Ready for data hook
interface Arcr${moduleKey.charAt(0).toUpperCase() + moduleKey.slice(1)}Entry {
  id: number;
  slug: string;
  name: Record<"zh-CN" | "en-US" | "ja-JP", string>;
  tags: string[];
  updatedAt?: string;
}`}
                    </pre>
                </div>
            </Modal>
        </MainLayout>
    );
}
