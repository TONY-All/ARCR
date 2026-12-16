"use client";

import React, { useSyncExternalStore } from "react";
import { useI18n } from "@/contexts/I18nContext";
import { beijingTime, type tradeSchedule } from "./schedule";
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

interface RotationProps {
    schedule: ReturnType<typeof tradeSchedule>;
    onChange: (start: string | null) => void;
}

/** "2026-12-21 05:00" → "12-21": the tab label; the full Beijing time is in the tab's title. */
function shortDate(start: string): string {
    return start.slice(5, 10);
}

/** Rotation tabs, drawn as the NPC screen's WBP_TabList pills: the live shelf, then each scheduled opening. */
export function RotationControls({ schedule, onChange }: RotationProps) {
    const { t } = useI18n();
    const { futureStarts, previewStart, shelf, newCount } = schedule;
    if (!futureStarts.length) return <p className="ar-rotation-note">{t("traders.page.noSchedule")}</p>;
    return (
        <div className="ar-rotation">
            <div className="ar-rotation-tabs" role="tablist" aria-label={t("traders.page.upcoming")}>
                <button type="button" role="tab" className="ar-npc-tab" aria-selected={!previewStart} onClick={() => onChange(null)}>
                    {t("traders.page.current")}
                </button>
                {futureStarts.map((date) => (
                    <button
                        key={date}
                        type="button"
                        role="tab"
                        className="ar-npc-tab"
                        aria-selected={previewStart === date}
                        title={t("traders.page.opensAt", { date })}
                        onClick={() => onChange(date)}
                    >
                        {shortDate(date)}
                    </button>
                ))}
            </div>
            {previewStart && (
                <div className="ar-rotation-summary">
                    <span aria-live="polite">{t("traders.page.rotationCounts", { added: newCount, kept: shelf.length - newCount })}</span>
                    <span className="inline-flex items-center gap-2">
                        {t("traders.page.startsIn")} <TradeCountdown deadline={beijingTime(previewStart)} />
                    </span>
                </div>
            )}
            {previewStart && <p className="ar-rotation-note">{t("traders.page.opensAt", { date: previewStart })} · {t("traders.page.scheduleNote")}</p>}
        </div>
    );
}
