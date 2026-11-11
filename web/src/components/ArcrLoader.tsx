"use client";

import React, { useEffect, useState } from "react";
import { useI18n } from "@/contexts/I18nContext";

interface ArcrLoaderProps {
    isLoading?: boolean;
    onComplete?: () => void;
    minDuration?: number;
}

/**
 * Full-screen startup progress overlay masking `/logo.svg` (1757×296)
 * with Material 3 Dynamic Color primary fill.
 */
export default function ArcrLoader({
    isLoading = true,
    onComplete,
    minDuration = 900,
}: ArcrLoaderProps) {
    const { t } = useI18n();
    const [progress, setProgress] = useState(0);
    const [isExiting, setIsExiting] = useState(false);
    const [isHidden, setIsHidden] = useState(false);

    useEffect(() => {
        const startTime = Date.now();
        let rafId: number;

        const tick = () => {
            const elapsed = Date.now() - startTime;
            const target = isLoading
                ? Math.min(88, (elapsed / minDuration) * 88)
                : 100;

            setProgress((prev) => {
                const diff = target - prev;
                const next = prev + diff * 0.16;
                return Math.abs(diff) < 0.5 ? target : next;
            });

            if (target < 100) {
                rafId = requestAnimationFrame(tick);
            }
        };

        rafId = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(rafId);
    }, [isLoading, minDuration]);

    useEffect(() => {
        if (!isLoading && progress >= 99) {
            const exitTimer = setTimeout(() => {
                setIsExiting(true);
                const hideTimer = setTimeout(() => {
                    setIsHidden(true);
                    onComplete?.();
                }, 320);
                return () => clearTimeout(hideTimer);
            }, 150);
            return () => clearTimeout(exitTimer);
        }
    }, [isLoading, progress, onComplete]);

    if (isHidden) return null;

    const maskStyle: React.CSSProperties = {
        WebkitMaskImage: "url(/logo.svg)",
        WebkitMaskSize: "contain",
        WebkitMaskRepeat: "no-repeat",
        WebkitMaskPosition: "center",
        maskImage: "url(/logo.svg)",
        maskSize: "contain",
        maskRepeat: "no-repeat",
        maskPosition: "center",
    };

    return (
        <div
            className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-surface transition-opacity duration-300 ${
                isExiting ? "pointer-events-none opacity-0" : "opacity-100"
            }`}
        >
            <div className="relative w-64 sm:w-80" style={{ aspectRatio: "1757 / 296" }}>
                <div className="absolute inset-0 bg-secondary-container" style={maskStyle} />
                <div
                    className="absolute inset-0 transition-[clip-path] duration-100 ease-out"
                    style={{ clipPath: `inset(0 ${100 - progress}% 0 0)` }}
                >
                    <div className="h-full w-full bg-primary" style={maskStyle} />
                </div>
            </div>
            <p className="mt-6 animate-pulse type-label-m text-on-surface-variant">
                {t("layout.loader.initializing")}
            </p>
        </div>
    );
}
