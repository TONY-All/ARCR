"use client";

import React from "react";
import { useI18n } from "@/contexts/I18nContext";
import type { LocalizedText } from "@/lib/data/types";

/** Text in another language than the page (fallback) carries its lang and a short tag. */
export function LocalizedName({ value, fallback = "—" }: { value: LocalizedText | null | undefined; fallback?: string }) {
    const { locale } = useI18n();
    if (!value) return <>{fallback}</>;
    if (value.lang === locale) return <>{value.text}</>;
    return (
        <span lang={value.lang}>
            {value.text}
            <span className="ml-1 align-middle font-mono text-[0.6em] font-bold opacity-60">{value.lang.slice(0, 2).toUpperCase()}</span>
        </span>
    );
}

/** Game texture drawn as a mask in currentColor (white glyph textures). */
export function MaskIcon({ src, size, className }: { src: string; size: number; className?: string }) {
    return (
        <span
            aria-hidden="true"
            className={`ar-mask-icon ${className ?? ""}`}
            style={{ width: size, height: size, ["--ar-mask" as string]: `url("${src}")` }}
        />
    );
}

export const UI_ICON = {
    timer: "/assets/ui/traders/T_UI_Icon_Button-State_TimeReset.webp",
    lock: "/assets/ui/traders/T_UI_Icon_Button-State_Locked.webp",
    quest: "/assets/ui/traders/T_UI_Icon_Quest.webp",
    coin: "/assets/ui/traders/T_UI_GrindCurrencyImproved.webp",
    check: "/assets/ui/traders/T_Icon_Checkmark_Small.webp",
    exchange: "/assets/ui/traders/T_UI_Icon_Exchange.webp",
} as const;

/** The coin currency (钱币): drawn with the game's currency glyph in tiles. */
export const COIN_ID = "-898439395";
