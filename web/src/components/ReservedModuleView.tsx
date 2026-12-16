"use client";

import React, { useMemo, useState } from "react";
import BaseFilters, { FilterButton, FilterSection } from "@/components/common/BaseFilters";
import Modal from "@/components/common/Modal";
import MainLayout from "@/components/MainLayout";
import {
    Banner,
    Button,
    Chip,
    Icon,
    PageContainer,
    PageHeader,
} from "@/components/md3";
import { mdFilterList, mdInfo, mdLayers, mdStorage } from "@/components/md3/icons";
import { useI18n } from "@/contexts/I18nContext";
import { useQuickFilter, useQuickFilterContext } from "@/contexts/QuickFilterContext";
import { NAV_GROUP_LABEL_KEYS, findNavInfo } from "@/lib/navigation";

/** id of the filter panel (FilterDrawer), for the header button's aria-controls. */
const FILTER_DRAWER_ID = "filter-drawer";

/** Widths of the skeleton field rows in the reserved schema slot (decorative, no data). */
const SCHEMA_SKELETON_ROWS = ["w-2/5", "w-3/5", "w-1/3", "w-1/2"] as const;

interface ReservedModuleViewProps {
    moduleKey: ReservedModuleKey;
    iconPath: string;
}

export type ReservedModuleKey =
    | "arcs" | "maps" | "traders" | "tracker" | "weapons" | "quests" | "skills"
    | "progression" | "ranked" | "conditions" | "calendar" | "crafting" | "recycle";

export default function ReservedModuleView({ moduleKey, iconPath }: ReservedModuleViewProps) {
    const { t } = useI18n();
    const groupLabelKey: string | undefined = NAV_GROUP_LABEL_KEYS[findNavInfo(`/${moduleKey}`)?.group.href ?? ""];
    const { open: openFilterDrawer, isDocked, isOpen: isFilterOpen } = useQuickFilterContext();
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

    // Badge count for the filter entry points (FB-07). No data yet, so no result count.
    const activeFilterCount = (searchQuery.trim() ? 1 : 0) + (activeTag ? 1 : 0);
    useQuickFilter(t("common.filter.title"), filterNode, [filterNode], { activeCount: activeFilterCount });

    return (
        <MainLayout>
            <PageContainer>
                <div className="space-y-6">
                    <PageHeader
                        eyebrow={groupLabelKey ? t(groupLabelKey) : undefined}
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
                                        aria-controls={FILTER_DRAWER_ID}
                                        aria-expanded={isFilterOpen}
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

                    {/* Reserved placeholder: dashed dark panel, no data until the module is connected. */}
                    <section
                        aria-labelledby={`reserved-${moduleKey}-title`}
                        className="rounded-ar-lg border border-dashed border-ar-line bg-ar-layer-1 p-5 sm:p-8"
                    >
                        <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
                            <span className="flex size-14 shrink-0 items-center justify-center rounded-ar-pill bg-ar-control text-ar-control-fg">
                                <Icon path={iconPath} size={28} />
                            </span>
                            <div className="min-w-0 flex-1 space-y-3">
                                {/* Static "new content" marker: amber dot + label. */}
                                <p className="inline-flex items-center gap-2 type-ar-h6 text-ar-accent-text">
                                    <span aria-hidden="true" className="size-2.5 rounded-ar-pill bg-ar-complementary" />
                                    {t("common.placeholder.badge")}
                                </p>
                                <h2 id={`reserved-${moduleKey}-title`} className="type-ar-h4 text-ar-fg">
                                    {t(`navigation.items.${moduleKey}.label`)}
                                </h2>
                                <p className="max-w-3xl type-ar-body text-ar-fg-subtle">
                                    {t(`reservedPage.${moduleKey}.schemaHint`)}
                                </p>
                                <div className="pt-1">
                                    <Button
                                        variant="tonal"
                                        icon={mdLayers}
                                        onClick={() => setIsSchemaModalOpen(true)}
                                    >
                                        {t("reservedPage.previewModalButton")}
                                    </Button>
                                </div>
                            </div>
                        </div>

                        {/* Schema slot: empty field rows show where the data contract will land. */}
                        <div className="mt-6 border-t border-dashed border-ar-line pt-5">
                            <h3 className="flex items-center gap-2 type-ar-h6 text-ar-fg-muted">
                                <Icon path={mdStorage} size={16} />
                                {t("reservedPage.schemaTitle")}
                            </h3>
                            <div aria-hidden="true" className="mt-3 grid gap-2 sm:grid-cols-2">
                                {SCHEMA_SKELETON_ROWS.map((width, index) => (
                                    <div
                                        key={index}
                                        className="flex h-[var(--ar-h-compact)] items-center gap-3 rounded-ar-md border border-dashed border-ar-line-faint px-3"
                                    >
                                        <span className="size-2 shrink-0 rounded-ar-pill bg-ar-layer-4" />
                                        <span className={`h-1.5 rounded-ar-sm bg-ar-layer-3 ${width}`} />
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>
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
                    <p className="type-ar-body text-ar-fg">
                        {t(`reservedPage.${moduleKey}.schemaHint`)}
                    </p>
                    {/* Code block stays dark in both themes and on the cream dialog card. */}
                    <pre
                        data-surface="inverse"
                        className="overflow-x-auto rounded-ar-md bg-ar-layer-1 p-4 font-mono text-xs leading-[var(--ar-lh-mono)] text-ar-fg-subtle"
                    >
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
