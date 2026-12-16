"use client";

import React, { useMemo, useRef, useState } from "react";
import SelectorModal from "@/components/common/SelectorModal";
import MainLayout from "@/components/MainLayout";
import { ItemTooltipLayer, itemTooltipProps } from "@/app/items/ItemTooltip";
import { EmptySlotTile, ItemTile, RarityChip, StatAmount } from "@/app/items/item-visuals";
import {
    Banner,
    Button,
    HoldButton,
    Icon,
    PageContainer,
    PageHeader,
    cn,
    useSnackbar,
} from "@/components/md3";
import { ConfirmDialog } from "@/components/md3/ConfirmDialog";
import {
    mdAdd,
    mdClose,
    mdInfo,
    mdTune,
} from "@/components/md3/icons";
import { useI18n } from "@/contexts/I18nContext";
import { useTheme } from "@/contexts/ThemeContext";
import { NAV_GROUP_LABEL_KEYS, findNavInfo } from "@/lib/navigation";
import {
    SAMPLE_CATALOG_ITEMS,
    type CatalogCategory,
    type LoadoutSlotKind,
    type RarityTier,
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

/** The category an empty slot accepts, drawn as its placeholder icon (TILE-2). */
const SLOT_CATEGORY: Record<LoadoutSlotKind, CatalogCategory> = {
    primary: "weapon",
    secondary: "weapon",
    shield: "shield",
    gadget: "gadget",
    consumable: "consumable",
};

/** Pressed / hover sounds of a slot tile (README 14), like the item grid. */
const TILE_SOUND = "UI.Sound.Button.Small";
const TILE_HOVER_SOUND = "UI.Sound.Button.Highlight";

const SELECTOR_FIELDS = [FIELD_ID, FIELD_TIER, FIELD_WEIGHT, FIELD_VALUE];
const LOADOUT_GROUP_LABEL_KEY: string | undefined = NAV_GROUP_LABEL_KEYS[findNavInfo("/loadout")?.group.href ?? ""];

export default function LoadoutClient() {
    const { locale, t } = useI18n();
    const { isShowSpoiler } = useTheme();
    const snackbar = useSnackbar();
    /** Each slot's select button, to take focus back when its own controls go away. */
    const slotButtonRefs = useRef<Partial<Record<SlotKey, HTMLButtonElement | null>>>({});

    const [loadout, setLoadout] = useState<Partial<Record<SlotKey, SampleCatalogEntry>>>({
        primary: SAMPLE_CATALOG_ITEMS[0],
        shield: SAMPLE_CATALOG_ITEMS[4],
    });
    const [activeSlotKey, setActiveSlotKey] = useState<SlotKey | null>(null);
    /** Assistive-tech fallback of the hold-to-clear button (a click cannot hold). */
    const [isClearConfirmOpen, setIsClearConfirmOpen] = useState(false);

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

    const tierLabel = (tier: RarityTier) => t(`items.tiers.t${tier}`);
    const focusSlot = (key: SlotKey) => {
        requestAnimationFrame(() => slotButtonRefs.current[key]?.focus());
    };

    // The slot's remove button unmounts with the item: focus goes to the slot itself.
    const removeSlot = (key: SlotKey) => {
        setLoadout((prev) => {
            const next = { ...prev };
            delete next[key];
            return next;
        });
        focusSlot(key);
    };

    // Clearing every slot is held for 0.8s (README 10.3, D2), then confirmed with
    // a snackbar. No undo. The button turns disabled, so focus goes to the first slot.
    const clearAllSlots = () => {
        const count = equippedEntries.length;
        if (count === 0) return;
        setLoadout({});
        snackbar.show({
            key: "loadout-cleared",
            label: t("loadout.title"),
            title: t("feedback.loadoutCleared", { count }),
        });
        focusSlot(SLOT_DEFINITIONS[0].key);
    };

    return (
        <MainLayout>
            <PageContainer>
                <div className="space-y-6">
                    <PageHeader
                        eyebrow={LOADOUT_GROUP_LABEL_KEY ? t(LOADOUT_GROUP_LABEL_KEY) : undefined}
                        title={t("loadout.title")}
                        description={t("loadout.subtitle")}
                        actions={
                            <HoldButton
                                variant="tonal"
                                size="s"
                                disabled={equippedEntries.length === 0}
                                onHoldComplete={clearAllSlots}
                                onFallback={() => setIsClearConfirmOpen(true)}
                            >
                                {t("common.action.holdPrefix", { action: t("loadout.clearAll") })}
                            </HoldButton>
                        }
                    />

                    <Banner tone="info" icon={mdInfo} title={t("common.placeholder.reservedTitle")}>
                        {t("common.placeholder.reservedDescription")}
                    </Banner>

                    {/* Totals panel: dark panel, large Mono figures. */}
                    <section
                        aria-labelledby="loadout-summary-title"
                        className="rounded-ar-lg border border-ar-line-faint bg-ar-layer-1 p-5 sm:p-6"
                    >
                        <h2 id="loadout-summary-title" className="flex items-center gap-2 type-ar-h6 text-ar-accent-text">
                            <Icon path={mdTune} size={20} />
                            {t("loadout.summaryTitle")}
                        </h2>
                        <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-3 sm:divide-x sm:divide-ar-line-faint">
                            <div className="min-w-0">
                                <dt className="type-ar-h6 text-ar-fg-muted">{t("loadout.filledSlots")}</dt>
                                <dd className="mt-1">
                                    <span className="font-mono text-[length:var(--ar-text-h2)] font-bold leading-[var(--ar-lh-mono)] tabular-nums text-ar-fg">
                                        {equippedEntries.length}/{SLOT_DEFINITIONS.length}
                                    </span>
                                    {/* Slot meter: one segment per slot. */}
                                    <span aria-hidden="true" className="mt-2 flex gap-1">
                                        {SLOT_DEFINITIONS.map(({ key }) => (
                                            <span
                                                key={key}
                                                className={cn(
                                                    "h-1.5 flex-1 rounded-ar-sm",
                                                    loadout[key] ? "bg-ar-fg" : "bg-ar-layer-4",
                                                )}
                                            />
                                        ))}
                                    </span>
                                </dd>
                            </div>
                            <div className="min-w-0 sm:pl-6">
                                <dt className="type-ar-h6 text-ar-fg-muted">{t("loadout.totalWeight")}</dt>
                                <dd className="mt-1 font-mono text-[length:var(--ar-text-h2)] font-bold leading-[var(--ar-lh-mono)] tabular-nums text-ar-fg">
                                    <StatAmount kind="weight" amount={totalWeight} size={32} />
                                </dd>
                            </div>
                            <div className="min-w-0 sm:pl-6">
                                <dt className="type-ar-h6 text-ar-fg-muted">{t("loadout.totalValue")}</dt>
                                <dd className="mt-1 font-mono text-[length:var(--ar-text-h2)] font-bold leading-[var(--ar-lh-mono)] tabular-nums text-ar-fg">
                                    <StatAmount kind="value" amount={totalValue} size={32} />
                                </dd>
                            </div>
                        </dl>
                    </section>

                    {/* Loadout slots: each slot is a panel holding one item tile. */}
                    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {SLOT_DEFINITIONS.map(({ key, kind }) => {
                            const equipped = loadout[key];
                            const slotLabel = t(`loadout.slots.${key}`);
                            const editing = activeSlotKey === key;
                            // The panel is not a button so its own remove button can live inside it:
                            // a button may not nest another interactive element. It must not clip
                            // either (no overflow-hidden): the tile's hover glow sits 4px out.
                            return (
                                <li
                                    key={key}
                                    className={cn(
                                        "flex flex-col gap-3 rounded-ar-lg p-3",
                                        equipped
                                            ? "border border-ar-line-faint bg-ar-layer-1"
                                            : "border border-dashed border-ar-line",
                                    )}
                                >
                                    <div className="flex min-h-[var(--ar-h-tag)] items-center justify-between gap-2 px-1">
                                        <span className="truncate type-ar-h6 text-ar-fg-muted">{slotLabel}</span>
                                        {equipped && <RarityChip tier={equipped.tier} label={tierLabel(equipped.tier)} />}
                                    </div>

                                    {/* The tile is the glow host (TILE-1): the row stays the click
                                        target, only the tile lights up. */}
                                    <button
                                        ref={(node) => {
                                            slotButtonRefs.current[key] = node;
                                        }}
                                        type="button"
                                        onClick={() => setActiveSlotKey(key)}
                                        aria-label={
                                            equipped
                                                ? `${t("loadout.replaceAction")}: ${slotLabel}`
                                                : `${t("loadout.selectPrompt")}: ${slotLabel}`
                                        }
                                        aria-haspopup="dialog"
                                        aria-current={editing ? "true" : undefined}
                                        data-ar-sound={TILE_SOUND}
                                        data-ar-hover-sound={TILE_HOVER_SOUND}
                                        {...(equipped ? itemTooltipProps(equipped.id) : {})}
                                        className="flex w-full items-center gap-3 rounded-ar-md p-1 text-left text-ar-fg"
                                    >
                                        {equipped ? (
                                            <ItemTile entry={equipped} glow selected={editing} />
                                        ) : (
                                            <EmptySlotTile category={SLOT_CATEGORY[kind]} glow selected={editing} />
                                        )}
                                        {equipped ? (
                                            <span className="min-w-0 flex-1">
                                                <span className="block truncate font-mono text-xs font-bold tabular-nums text-ar-fg-muted">
                                                    #{equipped.id} · {equipped.code}
                                                </span>
                                                <span className="mt-0.5 line-clamp-2 type-ar-details font-bold">
                                                    {equipped.names[locale]}
                                                </span>
                                            </span>
                                        ) : (
                                            // The prompt wraps instead of truncating: it is the only
                                            // text in an empty slot, so it must stay readable. 1.2
                                            // leading keeps a second line clear of the first.
                                            <span className="inline-flex min-w-0 flex-1 items-center gap-1.5 type-ar-button text-ar-fg-subtle">
                                                <Icon path={mdAdd} size={20} />
                                                <span className="min-w-0 leading-[1.2] break-words">{t("loadout.selectPrompt")}</span>
                                            </span>
                                        )}
                                    </button>

                                    {equipped && (
                                        <div className="mt-auto flex items-center justify-between gap-2 border-t border-ar-line-faint px-1 pt-2">
                                            <span className="truncate font-mono text-xs font-bold tabular-nums text-ar-fg-subtle">
                                                <StatAmount kind="weight" amount={equipped.weightKg} size={12} /> · <StatAmount kind="value" amount={equipped.salvageValue} size={12} />
                                            </span>
                                            <Button
                                                variant="text"
                                                size="xs"
                                                color="error"
                                                icon={mdClose}
                                                aria-label={t("loadout.removeSlotAria", { slot: slotLabel })}
                                                onClick={() => removeSlot(key)}
                                            >
                                                {t("loadout.removeAction")}
                                            </Button>
                                        </div>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                </div>
            </PageContainer>

            {/* Item tooltip on the slot tiles and the picker rows (TT-1 / TT-3). */}
            <ItemTooltipLayer items={SAMPLE_CATALOG_ITEMS} />

            {/* What a screen reader or switch user gets instead of the hold (D2). */}
            <ConfirmDialog
                open={isClearConfirmOpen}
                onClose={() => setIsClearConfirmOpen(false)}
                title={t("loadout.clearConfirm.title")}
                body={t("loadout.clearConfirm.body", { count: equippedEntries.length })}
                confirmLabel={t("loadout.clearConfirm.confirm")}
                cancelLabel={t("loadout.clearConfirm.cancel")}
                tone="danger"
                irreversible
                onConfirm={clearAllSlots}
            />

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
                clearLabel={t("loadout.unequipAction")}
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
                renderItem={(item, isSelected) => (
                    // Rendered inside SelectorModal's own button: no interactive children, and
                    // the name follows the row's text color so the selected fill stays readable.
                    // The marker gives the row button the item tooltip (TT-3).
                    <span className="flex min-w-0 items-center gap-3" {...itemTooltipProps(item.id)}>
                        <ItemTile entry={item} bar={false} className="size-12" />
                        <span className="min-w-0 flex-1 space-y-1">
                            <span className="flex items-center gap-2">
                                <span
                                    className={cn(
                                        "font-mono text-xs font-bold tabular-nums",
                                        !isSelected && "text-ar-fg-muted",
                                    )}
                                >
                                    #{item.id}
                                </span>
                                <RarityChip tier={item.tier} label={tierLabel(item.tier)} />
                            </span>
                            <span className="line-clamp-2 type-ar-details font-bold">{item.names[locale]}</span>
                            <span
                                className={cn(
                                    "block font-mono text-xs font-bold tabular-nums",
                                    !isSelected && "text-ar-fg-muted",
                                )}
                            >
                                <StatAmount kind="weight" amount={item.weightKg} size={12} /> · <StatAmount kind="value" amount={item.salvageValue} size={12} />
                            </span>
                        </span>
                    </span>
                )}
            />
        </MainLayout>
    );
}
