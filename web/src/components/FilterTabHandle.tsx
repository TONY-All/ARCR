"use client";
import React, { useCallback, useEffect, useId, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { useQuickFilterContext } from "@/contexts/QuickFilterContext";
import { useI18n } from "@/contexts/I18nContext";
import { FILTER_DRAWER_ID } from "@/components/FilterDrawer";
import { arEaseEmphasis, arEaseStandard, reducedMotionFade } from "@/lib/motion";
import { Badge, Icon, KeyHint, cn } from "@/components/md3";
import { mdFilterList } from "@/components/md3/icons";

/** Enter: the one 0.8 → 1 emphasis scale the motion rules allow (DESIGN.md 7.1). */
const FAB_ENTER = { type: "tween", duration: 0.25, ease: arEaseEmphasis } as const;
/** Exit mirrors the entry at 2/3 of its duration, on the standard curve. */
const FAB_EXIT = { type: "tween", duration: 0.17, ease: arEaseStandard } as const;

interface FilterTabHandleProps {
    /** Kept for API compatibility with MainLayout; the FAB is viewport-anchored. */
    isSidebarOpen: boolean;
}

/**
 * Quick-filter entry point — an extended FAB anchored bottom-right (DESIGN.md 8.1):
 * a cream contrast capsule with dark text and the 4px overlay halo, glowing on hover.
 *
 * Shown when the page has registered filters, the filter sheet is not already
 * open (the open sheet carries its own close / collapse button) and the sheet
 * is not docked (a collapsed docked sheet leaves its own rail to reopen from).
 * Collapses to a 44px circle while the user is scrolling down, and extends
 * again when scrolling up.
 *
 * - While the keyboard is in use the extended pill leads with its "F" keycap
 *   (the filters shortcut, README 10.3 callout pill); the circle has no room.
 * - With active filters it carries an amber count badge on its corner
 *   (README 13 tier 1: a marker only, never animated), also read out through
 *   aria-describedby.
 */
export default function FilterTabHandle(_props: FilterTabHandleProps) {
    const { t } = useI18n();
    const reduced = useReducedMotion();
    const { hasFilters, isOpen, isDocked, toggle, filterTitle, activeCount } = useQuickFilterContext();
    const [extended, setExtended] = useState(true);
    const countId = useId();

    useEffect(() => {
        let last = window.scrollY;
        const onScroll = () => {
            const y = window.scrollY;
            if (Math.abs(y - last) < 8) return;
            setExtended(y < last || y < 120);
            last = y;
        };
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, []);

    // Docked layouts reopen from the collapsed rail in FilterDrawer instead.
    const isVisible = Boolean(hasFilters && !isOpen && !isDocked);
    const label = filterTitle || t("common.filter.title");
    const activeCountText = activeCount > 0 ? t("feedback.filtersActive", { count: activeCount }) : null;

    const handleClick = useCallback(
        (e: React.MouseEvent<HTMLButtonElement>) => {
            e.preventDefault();
            e.stopPropagation();
            toggle();
        },
        [toggle],
    );

    return (
        <AnimatePresence>
            {isVisible && (
                <motion.button
                    key="filter-fab"
                    type="button"
                    onClick={handleClick}
                    initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.8 }}
                    animate={reduced ? { opacity: 1 } : { opacity: 1, scale: 1 }}
                    exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.8, transition: FAB_EXIT }}
                    transition={reduced ? reducedMotionFade : FAB_ENTER}
                    aria-controls={FILTER_DRAWER_ID}
                    aria-expanded={isOpen}
                    aria-label={t("common.filter.openQuickFilter")}
                    aria-describedby={activeCountText ? countId : undefined}
                    // The extended pill shows its label; the circle needs the hover title.
                    title={extended ? undefined : t("common.filter.openQuickFilter")}
                    data-filter-fab="true"
                    data-ar-sound="UI.Sound.Button.Small"
                    data-ar-hover-sound="UI.Sound.Button.Highlight"
                    className={cn(
                        // Glow host: nothing on or around it may clip (no overflow-hidden).
                        "ar-glow ar-glow-pill focus-ring fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 z-[70] flex h-[var(--ar-h-button)] cursor-pointer items-center justify-center gap-2 rounded-ar-pill sm:bottom-6 sm:right-6",
                        "bg-ar-contrast text-ar-contrast-fg shadow-ar-overlay",
                        // Press: no shape change, the fill dims to 85% for 100ms.
                        "transition-[padding,width,filter] duration-100 ease-ar-standard active:brightness-[0.85]",
                        extended ? "px-5" : "w-[var(--ar-h-button)] px-0",
                    )}
                >
                    {/* Keyboard-only "F" keycap on the left of the pill (README 10.3, 12). */}
                    {extended && <KeyHint combo="F" tone="dark" when="keyboard" className="-ml-1.5" />}
                    <Icon path={mdFilterList} size={20} />
                    {extended && <span className="max-w-[12rem] truncate whitespace-nowrap type-ar-button">{label}</span>}
                    {activeCountText && (
                        <>
                            <span aria-hidden="true" className="pointer-events-none absolute -right-1 -top-1">
                                <Badge value={activeCount} max={99} />
                            </span>
                            <span id={countId} className="sr-only">{activeCountText}</span>
                        </>
                    )}
                    <span className="ar-glow-fx" aria-hidden="true" />
                </motion.button>
            )}
        </AnimatePresence>
    );
}
