"use client";

import React, { useEffect, useRef, useState } from "react";
import BrandLogo from "@/components/common/BrandLogo";
import { LoadingIndicator } from "@/components/md3";
import { useI18n } from "@/contexts/I18nContext";

interface ArcrLoaderProps {
    isLoading?: boolean;
    onComplete?: () => void;
    minDuration?: number;
}

/** Delay between loading finishing and the fade-out starting. */
const EXIT_DELAY_MS = 150;
/** Fade-out length (DESIGN.md 8.9). */
const EXIT_MS = 200;

/**
 * Full-screen startup overlay (DESIGN.md 8.9): the page background, the ARCR
 * wordmark centered, the ARC spinner (LoadingIndicator) below it. Stays up
 * for at least `minDuration` ms, then fades out over 200ms.
 * No longer used for ordinary waits: a full-screen takeover is tier 5 of the
 * feedback ladder (design system README 13), so pages wait inside the shell
 * with LoadingState instead. Kept for a possible cold-start splash.
 */
export default function ArcrLoader({
    isLoading = true,
    onComplete,
    minDuration = 900,
}: ArcrLoaderProps) {
    const { t } = useI18n();
    const mountedAt = useRef(0);
    const [isExiting, setIsExiting] = useState(false);
    const [isHidden, setIsHidden] = useState(false);

    useEffect(() => {
        mountedAt.current = Date.now();
    }, []);

    useEffect(() => {
        if (isLoading) return;
        let hideTimer: ReturnType<typeof setTimeout> | undefined;
        const wait = Math.max(EXIT_DELAY_MS, minDuration - (Date.now() - mountedAt.current));
        const exitTimer = setTimeout(() => {
            setIsExiting(true);
            hideTimer = setTimeout(() => {
                setIsHidden(true);
                onComplete?.();
            }, EXIT_MS);
        }, wait);
        return () => {
            clearTimeout(exitTimer);
            if (hideTimer) clearTimeout(hideTimer);
        };
    }, [isLoading, minDuration, onComplete]);

    if (isHidden) return null;

    return (
        <div
            role="status"
            aria-live="polite"
            aria-busy={!isExiting}
            className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-ar-bg text-ar-fg transition-opacity duration-200 ease-ar-standard ${
                isExiting ? "pointer-events-none opacity-0" : "opacity-100"
            }`}
        >
            <BrandLogo className="h-auto w-56 text-ar-fg sm:w-72" />
            {/* The status text below names the wait; the spinner itself is decorative here. */}
            <span aria-hidden="true" className="mt-8 inline-flex">
                <LoadingIndicator size={48} delayMs={0} />
            </span>
            <p className="mt-4 type-ar-caption uppercase text-ar-fg-muted">
                {t("layout.loader.initializing")}
            </p>
        </div>
    );
}
