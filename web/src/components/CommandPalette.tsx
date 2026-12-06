"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Callout, Icon, IconButton, cn } from "@/components/md3";
import { OverlayParentContext, useOverlay } from "@/components/md3/useOverlay";
import { useReleaseModalOnExit } from "@/components/md3/useReleaseModalOnExit";
import { mdArrowForward, mdClose, mdHome, mdSearch } from "@/components/md3/icons";
import { useI18n } from "@/contexts/I18nContext";
import { useTheme } from "@/contexts/ThemeContext";
import { localizePath } from "@/lib/localized-path";
import { closeOverlayThen } from "@/lib/overlayNavigation";
import { arEaseStandard, arTween, reducedMotionFade } from "@/lib/motion";
import { ALL_NAV_ITEMS, NAV_GROUP_LABEL_KEYS, NAV_ITEM_DESCRIPTION_KEYS, NAV_ITEM_LABEL_KEYS } from "@/lib/navigation";
import { SAMPLE_CATALOG_ITEMS } from "@/lib/sample-catalog";
import { clampIndex, isKeyboardEventComposing } from "@/lib/shortcuts";
import { INSPECT_ITEM_EVENT, dispatchCancelableUiEvent } from "@/lib/uiEvents";

interface CommandPaletteProps {
    isOpen: boolean;
    onClose: () => void;
}

interface PaletteResult {
    id: string;
    section: "pages" | "entries";
    title: string;
    subtitle: string;
    href: string;
    iconPath?: string;
    badge?: string;
    /** Rarity tier of a catalog entry: paints its badge (DESIGN.md 2.2). */
    tier?: number;
}

function wildcardToRegex(pattern: string): RegExp | null {
    try {
        const escaped = pattern
            .replace(/[.+^${}()|[\]\\]/g, "\\$&")
            .replace(/\*/g, ".*")
            .replace(/\?/g, ".");
        return new RegExp(escaped, "i");
    } catch {
        return null;
    }
}

/** A pathname with exactly one trailing slash (the site's trailingSlash form). */
function trailingSlash(pathname: string): string {
    return pathname.endsWith("/") ? pathname : `${pathname}/`;
}

/** Back / close press (README 14). */
const SOUND_BACK = "UI.Sound.Button.BackExit";

/**
 * Global command palette (⌘K). Portalled to <body> at the dialog layer
 * (z-200), so opened over another overlay it stacks above it, in open order,
 * like every other useOverlay layer (gap OVL-8).
 *
 * The search field is an ARIA combobox driving a listbox of options (gap
 * KB-8): ↑ / ↓ move the active option and stop at the ends (README 12), the
 * active option is scrolled into view and announced through
 * aria-activedescendant, Enter opens it. Options are not tab stops; the
 * pointer only moves the highlight when it actually moves (pointermove), so a
 * list scrolling under a resting mouse does not steal the keyboard highlight.
 */
export default function CommandPalette({ isOpen, onClose }: CommandPaletteProps) {
    const { locale, routeLocale, t } = useI18n();
    const { isShowSpoiler } = useTheme();
    const router = useRouter();
    const reduced = useReducedMotion();
    // Its own history entry, so Back closes the palette (the top layer) and never
    // a dialog under it, even when ⌘K opened it over one.
    const { mounted, overlayRef, overlayContext, onFocusCapture } = useOverlay(isOpen, onClose, { syncHistory: true });
    useReleaseModalOnExit(isOpen, overlayRef);
    const listboxId = useId();
    const optionIdPrefix = useId();
    const optionId = (index: number) => `${optionIdPrefix}-option-${index}`;

    const inputRef = useRef<HTMLInputElement>(null);
    const isComposingRef = useRef(false);
    const [query, setQuery] = useState("");
    const [wildcardMode, setWildcardMode] = useState(false);
    const [activeIndex, setActiveIndex] = useState(0);

    useEffect(() => {
        if (isOpen) {
            setQuery("");
            setActiveIndex(0);
            requestAnimationFrame(() => inputRef.current?.focus());
        }
    }, [isOpen]);

    const allCandidates = useMemo<PaletteResult[]>(() => {
        const homeItem: PaletteResult = {
            id: "page:/",
            section: "pages",
            title: t("layout.breadcrumb.home"),
            subtitle: "ARCR.cc",
            href: "/",
            iconPath: mdHome,
        };

        const navItems: PaletteResult[] = ALL_NAV_ITEMS.map((item) => ({
            id: `page:${item.href}`,
            section: "pages",
            title: t(NAV_ITEM_LABEL_KEYS[item.href] ?? item.href),
            subtitle: `${t(NAV_GROUP_LABEL_KEYS[item.groupHref] ?? item.groupHref)} · ${t(NAV_ITEM_DESCRIPTION_KEYS[item.href] ?? "")}`,
            href: item.href,
            iconPath: item.iconPath,
            badge: item.reserved ? t("common.placeholder.badge") : undefined,
        }));

        const sampleEntries: PaletteResult[] = SAMPLE_CATALOG_ITEMS
            .filter((entry) => isShowSpoiler || !entry.spoiler)
            .map((entry) => ({
                id: `entry:${entry.id}`,
                section: "entries",
                title: entry.names[locale],
                subtitle: `#${entry.id} · ${entry.code} · ${entry.tags.join(", ")}`,
                href: `/items/?inspect=${entry.id}`,
                badge: `T${entry.tier}`,
                tier: entry.tier,
            }));

        return [homeItem, ...navItems, ...sampleEntries];
    }, [isShowSpoiler, locale, t]);

    const filteredResults = useMemo(() => {
        const trimmed = query.trim();
        if (!trimmed) {
            return allCandidates.slice(0, 12);
        }

        if (wildcardMode) {
            const re = wildcardToRegex(trimmed);
            if (!re) return [];
            return allCandidates.filter((c) => re.test(c.title) || re.test(c.subtitle));
        }

        const terms = trimmed.toLowerCase().split(/\s+/).filter(Boolean);
        return allCandidates.filter((c) => {
            const hay = `${c.title} ${c.subtitle}`.toLowerCase();
            return terms.every((term) => hay.includes(term));
        });
    }, [allCandidates, query, wildcardMode]);

    const safeActiveIndex = filteredResults.length === 0
        ? -1
        : clampIndex(activeIndex, filteredResults.length);

    // Keep the active option visible while the keyboard walks the list.
    useEffect(() => {
        if (!isOpen || safeActiveIndex < 0) return;
        document.getElementById(optionId(safeActiveIndex))?.scrollIntoView({ block: "nearest" });
        // optionId only depends on a stable useId prefix.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOpen, safeActiveIndex]);

    const openResult = (item: PaletteResult) => {
        // Close first and let the palette's history entry unwind, then act
        // (gap OVL-3, lib/overlayNavigation).
        const [pathname, searchPart] = item.href.split("?");
        const localized = localizePath(pathname, routeLocale);
        const withSlash = localized === "/" ? "/" : localized.endsWith("/") ? localized : `${localized}/`;
        const target = searchPart ? `${withSlash}?${searchPart}` : withSlash;
        const samePage = trailingSlash(window.location.pathname) === withSlash;
        closeOverlayThen(onClose, (overParentEntry) => {
            if (samePage) {
                // Same page: a navigation would neither remount it nor survive its own
                // URL sync, and would strip the history marker of any overlay still
                // open on it. An item entry opens through the page instead; any other
                // same-page result is already on screen.
                const inspect = new URLSearchParams(searchPart ?? "").get("inspect");
                const id = inspect === null ? NaN : Number(inspect);
                if (!Number.isFinite(id) || dispatchCancelableUiEvent(INSPECT_ITEM_EVENT, { id })) return;
            }
            // Over a parent overlay's entry (an item detail, a filter sheet), replace
            // it: the parent unmounts with the page, and Back from the new page
            // returns to the page under the overlays in one step.
            if (overParentEntry) router.replace(target);
            else router.push(target);
        });
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (isComposingRef.current || isKeyboardEventComposing(e.nativeEvent)) return;

        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "q") {
            e.preventDefault();
            setWildcardMode((v) => !v);
            return;
        }

        // Arrows stop at the first and last option (README 12: no wrapping).
        if (e.key === "ArrowDown") {
            e.preventDefault();
            if (filteredResults.length > 0) {
                setActiveIndex(clampIndex(safeActiveIndex + 1, filteredResults.length));
            }
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            if (filteredResults.length > 0) {
                setActiveIndex(clampIndex(safeActiveIndex - 1, filteredResults.length));
            }
        } else if (e.key === "Enter") {
            if (safeActiveIndex >= 0 && filteredResults[safeActiveIndex]) {
                e.preventDefault();
                openResult(filteredResults[safeActiveIndex]);
            }
        }
    };

    const pageResults = filteredResults.filter((r) => r.section === "pages");
    const entryResults = filteredResults.filter((r) => r.section === "entries");

    /* One result row: 44 high, glow on hover, the keyboard-highlighted row on
       layer 4 with an amber bar on its leading edge (DESIGN.md 8.8). An ARIA
       option, not a button: focus stays in the search field. */
    const renderResult = (item: PaletteResult) => {
        const idx = filteredResults.indexOf(item);
        const active = idx === safeActiveIndex;
        return (
            <div
                key={item.id}
                id={optionId(idx)}
                role="option"
                aria-selected={active}
                onPointerMove={() => {
                    if (idx !== safeActiveIndex) setActiveIndex(idx);
                }}
                // Keep focus (and the caret) in the search field.
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => openResult(item)}
                data-active={active || undefined}
                data-ar-sound="UI.Sound.Button.Small"
                data-ar-hover-sound="UI.Sound.Button.Highlight"
                className={cn(
                    "ar-glow relative flex min-h-[var(--ar-h-row)] w-full cursor-pointer items-center justify-between gap-3 rounded-ar-md py-1.5 pl-4 pr-3 text-left",
                    "transition-colors duration-ar-micro ease-ar-standard",
                    "before:pointer-events-none before:absolute before:inset-y-2 before:left-0 before:w-0.5 before:rounded-full before:bg-ar-complementary before:opacity-0",
                    active ? "bg-ar-layer-4 text-ar-fg before:opacity-100" : "text-ar-fg",
                )}
            >
                <div className="flex min-w-0 items-center gap-3">
                    {item.iconPath && (
                        <Icon
                            path={item.iconPath}
                            size={20}
                            className={cn("shrink-0", active ? "text-ar-fg" : "text-ar-fg-muted")}
                        />
                    )}
                    <div className="min-w-0">
                        <div className="truncate type-ar-h6">{item.title}</div>
                        <div
                            className={cn(
                                "truncate text-ar-fg-muted",
                                item.section === "entries" ? "type-ar-mono text-[length:var(--ar-text-caption)]" : "type-ar-caption",
                            )}
                        >
                            {item.subtitle}
                        </div>
                    </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                    {item.badge && (
                        item.tier ? (
                            <span
                                className={cn(
                                    `ar-rarity-${item.tier}`,
                                    "inline-flex h-[var(--ar-h-tag)] items-center rounded-ar-xs px-1.5 type-ar-mono text-[length:var(--ar-text-caption)]",
                                )}
                            >
                                {item.badge}
                            </span>
                        ) : (
                            <span className="inline-flex h-[var(--ar-h-tag)] items-center rounded-ar-xs border border-ar-line px-1.5 type-ar-caption uppercase! text-ar-fg-muted">
                                {item.badge}
                            </span>
                        )
                    )}
                    {item.section === "pages" && (
                        <Icon
                            path={mdArrowForward}
                            size={16}
                            className={cn("transition-opacity duration-ar-micro", active ? "text-ar-fg opacity-100" : "text-ar-fg-muted opacity-0")}
                        />
                    )}
                </div>
                <span className="ar-glow-fx" aria-hidden="true" />
            </div>
        );
    };

    const renderSection = (section: PaletteResult["section"], label: string, items: PaletteResult[]) => {
        const labelId = `${listboxId}-${section}`;
        return (
            <div role="group" aria-labelledby={labelId}>
                <div id={labelId} className="px-4 pb-2 type-ar-h6 text-ar-fg-muted">{label}</div>
                <div role="presentation" className="space-y-1">{items.map(renderResult)}</div>
            </div>
        );
    };

    if (!mounted) return null;

    return createPortal(
        <OverlayParentContext.Provider value={overlayContext}>
        <AnimatePresence>
            {isOpen && (
                // The dialog layer (z-200), portalled in open order like Dialog / Sheet.
                <div className="fixed inset-0 z-[200] isolate flex items-start justify-center p-3 pt-[10vh] sm:p-6 sm:pt-[15vh]">
                    <motion.div
                        aria-hidden="true"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0, transition: reduced ? reducedMotionFade : { duration: 0.2, ease: arEaseStandard } }}
                        transition={reduced ? reducedMotionFade : arTween}
                        onClick={onClose}
                        className={cn(
                            // Modal blur plus a half-strength page tint (DESIGN.md 6.1).
                            "fixed inset-0 bg-ar-backdrop backdrop-blur-ar-modal",
                            "[@media(prefers-reduced-transparency:reduce)]:bg-ar-scrim [@media(prefers-reduced-transparency:reduce)]:backdrop-blur-none",
                        )}
                    />
                    <motion.div
                        ref={overlayRef}
                        onFocusCapture={onFocusCapture}
                        role="dialog"
                        aria-modal="true"
                        aria-label={t("layout.nav.search")}
                        tabIndex={-1}
                        onKeyDown={handleKeyDown}
                        initial={reduced ? { opacity: 0 } : { opacity: 0, y: 12 }}
                        animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0 }}
                        exit={reduced
                            ? { opacity: 0 }
                            : { opacity: 0, y: 8, transition: { duration: 0.2, ease: arEaseStandard } }}
                        transition={reduced ? reducedMotionFade : arTween}
                        className="relative flex max-h-[76vh] w-full max-w-[640px] flex-col gap-3 outline-none"
                    >
                        {/* Search bar: a large pill, focused while the palette is open */}
                        <div
                            className={cn(
                                "flex h-[calc(65px*var(--ar-scale))] shrink-0 items-center gap-2 rounded-ar-pill border border-ar-line bg-ar-layer-1 pl-5 pr-1.5 shadow-ar-overlay",
                                // Focused field: 2px fg edge (1px border + 1px inset ring), halo kept.
                                "focus-within:border-ar-fg focus-within:shadow-[inset_0_0_0_1px_var(--ar-c-fg),var(--ar-shadow-overlay)]",
                            )}
                        >
                            <Icon path={mdSearch} size={24} className="shrink-0 text-ar-fg-muted" />
                            <input
                                ref={inputRef}
                                type="text"
                                role="combobox"
                                aria-label={t("layout.nav.search")}
                                aria-expanded={filteredResults.length > 0}
                                aria-controls={listboxId}
                                aria-autocomplete="list"
                                aria-activedescendant={safeActiveIndex >= 0 ? optionId(safeActiveIndex) : undefined}
                                value={query}
                                onCompositionStart={() => {
                                    isComposingRef.current = true;
                                }}
                                onCompositionEnd={() => {
                                    isComposingRef.current = false;
                                }}
                                onChange={(e) => {
                                    setQuery(e.target.value);
                                    setActiveIndex(0);
                                }}
                                placeholder={t("commandPalette.placeholder")}
                                className={cn(
                                    // Typed text keeps its case; the placeholder drops to body size so it fits.
                                    "min-w-0 flex-1 bg-transparent type-ar-h4 normal-case! text-ar-fg focus:outline-none",
                                    "placeholder:type-ar-details placeholder:text-ar-fg-muted",
                                )}
                            />
                            <button
                                type="button"
                                onClick={() => setWildcardMode((v) => !v)}
                                title={t("commandPalette.wildcardToggle")}
                                aria-label={t("commandPalette.wildcardToggle")}
                                aria-pressed={wildcardMode}
                                className={cn(
                                    "inline-flex h-[var(--ar-h-compact)] shrink-0 cursor-pointer items-center rounded-ar-pill px-3 type-ar-mono text-[length:var(--ar-text-caption)]",
                                    "transition-colors duration-ar-micro ease-ar-standard",
                                    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ar-fg",
                                    wildcardMode
                                        ? "bg-ar-secondary-light text-ar-secondary"
                                        : "border border-ar-line text-ar-fg-muted hover:text-ar-fg",
                                )}
                            >
                                .*
                            </button>
                            <IconButton
                                icon={mdClose}
                                label={t("common.action.close")}
                                sound={SOUND_BACK}
                                onClick={onClose}
                            />
                        </div>

                        {/* Results panel */}
                        <div className="flex min-h-0 flex-col rounded-ar-lg border border-ar-line-faint bg-ar-layer-1 shadow-ar-overlay">
                            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">
                                {filteredResults.length === 0 ? (
                                    <div role="status" className="py-12 text-center type-ar-details text-ar-fg-muted">
                                        {t("commandPalette.empty")}
                                    </div>
                                ) : null}
                                {/* Always mounted, so the combobox's aria-controls has a target. */}
                                <div
                                    id={listboxId}
                                    role="listbox"
                                    aria-label={t("commandPalette.resultsLabel")}
                                    className={cn("space-y-4 py-2", filteredResults.length === 0 && "hidden")}
                                >
                                    {pageResults.length > 0 && renderSection("pages", t("commandPalette.sections.pages"), pageResults)}
                                    {entryResults.length > 0 && renderSection("entries", t("commandPalette.sections.entries"), entryResults)}
                                </div>
                            </div>

                            {/* Footer key hints (README 10.4 callout list: 30 apart, dimmed), shown only
                                while the keyboard is in use. Decorative: every action has its own control. */}
                            <div
                                data-hint="keyboard"
                                className="ar-callout-list shrink-0 justify-between border-t border-ar-line-faint px-4 py-2.5"
                            >
                                <div className="ar-callout-list">
                                    <Callout keys={["ArrowUp", "ArrowDown"]} label={t("commandPalette.footer.navigate")} dim />
                                    <Callout keys="Enter" label={t("commandPalette.footer.open")} dim />
                                    <Callout keys="Mod+Q" label={t("commandPalette.footer.wildcard")} dim />
                                </div>
                                <Callout keys="Esc" label={t("commandPalette.footer.close")} dim />
                            </div>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
        </OverlayParentContext.Provider>,
        document.body,
    );
}
