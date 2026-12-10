"use client";

import React, { useEffect, useRef, useState } from "react";
import BrandLogo from "@/components/common/BrandLogo";
import MainLayout from "@/components/MainLayout";
import {
    Banner,
    Button,
    Card,
    Dialog,
    HoldButton,
    Icon,
    IconButton,
    PageContainer,
    SectionCard,
    Switch,
    useSnackbar,
} from "@/components/md3";
import { ConfirmDialog } from "@/components/md3/ConfirmDialog";
import { arEnter } from "@/components/md3/Patterns";
import {
    mdArrowDownward,
    mdArrowForward,
    mdArrowUpward,
    mdBackpack,
    mdFilterList,
    mdInfo,
    mdLayers,
    mdPalette,
    mdTune,
} from "@/components/md3/icons";
import { useI18n } from "@/contexts/I18nContext";
import { HOME_SECTIONS_STORAGE_KEY } from "@/contexts/ThemeContext";
import { announce } from "@/lib/announce";
import { ALL_NAV_ITEMS, NAV_GROUP_LABEL_KEYS, NAV_ITEM_DESCRIPTION_KEYS, NAV_ITEM_LABEL_KEYS } from "@/lib/navigation";
import { PREFS_RESET_EVENT, listenUiEvent } from "@/lib/uiEvents";

type HomeSectionId = "modules" | "architecture" | "status";

interface HomeSectionPref {
    id: HomeSectionId;
    visible: boolean;
}

const DEFAULT_SECTIONS: HomeSectionPref[] = [
    { id: "modules", visible: true },
    { id: "architecture", visible: true },
    { id: "status", visible: true },
];

function isDefaultLayout(sections: HomeSectionPref[]): boolean {
    return (
        sections.length === DEFAULT_SECTIONS.length &&
        sections.every((s, i) => s.id === DEFAULT_SECTIONS[i].id && s.visible === DEFAULT_SECTIONS[i].visible)
    );
}

type MoveDirection = "up" | "down";

/* ==========================================================================
   Hero backdrop (DESIGN.md 9.2): pure CSS, no artwork. A faint 32px grid on
   the page color, one thin amber band falling from the top right, and a fade
   into the page at the bottom and sides. Drawn in its own clipped layer so the
   hero itself never clips (its buttons carry the hover glow).
   ========================================================================== */

const HERO_GRID_STYLE: React.CSSProperties = {
    backgroundImage:
        "linear-gradient(to right, rgb(var(--ar-c-fg-rgb) / 0.06) 1px, transparent 1px), " +
        "linear-gradient(to bottom, rgb(var(--ar-c-fg-rgb) / 0.06) 1px, transparent 1px)",
    backgroundSize: "32px 32px",
    backgroundPosition: "-1px -1px",
    maskImage:
        "linear-gradient(to bottom, #000 30%, transparent 100%), " +
        "linear-gradient(to right, transparent, #000 12%, #000 88%, transparent)",
    maskComposite: "intersect",
};

const AMBER = (alpha: number) => `color-mix(in srgb, var(--ar-complementary) ${alpha}%, transparent)`;

/** The band's crisp core: 1px, brightest near the top. */
const HERO_BAND_STYLE: React.CSSProperties = {
    backgroundImage: `linear-gradient(to bottom, transparent, ${AMBER(85)} 22%, ${AMBER(35)} 65%, transparent)`,
};

/** A soft wash either side of the core. */
const HERO_BAND_WASH_STYLE: React.CSSProperties = {
    backgroundImage: `linear-gradient(to right, transparent, ${AMBER(10)}, transparent)`,
    maskImage: "linear-gradient(to bottom, transparent, #000 20%, transparent 85%)",
};

/**
 * Reserved (not yet available) module: the grey hollow ring the sidebar uses
 * for the same state. Amber dots stay reserved for genuinely new content.
 */
function ReservedMark({ label }: { label: string }) {
    return (
        <span className="inline-flex shrink-0 items-center gap-1.5 type-ar-caption uppercase text-ar-fg-muted">
            <span aria-hidden="true" className="size-2 rounded-full ring-[1.5px] ring-inset ring-ar-fg-muted" />
            {label}
        </span>
    );
}

function SectionHeading({ id, index, title, subtitle }: { id: string; index: number; title: string; subtitle: string }) {
    return (
        <header className="flex items-end gap-4 border-b border-ar-line-faint pb-3">
            <div className="min-w-0">
                <div className="mb-1 font-mono text-[length:var(--ar-text-h6)] font-bold leading-none text-ar-accent-text tabular-nums">
                    {String(index + 1).padStart(2, "0")}
                </div>
                <h2 id={id} className="type-ar-h3 text-ar-fg">
                    {title}
                </h2>
                <p className="mt-1 type-ar-details text-ar-fg-muted">{subtitle}</p>
            </div>
        </header>
    );
}

export default function HomeClient() {
    const { t } = useI18n();
    const snackbar = useSnackbar();
    const [sections, setSections] = useState<HomeSectionPref[]>(DEFAULT_SECTIONS);
    const [isCustomizeOpen, setIsCustomizeOpen] = useState(false);
    const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);
    /** Keeps "reset layout" enabled right after a reset so focus stays on it; cleared on blur. */
    const [resetLatched, setResetLatched] = useState(false);
    /** Move buttons by `${sectionId}:${direction}`, for focus after a reorder. */
    const moveButtons = useRef(new Map<string, HTMLButtonElement>());
    /** The row and direction just moved; focus follows it after the commit. */
    const pendingMoveFocus = useRef<{ id: HomeSectionId; direction: MoveDirection } | null>(null);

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

    // Settings "reset local state" already removed the stored layout; follow it here.
    useEffect(() => listenUiEvent(PREFS_RESET_EVENT, () => setSections(DEFAULT_SECTIONS)), []);

    // After a reorder, keep focus on the moved row: its same-direction button, or
    // the opposite one once it reached the end (the disabled one cannot hold focus).
    useEffect(() => {
        const pending = pendingMoveFocus.current;
        if (!pending) return;
        pendingMoveFocus.current = null;
        const opposite: MoveDirection = pending.direction === "up" ? "down" : "up";
        const same = moveButtons.current.get(`${pending.id}:${pending.direction}`);
        const target = same && !same.disabled ? same : moveButtons.current.get(`${pending.id}:${opposite}`);
        target?.focus({ preventScroll: true });
    }, [sections]);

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
        pendingMoveFocus.current = { id: item.id, direction: delta < 0 ? "up" : "down" };
        updateSections(copy);
        announce(t("feedback.sectionMoved", { name: t(`home.sections.${item.id}.title`), index: target + 1 }));
    };

    /** Back to the default layout: drop the stored key (nothing left to reset) and report it. */
    const resetLayout = () => {
        setSections(DEFAULT_SECTIONS);
        try {
            localStorage.removeItem(HOME_SECTIONS_STORAGE_KEY);
        } catch {
            // ignore
        }
        setResetLatched(true);
        snackbar.show({
            key: "home-layout-reset",
            label: t("home.customize.title"),
            title: t("feedback.layoutReset"),
        });
    };

    const setMoveButton = (key: string) => (node: HTMLButtonElement | null) => {
        if (node) moveButtons.current.set(key, node);
        else moveButtons.current.delete(key);
    };

    const toggleSection = (id: HomeSectionId, visible: boolean) => {
        updateSections(sections.map((s) => (s.id === id ? { ...s, visible } : s)));
    };

    const renderSection = (id: HomeSectionId, order: number) => {
        const motion = arEnter(order + 3);
        switch (id) {
            case "modules":
                return (
                    <section
                        key="modules"
                        aria-labelledby="home-modules-title"
                        className={`space-y-5 ${motion.className}`}
                        style={motion.style}
                    >
                        <SectionHeading
                            id="home-modules-title"
                            index={order}
                            title={t("home.sections.modules.title")}
                            subtitle={t("home.sections.modules.subtitle")}
                        />

                        {/* Cream cards for live modules, dark outlined panels for reserved ones. */}
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            {ALL_NAV_ITEMS.map((item) => (
                                <Card
                                    key={item.href}
                                    href={item.href}
                                    variant={item.reserved ? "outlined" : "elevated"}
                                    className="flex flex-col justify-between gap-5 p-5"
                                >
                                    <div className="space-y-3">
                                        <div className="flex items-start justify-between gap-2">
                                            <span className="flex size-10 items-center justify-center rounded-ar-md bg-ar-control text-ar-control-fg">
                                                <Icon path={item.iconPath ?? mdBackpack} size={24} />
                                            </span>
                                            {item.reserved && <ReservedMark label={t("common.placeholder.badge")} />}
                                        </div>
                                        <div>
                                            <div className="type-ar-h6 text-ar-accent-text">
                                                {t(NAV_GROUP_LABEL_KEYS[item.groupHref] ?? item.groupHref)}
                                            </div>
                                            <h3 className="mt-1 type-ar-h4 text-ar-fg">
                                                {t(NAV_ITEM_LABEL_KEYS[item.href] ?? item.href)}
                                            </h3>
                                            <p className="mt-1.5 type-ar-details text-ar-fg-muted">
                                                {t(NAV_ITEM_DESCRIPTION_KEYS[item.href] ?? "")}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-1 type-ar-button text-ar-fg">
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
                    <section
                        key="architecture"
                        aria-labelledby="home-architecture-title"
                        className={`space-y-5 ${motion.className}`}
                        style={motion.style}
                    >
                        <SectionHeading
                            id="home-architecture-title"
                            index={order}
                            title={t("home.sections.architecture.title")}
                            subtitle={t("home.sections.architecture.subtitle")}
                        />

                        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                            <SectionCard
                                title={t("home.highlights.universalFilter.title")}
                                icon={mdFilterList}
                            >
                                <p className="type-ar-details text-ar-fg-subtle">
                                    {t("home.highlights.universalFilter.description")}
                                </p>
                                <div className="mt-5">
                                    <Button href="/items" variant="tonal" size="s" trailingIcon={mdArrowForward}>
                                        {t("home.highlights.universalFilter.cta")}
                                    </Button>
                                </div>
                            </SectionCard>

                            <SectionCard
                                title={t("home.highlights.universalModal.title")}
                                icon={mdLayers}
                            >
                                <p className="type-ar-details text-ar-fg-subtle">
                                    {t("home.highlights.universalModal.description")}
                                </p>
                                <div className="mt-5">
                                    <Button href="/design-system" variant="tonal" size="s" trailingIcon={mdArrowForward}>
                                        {t("home.highlights.universalModal.cta")}
                                    </Button>
                                </div>
                            </SectionCard>

                            <SectionCard
                                title={t("home.highlights.dynamicTheme.title")}
                                icon={mdPalette}
                            >
                                <p className="type-ar-details text-ar-fg-subtle">
                                    {t("home.highlights.dynamicTheme.description")}
                                </p>
                                <div className="mt-5">
                                    <Button href="/design-system" variant="tonal" size="s" trailingIcon={mdArrowForward}>
                                        {t("home.highlights.dynamicTheme.cta")}
                                    </Button>
                                </div>
                            </SectionCard>
                        </div>
                    </section>
                );

            case "status":
                return (
                    <section
                        key="status"
                        aria-label={t("home.sections.status.title")}
                        className={motion.className}
                        style={motion.style}
                    >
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

    const visibleSections = sections.filter((s) => s.visible);

    return (
        <MainLayout>
            <PageContainer>
                <div className="space-y-12 sm:space-y-16">
                    {/* Hero: geometric backdrop, display title, one amber action + one ghost action. */}
                    <section aria-labelledby="home-hero-title" className="relative isolate py-10 sm:py-16 lg:py-20">
                        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
                            <div className="absolute inset-0" style={HERO_GRID_STYLE} />
                            <div
                                className="absolute -top-[10%] right-[calc(14%-48px)] h-[130%] w-24 origin-top rotate-[35deg]"
                                style={HERO_BAND_WASH_STYLE}
                            />
                            <div className="absolute -top-[10%] right-[14%] h-[130%] w-px origin-top rotate-[35deg]" style={HERO_BAND_STYLE} />
                        </div>

                        <div className="max-w-3xl space-y-5">
                            <div className={`flex flex-wrap items-center gap-x-4 gap-y-2 ${arEnter(0).className}`} style={arEnter(0).style}>
                                <BrandLogo className="h-7 w-auto text-ar-fg sm:h-9" />
                                <span className="font-mono text-[length:var(--ar-text-caption)] font-bold uppercase text-ar-accent-text">
                                    ARCR.cc · Base v0.1
                                </span>
                            </div>

                            <h1 id="home-hero-title" className={`type-ar-h1 text-ar-fg ${arEnter(1).className}`} style={arEnter(1).style}>
                                {t("home.hero.subtitle")}
                            </h1>

                            <p className={`max-w-2xl type-ar-body text-ar-fg-subtle ${arEnter(2).className}`} style={arEnter(2).style}>
                                {t("home.hero.description")}
                            </p>

                            {/* Long labels (en "Explore Universal Modals") wrap inside the large action button
                                on a phone instead of pushing it past the screen edge (same label span as HoldButton). */}
                            <div className={`flex flex-wrap items-center gap-4 pt-3 ${arEnter(3).className}`} style={arEnter(3).style}>
                                <Button href="/items" variant="filled" size="xl" icon={mdFilterList}>
                                    <span className="min-w-0 whitespace-normal break-words text-center leading-[1.1] text-balance">{t("home.hero.browseItems")}</span>
                                </Button>
                                <Button href="/design-system" variant="elevated" size="xl" icon={mdLayers}>
                                    <span className="min-w-0 whitespace-normal break-words text-center leading-[1.1] text-balance">{t("home.hero.openDesignSystem")}</span>
                                </Button>
                            </div>
                        </div>
                    </section>

                    {/* Reorderable sections */}
                    <div>
                        <div className="mb-2 flex justify-end">
                            <Button variant="text" size="s" icon={mdTune} onClick={() => setIsCustomizeOpen(true)}>
                                {t("home.customize.button")}
                            </Button>
                        </div>
                        <div className="space-y-12 sm:space-y-16">
                            {visibleSections.map((s, order) => renderSection(s.id, order))}
                        </div>
                    </div>
                </div>
            </PageContainer>

            {/* Home section customizer */}
            <Dialog
                isOpen={isCustomizeOpen}
                onClose={() => setIsCustomizeOpen(false)}
                title={t("home.customize.title")}
                supportingText={t("home.customize.description")}
                size="md"
                equalActions
                actions={
                    <>
                        {/* Overwrites the saved layout: hold 0.8s (README 10.3); AT gets a confirm. */}
                        <HoldButton
                            variant="elevated"
                            size="m"
                            fullWidth
                            disabled={isDefaultLayout(sections) && !resetLatched}
                            onHoldComplete={resetLayout}
                            onFallback={() => setIsResetConfirmOpen(true)}
                            onBlur={() => setResetLatched(false)}
                        >
                            {t("common.action.holdPrefix", { action: t("home.customize.reset") })}
                        </HoldButton>
                        {/* Changes save as they are made, so this only closes. */}
                        <Button variant="filled" size="m" fullWidth data-primary="" onClick={() => setIsCustomizeOpen(false)}>
                            {t("common.action.done")}
                        </Button>
                    </>
                }
            >
                {/* Setting rows (DESIGN.md 8.5): pill, field fill, 1px line, 8px apart. The
                    description is read in full: beside the controls from sm up, under the title
                    and controls (clear of the pill's rounded end) on a phone. */}
                <ol className="space-y-2">
                    {sections.map((sec, idx) => (
                        <li
                            key={sec.id}
                            className="grid min-h-[var(--ar-h-row)] grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 rounded-ar-pill border border-ar-line bg-ar-field py-1.5 pl-5 pr-2"
                        >
                            <span aria-hidden="true" className="row-start-1 w-5 font-mono text-[length:var(--ar-text-details)] font-bold text-ar-fg-muted tabular-nums sm:row-end-3">
                                {String(idx + 1).padStart(2, "0")}
                            </span>
                            <div className="col-start-2 row-start-1 type-ar-h6 text-ar-fg sm:self-end">
                                {t(`home.sections.${sec.id}.title`)}
                            </div>
                            <div className="col-start-2 col-end-4 row-start-2 pb-1 pr-5 type-ar-caption text-ar-fg-muted sm:col-end-3 sm:self-start sm:pb-0 sm:pr-0">
                                {t(`home.sections.${sec.id}.subtitle`)}
                            </div>
                            <div className="col-start-3 row-start-1 flex items-center gap-1 sm:row-end-3">
                                <IconButton
                                    ref={setMoveButton(`${sec.id}:up`)}
                                    icon={mdArrowUpward}
                                    label={t("home.customize.moveUp")}
                                    disabled={idx === 0}
                                    onClick={() => moveSection(idx, -1)}
                                />
                                <IconButton
                                    ref={setMoveButton(`${sec.id}:down`)}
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
                        </li>
                    ))}
                </ol>

                {/* Assistive-tech fallback for the hold, nested in the customizer. */}
                <ConfirmDialog
                    open={isResetConfirmOpen}
                    onClose={() => setIsResetConfirmOpen(false)}
                    title={t("home.customize.resetConfirm.title")}
                    body={t("home.customize.resetConfirm.body")}
                    confirmLabel={t("home.customize.resetConfirm.confirm")}
                    cancelLabel={t("home.customize.resetConfirm.cancel")}
                    tone="danger"
                    irreversible
                    onConfirm={resetLayout}
                />
            </Dialog>
        </MainLayout>
    );
}
