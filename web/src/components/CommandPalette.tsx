"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Icon, IconButton, cn } from "@/components/md3";
import { useOverlay } from "@/components/md3/useOverlay";
import { mdArrowForward, mdClose, mdHome, mdSearch } from "@/components/md3/icons";
import { useI18n } from "@/contexts/I18nContext";
import { useTheme } from "@/contexts/ThemeContext";
import { localizePath } from "@/lib/localized-path";
import { md3EffectsDefault, md3SpatialDefault, reducedMotionFade } from "@/lib/motion";
import { ALL_NAV_ITEMS, NAV_GROUP_LABEL_KEYS, NAV_ITEM_DESCRIPTION_KEYS, NAV_ITEM_LABEL_KEYS } from "@/lib/navigation";
import { SAMPLE_CATALOG_ITEMS } from "@/lib/sample-catalog";
import { isKeyboardEventComposing } from "@/lib/shortcuts";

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

export default function CommandPalette({ isOpen, onClose }: CommandPaletteProps) {
    const { locale, routeLocale, t } = useI18n();
    const { isShowSpoiler } = useTheme();
    const router = useRouter();
    const reduced = useReducedMotion();
    const { overlayRef } = useOverlay(isOpen, onClose, { syncHistory: false });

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
        : Math.min(activeIndex, filteredResults.length - 1);

    const openResult = (item: PaletteResult) => {
        onClose();
        const [pathname, searchPart] = item.href.split("?");
        const localized = localizePath(pathname, routeLocale);
        const withSlash = localized === "/" ? "/" : localized.endsWith("/") ? localized : `${localized}/`;
        router.push(searchPart ? `${withSlash}?${searchPart}` : withSlash);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (isComposingRef.current || isKeyboardEventComposing(e.nativeEvent)) return;

        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "q") {
            e.preventDefault();
            setWildcardMode((v) => !v);
            return;
        }

        if (e.key === "ArrowDown") {
            e.preventDefault();
            if (filteredResults.length > 0) {
                setActiveIndex((prev) => (prev + 1) % filteredResults.length);
            }
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            if (filteredResults.length > 0) {
                setActiveIndex((prev) => (prev - 1 + filteredResults.length) % filteredResults.length);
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

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[80] flex items-start justify-center p-3 pt-[10vh] sm:p-6 sm:pt-[12vh]">
                    <motion.div
                        aria-hidden="true"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={reduced ? reducedMotionFade : md3EffectsDefault}
                        onClick={onClose}
                        className="fixed inset-0 bg-scrim/40"
                    />
                    <motion.div
                        ref={overlayRef}
                        role="dialog"
                        aria-modal="true"
                        aria-label={t("layout.nav.search")}
                        tabIndex={-1}
                        onKeyDown={handleKeyDown}
                        initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: -12 }}
                        animate={reduced ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
                        exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -8 }}
                        transition={reduced ? reducedMotionFade : md3SpatialDefault}
                        className="relative flex max-h-[76vh] w-full max-w-xl flex-col overflow-hidden rounded-md3-xl bg-surface-container-high shadow-elev-3 outline-none"
                    >
                        {/* Search bar */}
                        <div className="flex items-center gap-2 border-b border-outline-variant px-4 py-2.5">
                            <Icon path={mdSearch} size={22} className="shrink-0 text-on-surface-variant" />
                            <input
                                ref={inputRef}
                                type="text"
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
                                className="min-w-0 flex-1 bg-transparent py-1.5 type-body-l text-on-surface placeholder:text-on-surface-variant focus:outline-none"
                            />
                            <button
                                type="button"
                                onClick={() => setWildcardMode((v) => !v)}
                                title={t("commandPalette.wildcardToggle")}
                                aria-pressed={wildcardMode}
                                className={cn(
                                    "state-layer focus-ring shrink-0 cursor-pointer rounded-full px-2.5 py-1 font-mono text-xs font-medium transition-colors",
                                    wildcardMode
                                        ? "bg-primary-container text-on-primary-container"
                                        : "bg-surface-container-highest text-on-surface-variant",
                                )}
                            >
                                .*
                            </button>
                            <IconButton
                                icon={mdClose}
                                label={t("common.action.close")}
                                onClick={onClose}
                            />
                        </div>

                        {/* Results */}
                        <div className="scroll-edge flex-1 overflow-y-auto p-3">
                            {filteredResults.length === 0 ? (
                                <div className="py-12 text-center type-body-m text-on-surface-variant">
                                    {t("commandPalette.empty")}
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {pageResults.length > 0 && (
                                        <div>
                                            <div className="px-3 pb-1.5 type-label-m text-on-surface-variant">
                                                {t("commandPalette.sections.pages")}
                                            </div>
                                            <div className="space-y-1">
                                                {pageResults.map((item) => {
                                                    const idx = filteredResults.indexOf(item);
                                                    const active = idx === safeActiveIndex;
                                                    return (
                                                        <button
                                                            key={item.id}
                                                            type="button"
                                                            onMouseEnter={() => setActiveIndex(idx)}
                                                            onClick={() => openResult(item)}
                                                            className={cn(
                                                                "flex w-full cursor-pointer items-center justify-between gap-3 rounded-md3-lg px-3.5 py-2.5 text-left transition-colors",
                                                                active
                                                                    ? "bg-secondary-container text-on-secondary-container"
                                                                    : "text-on-surface hover:bg-surface-container-highest/60",
                                                            )}
                                                        >
                                                            <div className="flex min-w-0 items-center gap-3">
                                                                {item.iconPath && (
                                                                    <Icon path={item.iconPath} size={20} className="shrink-0 text-primary" />
                                                                )}
                                                                <div className="min-w-0">
                                                                    <div className="truncate type-title-s">{item.title}</div>
                                                                    <div className="truncate type-body-s text-on-surface-variant">
                                                                        {item.subtitle}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                            <div className="flex shrink-0 items-center gap-2">
                                                                {item.badge && (
                                                                    <span className="rounded-full bg-surface-container-highest px-2 py-0.5 type-label-s text-on-surface-variant">
                                                                        {item.badge}
                                                                    </span>
                                                                )}
                                                                <Icon path={mdArrowForward} size={18} className="text-outline" />
                                                            </div>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    )}

                                    {entryResults.length > 0 && (
                                        <div>
                                            <div className="px-3 pb-1.5 type-label-m text-on-surface-variant">
                                                {t("commandPalette.sections.entries")}
                                            </div>
                                            <div className="space-y-1">
                                                {entryResults.map((item) => {
                                                    const idx = filteredResults.indexOf(item);
                                                    const active = idx === safeActiveIndex;
                                                    return (
                                                        <button
                                                            key={item.id}
                                                            type="button"
                                                            onMouseEnter={() => setActiveIndex(idx)}
                                                            onClick={() => openResult(item)}
                                                            className={cn(
                                                                "flex w-full cursor-pointer items-center justify-between gap-3 rounded-md3-lg px-3.5 py-2.5 text-left transition-colors",
                                                                active
                                                                    ? "bg-secondary-container text-on-secondary-container"
                                                                    : "text-on-surface hover:bg-surface-container-highest/60",
                                                            )}
                                                        >
                                                            <div className="min-w-0">
                                                                <div className="truncate type-title-s">{item.title}</div>
                                                                <div className="truncate font-mono text-xs text-on-surface-variant">
                                                                    {item.subtitle}
                                                                </div>
                                                            </div>
                                                            {item.badge && (
                                                                <span className="shrink-0 rounded-full bg-primary-container px-2 py-0.5 font-mono text-xs font-semibold text-on-primary-container">
                                                                    {item.badge}
                                                                </span>
                                                            )}
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Footer shortcut legend */}
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-outline-variant bg-surface-container px-4 py-2 type-label-s text-on-surface-variant">
                            <div className="flex items-center gap-3">
                                <span>↑↓ {t("commandPalette.footer.navigate")}</span>
                                <span>↵ {t("commandPalette.footer.open")}</span>
                                <span>⌘Q {t("commandPalette.footer.wildcard")}</span>
                            </div>
                            <span>Esc {t("commandPalette.footer.close")}</span>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
