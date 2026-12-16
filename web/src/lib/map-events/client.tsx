"use client";

/**
 * 地图事件排期的前端部分：每秒走时、每分钟（以及整点换档时）从 /api/map-events 刷新；
 * 计时器照游戏 WBP_PioneerTimer（琥珀底 r4、内边距 4/6、24 剩余时间饼图 Timer_Tier_1–5 + JetBrains Mono 深色字）。
 */
import React, { useEffect, useMemo, useState } from "react";

import { useI18n } from "@/contexts/I18nContext";
import type { LocalizedText } from "@/lib/data/types";

import { fmtRemain, isLive, type ConditionInfo, type EventFeed, type ScheduledEvent } from "./types";

const REFRESH = 60_000;

/** 当前时间：首屏用服务端渲染时刻（避免水合不一致），挂载后每秒走时。 */
export function useNow(initial: number, step = 1000): number {
    const [now, setNow] = useState(initial);
    useEffect(() => {
        const id = setInterval(() => setNow(Date.now()), step);
        return () => clearInterval(id);
    }, [step]);
    return now;
}

/** 服务端首屏数据 + 定时刷新。 */
export function useEventFeed(initial: EventFeed): EventFeed {
    const [feed, setFeed] = useState(initial);
    useEffect(() => {
        let alive = true;
        let timer: ReturnType<typeof setTimeout>;
        const load = async () => {
            try {
                const r = await fetch("/api/map-events/", { cache: "no-store" });
                if (r.ok && alive) setFeed((await r.json()) as EventFeed);
            } catch {
                /* 保持上次数据 */
            }
            if (!alive) return;
            // 下一次：一分钟后，或下一个整点后 5 秒（排期按整点换档），取早的
            const nextHour = Math.ceil(Date.now() / 3600_000) * 3600_000 + 5000 - Date.now();
            timer = setTimeout(load, Math.min(REFRESH, Math.max(5000, nextHour)));
        };
        timer = setTimeout(load, initial.fetchedAt ? REFRESH : 0);
        return () => {
            alive = false;
            clearTimeout(timer);
        };
    }, [initial.fetchedAt]);
    return feed;
}

export function useLiveSplit(events: ScheduledEvent[], now: number) {
    return useMemo(() => ({
        live: events.filter((e) => isLive(e, now)),
        upcoming: events.filter((e) => e.start > now),
    }), [events, now]);
}

/** 剩余时间计时器。total = 整段时长，用来选饼图档位（满 → Tier_5 … 将尽 → Tier_1）。 */
export function EventTimer({ remain, total, inverted }: { remain: number; total: number; inverted?: boolean }) {
    const tier = Math.min(5, Math.max(1, Math.ceil((remain / Math.max(1, total)) * 5)));
    return (
        <span className={`ar-ev-timer${inverted ? " is-inverted" : ""}`}>
            <span aria-hidden className="ar-mask" style={{ ["--ar-mask" as string]: `url("/assets/ui/icons/T_UI_Icon_Timer_Tier_${tier}.webp")`, ["--ar-mask-size" as string]: "var(--ar-ev-timer-icon)" }} />
            <span>{fmtRemain(remain)}</span>
        </span>
    );
}

/** 难度：五格，满格数 = 难度（游戏 Difficulty 1–5）。 */
export function Difficulty({ value, label }: { value: number | null | undefined; label: string }) {
    if (!value) return null;
    return (
        <span className="ar-ev-diff" role="img" aria-label={`${label} ${value}/5`}>
            {[1, 2, 3, 4, 5].map((i) => <i key={i} className={i <= value ? "is-on" : undefined} />)}
        </span>
    );
}

/** 事件名：游戏文本优先，其次官方中文名。 */
export function eventName(e: ScheduledEvent, conds: Record<string, ConditionInfo>): LocalizedText {
    const c = e.cond ? conds[e.cond] : null;
    return c?.name ?? { text: e.name || e.nameEn, lang: "zh-CN" };
}

export function useConditionMap(conditions: ConditionInfo[]) {
    return useMemo(() => Object.fromEntries(conditions.map((c) => [c.id, c])), [conditions]);
}

/** 数据状态行：拉取时间 / 过时提示（北京时间）。 */
export function FeedStatus({ feed }: { feed: EventFeed }) {
    const { t } = useI18n();
    if (!feed.fetchedAt) return <p className="type-ar-details text-ar-fg-muted">{t("mapEvents.unavailable")}</p>;
    return null;
}
