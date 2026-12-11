"use client";

import React from "react";
import { useI18n } from "@/contexts/I18nContext";
import type { LocalizedText } from "@/lib/data/types";

/** 回退到其它语言的文本：带 lang 和语言小标签。 */
export function LocalizedName({ value, fallback }: { value: LocalizedText | null | undefined; fallback: string }) {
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

export function MaskIcon({ url, size = 24, className }: { url: string | null | undefined; size?: number; className?: string }) {
    if (!url) return null;
    return (
        <span
            aria-hidden
            className={`ar-mask${className ? ` ${className}` : ""}`}
            style={{ ["--ar-mask" as string]: `url("${url}")`, ["--ar-mask-size" as string]: `${size}px` }}
        />
    );
}

/** 千位固定用逗号（DESIGN.md：不按浏览器语言格式化，避免 "3.000"）。 */
export function fmtInt(n: number): string {
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}
