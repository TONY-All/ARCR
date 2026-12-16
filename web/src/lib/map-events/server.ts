/**
 * 地图事件排期：服务端拉取国服官方工具页接口，60 秒缓存，失败时沿用上次成功结果；
 * 每次拉到的场次追加进历史文件（按月一个 JSONL，同一场只记一次）。
 *
 * 接口：GET https://arc-api.qq.com/arc-web-mp-server/mp/api/wiki/getMapEventList（匿名只读，官方前端
 * js/wiki/core.js 的 getMapEventList），响应 { code, data: { serverTime, ongoing[], upcoming[], maps, voteCounting } }。
 * 过滤规则照官方前端 js/wiki/event.js：去掉训练 / 死斗地图和占位名。
 *
 * 历史目录：ARCR_EVENTS_DIR，缺省 web/.data/map-events（部署时挂持久卷）。
 * 状态挂在 globalThis 上：instrumentation 的定时拉取和页面 / 接口共用一份。
 */
import { readFileSync } from "node:fs";
import { appendFile, mkdir, readFile, readdir } from "node:fs/promises";
import path from "node:path";

import { getDataVersion } from "@/lib/data/load";

import { MAP_ORDER, MAP_SLUG, normKey, type ConditionsData, type EventFeed, type ScheduledEvent } from "./types";

const API = "https://arc-api.qq.com/arc-web-mp-server/mp/api/wiki/getMapEventList";
const TTL = 60_000;
const TIMEOUT = 8_000;
const EXCLUDE_MAPS = new Set(["PracticeRange", "Deathmatch", "NewDeathmatch"]);
const PLACEHOLDER = ["Redirection Placeholder Name", "Frigate (Placeholder)", "<MISSING STRING TABLE ENTRY>"];
const HISTORY_DIR = path.resolve(process.env.ARCR_EVENTS_DIR || path.join(process.cwd(), ".data", "map-events"));

interface RawEvent {
    eventId: string;
    eventName: string;
    eventNameEn: string;
    difficulty: number;
    eventDescription: string;
    eventHighlights: string[];
    mapId: string;
    startTime: number;
    endTime: number;
}

interface State {
    feed: EventFeed;
    inflight: Promise<EventFeed> | null;
    /** 最后一次尝试拉取（成功或失败）的时间 */
    tried: number;
    seen: Set<string> | null;
    match: Map<string, string> | null;
}

const g = globalThis as typeof globalThis & { __arcrMapEvents?: State };
const S: State = (g.__arcrMapEvents ??= {
    feed: { serverTime: 0, fetchedAt: 0, stale: true, voteCounting: false, events: [] },
    inflight: null,
    tried: 0,
    seen: null,
    match: null,
});

/** 官方 eventNameEn（规整后）→ 游戏地图条件 id。 */
async function conditionMatch(): Promise<Map<string, string>> {
    if (S.match) return S.match;
    const m = new Map<string, string>();
    try {
        const file = path.join(process.cwd(), "data", await getDataVersion(), "conditions.zh-CN.json");
        const data = JSON.parse(readFileSync(file, "utf8")) as ConditionsData;
        for (const c of data.conditions) for (const k of c.match) if (!m.has(k)) m.set(k, c.id);
    } catch {
        /* 条件数据缺失时只用官方文字 */
    }
    S.match = m;
    return m;
}

function keyOf(e: ScheduledEvent) {
    return `${e.eid}|${e.mapId}|${e.start}`;
}

async function loadSeen(): Promise<Set<string>> {
    if (S.seen) return S.seen;
    const seen = new Set<string>();
    try {
        for (const f of await readdir(HISTORY_DIR)) {
            if (!/^events-\d{4}-\d{2}\.jsonl$/.test(f)) continue;
            for (const line of (await readFile(path.join(HISTORY_DIR, f), "utf8")).split("\n")) {
                if (!line) continue;
                try {
                    seen.add(keyOf(JSON.parse(line) as ScheduledEvent));
                } catch {
                    /* 坏行跳过 */
                }
            }
        }
    } catch {
        /* 目录还不存在 */
    }
    S.seen = seen;
    return seen;
}

/** 新场次追加到 events-YYYY-MM.jsonl（按北京时间的开始月份）；每行一场，附首次看到的时间。 */
async function record(events: ScheduledEvent[], fetchedAt: number) {
    const seen = await loadSeen();
    const byFile = new Map<string, string[]>();
    for (const e of events) {
        const k = keyOf(e);
        if (seen.has(k)) continue;
        seen.add(k);
        const d = new Date(e.start + 8 * 3600_000);
        const f = `events-${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}.jsonl`;
        const lines = byFile.get(f) ?? [];
        lines.push(JSON.stringify({ ...e, seenAt: fetchedAt }));
        byFile.set(f, lines);
    }
    if (!byFile.size) return;
    await mkdir(HISTORY_DIR, { recursive: true });
    for (const [f, lines] of byFile) await appendFile(path.join(HISTORY_DIR, f), lines.join("\n") + "\n", "utf8");
}

async function pull(): Promise<EventFeed> {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), TIMEOUT);
    try {
        const res = await fetch(API, { cache: "no-store", headers: { Accept: "application/json" }, signal: ctl.signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const body = (await res.json()) as { code: number; data?: { serverTime: number; ongoing?: RawEvent[]; upcoming?: RawEvent[]; voteCounting?: boolean } };
        if (body.code !== 0 || !body.data) throw new Error(`code ${body.code}`);
        const d = body.data;
        const match = await conditionMatch();
        const all = new Map<string, ScheduledEvent>();
        for (const r of [...(d.ongoing ?? []), ...(d.upcoming ?? [])]) {
            if (!r || EXCLUDE_MAPS.has(r.mapId) || PLACEHOLDER.includes(r.eventName) || PLACEHOLDER.includes(r.eventNameEn)) continue;
            const e: ScheduledEvent = {
                eid: String(r.eventId),
                cond: match.get(normKey(r.eventNameEn ?? "")) ?? null,
                name: r.eventName ?? "",
                nameEn: (r.eventNameEn ?? "").trim(),
                difficulty: Number(r.difficulty) || 0,
                desc: r.eventDescription ?? "",
                highlights: Array.isArray(r.eventHighlights) ? r.eventHighlights : [],
                mapId: r.mapId,
                map: MAP_SLUG[r.mapId] ?? null,
                start: Number(r.startTime),
                end: Number(r.endTime),
            };
            if (!Number.isFinite(e.start) || !Number.isFinite(e.end)) continue;
            all.set(keyOf(e), e);
        }
        const order = (s: string | null) => (s ? MAP_ORDER.indexOf(s) : 99);
        const events = [...all.values()].sort((a, b) => a.start - b.start || order(a.map) - order(b.map) || a.name.localeCompare(b.name));
        const feed: EventFeed = { serverTime: Number(d.serverTime) || Date.now(), fetchedAt: Date.now(), stale: false, voteCounting: d.voteCounting === true, events };
        S.feed = feed;
        record(events, feed.fetchedAt).catch((err) => console.warn("[map-events] 写历史失败:", err));
        return feed;
    } finally {
        clearTimeout(timer);
    }
}

/** 当前排期：60 秒内复用；过期则重新拉取，失败时返回上次成功结果并标 stale。 */
export async function getEventFeed(): Promise<EventFeed> {
    if (Date.now() - S.tried < TTL) return S.inflight ?? S.feed;
    S.tried = Date.now();
    S.inflight ??= pull()
        .catch((err) => {
            console.warn("[map-events] 拉取失败:", err instanceof Error ? err.message : err);
            S.feed = { ...S.feed, stale: true };
            return S.feed;
        })
        .finally(() => {
            S.inflight = null;
        });
    return S.inflight;
}

let timerStarted = false;

/** 定时拉取（instrumentation 启动），让没人访问时历史也不断档。官方每小时一档、提前约 24 小时，5 分钟一次足够。 */
export function startPolling(intervalMs = 5 * 60_000) {
    if (timerStarted || (g as { __arcrMapEventsTimer?: boolean }).__arcrMapEventsTimer) return;
    timerStarted = true;
    (g as { __arcrMapEventsTimer?: boolean }).__arcrMapEventsTimer = true;
    const tick = () => void getEventFeed();
    tick();
    setInterval(tick, intervalMs).unref?.();
}

/** 服务端渲染时刻：页面首屏的倒计时从这里起算，客户端挂载后再按本机时钟走（避免水合不一致）。 */
export async function renderTime(): Promise<number> {
    return Date.now();
}
