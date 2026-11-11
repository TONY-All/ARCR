"use client";

import React, { useState } from "react";
import BaseFilters, { FilterButton, FilterSection, FilterToggle } from "@/components/common/BaseFilters";
import BrandLogo from "@/components/common/BrandLogo";
import ImagePreviewModal from "@/components/common/ImagePreviewModal";
import Modal from "@/components/common/Modal";
import SelectorModal from "@/components/common/SelectorModal";
import MainLayout from "@/components/MainLayout";
import SearchSyntaxHelp from "@/components/search/SearchSyntaxHelp";
import {
    Badge,
    BottomSheet,
    Button,
    Checkbox,
    Chip,
    CircularProgress,
    Dialog,
    LinearProgress,
    LoadingIndicator,
    PageContainer,
    PageHeader,
    SectionCard,
    SegmentedButton,
    Select,
    SideSheet,
    Slider,
    Snackbar,
    Switch,
    TextField,
    cn,
} from "@/components/md3";
import {
    mdFilterList,
    mdImage,
    mdLayers,
    mdPalette,
    mdRestartAlt,
    mdSearch,
    mdTune,
} from "@/components/md3/icons";
import { useI18n } from "@/contexts/I18nContext";
import { SAMPLE_CATALOG_ITEMS, TIER_BADGE_CLASSES, type SampleCatalogEntry } from "@/lib/sample-catalog";
import { FIELD_ID, FIELD_TIER } from "@/lib/searchQuery";

const COLOR_ROLES = [
    { name: "Primary", bg: "bg-primary", fg: "text-on-primary" },
    { name: "Primary Container", bg: "bg-primary-container", fg: "text-on-primary-container" },
    { name: "Secondary", bg: "bg-secondary", fg: "text-on-secondary" },
    { name: "Secondary Container", bg: "bg-secondary-container", fg: "text-on-secondary-container" },
    { name: "Tertiary", bg: "bg-tertiary", fg: "text-on-tertiary" },
    { name: "Tertiary Container", bg: "bg-tertiary-container", fg: "text-on-tertiary-container" },
    { name: "Surface Low", bg: "bg-surface-container-low", fg: "text-on-surface" },
    { name: "Surface High", bg: "bg-surface-container-high", fg: "text-on-surface" },
];

export default function DesignSystemClient() {
    const { locale, t } = useI18n();

    // Universal Modal states
    const [openModal, setOpenModal] = useState(false);
    const [openDialog, setOpenDialog] = useState(false);
    const [openSideSheet, setOpenSideSheet] = useState(false);
    const [openBottomSheet, setOpenBottomSheet] = useState(false);
    const [openSelector, setOpenSelector] = useState(false);
    const [openImagePreview, setOpenImagePreview] = useState(false);
    const [openSnackbar, setOpenSnackbar] = useState(false);
    const [pickedItem, setPickedItem] = useState<SampleCatalogEntry>(SAMPLE_CATALOG_ITEMS[0]);

    // Inline BaseFilters demo states
    const [demoQuery, setDemoQuery] = useState("");
    const [demoSortBy, setDemoSortBy] = useState("tier");
    const [demoSortOrder, setDemoSortOrder] = useState<"asc" | "desc">("desc");
    const [demoTag, setDemoTag] = useState<string>("weapon");
    const [demoToggle, setDemoToggle] = useState(true);

    // Primitive control states
    const [segVal, setSegVal] = useState<"alpha" | "beta" | "gamma">("alpha");
    const [textVal, setTextVal] = useState("");
    const [selectVal, setSelectVal] = useState("dam");
    const [switchVal, setSwitchVal] = useState(true);
    const [checkVal, setCheckVal] = useState(true);
    const [sliderVal, setSliderVal] = useState(64);

    return (
        <MainLayout>
            <PageContainer>
                <div className="mx-auto max-w-6xl space-y-8">
                    <PageHeader
                        title={t("designSystem.title")}
                        description={t("designSystem.subtitle")}
                    />

                    {/* 1. Universal Overlays & Modals */}
                    <SectionCard
                        title={t("designSystem.sections.modals.title")}
                        subtitle={t("designSystem.sections.modals.description")}
                        icon={mdLayers}
                    >
                        <div className="flex flex-wrap gap-3">
                            <Button variant="filled" onClick={() => setOpenModal(true)}>
                                {t("designSystem.sections.modals.openStandardModal")}
                            </Button>
                            <Button variant="tonal" onClick={() => setOpenDialog(true)}>
                                {t("designSystem.sections.modals.openConfirmDialog")}
                            </Button>
                            <Button variant="tonal" onClick={() => setOpenSelector(true)}>
                                {t("designSystem.sections.modals.openSelectorModal")}
                            </Button>
                            <Button variant="outlined" onClick={() => setOpenSideSheet(true)}>
                                {t("designSystem.sections.modals.openSideSheet")}
                            </Button>
                            <Button variant="outlined" onClick={() => setOpenBottomSheet(true)}>
                                {t("designSystem.sections.modals.openBottomSheet")}
                            </Button>
                            <Button variant="outlined" icon={mdImage} onClick={() => setOpenImagePreview(true)}>
                                {t("designSystem.sections.modals.openImagePreview")}
                            </Button>
                            <Button variant="text" onClick={() => setOpenSnackbar(true)}>
                                {t("designSystem.sections.modals.triggerSnackbar")}
                            </Button>
                        </div>

                        <div className="mt-4 rounded-md3-md bg-surface-container p-3 type-body-s text-on-surface-variant">
                            SelectorModal {t("common.action.selected")}:{" "}
                            <span className="font-semibold text-primary">
                                #{pickedItem.id} {pickedItem.names[locale]}
                            </span>
                        </div>
                    </SectionCard>

                    {/* 2. Universal Filters (Card Variant) */}
                    <SectionCard
                        title={t("designSystem.sections.filters.title")}
                        subtitle={t("designSystem.sections.filters.description")}
                        icon={mdFilterList}
                    >
                        <BaseFilters
                            variant="card"
                            filteredCount={5}
                            totalCount={12}
                            countUnit="entries"
                            searchQuery={demoQuery}
                            onSearchChange={setDemoQuery}
                            searchHelp={
                                <SearchSyntaxHelp
                                    fieldItems={[
                                        { label: t("search.syntax.fieldId"), example: "id:101,202" },
                                        { label: t("search.syntax.fieldTier"), example: "tier:3-5" },
                                    ]}
                                />
                            }
                            sortOptions={[
                                { id: "id", label: t("items.sort.id") },
                                { id: "tier", label: t("items.sort.tier") },
                                { id: "weight", label: t("items.sort.weight") },
                            ]}
                            sortBy={demoSortBy}
                            sortOrder={demoSortOrder}
                            onSortChange={(id, order) => {
                                setDemoSortBy(id);
                                setDemoSortOrder(order);
                            }}
                            hasActiveFilters={Boolean(demoQuery || demoTag !== "all" || !demoToggle)}
                            onReset={() => {
                                setDemoQuery("");
                                setDemoTag("all");
                                setDemoToggle(true);
                                setDemoSortBy("id");
                                setDemoSortOrder("asc");
                            }}
                        >
                            <FilterSection label={t("items.categories.label")}>
                                <div className="flex flex-wrap gap-1.5">
                                    {["all", "weapon", "shield", "gadget", "material"].map((cat) => (
                                        <FilterButton
                                            key={cat}
                                            selected={demoTag === cat}
                                            onClick={() => setDemoTag(cat)}
                                        >
                                            {t(`items.categories.${cat}`)}
                                        </FilterButton>
                                    ))}
                                </div>
                            </FilterSection>

                            <FilterSection label={t("items.options.label")}>
                                <FilterToggle
                                    selected={demoToggle}
                                    onClick={() => setDemoToggle((v) => !v)}
                                    label={t("items.options.craftableOnly")}
                                />
                            </FilterSection>
                        </BaseFilters>
                    </SectionCard>

                    {/* 3. MD3 Expressive Primitives */}
                    <SectionCard
                        title={t("designSystem.sections.controls.title")}
                        subtitle={t("designSystem.sections.controls.description")}
                        icon={mdTune}
                    >
                        <div className="space-y-6">
                            {/* Buttons & Badges */}
                            <div className="flex flex-wrap items-center gap-3">
                                <Button variant="filled">Filled</Button>
                                <Button variant="tonal">Tonal</Button>
                                <Button variant="elevated">Elevated</Button>
                                <Button variant="outlined">Outlined</Button>
                                <Button variant="text">Text</Button>
                                <span className="inline-flex items-center gap-2">
                                    <Chip variant="assist">Badge / Chip</Chip>
                                    <Badge value={7} />
                                    <Badge />
                                </span>
                            </div>

                            {/* SegmentedButton */}
                            <div className="max-w-md">
                                <SegmentedButton
                                    className="w-full"
                                    value={segVal}
                                    onValueChange={setSegVal}
                                    options={[
                                        { value: "alpha", label: "Zone Alpha" },
                                        { value: "beta", label: "Zone Beta" },
                                        { value: "gamma", label: "Zone Gamma" },
                                    ]}
                                />
                            </div>

                            {/* TextField & Select */}
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <TextField
                                    variant="outlined"
                                    label={t("common.filter.search")}
                                    icon={mdSearch}
                                    value={textVal}
                                    onValueChange={setTextVal}
                                    clearable
                                    placeholder="Type to test MD3 TextField…"
                                />
                                <Select
                                    label="Surface Sector"
                                    value={selectVal}
                                    onValueChange={setSelectVal}
                                    options={[
                                        { value: "dam", label: "Sector 01 — Dam" },
                                        { value: "city", label: "Sector 02 — Buried City" },
                                        { value: "spaceport", label: "Sector 03 — Spaceport" },
                                    ]}
                                />
                            </div>

                            {/* Toggles, Slider, and Loading Indicators */}
                            <div className="grid grid-cols-1 items-center gap-6 sm:grid-cols-2">
                                <div className="space-y-4">
                                    <div className="flex flex-wrap items-center gap-6">
                                        <Switch
                                            checked={switchVal}
                                            onCheckedChange={setSwitchVal}
                                            label="MD3 Switch"
                                        />
                                        <Checkbox
                                            checked={checkVal}
                                            onCheckedChange={setCheckVal}
                                            label="MD3 Checkbox"
                                        />
                                    </div>
                                    <Slider
                                        value={sliderVal}
                                        min={0}
                                        max={100}
                                        onValueChange={setSliderVal}
                                        aria-label="Demo Slider"
                                    />
                                </div>

                                <div className="flex flex-wrap items-center gap-6 rounded-md3-lg bg-surface-container p-4">
                                    <LoadingIndicator contained size={44} />
                                    <CircularProgress size={36} />
                                    <div className="min-w-[8rem] flex-1">
                                        <LinearProgress value={sliderVal / 100} />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </SectionCard>

                    {/* 4. Live Dynamic Color Roles & Theme-Reactive Logo */}
                    <SectionCard
                        title={t("designSystem.sections.tokens.title")}
                        subtitle={t("designSystem.sections.tokens.description")}
                        icon={mdPalette}
                    >
                        <div className="space-y-5">
                            <div className="flex flex-wrap items-center justify-between gap-4 rounded-md3-lg bg-surface-container p-5">
                                <BrandLogo className="h-8 w-auto text-primary sm:h-10" />
                                <BrandLogo className="h-8 w-auto text-tertiary sm:h-10" />
                            </div>

                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                                {COLOR_ROLES.map((role) => (
                                    <div
                                        key={role.name}
                                        className={cn(
                                            "flex h-20 flex-col justify-between rounded-md3-lg p-3.5 shadow-xs",
                                            role.bg,
                                            role.fg,
                                        )}
                                    >
                                        <span className="type-label-m">{role.name}</span>
                                        <span className="font-mono text-[11px] opacity-80">MD3 Role</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </SectionCard>
                </div>
            </PageContainer>

            {/* Demo Overlays */}
            <Modal
                isOpen={openModal}
                onClose={() => setOpenModal(false)}
                title={t("designSystem.demos.modalTitle")}
                size="lg"
            >
                <div className="space-y-4">
                    <p className="type-body-l text-on-surface-variant">
                        {t("designSystem.demos.modalBody")}
                    </p>
                    <div className="flex justify-end gap-2">
                        <Button variant="text" onClick={() => setOpenModal(false)}>
                            {t("common.action.cancel")}
                        </Button>
                        <Button variant="filled" onClick={() => setOpenModal(false)}>
                            {t("common.action.confirm")}
                        </Button>
                    </div>
                </div>
            </Modal>

            <Dialog
                isOpen={openDialog}
                onClose={() => setOpenDialog(false)}
                icon={mdRestartAlt}
                title={t("designSystem.demos.dialogTitle")}
                supportingText={t("designSystem.demos.dialogBody")}
                actions={
                    <>
                        <Button variant="text" onClick={() => setOpenDialog(false)}>
                            {t("common.action.cancel")}
                        </Button>
                        <Button
                            variant="filled"
                            onClick={() => {
                                setOpenDialog(false);
                                setOpenSnackbar(true);
                            }}
                        >
                            {t("common.action.confirm")}
                        </Button>
                    </>
                }
            />

            <SideSheet
                isOpen={openSideSheet}
                onClose={() => setOpenSideSheet(false)}
                title={t("designSystem.demos.sideSheetTitle")}
            >
                <p className="type-body-m text-on-surface-variant">
                    {t("designSystem.demos.sideSheetBody")}
                </p>
            </SideSheet>

            <BottomSheet
                isOpen={openBottomSheet}
                onClose={() => setOpenBottomSheet(false)}
                title={t("designSystem.demos.bottomSheetTitle")}
            >
                <div className="space-y-4 pb-4">
                    <p className="type-body-m text-on-surface-variant">
                        {t("designSystem.demos.bottomSheetBody")}
                    </p>
                    <Button variant="filled" fullWidth onClick={() => setOpenBottomSheet(false)}>
                        {t("common.action.close")}
                    </Button>
                </div>
            </BottomSheet>

            <SelectorModal<SampleCatalogEntry>
                isOpen={openSelector}
                onClose={() => setOpenSelector(false)}
                title="Universal SelectorModal"
                items={SAMPLE_CATALOG_ITEMS}
                selectedId={pickedItem.id}
                onSelect={setPickedItem}
                searchFieldsConfig={[FIELD_ID, FIELD_TIER]}
                getSearchTexts={(item) => [
                    item.code,
                    item.names["zh-CN"],
                    item.names["en-US"],
                    item.names["ja-JP"],
                    ...item.tags,
                ]}
                getSearchFields={(item) => ({ tier: item.tier })}
                filterOptions={[
                    { value: "weapon", label: t("items.categories.weapon") },
                    { value: "shield", label: t("items.categories.shield") },
                    { value: "gadget", label: t("items.categories.gadget") },
                    { value: "material", label: t("items.categories.material") },
                ]}
                matchesFilterOption={(item, val) => item.category === val}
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
                    </div>
                )}
            />

            <ImagePreviewModal
                isOpen={openImagePreview}
                onClose={() => setOpenImagePreview(false)}
                title="ARCR.cc Brand Mark"
                imageUrl="/icon.svg"
                alt="ARCR.cc Icon"
                fileName="arcr-icon.png"
            />

            <Snackbar
                open={openSnackbar}
                onClose={() => setOpenSnackbar(false)}
                message={t("designSystem.demos.snackbarMessage")}
                actionLabel={t("designSystem.demos.snackbarAction")}
                onAction={() => setOpenSnackbar(false)}
            />
        </MainLayout>
    );
}
