"use client";
import React, { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useI18n } from "@/contexts/I18nContext";
import { useQuickFilterContext } from "@/contexts/QuickFilterContext";
import { arEaseStandard, md3SpatialDefault, reducedMotionFade } from "@/lib/motion";
import { Icon, cn } from "@/components/md3";
import { mdArrowUpward } from "@/components/md3/icons";

/** Exit mirrors the entry at 2/3 of its duration (DESIGN.md 7.2). */
const exitTween = { type: "tween", duration: 0.2, ease: arEaseStandard } as const;

/**
 * Floating round button that scrolls back to the top, drawn as a filled
 * IconButton (control circle, DESIGN.md 9.1) with the hover glow. Stacks above
 * the quick-filter FAB when that one is visible, so the two never overlap.
 */
export default function ScrollToTop() {
    const { t } = useI18n();
    const reduced = useReducedMotion();
    const { hasFilters, isOpen } = useQuickFilterContext();
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        const onScroll = () => setIsVisible(window.scrollY > 300);
        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, []);

    const filterFabVisible = hasFilters && !isOpen;

    const scrollToTop = () => {
        window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
    };

    return (
        <AnimatePresence>
            {isVisible && (
                <motion.button
                    key="scroll-top"
                    type="button"
                    onClick={scrollToTop}
                    initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
                    animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0 }}
                    exit={reduced ? { opacity: 0 } : { opacity: 0, y: 8, transition: exitTween }}
                    transition={reduced ? reducedMotionFade : md3SpatialDefault}
                    aria-label={t("layout.nav.scrollToTop")}
                    title={t("layout.nav.scrollToTop")}
                    className={cn(
                        "ar-glow ar-glow-pill focus-ring fixed right-4 z-[69] flex h-11 w-11 cursor-pointer items-center justify-center rounded-full",
                        "bg-ar-control text-ar-control-fg shadow-ar-overlay sm:right-6",
                        "transition-[bottom] duration-ar-standard ease-ar-standard",
                        // Above the filter FAB (--ar-h-button tall) with a 16px gap when present; otherwise the FAB slot.
                        filterFabVisible
                            ? "bottom-[calc(max(1rem,env(safe-area-inset-bottom))+var(--ar-h-button)+1rem)] sm:bottom-[calc(1.5rem+var(--ar-h-button)+1rem)]"
                            : "bottom-[max(1rem,env(safe-area-inset-bottom))] sm:bottom-6",
                        filterFabVisible && "mr-2",
                    )}
                >
                    <Icon path={mdArrowUpward} size={24} />
                    <span className="ar-glow-fx" aria-hidden="true" />
                </motion.button>
            )}
        </AnimatePresence>
    );
}
