"use client";

import React, { useSyncExternalStore } from "react";
import { useI18n } from "@/contexts/I18nContext";
import { MaskIcon, UI_ICON } from "./shared";

const noClock = () => null;
const noSubscription = () => () => {};
const minute = () => Math.floor(Date.now() / 60_000) * 60_000;
const second = () => Math.floor(Date.now() / 1000) * 1000;

function subscribe(notify: () => void) {
    const timer = window.setInterval(notify, 1000);
    document.addEventListener("visibilitychange", notify);
    return () => {
        window.clearInterval(timer);
        document.removeEventListener("visibilitychange", notify);
    };
}

/** Only the timer re-renders every second. Offer windows have minute precision. */
export function useTradeMinute(timed: boolean) {
    return useSyncExternalStore(timed ? subscribe : noSubscription, timed ? minute : noClock, noClock);
}

/** DateTimeLocalization::GetRemainingTimeShort: a day or more → ST_Time FORMAT_DAYS (GetDays),
 *  otherwise FText::AsTimespan (h:mm:ss). */
const FORMAT_DAYS: Record<string, (n: number) => string> = {
    "zh-CN": (n) => `${n}天`,
    "ja-JP": (n) => `${n}日`,
    "en-US": (n) => `${n} ${n === 1 ? "day" : "days"}`,
};

export function TradeCountdown({ deadline }: { deadline: number }) {
    const { locale } = useI18n();
    const now = useSyncExternalStore(subscribe, second, noClock);
    if (now === null) return null;
    const seconds = Math.max(0, (deadline - now) / 1000);
    const days = Math.floor(seconds / 86400);
    const hms = [Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60]
        .map((value) => String(value).padStart(2, "0")).join(":");
    return (
        <span role="timer" className="ar-purchase-hud inline-flex items-center whitespace-nowrap tabular-nums">
            <MaskIcon src={UI_ICON.timer} size={20} className="mr-1.5" />
            {days > 0 ? (FORMAT_DAYS[locale] ?? FORMAT_DAYS["en-US"])(days) : hms}
        </span>
    );
}
