"use client";

import React, { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import BaseFilters, { FilterButton, FilterSection, FilterToggle } from "@/components/common/BaseFilters";
import ImagePreviewModal from "@/components/common/ImagePreviewModal";
import Modal from "@/components/common/Modal";
import SelectorModal from "@/components/common/SelectorModal";
import MainLayout from "@/components/MainLayout";
import SearchSyntaxHelp from "@/components/search/SearchSyntaxHelp";
import {
    Badge,
    Banner,
    BottomSheet,
    Button,
    Callout,
    Card,
    Checkbox,
    Chip,
    CircularProgress,
    ConfirmDialog,
    ConnectedButtonGroup,
    Fab,
    HoldButton,
    Icon,
    IconButton,
    KeyHint,
    LinearProgress,
    LoadingIndicator,
    Menu,
    NewMarker,
    OptionRow,
    PageContainer,
    PageHeader,
    Radio,
    RangeSlider,
    SegmentedButton,
    Select,
    SideSheet,
    Slider,
    Switch,
    Tabs,
    TextField,
    cn,
    useSnackbar,
} from "@/components/md3";
import type { ButtonColor, ButtonSize, ButtonVariant, IconButtonVariant, OptionRowValue } from "@/components/md3";
import {
    mdAdd,
    mdArrowForward,
    mdBuild,
    mdCategory,
    mdCrisisAlert,
    mdDarkMode,
    mdDeployedCode,
    mdDescription,
    mdDesktopWindows,
    mdExtension,
    mdFilterList,
    mdImage,
    mdKeyboardArrowDown,
    mdLayers,
    mdLightMode,
    mdMedicalServices,
    mdMemory,
    mdPayments,
    mdRestartAlt,
    mdSearch,
    mdSettings,
    mdShield,
    mdStacks,
    mdSwords,
    mdTune,
} from "@/components/md3/icons";
import { ItemTooltipCard, ItemTooltipLayer, itemTooltipProps } from "@/app/items/ItemTooltip";
import { useI18n } from "@/contexts/I18nContext";
import { useInputModality } from "@/lib/inputModality";
import { HOLD_MS, HOLD_ROLLBACK_MS, arEaseEmphasis, arEaseStandard } from "@/lib/motion";
import { SAMPLE_CATALOG_ITEMS, type CatalogCategory, type SampleCatalogEntry } from "@/lib/sample-catalog";
import { FIELD_ID, FIELD_TIER } from "@/lib/searchQuery";
import { OPEN_SEARCH_EVENT, dispatchUiEvent } from "@/lib/uiEvents";
import { useUiSoundEnabled, type UiSoundTag } from "@/lib/uiSound";

/* ==========================================================================
   Static showcase data. Token names are identifiers, so they stay untranslated.
   ========================================================================== */

const PALETTE = [
    { token: "--ar-primary", hex: "#F9EEDF" },
    { token: "--ar-secondary", hex: "#090C19" },
    { token: "--ar-tertiary", hex: "#2E3241" },
    { token: "--ar-secondary-dark", hex: "#606676" },
    { token: "--ar-secondary-mid", hex: "#A4A5AA" },
    { token: "--ar-secondary-light", hex: "#CEC1B0" },
    { token: "--ar-secondary-pale", hex: "#EBDECB" },
    { token: "--ar-complementary", hex: "#FFBC13" },
    { token: "--ar-positive", hex: "#3F92AC" },
    { token: "--ar-negative", hex: "#FF3026" },
    { token: "--ar-negative-dark", hex: "#BA1A1A" },
    { token: "--ar-highlight", hex: "#FD4B10" },
] as const;

const ROLE_SWATCHES = [
    "bg",
    "layer-1",
    "layer-2",
    "layer-3",
    "layer-4",
    "panel",
    "card",
    "field",
    "control",
    "contrast",
    "ghost",
    "track",
    "line",
    "line-faint",
    "fg",
    "fg-subtle",
    "fg-muted",
    "accent-text",
    "accent-tint",
    "positive-text",
    "negative-text",
    "highlight-text",
] as const;

const RADII = [
    { token: "xs", cls: "rounded-ar-xs", px: "2" },
    { token: "sm", cls: "rounded-ar-sm", px: "4" },
    { token: "md", cls: "rounded-ar-md", px: "8" },
    { token: "lg", cls: "rounded-ar-lg", px: "12" },
    { token: "xl", cls: "rounded-ar-xl", px: "28" },
    { token: "pill", cls: "rounded-ar-pill", px: "h/2" },
] as const;

const LAYERS = ["bg-ar-bg", "bg-ar-layer-1", "bg-ar-layer-2", "bg-ar-layer-3", "bg-ar-layer-4"] as const;

/* Mono numbers at a given level. Built from plain utilities so they never
   compete with a second type-ar-* class for font-family on the same element. */
const MONO = "font-mono font-bold tabular-nums leading-[var(--ar-lh-mono)]";
const MONO_CAPTION = `${MONO} text-[length:var(--ar-text-caption)]`;
const MONO_DETAILS = `${MONO} text-[length:var(--ar-text-details)]`;
const MONO_H6 = `${MONO} text-[length:var(--ar-text-h6)]`;
const MONO_H4 = `${MONO} text-[length:var(--ar-text-h4)]`;

type TypeSample = "heading" | "label" | "body" | "mono";

// `cls` is the class the sample uses; mono only sets the family, so it borrows the h4 size.
const TYPE_SCALE: ReadonlyArray<{ token: string; cls: string; meta: string; sample: TypeSample }> = [
    { token: "type-ar-h1", cls: "type-ar-h1", meta: "Prompt 900 · 43 / 1.15", sample: "heading" },
    { token: "type-ar-h2", cls: "type-ar-h2", meta: "Prompt 900 · 32 / 1.2", sample: "heading" },
    { token: "type-ar-h3", cls: "type-ar-h3", meta: "Prompt 900 · 26 / 1.25", sample: "heading" },
    { token: "type-ar-h4", cls: "type-ar-h4", meta: "Urbanist 900 · 19 / 1.2", sample: "heading" },
    { token: "type-ar-h5", cls: "type-ar-h5", meta: "Prompt 700 · 16 / 1.4", sample: "heading" },
    { token: "type-ar-h6", cls: "type-ar-h6", meta: "Urbanist 700 · 14 / 1.2", sample: "label" },
    { token: "type-ar-subheader", cls: "type-ar-subheader", meta: "Urbanist 700 · 16 / 1.2", sample: "label" },
    { token: "type-ar-button", cls: "type-ar-button", meta: "Urbanist 700 · 16 / 1", sample: "label" },
    { token: "type-ar-body", cls: "type-ar-body", meta: "Barlow 500 · 16 / 1.5", sample: "body" },
    { token: "type-ar-body-long", cls: "type-ar-body-long", meta: "Barlow 500 · 16 / 1.7", sample: "body" },
    { token: "type-ar-details", cls: "type-ar-details", meta: "Barlow 500 · 15 / 1.4", sample: "body" },
    { token: "type-ar-caption", cls: "type-ar-caption", meta: "Barlow 600 · 13 / 1.3", sample: "body" },
    { token: "type-ar-mono", cls: MONO_H4, meta: "JetBrains Mono 700 · 1.32", sample: "mono" },
];

const BUTTON_VARIANTS: ReadonlyArray<{ variant: ButtonVariant; color?: ButtonColor }> = [
    { variant: "filled", color: "primary" },
    { variant: "filled", color: "secondary" },
    { variant: "filled", color: "tertiary" },
    { variant: "filled", color: "error" },
    { variant: "tonal" },
    { variant: "outlined" },
    { variant: "elevated" },
    { variant: "text" },
];

const BUTTON_SIZES: readonly ButtonSize[] = ["xs", "s", "m", "l", "xl"];

const ICON_BUTTON_VARIANTS: readonly IconButtonVariant[] = ["standard", "filled", "tonal", "outlined"];

const CATEGORY_ICON: Record<CatalogCategory, string> = {
    weapon: mdSwords,
    shield: mdShield,
    gadget: mdBuild,
    material: mdLayers,
    consumable: mdMedicalServices,
    blueprint: mdDescription,
    mod: mdExtension,
    augment: mdMemory,
    throwable: mdCrisisAlert,
    deployable: mdDeployedCode,
    currency: mdPayments,
    ammo: mdStacks,
    misc: mdCategory,
};

const RARITY_CLASS = ["", "ar-rarity-1", "ar-rarity-2", "ar-rarity-3", "ar-rarity-4", "ar-rarity-5", "ar-rarity-6"] as const;

// One sample entry per tier (1–5), in tier order, for the tile and rarity rows.
const TILE_ITEMS: readonly SampleCatalogEntry[] = ([1, 2, 3, 4, 5] as const)
    .map((tier) => SAMPLE_CATALOG_ITEMS.find((item) => item.tier === tier))
    .filter((item): item is SampleCatalogEntry => Boolean(item));

/** Thousands always use a comma, whatever the browser locale (DESIGN.md 3.2). */
function formatCount(value: number) {
    return String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

/* ==========================================================================
   Layout helpers: a numbered section with an eyebrow + ar-h3 heading, and the
   filled panel (c-layer-1, radius 12) the samples sit on. Neither clips its
   content, so the glow rings around hosts inside stay visible.
   ========================================================================== */

function DemoSection({
    id,
    index,
    title,
    description,
    children,
}: {
    id: string;
    index: number;
    title: React.ReactNode;
    description?: React.ReactNode;
    children: React.ReactNode;
}) {
    const headingId = `${id}-heading`;
    return (
        <section id={id} aria-labelledby={headingId} className="scroll-mt-[calc(var(--app-bar-h)+1rem)]">
            <header className="mb-5 border-b border-ar-line-faint pb-4">
                <span className={cn(MONO_H6, "text-ar-accent-text")}>{String(index).padStart(2, "0")}</span>
                <h2 id={headingId} className="mt-1 type-ar-h3 text-ar-fg">
                    {title}
                </h2>
                {description && <p className="mt-2 max-w-3xl type-ar-body text-ar-fg-subtle">{description}</p>}
            </header>
            <div className="space-y-4">{children}</div>
        </section>
    );
}

function Panel({ title, className, children }: { title?: React.ReactNode; className?: string; children: React.ReactNode }) {
    return (
        <div className={cn("rounded-ar-lg bg-ar-layer-1 p-5 text-ar-fg sm:p-6", className)}>
            {title && <h3 className="mb-4 type-ar-h6 text-ar-fg-muted">{title}</h3>}
            {children}
        </div>
    );
}

/** Mono caption under a sample: a token name or a value. */
function TokenLabel({ children, className }: { children: React.ReactNode; className?: string }) {
    return <span className={cn(MONO_CAPTION, "break-all text-ar-fg-muted", className)}>{children}</span>;
}

/** One rarity tag segment (DESIGN.md 8.3): rarity fill, caption type in uppercase. */
function RarityTag({ tier, className, children }: { tier: number; className?: string; children: React.ReactNode }) {
    // The caption type sits on the wrapper so `uppercase` on the segment is not
    // competing with the type utility's own text-transform.
    return (
        <span className="inline-flex type-ar-caption">
            <span className={cn(RARITY_CLASS[tier], "inline-flex h-[var(--ar-h-tag)] items-center rounded-ar-xs px-1.5 uppercase", className)}>
                {children}
            </span>
        </span>
    );
}

/* ==========================================================================
   Theme roles: one markup block rendered inside the dark and the light surface
   context, so every swatch resolves its role for that theme.
   ========================================================================== */

function RolePanel({ mode, title }: { mode: "dark" | "light"; title: string }) {
    const { t } = useI18n();
    // data-surface="card" carries the light role set; its page fill is reset to
    // the light page bg (cream) instead of the card's paper white.
    const surfaceProps =
        mode === "dark"
            ? { "data-surface": "inverse" }
            : { "data-surface": "card", style: { "--ar-c-bg": "var(--ar-primary)" } as React.CSSProperties };
    return (
        <div {...surfaceProps} className="rounded-ar-lg border border-ar-line bg-ar-bg p-5 text-ar-fg sm:p-6">
            <div className="flex items-center justify-between gap-3">
                <h3 className="type-ar-h4">{title}</h3>
                <Icon path={mode === "dark" ? mdDarkMode : mdLightMode} size={24} className="text-ar-fg-muted" />
            </div>
            <ul className="mt-4 space-y-1">
                <li className="type-ar-body text-ar-fg">{t("designSystem.sections.roles.fg")}</li>
                <li className="type-ar-body text-ar-fg-subtle">{t("designSystem.sections.roles.subtle")}</li>
                <li className="type-ar-body text-ar-fg-muted">{t("designSystem.sections.roles.muted")}</li>
                <li className="type-ar-h6 text-ar-accent-text">{t("designSystem.sections.roles.accent")}</li>
            </ul>
            <ul className="mt-5 grid grid-cols-2 gap-x-3 gap-y-3 sm:grid-cols-3">
                {ROLE_SWATCHES.map((role) => (
                    <li key={role} className="flex min-w-0 items-center gap-2">
                        <span
                            aria-hidden="true"
                            className="size-7 shrink-0 rounded-ar-sm border border-ar-line-faint"
                            style={{ backgroundColor: `var(--ar-c-${role})` }}
                        />
                        <TokenLabel>{role}</TokenLabel>
                    </li>
                ))}
            </ul>
        </div>
    );
}

/* ==========================================================================
   Motion samples (DESIGN.md 7). Each replays on demand; the first render shows
   the end state so server and client markup match.
   ========================================================================== */

function MotionSamples() {
    const { t } = useI18n();
    const reduced = useReducedMotion();
    const [rise, setRise] = useState(0);
    const [stagger, setStagger] = useState(0);
    const [emphasis, setEmphasis] = useState(0);
    const [swapped, setSwapped] = useState(false);

    const tween = { duration: 0.3, ease: arEaseStandard };

    const tileCls = "rounded-ar-md bg-ar-layer-3 border border-ar-line-faint";

    return (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Panel title={t("designSystem.sections.motion.rise")}>
                <div className="flex min-h-24 flex-wrap items-center justify-between gap-4">
                    <motion.div
                        key={rise}
                        className={cn(tileCls, "flex h-16 w-28 items-center justify-center")}
                        initial={rise === 0 ? false : { opacity: 0, y: reduced ? 0 : 24 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={reduced ? { duration: 0 } : tween}
                    >
                        <TokenLabel>300ms · 24px</TokenLabel>
                    </motion.div>
                    <Button variant="outlined" icon={mdRestartAlt} onClick={() => setRise((n) => n + 1)}>
                        {t("designSystem.sections.motion.replay")}
                    </Button>
                </div>
            </Panel>

            <Panel title={t("designSystem.sections.motion.stagger")}>
                <div className="flex min-h-24 flex-wrap items-center justify-between gap-4">
                    <div key={stagger} className="flex gap-2">
                        {Array.from({ length: 6 }, (_, i) => (
                            <motion.span
                                key={i}
                                aria-hidden="true"
                                className={cn(tileCls, "block size-8")}
                                initial={stagger === 0 ? false : { opacity: 0, y: reduced ? 0 : 24 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={reduced ? { duration: 0 } : { ...tween, delay: i * 0.05 }}
                            />
                        ))}
                    </div>
                    <Button variant="outlined" icon={mdRestartAlt} onClick={() => setStagger((n) => n + 1)}>
                        {t("designSystem.sections.motion.replay")}
                    </Button>
                </div>
                <TokenLabel className="mt-2 block">50ms × 6</TokenLabel>
            </Panel>

            <Panel title={t("designSystem.sections.motion.swap")}>
                <div className="flex min-h-24 flex-wrap items-center justify-between gap-4">
                    {/* Both labels share one grid cell and cross-fade over 500ms. */}
                    <div className="grid type-ar-h4 text-ar-fg" aria-live="polite">
                        <span
                            aria-hidden={swapped}
                            className={cn(
                                "col-start-1 row-start-1 transition-opacity duration-ar-swap ease-ar-standard motion-reduce:transition-none",
                                swapped ? "opacity-0" : "opacity-100",
                            )}
                        >
                            {t("designSystem.sections.motion.swapFrom")}
                        </span>
                        <span
                            aria-hidden={!swapped}
                            className={cn(
                                "col-start-1 row-start-1 transition-opacity duration-ar-swap ease-ar-standard motion-reduce:transition-none",
                                swapped ? "opacity-100" : "opacity-0",
                            )}
                        >
                            {t("designSystem.sections.motion.swapTo")}
                        </span>
                    </div>
                    <Button variant="outlined" onClick={() => setSwapped((v) => !v)}>
                        {t("designSystem.sections.motion.toggle")}
                    </Button>
                </div>
                <TokenLabel className="mt-2 block">500ms</TokenLabel>
            </Panel>

            <Panel title={t("designSystem.sections.motion.emphasis")}>
                <div className="flex min-h-24 flex-wrap items-center justify-between gap-4">
                    <motion.div
                        key={emphasis}
                        className="flex h-16 w-28 items-center justify-center rounded-ar-md bg-ar-card text-ar-fg"
                        data-surface="card"
                        initial={emphasis === 0 ? false : { opacity: 0, scale: reduced ? 1 : 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={reduced ? { duration: 0 } : { duration: 0.3, ease: arEaseEmphasis }}
                    >
                        <TokenLabel>0.8 → 1</TokenLabel>
                    </motion.div>
                    <Button variant="outlined" icon={mdRestartAlt} onClick={() => setEmphasis((n) => n + 1)}>
                        {t("designSystem.sections.motion.replay")}
                    </Button>
                </div>
            </Panel>

            <Panel className="md:col-span-2">
                <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                    {[
                        ["--ar-dur-micro", "150ms"],
                        ["--ar-dur-fast", "250ms"],
                        ["--ar-dur-standard", "300ms"],
                        ["--ar-dur-swap", "500ms"],
                    ].map(([token, value]) => (
                        <div key={token} className="min-w-0">
                            <dt>
                                <TokenLabel>{token}</TokenLabel>
                            </dt>
                            <dd className={cn(MONO_H4, "text-ar-fg")}>{value}</dd>
                        </div>
                    ))}
                </dl>
                <TokenLabel className="mt-4 block">--ar-ease-standard: cubic-bezier(0.333, 0, 0.667, 1)</TokenLabel>
            </Panel>
        </div>
    );
}

/* ==========================================================================
   Interaction rules (README 10.3–10.10, 12–14). Every sample uses the real
   primitive, so the page shows the behaviour that ships, not a mock.
   ========================================================================== */

/** Prefix for the interaction demo keys. */
const IX = "designSystem.sections.interaction";

const DEMO_SLOT_COUNT = 3;

type DemoTab = "overview" | "stats" | "crafting" | "intel";
type DemoAmmo = "light" | "medium" | "heavy";
type DemoQuality = "low" | "medium" | "high" | "epic";

const DEFAULT_QUALITY: DemoQuality = "high";

/** Sound tags with a sample button, from the quietest press to the notification cues (README 14). */
const SOUND_SAMPLES: readonly UiSoundTag[] = [
    "UI.Sound.Button.Small",
    "UI.Sound.Button.Tab",
    "UI.Sound.Button.Big",
    "UI.Sound.Button.BackExit",
    "UI.Sound.Button.Negative",
    "UI.Sound.Message.NonCritical",
];

/** Hold to confirm: clears three demo slots, with the ConfirmDialog fallback for assistive tech and a result snackbar. */
function HoldDemo() {
    const { t } = useI18n();
    const snackbar = useSnackbar();
    const [filled, setFilled] = useState(DEMO_SLOT_COUNT);
    const [confirmOpen, setConfirmOpen] = useState(false);
    const actionLabel = t(`${IX}.hold.action`);

    const clearSlots = () => {
        setFilled(0);
        snackbar.show({ key: "ds-hold", label: t(`${IX}.hold.title`), title: t(`${IX}.hold.done`) });
    };

    return (
        <Panel title={t(`${IX}.hold.title`)}>
            <p className="mb-4 type-ar-details text-ar-fg-subtle">{t(`${IX}.hold.description`)}</p>
            <ul className="mb-5 flex flex-wrap gap-3 p-1" aria-hidden="true">
                {TILE_ITEMS.slice(0, DEMO_SLOT_COUNT).map((item, index) =>
                    index < filled ? (
                        <li key={item.id} className={cn("ar-item-tile", RARITY_CLASS[item.tier])}>
                            <Icon path={CATEGORY_ICON[item.category]} className="ar-item-tile-icon p-[calc(10px*var(--ar-scale))]" />
                        </li>
                    ) : (
                        <li key={item.id} className="ar-item-tile ar-item-tile--empty" />
                    ),
                )}
            </ul>
            <div className="flex flex-wrap items-center gap-3 p-1">
                <HoldButton
                    variant="filled"
                    color="error"
                    disabled={filled === 0}
                    onHoldComplete={clearSlots}
                    onFallback={() => setConfirmOpen(true)}
                >
                    {t("common.action.holdPrefix", { action: actionLabel })}
                </HoldButton>
                <Button variant="text" icon={mdRestartAlt} disabled={filled === DEMO_SLOT_COUNT} onClick={() => setFilled(DEMO_SLOT_COUNT)}>
                    {t("common.action.reset")}
                </Button>
                <span className={cn(MONO_DETAILS, "text-ar-fg")}>
                    {filled}/{DEMO_SLOT_COUNT}
                </span>
            </div>
            <p className="mt-4 type-ar-caption text-ar-fg-muted">{t(`${IX}.hold.reducedMotion`)}</p>
            <TokenLabel className="mt-1 block">
                --ar-dur-hold {HOLD_MS}ms · --ar-dur-hold-rollback {HOLD_ROLLBACK_MS}ms
            </TokenLabel>

            <ConfirmDialog
                open={confirmOpen}
                onClose={() => setConfirmOpen(false)}
                title={t(`${IX}.hold.confirmTitle`)}
                body={t(`${IX}.hold.confirmBody`)}
                confirmLabel={actionLabel}
                cancelLabel={t(`${IX}.hold.keep`)}
                tone="danger"
                irreversible
                onConfirm={clearSlots}
            />
        </Panel>
    );
}

/** Key hints follow the input device: shown after a key press, hidden on pointer or touch. */
function KeyHintDemo() {
    const { t } = useI18n();
    const modality = useInputModality();
    return (
        <Panel title={t(`${IX}.keyHint.title`)}>
            <p className="mb-4 type-ar-details text-ar-fg-subtle">{t(`${IX}.keyHint.description`)}</p>
            {/* Not a live region: the indicator changes on every device switch and would chatter. */}
            <p className="mb-4 type-ar-h6 text-ar-accent-text">
                {t(`${IX}.keyHint.current`, { mode: t(`${IX}.keyHint.${modality}`) })}
            </p>
            <div className="flex min-h-[var(--ar-h-button)] flex-wrap items-center gap-x-[calc(30px*var(--ar-scale))] gap-y-3">
                <Callout keys="Mod+K" label={t(`${IX}.keyHint.sample`)} />
                <Callout keys={["Q", "E"]} label={t(`${IX}.tabs.title`)} dim />
                <Callout keys="Esc" label={t("common.action.back")} pill />
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-ar-line-faint pt-4">
                <KeyHint combo="Mod+K" />
                <KeyHint combo="?" />
                <KeyHint combo="Esc" />
                <TokenLabel>when=&quot;always&quot;</TokenLabel>
            </div>
        </Panel>
    );
}

/** Tabs with Q / E hotkeys (keycaps on either side), the interp-24 sliding frame and a locked tab. */
function TabsDemo() {
    const { t } = useI18n();
    const [tab, setTab] = useState<DemoTab>("overview");
    const items: ReadonlyArray<{ value: DemoTab; label: string; locked?: boolean; lockedReason?: string }> = [
        { value: "overview", label: t(`${IX}.tabs.overview`) },
        { value: "stats", label: t(`${IX}.tabs.stats`) },
        { value: "crafting", label: t(`${IX}.tabs.crafting`) },
        { value: "intel", label: t(`${IX}.tabs.intel`), locked: true, lockedReason: t(`${IX}.tabs.lockedReason`) },
    ];
    const current = items.find((item) => item.value === tab);
    return (
        <Panel title={t(`${IX}.tabs.title`)}>
            <p className="mb-4 type-ar-details text-ar-fg-subtle">{t(`${IX}.tabs.description`)}</p>
            <Tabs hotkeys scrollable value={tab} onValueChange={setTab} items={items} aria-label={t(`${IX}.tabs.title`)} />
            <div className="mt-4 rounded-ar-md bg-ar-layer-2 px-4 py-3 type-ar-h4 text-ar-fg">{current?.label}</div>
            <TokenLabel className="mt-2 block">Q / E · ← / → · Home / End · interp 24</TokenLabel>
        </Panel>
    );
}

/** Manual activation: arrows only move focus and stop at the ends; Enter / Space or a click commits. */
function SegmentedDemo() {
    const { t } = useI18n();
    const [ammo, setAmmo] = useState<DemoAmmo>("medium");
    return (
        <Panel title={t(`${IX}.segmented.title`)}>
            <p className="mb-4 type-ar-details text-ar-fg-subtle">{t(`${IX}.segmented.description`)}</p>
            <SegmentedButton
                activation="manual"
                value={ammo}
                onValueChange={setAmmo}
                aria-label={t(`${IX}.segmented.label`)}
                options={(["light", "medium", "heavy"] as const).map((value) => ({
                    value,
                    label: t(`designSystem.sections.controls.radio${value[0].toUpperCase()}${value.slice(1)}`),
                }))}
            />
            <TokenLabel className="mt-3 block">activation=&quot;manual&quot; · {ammo}</TokenLabel>
        </Panel>
    );
}

/** Option rows: ‹ value › that stops at the ends, a switch row, and the "changed" dot. */
function OptionRowDemo() {
    const { t } = useI18n();
    const [quality, setQuality] = useState<DemoQuality>(DEFAULT_QUALITY);
    const [damageNumbers, setDamageNumbers] = useState(false);
    const qualityOptions: ReadonlyArray<OptionRowValue<DemoQuality>> = (["low", "medium", "high", "epic"] as const).map((value) => ({
        value,
        label: t(`${IX}.optionRow.${value}`),
    }));
    return (
        <Panel title={t(`${IX}.optionRow.title`)}>
            <p className="mb-4 type-ar-details text-ar-fg-subtle">{t(`${IX}.optionRow.description`)}</p>
            <div className="max-w-xl space-y-3 p-1">
                <OptionRow
                    label={t(`${IX}.optionRow.label`)}
                    value={quality}
                    options={qualityOptions}
                    onValueChange={setQuality}
                    changed={quality !== DEFAULT_QUALITY}
                />
                <OptionRow
                    variant="switch"
                    label={t(`${IX}.optionRow.switchLabel`)}
                    checked={damageNumbers}
                    onCheckedChange={setDamageNumbers}
                    changed={damageNumbers}
                />
            </div>
        </Panel>
    );
}

/** Tier 1 feedback (README 13): the new-content dot and the attention ring; both static under reduced motion. */
function MarkersDemo() {
    const { t } = useI18n();
    return (
        <Panel title={t(`${IX}.markers.title`)}>
            <p className="mb-4 type-ar-details text-ar-fg-subtle">{t(`${IX}.markers.description`)}</p>
            <div className="flex flex-wrap items-center gap-6 p-1">
                <span className="inline-flex items-center gap-2 type-ar-body text-ar-fg">
                    <NewMarker />
                    {t(`${IX}.markers.newLabel`)}
                </span>
                <span className="ar-attention inline-flex h-[var(--ar-h-button)] items-center rounded-ar-pill bg-ar-layer-3 px-5 type-ar-button text-ar-fg">
                    {t(`${IX}.markers.attentionLabel`)}
                </span>
            </div>
            <TokenLabel className="mt-3 block">.ar-new · .ar-attention</TokenLabel>
        </Panel>
    );
}

/** Tier 2 feedback: the snackbar channel (queue of three, de-dupe by key, pause on hover / focus, error tone, action). */
function SnackbarDemo() {
    const { t } = useI18n();
    const snackbar = useSnackbar();
    const label = t(`${IX}.snackbarQueue.label`);

    const showQueue = () => {
        (["first", "second", "third"] as const).forEach((step) => {
            // Fixed keys: pressing again replaces the same three bars and restarts their timers.
            snackbar.show({ key: `ds-queue-${step}`, label, title: t(`${IX}.snackbarQueue.${step}`) });
        });
    };

    return (
        <Panel title={t(`${IX}.snackbarQueue.title`)}>
            <p className="mb-4 type-ar-details text-ar-fg-subtle">{t(`${IX}.snackbarQueue.description`)}</p>
            <div className="flex flex-wrap gap-3">
                <Button variant="filled" color="secondary" onClick={showQueue}>
                    {t(`${IX}.snackbarQueue.trigger`)}
                </Button>
                <Button
                    variant="outlined"
                    onClick={() =>
                        snackbar.show({
                            key: "ds-error",
                            label,
                            title: t("designSystem.sections.progress.bannerError"),
                            tone: "error",
                        })
                    }
                >
                    {t(`${IX}.snackbarQueue.errorTrigger`)}
                </Button>
                <Button
                    variant="outlined"
                    onClick={() =>
                        snackbar.show({
                            key: "ds-action",
                            label,
                            title: t("designSystem.demos.snackbarMessage"),
                            action: { label: t("designSystem.demos.snackbarAction"), onAction: () => undefined },
                        })
                    }
                >
                    {t(`${IX}.snackbarQueue.actionTrigger`)}
                </Button>
            </div>
            <TokenLabel className="mt-3 block">top 10vh · max 3 · 4s / 8s</TokenLabel>
        </Panel>
    );
}

/** Simple tooltips: portalled, 400ms hover delay, immediate on keyboard focus, Esc closes. */
function TooltipDemo() {
    const { t } = useI18n();
    return (
        <Panel title={t(`${IX}.tooltip.title`)}>
            <p className="mb-4 type-ar-details text-ar-fg-subtle">{t(`${IX}.tooltip.description`)}</p>
            <div className="flex flex-wrap items-center gap-4 p-1">
                <IconButton
                    variant="tonal"
                    icon={mdAdd}
                    label={t("designSystem.sections.modals.tooltipTrigger")}
                    tooltip={t("designSystem.sections.modals.tooltipText")}
                />
                <IconButton
                    variant="outlined"
                    icon={mdSearch}
                    label={t(`${IX}.keyHint.sample`)}
                    tooltipShortcut="Mod+K"
                    tooltipSide="bottom"
                    onClick={() => dispatchUiEvent(OPEN_SEARCH_EVENT)}
                />
            </div>
        </Panel>
    );
}

/** UI sound (README 14): silent by default; the toggle lives in Settings. */
function SoundDemo() {
    const { t } = useI18n();
    const enabled = useUiSoundEnabled();
    return (
        <Panel title={t(`${IX}.sound.title`)}>
            <p className="mb-4 type-ar-details text-ar-fg-subtle">{t(`${IX}.sound.description`)}</p>
            <p className="mb-4 type-ar-h6 text-ar-accent-text">
                {t(`${IX}.sound.status`, { state: t(enabled ? "settings.sound.on" : "settings.sound.off") })}
            </p>
            <div className="flex flex-wrap gap-3">
                {SOUND_SAMPLES.map((tag) => (
                    // The Button plays its own `sound` tag through the shared delegation, so the sample
                    // obeys the same opt-in, gesture and concurrency rules as every other control.
                    <Button key={tag} variant="outlined" size="s" sound={tag}>
                        {t(`${IX}.sound.play`, { name: tag.replace("UI.Sound.", "") })}
                    </Button>
                ))}
            </div>
            <TokenLabel className="mt-3 block">gameVolume × 2.5 ≤ 1 · ±5% rate · localStorage arcr-ui-sound</TokenLabel>
        </Panel>
    );
}

export default function DesignSystemClient() {
    const { locale, t } = useI18n();
    const snackbar = useSnackbar();

    // Universal Modal states
    const [openModal, setOpenModal] = useState(false);
    const [openDialog, setOpenDialog] = useState(false);
    const [openSideSheet, setOpenSideSheet] = useState(false);
    const [openBottomSheet, setOpenBottomSheet] = useState(false);
    const [openSelector, setOpenSelector] = useState(false);
    const [openImagePreview, setOpenImagePreview] = useState(false);
    const [pickedItem, setPickedItem] = useState<SampleCatalogEntry>(SAMPLE_CATALOG_ITEMS[0]);

    // Inline BaseFilters demo states
    const [demoQuery, setDemoQuery] = useState("");
    const [demoSortBy, setDemoSortBy] = useState("tier");
    const [demoSortOrder, setDemoSortOrder] = useState<"asc" | "desc">("desc");
    const [demoTag, setDemoTag] = useState<string>("weapon");
    const [demoToggle, setDemoToggle] = useState(true);

    // Primitive control states
    const [glowPinned, setGlowPinned] = useState(false);
    const [buttonSelected, setButtonSelected] = useState(true);
    const [segVal, setSegVal] = useState<"system" | "light" | "dark">("dark");
    const [groupVal, setGroupVal] = useState<string[]>(["tier"]);
    const [tabVal, setTabVal] = useState<string>("all");
    const [textVal, setTextVal] = useState("");
    const [errorVal, setErrorVal] = useState("");
    const [selectVal, setSelectVal] = useState("dam");
    const [switchVal, setSwitchVal] = useState(true);
    const [checkVal, setCheckVal] = useState(true);
    const [radioVal, setRadioVal] = useState<"light" | "medium" | "heavy">("medium");
    const [sliderVal, setSliderVal] = useState(64);
    const [rangeVal, setRangeVal] = useState<[number, number]>([20, 80]);
    const [filterChip, setFilterChip] = useState(true);
    const [inputChips, setInputChips] = useState<string[]>(["weapon", "shield", "gadget"]);
    const [selectedTile, setSelectedTile] = useState<number | null>(TILE_ITEMS[2]?.id ?? null);

    const tierName = (tier: number) =>
        tier === 6 ? t("designSystem.sections.chips.amplified") : t(`items.tiers.t${tier}`);

    return (
        <MainLayout>
            <PageContainer>
                <div className="space-y-12 sm:space-y-16">
                    <PageHeader
                        eyebrow={t("designSystem.eyebrow")}
                        title={t("designSystem.title")}
                        description={t("designSystem.subtitle")}
                    />

                    {/* 1. Palette */}
                    <DemoSection
                        id="palette"
                        index={1}
                        title={t("designSystem.sections.palette.title")}
                        description={t("designSystem.sections.palette.description")}
                    >
                        <Panel>
                            <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                                {PALETTE.map((swatch) => (
                                    <li key={swatch.token} className="min-w-0">
                                        <span
                                            aria-hidden="true"
                                            className="block h-16 rounded-ar-md border border-ar-line-faint"
                                            style={{ backgroundColor: `var(${swatch.token})` }}
                                        />
                                        <TokenLabel className="mt-2 block">{swatch.token}</TokenLabel>
                                        <span className={cn(MONO_DETAILS, "text-ar-fg")}>{swatch.hex}</span>
                                    </li>
                                ))}
                            </ul>
                        </Panel>
                    </DemoSection>

                    {/* 2. Theme roles */}
                    <DemoSection
                        id="roles"
                        index={2}
                        title={t("designSystem.sections.roles.title")}
                        description={t("designSystem.sections.roles.description")}
                    >
                        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                            <RolePanel mode="dark" title={t("settings.visual.modes.dark")} />
                            <RolePanel mode="light" title={t("settings.visual.modes.light")} />
                        </div>
                    </DemoSection>

                    {/* 3. Type scale */}
                    <DemoSection
                        id="typography"
                        index={3}
                        title={t("designSystem.sections.typography.title")}
                        description={t("designSystem.sections.typography.description")}
                    >
                        <Panel>
                            <ul className="divide-y divide-ar-line-faint">
                                {TYPE_SCALE.map((row) => (
                                    <li
                                        key={row.token}
                                        className="grid grid-cols-1 gap-1 py-4 first:pt-0 last:pb-0 md:grid-cols-[14rem_minmax(0,1fr)] md:items-baseline md:gap-6"
                                    >
                                        <div className="flex min-w-0 flex-col">
                                            <span className={cn(MONO_DETAILS, "text-ar-fg")}>{row.token}</span>
                                            <TokenLabel>{row.meta}</TokenLabel>
                                        </div>
                                        <p className={cn("min-w-0 break-words text-ar-fg", row.cls)}>
                                            {row.sample === "heading"
                                                ? t("designSystem.sections.typography.heading")
                                                : row.sample === "label"
                                                  ? t("designSystem.sections.typography.label")
                                                  : row.sample === "mono"
                                                    ? `${formatCount(3780)} ×10 2/50 04:59`
                                                    : t("designSystem.sections.typography.body")}
                                        </p>
                                    </li>
                                ))}
                            </ul>
                        </Panel>
                    </DemoSection>

                    {/* 4. Shape, surfaces, glow */}
                    <DemoSection
                        id="shape"
                        index={4}
                        title={t("designSystem.sections.shape.title")}
                        description={t("designSystem.sections.shape.description")}
                    >
                        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                            <Panel title={t("designSystem.sections.shape.radius")}>
                                <ul className="grid grid-cols-3 gap-4 sm:grid-cols-6">
                                    {RADII.map((r) => (
                                        <li key={r.token} className="flex flex-col items-center gap-2">
                                            <span aria-hidden="true" className={cn("block h-12 w-full border border-ar-line bg-ar-layer-3", r.cls)} />
                                            <TokenLabel>
                                                {r.token} · {r.px}
                                            </TokenLabel>
                                        </li>
                                    ))}
                                </ul>
                            </Panel>
                            <Panel title={t("designSystem.sections.shape.layers")}>
                                <ul className="grid grid-cols-5 gap-2">
                                    {LAYERS.map((cls, i) => (
                                        <li key={cls} className="flex flex-col items-center gap-2">
                                            <span aria-hidden="true" className={cn("block h-12 w-full rounded-ar-md border border-ar-line-faint", cls)} />
                                            <TokenLabel>{i === 0 ? "bg" : `layer-${i}`}</TokenLabel>
                                        </li>
                                    ))}
                                </ul>
                            </Panel>
                        </div>

                        <Panel title={t("designSystem.sections.shape.cards")}>
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                                <Card variant="filled" className="bg-ar-layer-2 p-4">
                                    <div className="type-ar-h4">{t("designSystem.sections.shape.cardFilled")}</div>
                                    <p className="mt-1 type-ar-details text-ar-fg-muted">{t("designSystem.sections.shape.cardBody")}</p>
                                    <TokenLabel className="mt-3 block">filled</TokenLabel>
                                </Card>
                                <Card variant="outlined" className="p-4">
                                    <div className="type-ar-h4">{t("designSystem.sections.shape.cardOutlined")}</div>
                                    <p className="mt-1 type-ar-details text-ar-fg-muted">{t("designSystem.sections.shape.cardBody")}</p>
                                    <TokenLabel className="mt-3 block">outlined</TokenLabel>
                                </Card>
                                <Card variant="elevated" className="p-4">
                                    <div className="type-ar-h4">{t("designSystem.sections.shape.cardElevated")}</div>
                                    <p className="mt-1 type-ar-details text-ar-fg-muted">{t("designSystem.sections.shape.cardBody")}</p>
                                    <TokenLabel className="mt-3 block">elevated</TokenLabel>
                                </Card>
                                <Card
                                    variant="outlined"
                                    className="p-4"
                                    onClick={() =>
                                        snackbar.show({ key: "ds-card", title: t("designSystem.demos.snackbarMessage") })
                                    }
                                >
                                    <span className="flex items-center justify-between gap-2">
                                        <span className="type-ar-h4">{t("designSystem.sections.shape.cardInteractive")}</span>
                                        <Icon path={mdArrowForward} size={20} className="shrink-0 text-ar-fg-muted" />
                                    </span>
                                    <span className="mt-1 block type-ar-details text-ar-fg-muted">{t("designSystem.sections.shape.cardBody")}</span>
                                    <TokenLabel className="mt-3 block">onClick</TokenLabel>
                                </Card>
                            </div>
                        </Panel>

                        <Panel title={t("designSystem.sections.shape.glow")}>
                            {/* Glow hosts and their wrappers never clip, so the ring 4px outside stays visible. */}
                            <div className="flex flex-wrap items-center gap-6 p-1">
                                <button
                                    type="button"
                                    aria-pressed={glowPinned}
                                    data-glow={glowPinned ? "on" : undefined}
                                    onClick={() => setGlowPinned((v) => !v)}
                                    className="ar-glow inline-flex h-[var(--ar-h-button)] items-center rounded-ar-md bg-ar-layer-3 px-5 type-ar-button text-ar-fg"
                                >
                                    {t("designSystem.sections.shape.glowPin")}
                                    <span className="ar-glow-fx" aria-hidden="true" />
                                </button>
                                <button
                                    type="button"
                                    className="ar-glow ar-glow-pill inline-flex h-[var(--ar-h-button)] items-center rounded-ar-pill bg-ar-contrast px-6 type-ar-button text-ar-contrast-fg"
                                >
                                    {t("designSystem.sections.shape.glowHover")}
                                    <span className="ar-glow-fx" aria-hidden="true" />
                                </button>
                                <span className="inline-flex flex-col items-start gap-2">
                                    <span
                                        aria-hidden="true"
                                        className="block h-[var(--ar-h-button)] w-32 rounded-ar-pill bg-ar-layer-3 outline-2 outline-offset-2 outline-ar-fg outline-solid"
                                    />
                                    <TokenLabel>{t("designSystem.sections.shape.focus")} · 2px</TokenLabel>
                                </span>
                            </div>
                        </Panel>
                    </DemoSection>

                    {/* 5. Buttons */}
                    <DemoSection
                        id="buttons"
                        index={5}
                        title={t("designSystem.sections.buttons.title")}
                        description={t("designSystem.sections.buttons.description")}
                    >
                        <Panel title={t("designSystem.sections.buttons.variants")}>
                            <ul className="flex flex-wrap items-start gap-x-4 gap-y-5">
                                {BUTTON_VARIANTS.map(({ variant, color }) => (
                                    <li key={`${variant}-${color ?? "default"}`} className="flex flex-col items-start gap-2">
                                        <Button variant={variant} color={color} size="m">
                                            {variant}
                                        </Button>
                                        <TokenLabel>{color ? `${variant} · ${color}` : variant}</TokenLabel>
                                    </li>
                                ))}
                                <li className="flex flex-col items-start gap-2">
                                    <Button
                                        variant="outlined"
                                        size="m"
                                        selected={buttonSelected}
                                        aria-pressed={buttonSelected}
                                        onClick={() => setButtonSelected((v) => !v)}
                                    >
                                        selected
                                    </Button>
                                    <TokenLabel>selected</TokenLabel>
                                </li>
                            </ul>
                        </Panel>

                        <Panel title={t("designSystem.sections.buttons.sizes")}>
                            <div className="space-y-5">
                                <ul className="flex flex-wrap items-end gap-4">
                                    {BUTTON_SIZES.map((size) => (
                                        <li key={size} className="flex flex-col items-start gap-2">
                                            <Button variant="filled" color="secondary" size={size}>
                                                {size}
                                            </Button>
                                            <TokenLabel>size {size}</TokenLabel>
                                        </li>
                                    ))}
                                </ul>
                                <ul className="flex flex-wrap items-end gap-4">
                                    {(["s", "m", "xl"] as const).map((size) => (
                                        <li key={size} className="flex flex-col items-start gap-2">
                                            <Button variant="tonal" shape="square" size={size} trailingIcon={mdArrowForward}>
                                                square
                                            </Button>
                                            <TokenLabel>shape square · {size}</TokenLabel>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </Panel>

                        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                            <Panel title={t("designSystem.sections.buttons.states")}>
                                <div className="flex flex-wrap items-center gap-3">
                                    <Button variant="tonal" icon={mdTune}>
                                        icon
                                    </Button>
                                    <Button variant="outlined" trailingIcon={mdKeyboardArrowDown}>
                                        trailingIcon
                                    </Button>
                                    <Button variant="filled" color="secondary" disabled>
                                        disabled
                                    </Button>
                                    <Button variant="outlined" disabled>
                                        disabled
                                    </Button>
                                </div>
                            </Panel>
                            <Panel title={t("designSystem.sections.buttons.iconButtons")}>
                                <ul className="flex flex-wrap items-start gap-4">
                                    {ICON_BUTTON_VARIANTS.map((variant) => (
                                        <li key={variant} className="flex flex-col items-center gap-1">
                                            <IconButton variant={variant} icon={mdSettings} label={`${t("settings.title")} (${variant})`} />
                                            <TokenLabel>{variant}</TokenLabel>
                                        </li>
                                    ))}
                                    <li className="flex flex-col items-center gap-1">
                                        <IconButton variant="standard" icon={mdSearch} label={t("common.filter.search")} disabled />
                                        <TokenLabel>disabled</TokenLabel>
                                    </li>
                                </ul>
                            </Panel>
                        </div>

                        <Panel title={t("designSystem.sections.buttons.fab")}>
                            <div className="flex flex-wrap items-center gap-6 p-1">
                                {/* The label of the real filter entry: a FAB names one short action, not a section. */}
                                <Fab icon={mdFilterList} label={t("common.filter.title")} extended color="secondary" />
                                <Fab icon={mdFilterList} label={t("common.filter.title")} color="secondary" />
                            </div>
                        </Panel>
                    </DemoSection>

                    {/* 6. Form controls */}
                    <DemoSection
                        id="controls"
                        index={6}
                        title={t("designSystem.sections.controls.title")}
                        description={t("designSystem.sections.controls.description")}
                    >
                        <Panel title={t("designSystem.sections.controls.fields")}>
                            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                                <TextField
                                    variant="outlined"
                                    label={t("designSystem.sections.controls.textField")}
                                    icon={mdSearch}
                                    value={textVal}
                                    onValueChange={setTextVal}
                                    clearable
                                    placeholder={t("designSystem.sections.controls.textFieldPlaceholder")}
                                />
                                <TextField
                                    variant="filled"
                                    label={t("designSystem.sections.controls.errorField")}
                                    value={errorVal}
                                    onValueChange={setErrorVal}
                                    error={errorVal.trim() === ""}
                                    errorText={errorVal.trim() === "" ? t("designSystem.sections.controls.errorText") : undefined}
                                />
                                <Select
                                    label={t("designSystem.sections.controls.selectLabel")}
                                    value={selectVal}
                                    onValueChange={setSelectVal}
                                    options={[
                                        { value: "dam", label: t("designSystem.sections.controls.sectorDam") },
                                        { value: "city", label: t("designSystem.sections.controls.sectorCity") },
                                        { value: "spaceport", label: t("designSystem.sections.controls.sectorSpaceport") },
                                    ]}
                                />
                            </div>
                        </Panel>

                        <Panel title={t("designSystem.sections.controls.selection")}>
                            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                                <div className="space-y-4">
                                    <Switch
                                        checked={switchVal}
                                        onCheckedChange={setSwitchVal}
                                        label={t("designSystem.sections.controls.switchLabel")}
                                    />
                                    <Checkbox
                                        checked={checkVal}
                                        onCheckedChange={setCheckVal}
                                        label={t("designSystem.sections.controls.checkboxLabel")}
                                    />
                                    <div role="radiogroup" aria-labelledby="ds-radio-label" className="space-y-2">
                                        <div id="ds-radio-label" className="type-ar-h6 text-ar-fg-muted">
                                            {t("designSystem.sections.controls.radioGroup")}
                                        </div>
                                        <div className="flex flex-wrap gap-x-6 gap-y-2">
                                            {(["light", "medium", "heavy"] as const).map((ammo) => (
                                                <Radio
                                                    key={ammo}
                                                    name="ds-ammo"
                                                    checked={radioVal === ammo}
                                                    onSelect={() => setRadioVal(ammo)}
                                                    label={t(`designSystem.sections.controls.radio${ammo[0].toUpperCase()}${ammo.slice(1)}`)}
                                                />
                                            ))}
                                        </div>
                                    </div>
                                </div>
                                <div className="space-y-5">
                                    <Slider
                                        value={sliderVal}
                                        min={0}
                                        max={100}
                                        onValueChange={setSliderVal}
                                        showValue
                                        aria-label={t("designSystem.sections.controls.sliderLabel")}
                                    />
                                    <RangeSlider
                                        value={rangeVal}
                                        onValueChange={setRangeVal}
                                        min={0}
                                        max={100}
                                        lowerLabel={t("designSystem.sections.controls.rangeLower")}
                                        upperLabel={t("designSystem.sections.controls.rangeUpper")}
                                        formatValue={(v) => `${v} kg`}
                                    />
                                </div>
                            </div>
                        </Panel>

                        <Panel title={t("designSystem.sections.controls.segmented")}>
                            <div className="space-y-5">
                                <div className="flex flex-wrap items-center gap-4">
                                    <SegmentedButton
                                        value={segVal}
                                        onValueChange={setSegVal}
                                        options={[
                                            { value: "system", label: t("settings.visual.modes.system"), icon: mdDesktopWindows },
                                            { value: "light", label: t("settings.visual.modes.light"), icon: mdLightMode },
                                            { value: "dark", label: t("settings.visual.modes.dark"), icon: mdDarkMode },
                                        ]}
                                    />
                                    <ConnectedButtonGroup
                                        multiple
                                        value={groupVal}
                                        onValueChange={setGroupVal}
                                        options={[
                                            { value: "id", label: t("items.sort.id") },
                                            { value: "tier", label: t("items.sort.tier") },
                                            { value: "weight", label: t("items.sort.weight") },
                                        ]}
                                    />
                                </div>
                                {/* Scrollable: long labels (e.g. "Shields & Gear") never squeeze on a phone. */}
                                <Tabs
                                    scrollable
                                    value={tabVal}
                                    onValueChange={setTabVal}
                                    items={["all", "weapon", "shield", "gadget", "material"].map((cat) => ({
                                        value: cat,
                                        label: t(`items.categories.${cat}`),
                                    }))}
                                />
                            </div>
                        </Panel>
                    </DemoSection>

                    {/* 7. Chips, rarity, badges, keycaps */}
                    <DemoSection
                        id="chips"
                        index={7}
                        title={t("designSystem.sections.chips.title")}
                        description={t("designSystem.sections.chips.description")}
                    >
                        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                            <Panel title={t("designSystem.sections.chips.chips")}>
                                <div className="flex flex-wrap items-center gap-2">
                                    <Chip variant="assist" icon={mdBuild}>
                                        assist
                                    </Chip>
                                    <Chip variant="suggestion">suggestion</Chip>
                                    <Chip variant="filter" selected={filterChip} onClick={() => setFilterChip((v) => !v)}>
                                        filter
                                    </Chip>
                                    <Chip variant="filter" selected={!filterChip} onClick={() => setFilterChip((v) => !v)}>
                                        filter
                                    </Chip>
                                    {inputChips.map((cat) => (
                                        <Chip
                                            key={cat}
                                            variant="input"
                                            onRemove={() => setInputChips((list) => list.filter((c) => c !== cat))}
                                            removeLabel={`${t("designSystem.sections.chips.remove")} ${t(`items.categories.${cat}`)}`}
                                        >
                                            {t(`items.categories.${cat}`)}
                                        </Chip>
                                    ))}
                                    {inputChips.length < 3 && (
                                        <IconButton
                                            icon={mdRestartAlt}
                                            size="xs"
                                            label={t("common.action.reset")}
                                            onClick={() => setInputChips(["weapon", "shield", "gadget"])}
                                        />
                                    )}
                                </div>
                            </Panel>
                            <Panel title={t("designSystem.sections.chips.badges")}>
                                <div className="flex flex-wrap items-center gap-4">
                                    <Badge value={7} />
                                    <Badge value={1200} />
                                    <Badge />
                                    <span className="inline-flex items-center gap-2 type-ar-details text-ar-fg">
                                        {t("designSystem.sections.tiles.title")}
                                        <Badge value={TILE_ITEMS.length} />
                                    </span>
                                </div>
                            </Panel>
                        </div>

                        <Panel title={t("designSystem.sections.chips.rarity")}>
                            {/* Three-part rarity tag: category icon + category + tier, same fill, 2px apart. */}
                            <ul className="flex flex-wrap gap-3">
                                {[...TILE_ITEMS.map((item) => ({ tier: item.tier as number, category: item.category })), { tier: 6, category: "weapon" as CatalogCategory }].map(
                                    ({ tier, category }) => (
                                        <li key={tier} className="inline-flex gap-[2px]">
                                            <RarityTag tier={tier} className="px-1">
                                                <Icon path={CATEGORY_ICON[category]} size={16} />
                                            </RarityTag>
                                            <RarityTag tier={tier}>{t(`items.categories.${category}`)}</RarityTag>
                                            <RarityTag tier={tier}>{tierName(tier)}</RarityTag>
                                        </li>
                                    ),
                                )}
                            </ul>
                        </Panel>

                        <Panel title={t("designSystem.sections.chips.keycaps")}>
                            {/* KeyHint formats modifiers per platform (⌘K on Apple, Ctrl+K elsewhere). */}
                            <div className="flex flex-wrap items-center gap-6">
                                <KeyHint combo="Mod+K" />
                                <KeyHint combo="?" />
                                <span className="inline-flex items-center gap-1">
                                    <KeyHint combo="ArrowUp">↑</KeyHint>
                                    <KeyHint combo="ArrowDown">↓</KeyHint>
                                    <KeyHint combo="Enter">↵</KeyHint>
                                </span>
                                <KeyHint combo="Esc" />
                                <div data-surface="card" className="inline-flex items-center gap-1 rounded-ar-md bg-ar-bg px-3 py-2">
                                    <KeyHint combo="Mod+K" />
                                </div>
                                <KeyHint combo="M" tone="dark" />
                            </div>
                        </Panel>
                    </DemoSection>

                    {/* 8. Item tiles */}
                    <DemoSection
                        id="tiles"
                        index={8}
                        title={t("designSystem.sections.tiles.title")}
                        description={t("designSystem.sections.tiles.description")}
                    >
                        <Panel>
                            <ul className="flex flex-wrap gap-x-5 gap-y-6 p-1">
                                {TILE_ITEMS.map((item) => {
                                    const selected = selectedTile === item.id;
                                    return (
                                        <li key={item.id} className="flex w-[var(--ar-size-tile)] flex-col items-center gap-2">
                                            <button
                                                type="button"
                                                aria-pressed={selected}
                                                aria-label={`${item.names[locale]} · ${tierName(item.tier)}`}
                                                onClick={() => setSelectedTile(selected ? null : item.id)}
                                                className={cn("ar-item-tile ar-glow", RARITY_CLASS[item.tier])}
                                                {...itemTooltipProps(item.id)}
                                            >
                                                <Icon path={CATEGORY_ICON[item.category]} className="ar-item-tile-icon p-[calc(10px*var(--ar-scale))]" />
                                                <span className="ar-item-tile-bar">
                                                    <Icon path={CATEGORY_ICON[item.category]} size={16} />
                                                    <span className="ar-item-tile-qty">×{formatCount(item.stackSize)}</span>
                                                </span>
                                                <span className="ar-glow-fx" aria-hidden="true" />
                                            </button>
                                            <span className="text-center type-ar-caption text-ar-fg-muted">{tierName(item.tier)}</span>
                                        </li>
                                    );
                                })}
                                <li className="flex w-[var(--ar-size-tile)] flex-col items-center gap-2">
                                    <div aria-hidden="true" className="ar-item-tile ar-rarity-6">
                                        <Icon path={mdSwords} className="ar-item-tile-icon p-[calc(10px*var(--ar-scale))]" />
                                        <span className="ar-item-tile-bar">
                                            <Icon path={mdSwords} size={16} />
                                            <span className="ar-item-tile-qty">×1</span>
                                        </span>
                                    </div>
                                    <span className="text-center type-ar-caption text-ar-fg-muted">{tierName(6)}</span>
                                </li>
                                <li className="flex w-[var(--ar-size-tile)] flex-col items-center gap-2">
                                    <div aria-hidden="true" className="ar-item-tile ar-item-tile--empty" />
                                    <span className="text-center type-ar-caption text-ar-fg-muted">{t("designSystem.sections.tiles.empty")}</span>
                                </li>
                            </ul>
                        </Panel>

                        <Panel title={t(`${IX}.itemTooltip.title`)}>
                            <p className="mb-4 max-w-3xl type-ar-details text-ar-fg-subtle">{t(`${IX}.itemTooltip.description`)}</p>
                            {/* The static card is the same component the hover / focus layer portals next to a tile. */}
                            <ItemTooltipCard entry={TILE_ITEMS[2] ?? SAMPLE_CATALOG_ITEMS[0]} className="max-w-full" />
                        </Panel>
                        {/* Hover (fine pointer, ~300ms) or keyboard focus on the tiles above shows the item tooltip. */}
                        <ItemTooltipLayer items={TILE_ITEMS} />
                    </DemoSection>

                    {/* 9. Interaction rules */}
                    <DemoSection id="interaction" index={9} title={t(`${IX}.title`)} description={t(`${IX}.description`)}>
                        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                            <HoldDemo />
                            <KeyHintDemo />
                            <TabsDemo />
                            <SegmentedDemo />
                            <OptionRowDemo />
                            <MarkersDemo />
                            <SnackbarDemo />
                            <TooltipDemo />
                        </div>
                        <SoundDemo />
                    </DemoSection>

                    {/* 10. Overlays (interactive lab) */}
                    <DemoSection
                        id="overlays"
                        index={10}
                        title={t("designSystem.sections.modals.title")}
                        description={t("designSystem.sections.modals.description")}
                    >
                        <Panel>
                            <div className="flex flex-wrap gap-3">
                                <Button variant="filled" color="secondary" onClick={() => setOpenModal(true)}>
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
                                <Button
                                    variant="elevated"
                                    onClick={() =>
                                        snackbar.show({
                                            key: "ds-overlay-snackbar",
                                            title: t("designSystem.demos.snackbarMessage"),
                                        })
                                    }
                                >
                                    {t("designSystem.sections.modals.triggerSnackbar")}
                                </Button>
                                <Menu
                                    items={(["id", "tier", "weight", "value"] as const).map((key) => ({
                                        key,
                                        label: t(`items.sort.${key}`),
                                        selected: demoSortBy === key,
                                        onSelect: () => setDemoSortBy(key),
                                    }))}
                                    anchor={(props) => (
                                        <Button variant="outlined" trailingIcon={mdKeyboardArrowDown} {...props}>
                                            {t("designSystem.sections.modals.openMenu")}
                                        </Button>
                                    )}
                                />
                            </div>

                            <div className="mt-4 flex flex-wrap items-center gap-2 rounded-ar-md bg-ar-layer-2 px-4 py-3 type-ar-details text-ar-fg-muted">
                                <span>SelectorModal {t("common.action.selected")}:</span>
                                <RarityTag tier={pickedItem.tier}>{tierName(pickedItem.tier)}</RarityTag>
                                <span className="text-ar-fg">
                                    <span className="type-ar-mono">#{pickedItem.id}</span> {pickedItem.names[locale]}
                                </span>
                            </div>
                        </Panel>
                    </DemoSection>

                    {/* 11. Universal filters (card presentation) */}
                    <DemoSection
                        id="filters"
                        index={11}
                        title={t("designSystem.sections.filters.title")}
                        description={t("designSystem.sections.filters.description")}
                    >
                        <BaseFilters
                            variant="card"
                            filteredCount={5}
                            totalCount={12}
                            countUnit={t("items.countUnit")}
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
                                        <FilterButton key={cat} selected={demoTag === cat} onClick={() => setDemoTag(cat)}>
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
                    </DemoSection>

                    {/* 12. Progress, loading, banners */}
                    <DemoSection
                        id="progress"
                        index={12}
                        title={t("designSystem.sections.progress.title")}
                        description={t("designSystem.sections.progress.description")}
                    >
                        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                            <Panel title={t("designSystem.sections.progress.determinate")}>
                                <div className="flex items-center gap-5">
                                    <div className="min-w-0 flex-1">
                                        <LinearProgress
                                            value={sliderVal / 100}
                                            aria-label={t("designSystem.sections.progress.determinate")}
                                        />
                                    </div>
                                    <span className={cn(MONO_DETAILS, "text-ar-fg")}>{sliderVal}/100</span>
                                    <CircularProgress
                                        value={sliderVal / 100}
                                        size={36}
                                        aria-label={t("designSystem.sections.progress.determinate")}
                                    />
                                </div>
                            </Panel>
                            <Panel title={t("designSystem.sections.progress.indeterminate")}>
                                <div className="flex items-center gap-5">
                                    <div className="min-w-0 flex-1">
                                        <LinearProgress aria-label={t("designSystem.sections.progress.indeterminate")} />
                                    </div>
                                    <CircularProgress size={36} aria-label={t("designSystem.sections.progress.indeterminate")} />
                                    <LoadingIndicator size={44} />
                                </div>
                            </Panel>
                        </div>
                        <Panel>
                            <div className="space-y-3">
                                <Banner tone="info">{t("designSystem.sections.progress.bannerInfo")}</Banner>
                                <Banner tone="warning">{t("designSystem.sections.progress.bannerWarning")}</Banner>
                                <Banner tone="error">{t("designSystem.sections.progress.bannerError")}</Banner>
                            </div>
                        </Panel>
                    </DemoSection>

                    {/* 13. Motion */}
                    <DemoSection
                        id="motion"
                        index={13}
                        title={t("designSystem.sections.motion.title")}
                        description={t("designSystem.sections.motion.description")}
                    >
                        <MotionSamples />
                    </DemoSection>
                </div>
            </PageContainer>

            {/* Demo Overlays */}
            <Modal
                isOpen={openModal}
                onClose={() => setOpenModal(false)}
                title={t("designSystem.demos.modalTitle")}
                size="lg"
                actions={
                    <>
                        <Button variant="elevated" size="m" onClick={() => setOpenModal(false)}>
                            {t("common.action.cancel")}
                        </Button>
                        <Button variant="filled" size="m" onClick={() => setOpenModal(false)}>
                            {t("designSystem.demos.modalPrimary")}
                        </Button>
                    </>
                }
            >
                <p className="type-ar-body text-ar-fg-subtle">{t("designSystem.demos.modalBody")}</p>
            </Modal>

            <ConfirmDialog
                open={openDialog}
                onClose={() => setOpenDialog(false)}
                title={t("designSystem.demos.confirmTitle")}
                body={t("designSystem.demos.confirmBody")}
                cancelLabel={t("designSystem.demos.confirmKeep")}
                confirmLabel={t("designSystem.demos.confirmReset")}
                tone="danger"
                irreversible
                hold
                onConfirm={() =>
snackbar.show({ key: "ds-confirm", title: t("designSystem.demos.confirmDone") })
                }
            />

            <SideSheet
                isOpen={openSideSheet}
                onClose={() => setOpenSideSheet(false)}
                title={t("designSystem.demos.sideSheetTitle")}
            >
                <p className="type-ar-details text-ar-fg-subtle">{t("designSystem.demos.sideSheetBody")}</p>
            </SideSheet>

            <BottomSheet
                isOpen={openBottomSheet}
                onClose={() => setOpenBottomSheet(false)}
                title={t("designSystem.demos.bottomSheetTitle")}
            >
                <div className="space-y-4 pb-4">
                    <p className="type-ar-details text-ar-fg-subtle">{t("designSystem.demos.bottomSheetBody")}</p>
                    <Button variant="filled" color="secondary" fullWidth onClick={() => setOpenBottomSheet(false)}>
                        {t("common.action.close")}
                    </Button>
                </div>
            </BottomSheet>

            <SelectorModal<SampleCatalogEntry>
                isOpen={openSelector}
                onClose={() => setOpenSelector(false)}
                title={t("designSystem.demos.selectorTitle")}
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
                            <span className={cn(MONO_CAPTION, "text-ar-fg-muted")}>#{item.id}</span>
                            <RarityTag tier={item.tier}>{tierName(item.tier)}</RarityTag>
                        </div>
                        <div className="truncate type-ar-details text-ar-fg">{item.names[locale]}</div>
                    </div>
                )}
            />

            <ImagePreviewModal
                isOpen={openImagePreview}
                onClose={() => setOpenImagePreview(false)}
                title={t("designSystem.demos.imagePreviewTitle")}
                imageUrl="/icon.svg"
                alt={t("designSystem.demos.imagePreviewAlt")}
                fileName="arcr-icon.png"
            />

        </MainLayout>
    );
}
