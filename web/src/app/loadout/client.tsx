"use client";

import React, { useMemo, useState } from "react";
import SelectorModal from "@/components/common/SelectorModal";
import MainLayout from "@/components/MainLayout";
import {
    Banner,
    Button,
    Card,
    Icon,
    PageContainer,
    PageHeader,
    SectionCard,
    cn,
} from "@/components/md3";
import {
    mdAdd,
    mdBackpack,
    mdClose,
    mdInfo,
    mdRestartAlt,
    mdTune,
} from "@/components/md3/icons";
import { useI18n } from "@/contexts/I18nContext";
import { useTheme } from "@/contexts/ThemeContext";
import {
    SAMPLE_CATALOG_ITEMS,
    TIER_BADGE_CLASSES,
    type LoadoutSlotKind,
    type SampleCatalogEntry,
} from "@/lib/sample-catalog";
import { FIELD_ID, FIELD_TIER, FIELD_VALUE, FIELD_WEIGHT } from "@/lib/searchQuery";

type SlotKey = "primary" | "secondary" | "shield" | "gadgetA" | "gadgetB" | "consumable";

const SLOT_DEFINITIONS: { key: SlotKey; kind: LoadoutSlotKind }[] = [
    { key: "primary", kind: "primary" },
    { key: "secondary", kind: "secondary" },
    { key: "shield", kind: "shield" },
    { key: "gadgetA", kind: "gadget" },
    { key: "gadgetB", kind: "gadget" },
    { key: "consumable", kind: "consumable" },
];

const SELECTOR_FIELDS = [FIELD_ID, FIELD_TIER, FIELD_WEIGHT, FIELD_VALUE];

export default function LoadoutClient() {
    const { locale, t } = useI18n();
    const { isShowSpoiler } = useTheme();

    const [loadout, setLoadout] = useState<Partial<Record<SlotKey, SampleCatalogEntry>>>({
        primary: SAMPLE_CATALOG_ITEMS[0],
        shield: SAMPLE_CATALOG_ITEMS[4],
    });
    const [activeSlotKey, setActiveSlotKey] = useState<SlotKey | null>(null);

    const activeSlotDef = SLOT_DEFINITIONS.find((s) => s.key === activeSlotKey) ?? null;

    const candidateItems = useMemo(() => {
        if (!activeSlotDef) return [];
        return SAMPLE_CATALOG_ITEMS.filter(
            (item) => (isShowSpoiler || !item.spoiler) && item.slot === activeSlotDef.kind
        );
    }, [activeSlotDef, isShowSpoiler]);

    const equippedEntries = Object.values(loadout).filter((x): x is SampleCatalogEntry => Boolean(x));
    const totalWeight = equippedEntries.reduce((acc, e) => acc + e.weightKg, 0);
    const totalValue = equippedEntries.reduce((acc, e) => acc + e.salvageValue, 0);

    return (
        <MainLayout>
            <PageContainer>
                <div className="mx-auto max-w-5xl space-y-6">
                    <PageHeader
                        title={t("loadout.title")}
                        description={t("loadout.subtitle")}
                        actions={
                            <Button
                                variant="tonal"
                                size="s"
                                icon={mdRestartAlt}
                                disabled={equippedEntries.length === 0}
                                onClick={() => setLoadout({})}
                            >
                                {t("loadout.clearAll")}
                            </Button>
                        }
                    />

                    <Banner tone="info" icon={mdInfo} title={t("common.placeholder.reservedTitle")}>
                        {t("common.placeholder.reservedDescription")}
                    </Banner>

                    {/* Summary Card */}
                    <SectionCard title={t("loadout.summaryTitle")} icon={mdTune}>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                            <div className="rounded-md3-md bg-surface-container p-4">
                                <div className="type-label-m text-on-surface-variant">{t("loadout.filledSlots")}</div>
                                <div className="mt-1 font-mono type-headline-s text-on-surface">
                                    {equippedEntries.length} / {SLOT_DEFINITIONS.length}
                                </div>
                            </div>
                            <div className="rounded-md3-md bg-surface-container p-4">
                                <div className="type-label-m text-on-surface-variant">{t("loadout.totalWeight")}</div>
                                <div className="mt-1 font-mono type-headline-s text-on-surface">
                                    {totalWeight.toFixed(1)} kg
                                </div>
                            </div>
                            <div className="rounded-md3-md bg-surface-container p-4">
                                <div className="type-label-m text-on-surface-variant">{t("loadout.totalValue")}</div>
                                <div className="mt-1 font-mono type-headline-s text-primary">
                                    ¤ {totalValue.toLocaleString()}
                                </div>
                            </div>
                        </div>
                    </SectionCard>

                    {/* Loadout Slots Grid */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {SLOT_DEFINITIONS.map(({ key }) => {
                            const equipped = loadout[key];
                            // The tile is a <div> so its own remove button can live inside it:
                            // a button may not nest another interactive element.
                            return (
                                <Card
                                    key={key}
                                    variant={equipped ? "filled" : "outlined"}
                                    className="flex min-h-[10rem] flex-col justify-between gap-1 p-2"
                                >
                                    <button
                                        type="button"
                                        onClick={() => setActiveSlotKey(key)}
                                        aria-label={
                                            equipped
                                                ? `${t("loadout.replaceAction")}: ${t(`loadout.slots.${key}`)}`
                                                : `${t("loadout.selectPrompt")}: ${t(`loadout.slots.${key}`)}`
                                        }
                                        className="state-layer focus-ring flex w-full flex-col gap-4 rounded-md3-lg p-3 text-left"
                                    >
                                        <div className="flex w-full items-center justify-between gap-2">
                                            <span className="type-label-l text-on-surface-variant">
                                                {t(`loadout.slots.${key}`)}
                                            </span>
                                            {equipped ? (
                                                <span
                                                    className={cn(
                                                        "rounded-full px-2.5 py-0.5 font-mono text-xs font-semibold",
                                                        TIER_BADGE_CLASSES[equipped.tier],
                                                    )}
                                                >
                                                    T{equipped.tier}
                                                </span>
                                            ) : (
                                                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-surface-container-high text-on-surface-variant">
                                                    <Icon path={mdAdd} size={18} />
                                                </span>
                                            )}
                                        </div>

                                        {equipped ? (
                                            <div className="space-y-3">
                                                <div>
                                                    <div className="font-mono text-xs text-on-surface-variant">
                                                        #{equipped.id} · {equipped.code}
                                                    </div>
                                                    <div className="mt-0.5 type-title-m text-on-surface">
                                                        {equipped.names[locale]}
                                                    </div>
                                                </div>
                                                <div className="flex items-center border-t border-outline-variant/60 pt-2.5 font-mono text-xs text-on-surface-variant">
                                                    <span>{equipped.weightKg.toFixed(1)} kg · ¤ {equipped.salvageValue}</span>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="flex items-center gap-2 type-body-m text-primary">
                                                <Icon path={mdBackpack} size={18} />
                                                <span>{t("loadout.selectPrompt")}</span>
                                            </div>
                                        )}
                                    </button>

                                    {equipped && (
                                        <div className="flex justify-end px-1 pb-1">
                                            <Button
                                                variant="text"
                                                size="xs"
                                                color="error"
                                                icon={mdClose}
                                                onClick={() =>
                                                    setLoadout((prev) => {
                                                        const next = { ...prev };
                                                        delete next[key];
                                                        return next;
                                                    })
                                                }
                                            >
                                                {t("loadout.removeAction")}
                                            </Button>
                                        </div>
                                    )}
                                </Card>
                            );
                        })}
                    </div>
                </div>
            </PageContainer>

            {/* Universal SelectorModal */}
            <SelectorModal<SampleCatalogEntry>
                isOpen={Boolean(activeSlotKey)}
                onClose={() => setActiveSlotKey(null)}
                title={
                    activeSlotKey
                        ? t("loadout.selectorTitle", { slot: t(`loadout.slots.${activeSlotKey}`) })
                        : ""
                }
                items={candidateItems}
                selectedId={activeSlotKey ? loadout[activeSlotKey]?.id ?? null : null}
                onSelect={(item) => {
                    if (!activeSlotKey) return;
                    setLoadout((prev) => ({ ...prev, [activeSlotKey]: item }));
                }}
                onClearSelection={() => {
                    if (!activeSlotKey) return;
                    setLoadout((prev) => {
                        const next = { ...prev };
                        delete next[activeSlotKey];
                        return next;
                    });
                }}
                searchPlaceholder={t("loadout.selectorPlaceholder")}
                searchFieldsConfig={SELECTOR_FIELDS}
                getSearchTexts={(item) => [
                    item.code,
                    item.names["zh-CN"],
                    item.names["en-US"],
                    item.names["ja-JP"],
                    ...item.tags,
                ]}
                getSearchFields={(item) => ({
                    tier: item.tier,
                    weight: item.weightKg,
                    value: item.salvageValue,
                })}
                filterOptions={[
                    { value: "2", label: "T2" },
                    { value: "3", label: "T3" },
                    { value: "4", label: "T4" },
                    { value: "5", label: "T5" },
                ]}
                matchesFilterOption={(item, filterVal) => String(item.tier) === filterVal}
                renderItem={(item) => (
                    <div className="space-y-1">
                        <div className="flex items-center gap-2">
                            <span className="font-mono text-xs text-on-surface-variant">#{item.id}</span>
                            <span
                                className={cn(
                                    "rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold",
                                    TIER_BADGE_CLASSES[item.tier],
                                )}
                            >
                                T{item.tier}
                            </span>
                        </div>
                        <div className="truncate type-title-s">{item.names[locale]}</div>
                        <div className="font-mono text-xs text-on-surface-variant">
                            {item.weightKg.toFixed(1)} kg · ¤ {item.salvageValue.toLocaleString()}
                        </div>
                    </div>
                )}
            />
        </MainLayout>
    );
}
