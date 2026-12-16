"use client";

import React, { useEffect, useMemo, useState } from "react";
import LocalizedLink from "@/components/LocalizedLink";
import MainLayout from "@/components/MainLayout";
import { PageContainer, PageHeader, Tabs } from "@/components/md3";
import { useI18n } from "@/contexts/I18nContext";
import type { LocalizedText } from "@/lib/data/types";
import { Difficulty, EventTimer, useEventFeed, useLiveSplit, useNow } from "@/lib/map-events/client";
import { fmtClock, fmtDate, isLive, type ConditionInfo, type EventFeed, type ScheduledEvent } from "@/lib/map-events/types";
import { NAV_GROUP_LABEL_KEYS, findNavInfo } from "@/lib/navigation";
import "@/styles/arcs-maps.css";
import "@/styles/map-events.css";

import { LocalizedName, MaskIcon } from "../arcs/shared";

const GROUP_LABEL_KEY: string | undefined = NAV_GROUP_LABEL_KEYS[findNavInfo("/conditions")?.group.href ?? ""];

type Filter = "all" | "live" | "soon";

/** 图鉴条目：游戏地图条件；排期里有、游戏文件对不上的事件用官方文字补一条（id 前缀 official:）。 */
interface Entry {
    id: string;
    cond: ConditionInfo | null;
    name: LocalizedText;
    desc: LocalizedText | null;
    bullets: LocalizedText[];
    /** 说明 / 亮点用了官方工具页的文字 */
    official: boolean;
    difficulty: number | null;
    events: ScheduledEvent[];
}

export default function ConditionsView({ conditions, mapNames, title, feed: initial, renderedAt }: {
    conditions: ConditionInfo[];
    mapNames: Record<string, LocalizedText | null>;
    title: LocalizedText | null;
    feed: EventFeed;
    renderedAt: number;
}) {
    const { t } = useI18n();
    const feed = useEventFeed(initial);
    const now = useNow(renderedAt);
    const { live, upcoming } = useLiveSplit(feed.events, now);
    const current = useMemo(() => [...live, ...upcoming], [live, upcoming]);

    const entries = useMemo<Entry[]>(() => {
        const byCond = new Map<string, ScheduledEvent[]>();
        for (const e of current) {
            const k = e.cond ?? `official:${e.nameEn || e.name}`;
            byCond.set(k, [...(byCond.get(k) ?? []), e]);
        }
        const out: Entry[] = [];
        for (const c of conditions) {
            if (!c.name) continue; // 没有游戏名的（占位、内部条件）不列
            const ev = byCond.get(c.id) ?? [];
            const off = ev[0];
            const useDesc = !c.desc && !!off?.desc;
            const useBullets = c.bullets.length === 0 && (off?.highlights.length ?? 0) > 0;
            out.push({
                id: c.id,
                cond: c,
                name: c.name,
                desc: c.desc ?? (useDesc ? { text: off.desc, lang: "zh-CN" } : null),
                bullets: useBullets ? off.highlights.map((h) => ({ text: h, lang: "zh-CN" as const })) : c.bullets,
                official: useDesc || useBullets,
                difficulty: c.difficulty,
                events: ev,
            });
        }
        for (const [k, ev] of byCond) {
            if (!k.startsWith("official:")) continue;
            const e = ev[0];
            out.push({
                id: k, cond: null, name: { text: e.name || e.nameEn, lang: "zh-CN" },
                desc: e.desc ? { text: e.desc, lang: "zh-CN" } : null,
                bullets: e.highlights.map((h) => ({ text: h, lang: "zh-CN" as const })),
                official: true, difficulty: e.difficulty || null, events: ev,
            });
        }
        // 进行中 → 有排期（按下一场时间）→ 其余按名称
        const rank = (x: Entry) => (x.events.some((e) => isLive(e, now)) ? 0 : x.events.length ? 1 : 2);
        return out.sort((a, b) => rank(a) - rank(b) || (a.events[0]?.start ?? 0) - (b.events[0]?.start ?? 0) || a.name.text.localeCompare(b.name.text));
        // now 只用来排序：按分钟取整，避免每秒重排
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [conditions, current, Math.floor(now / 60_000)]);

    const [filter, setFilter] = useState<Filter>("all");
    const shown = entries.filter((x) => filter === "all" || (filter === "live" ? x.events.some((e) => isLive(e, now)) : x.events.length > 0));

    const [sel, setSel] = useState<string | null>(null);
    useEffect(() => {
        const fromHash = () => {
            const h = decodeURIComponent(window.location.hash.slice(1));
            if (h) setSel(h);
        };
        fromHash();
        window.addEventListener("hashchange", fromHash);
        return () => window.removeEventListener("hashchange", fromHash);
    }, []);
    const pick = (id: string) => {
        setSel(id);
        history.replaceState(null, "", `#${encodeURIComponent(id)}`);
    };
    const selected = entries.find((x) => x.id === sel) ?? shown[0] ?? entries[0] ?? null;

    const mapName = (slug: string | null, mapId: string) => (slug ? mapNames[slug] : null) ?? { text: mapId, lang: "en-US" as const };

    return (
        <MainLayout>
            <PageContainer>
                <PageHeader
                    eyebrow={GROUP_LABEL_KEY ? t(GROUP_LABEL_KEY) : undefined}
                    title={title?.text ?? t("navigation.items.conditions.label")}
                    description={t("mapEvents.condIntro")}
                />
                <div className="ar-ev-tools">
                    <Tabs<Filter>
                        scrollable
                        aria-label={t("mapEvents.filter")}
                        value={filter}
                        onValueChange={setFilter}
                        items={[
                            { value: "all", label: t("mapEvents.all") },
                            { value: "live", label: `${t("mapEvents.live")} ${live.length}` },
                            { value: "soon", label: t("mapEvents.scheduled") },
                        ]}
                    />
                    <LocalizedLink href="/calendar" className="type-ar-h6 text-ar-fg-muted hover:text-ar-fg">{t("mapEvents.toCalendar")} →</LocalizedLink>
                </div>
                {feed.voteCounting && <p className="mb-6 type-ar-body text-ar-fg-subtle">{t("mapEvents.voteCounting")}</p>}
                <div className="ar-ev-db">
                    <ul className="ar-ev-grid">
                        {shown.map((x) => {
                            const lv = x.events.find((e) => isLive(e, now));
                            const next = x.events.find((e) => e.start > now);
                            const img = x.cond?.image;
                            return (
                                <li key={x.id}>
                                    <button type="button" className="ar-ev-card ar-glow" aria-pressed={selected?.id === x.id} onClick={() => pick(x.id)}>
                                        {img ? <img className="ar-ev-card__img" src={img.url} alt="" loading="lazy" /> : (
                                            <span className="ar-ev-card__noimg"><MaskIcon url={x.cond?.icon} size={64} /></span>
                                        )}
                                        {lv && <span className="ar-ev-card__top"><EventTimer remain={lv.end - now} total={lv.end - lv.start} /></span>}
                                        <span className="ar-ev-card__body">
                                            <span className="ar-ev-card__name">
                                                <MaskIcon url={x.cond?.icon} size={24} />
                                                <span className="type-ar-h5 truncate"><LocalizedName value={x.name} fallback={x.id} /></span>
                                            </span>
                                            <span className="ar-ev-card__meta type-ar-caption">
                                                <Difficulty value={x.difficulty} label={t("mapEvents.difficulty")} />
                                                <span className="truncate">
                                                    {lv ? `${t("mapEvents.live")} · ${x.events.filter((e) => isLive(e, now)).map((e) => mapName(e.map, e.mapId).text).join("、")}`
                                                        : next ? `${t("mapEvents.next")} ${fmtDate(next.start)} ${fmtClock(next.start)} · ${mapName(next.map, next.mapId).text}`
                                                            : t("mapEvents.notScheduled")}
                                                </span>
                                            </span>
                                        </span>
                                        <span className="ar-glow-fx" aria-hidden="true" />
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                    {selected && (
                        <aside className="ar-ev-detail" aria-label={selected.name.text}>
                            <article className="ar-ev-info">
                                {selected.cond?.image && <img className="ar-ev-info__img" src={selected.cond.image.url} alt="" />}
                                <div className="ar-ev-info__body">
                                    <h2 className="ar-ev-info__title type-ar-h4">
                                        <MaskIcon url={selected.cond?.icon} size={28} />
                                        <LocalizedName value={selected.name} fallback={selected.id} />
                                    </h2>
                                    {selected.difficulty ? (
                                        <p className="m-0 flex items-center gap-2 type-ar-details">
                                            {t("mapEvents.difficulty")} <Difficulty value={selected.difficulty} label={t("mapEvents.difficulty")} />
                                        </p>
                                    ) : null}
                                    {selected.desc && <p className="ar-ev-info__desc type-ar-body"><LocalizedName value={selected.desc} fallback="" /></p>}
                                    {selected.bullets.length > 0 && (
                                        <ul className="ar-ev-info__bullets type-ar-details">
                                            {selected.bullets.map((b, i) => <li key={i}><LocalizedName value={b} fallback="" /></li>)}
                                        </ul>
                                    )}
                                    {selected.official && <p className="ar-ev-info__src type-ar-caption">{t("mapEvents.officialText")}</p>}

                                    <section className="ar-ev-info__section">
                                        <h3 className="type-ar-h6">{t("mapEvents.schedule")}</h3>
                                        {selected.events.length === 0 ? (
                                            <p className="m-0 type-ar-details text-[var(--ar-secondary-dark)]">{t("mapEvents.notScheduled")}</p>
                                        ) : (
                                            <div className="ar-ev-rows">
                                                {selected.events.slice(0, 12).map((e) => {
                                                    const code = selected.cond?.mapEvent;
                                                    const href = e.map ? `/maps/${e.map}${code && selected.cond?.maps.includes(e.map) ? `?event=${encodeURIComponent(code)}` : ""}` : null;
                                                    const body = (
                                                        <>
                                                            <span className="ar-ev-row__time">{fmtDate(e.start)} {fmtClock(e.start)}–{fmtClock(e.end)}</span>
                                                            <span className="ar-ev-row__map truncate"><LocalizedName value={mapName(e.map, e.mapId)} fallback={e.mapId} /></span>
                                                            {isLive(e, now) && <EventTimer remain={e.end - now} total={e.end - e.start} />}
                                                        </>
                                                    );
                                                    return href
                                                        ? <LocalizedLink key={`${e.mapId}${e.start}`} href={href} className="ar-ev-row">{body}</LocalizedLink>
                                                        : <div key={`${e.mapId}${e.start}`} className="ar-ev-row">{body}</div>;
                                                })}
                                            </div>
                                        )}
                                    </section>
                                    {selected.cond && selected.cond.maps.length > 0 && (
                                        <section className="ar-ev-info__section">
                                            <h3 className="type-ar-h6">{t("mapEvents.pointsOn")}</h3>
                                            <div className="ar-ev-info__maps type-ar-details">
                                                {selected.cond.maps.map((m) => (
                                                    <LocalizedLink key={m} className="ar-ev-info__map" href={`/maps/${m}?event=${encodeURIComponent(selected.cond!.mapEvent ?? "")}`}>
                                                        <LocalizedName value={mapNames[m]} fallback={m} />
                                                    </LocalizedLink>
                                                ))}
                                            </div>
                                        </section>
                                    )}
                                </div>
                            </article>
                        </aside>
                    )}
                </div>
                <p className="mt-8 type-ar-details text-ar-fg-muted">{t("mapEvents.sourceNote")}</p>
            </PageContainer>
        </MainLayout>
    );
}
