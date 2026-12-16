"use client";

import React, { useMemo, useState } from "react";
import LocalizedLink from "@/components/LocalizedLink";
import MainLayout from "@/components/MainLayout";
import { PageContainer, PageHeader, Tabs } from "@/components/md3";
import { useI18n } from "@/contexts/I18nContext";
import type { LocalizedText } from "@/lib/data/types";
import { EventTimer, eventName, useConditionMap, useEventFeed, useLiveSplit, useNow } from "@/lib/map-events/client";
import { MAP_ORDER, bjDayStart, fmtClock, fmtDate, isLive, type ConditionInfo, type EventFeed, type ScheduledEvent } from "@/lib/map-events/types";
import { NAV_GROUP_LABEL_KEYS, findNavInfo } from "@/lib/navigation";
import "@/styles/arcs-maps.css";
import "@/styles/map-events.css";

import { LocalizedName, MaskIcon } from "../arcs/shared";

const GROUP_LABEL_KEY: string | undefined = NAV_GROUP_LABEL_KEYS[findNavInfo("/calendar")?.group.href ?? ""];
const HOUR = 3600_000;

/** 排期页：正在进行 + 地图 × 小时时间轴（北京时间）。 */
export default function CalendarView({ conditions, mapNames, feed: initial, renderedAt }: {
    conditions: ConditionInfo[];
    mapNames: Record<string, LocalizedText | null>;
    feed: EventFeed;
    renderedAt: number;
}) {
    const { t } = useI18n();
    const feed = useEventFeed(initial);
    const now = useNow(renderedAt);
    const conds = useConditionMap(conditions);
    const { live, upcoming } = useLiveSplit(feed.events, now);
    const all = useMemo(() => [...live, ...upcoming], [live, upcoming]);

    const keyOf = (e: ScheduledEvent) => e.cond ?? `official:${e.nameEn || e.name}`;
    const [focus, setFocus] = useState<string>("all");
    const kinds = useMemo(() => {
        const m = new Map<string, ScheduledEvent>();
        for (const e of all) if (!m.has(keyOf(e))) m.set(keyOf(e), e);
        return [...m.entries()].sort((a, b) => eventName(a[1], conds).text.localeCompare(eventName(b[1], conds).text));
    }, [all, conds]);

    // 列：从当前整点到最后一场的开始；行：有排期的地图（游戏地图顺序）
    const hours = useMemo(() => {
        if (!all.length) return [];
        const first = Math.floor(Math.min(...all.map((e) => e.start), now) / HOUR) * HOUR;
        const last = Math.max(...all.map((e) => e.start));
        const out: number[] = [];
        for (let h = Math.max(first, Math.floor(now / HOUR) * HOUR); h <= last; h += HOUR) out.push(h);
        return out;
    }, [all, now]);
    const rows = useMemo(() => {
        const slugs = new Set(all.map((e) => e.map ?? e.mapId));
        return [...slugs].sort((a, b) => (MAP_ORDER.indexOf(a) + 1 || 99) - (MAP_ORDER.indexOf(b) + 1 || 99));
    }, [all]);
    const cell = (row: string, h: number) => all.filter((e) => (e.map ?? e.mapId) === row && e.start <= h && h < e.end);

    const mapLabel = (slug: string) => mapNames[slug] ?? { text: slug, lang: "en-US" as const };
    const condHref = (e: ScheduledEvent) => `/conditions#${encodeURIComponent(keyOf(e))}`;

    const chip = (e: ScheduledEvent, sub?: React.ReactNode) => {
        const c = e.cond ? conds[e.cond] : null;
        const dim = focus !== "all" && keyOf(e) !== focus;
        return (
            <LocalizedLink key={`${e.mapId}${e.eid}${e.start}`} href={condHref(e)} className={`ar-ev-chip ar-glow${isLive(e, now) ? " ar-ev-chip--live" : ""}${dim ? " is-dim" : ""}`}>
                {c?.icon ? <MaskIcon url={c.icon} size={24} /> : <span className="inline-block size-6 flex-none" />}
                <span className="ar-ev-chip__name">
                    <LocalizedName value={eventName(e, conds)} fallback={e.nameEn} />
                    {sub && <span className="ar-ev-chip__sub">{sub}</span>}
                </span>
                <span className="ar-glow-fx" aria-hidden="true" />
            </LocalizedLink>
        );
    };

    return (
        <MainLayout>
            <PageContainer>
                <PageHeader
                    eyebrow={GROUP_LABEL_KEY ? t(GROUP_LABEL_KEY) : undefined}
                    title={t("navigation.items.calendar.label")}
                    description={t("mapEvents.calIntro")}
                />
                {feed.voteCounting ? (
                    <p className="type-ar-body text-ar-fg-subtle">{t("mapEvents.voteCounting")}</p>
                ) : !feed.fetchedAt ? (
                    <p className="type-ar-body text-ar-fg-subtle">{t("mapEvents.unavailable")}</p>
                ) : (
                    <>
                        <section className="ar-ev-now" aria-labelledby="ev-now">
                            <div className="ar-ev-now__head">
                                <h2 id="ev-now" className="m-0 type-ar-h5">{t("mapEvents.live")}</h2>
                                {live[0] && <EventTimer remain={live[0].end - now} total={live[0].end - live[0].start} />}
                            </div>
                            {live.length ? (
                                <ul className="ar-ev-now__list">
                                    {live.map((e) => (
                                        <li key={`${e.mapId}${e.eid}`}>
                                            {chip(e, <LocalizedName value={e.map ? mapLabel(e.map) : null} fallback={e.mapId} />)}
                                        </li>
                                    ))}
                                </ul>
                            ) : <p className="m-0 type-ar-details text-ar-fg-muted">{t("mapEvents.noneLive")}</p>}
                        </section>

                        <div className="ar-ev-tools">
                            <Tabs
                                scrollable
                                aria-label={t("mapEvents.filter")}
                                value={focus}
                                onValueChange={setFocus}
                                items={[{ value: "all", label: t("mapEvents.all") }, ...kinds.map(([k, e]) => ({ value: k, label: eventName(e, conds).text }))]}
                            />
                        </div>

                        <div className="ar-ev-sched" role="region" aria-label={t("mapEvents.schedule")} tabIndex={0}>
                            <table>
                                <thead>
                                    <tr>
                                        <th scope="col" className="sticky left-0 z-[2] bg-[var(--ar-c-bg)]">{t("mapEvents.bjTime")}</th>
                                        {hours.map((h, i) => {
                                            const newDay = i === 0 || bjDayStart(h) !== bjDayStart(hours[i - 1]);
                                            return (
                                                <th key={h} scope="col" className={now >= h && now < h + HOUR ? "is-now" : undefined}>
                                                    {fmtClock(h)}
                                                    <small>{newDay ? fmtDate(h) : " "}</small>
                                                </th>
                                            );
                                        })}
                                    </tr>
                                </thead>
                                <tbody>
                                    {rows.map((r) => (
                                        <tr key={r}>
                                            <th scope="row" className="type-ar-h6">
                                                {MAP_ORDER.includes(r) ? <LocalizedLink href={`/maps/${r}`}><LocalizedName value={mapLabel(r)} fallback={r} /></LocalizedLink> : r}
                                            </th>
                                            {hours.map((h) => {
                                                const es = cell(r, h);
                                                return (
                                                    <td key={h} className={es.length ? undefined : "is-empty"}>
                                                        {es.length > 0 && <div>{es.map((e) => chip(e))}</div>}
                                                    </td>
                                                );
                                            })}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </>
                )}
                <p className="mt-8 type-ar-details text-ar-fg-muted">{t("mapEvents.sourceNote")}</p>
                {feed.stale && feed.fetchedAt > 0 && (
                    <p className="mt-2 type-ar-details text-ar-fg-muted">{t("mapEvents.stale", { time: `${fmtDate(feed.fetchedAt)} ${fmtClock(feed.fetchedAt)}` })}</p>
                )}
            </PageContainer>
        </MainLayout>
    );
}
