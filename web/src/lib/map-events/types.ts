/**
 * 地图事件（地图条件）排期：前后端共用的类型与纯函数。
 *
 * 排期来自国服官方工具页（arc.qq.com/act/a20261201tools）的公开接口 getMapEventList，
 * 由服务端拉取（./server.ts）；事件说明、亮点、难度、图标优先用游戏文件里的地图条件元数据
 * （conditions.<locale>.json，build_conditions_data.py 生成），游戏里没有的才用官方文字。
 */
import type { ImageRef } from "@/lib/data/arcs-maps";
import type { LocalizedText } from "@/lib/data/types";

/** 游戏地图条件（UIMapConditionMetaDataItem）。 */
export interface ConditionInfo {
    id: string;
    asset: string;
    roundConfig: string | null;
    /** 地图页事件筛选的回合配置代号；null = 地图点位里没有该回合配置 */
    mapEvent: string | null;
    /** 关卡里有该回合配置专属点位的地图 slug */
    maps: string[];
    name: LocalizedText | null;
    desc: LocalizedText | null;
    bullets: LocalizedText[];
    difficulty: number | null;
    icon: string | null;
    image: ImageRef | null;
    /** 官方 eventNameEn 规整后（小写、去空格标点）能对上的键 */
    match: string[];
}

export interface ConditionsData {
    version: string;
    conditions: ConditionInfo[];
}

/** 一场排期（与语言无关，文字在页面上按 cond 取游戏文本）。 */
export interface ScheduledEvent {
    /** 官方 eventId（字符串，可能为负） */
    eid: string;
    /** 对上的游戏地图条件 id；null = 游戏文件里找不到 */
    cond: string | null;
    /** 官方中文名 / 英文名（游戏里没有时的兜底） */
    name: string;
    nameEn: string;
    /** 官方难度 1–5 */
    difficulty: number;
    desc: string;
    highlights: string[];
    /** 官方 mapId 与站点地图 slug（对不上为 null） */
    mapId: string;
    map: string | null;
    /** 毫秒时间戳 */
    start: number;
    end: number;
}

export interface EventFeed {
    /** 官方接口的服务器时间（毫秒）；从未成功拉取时为 0 */
    serverTime: number;
    /** 本站最后一次成功拉取的时间（毫秒） */
    fetchedAt: number;
    /** 最后一次拉取失败（数据可能过时） */
    stale: boolean;
    /** 斯佩兰扎特别行动结票阶段：官方不给事件列表 */
    voteCounting: boolean;
    /** 进行中与即将开始的全部场次，按开始时间、地图排序 */
    events: ScheduledEvent[];
}

/** 官方 mapId → 站点地图 slug。UnknownDestination 是裂潮镇上线前的占位地图（接口 maps 表里名字就是裂潮镇）。 */
export const MAP_SLUG: Record<string, string> = {
    TheDam: "dam",
    Spaceport: "spaceport",
    BuriedCity: "buried-city",
    TheBlueGate: "blue-gate",
    MountainCompound: "stella-montis",
    RivenTides: "riven-tides",
    UnknownDestination: "riven-tides",
    FrozenTrail: "frozen-trail",
};

/** 站点地图顺序（同一时段内的排序）。 */
export const MAP_ORDER = ["dam", "spaceport", "buried-city", "blue-gate", "stella-montis", "riven-tides", "frozen-trail"];

export function normKey(s: string): string {
    return s.toLowerCase().replace(/[^a-z0-9]/g, "");
}

/** 北京时间（UTC+8，国服固定，不随访客时区）。 */
const BJ_OFFSET = 8 * 3600_000;

export function bjParts(ms: number) {
    const d = new Date(ms + BJ_OFFSET);
    return { y: d.getUTCFullYear(), mo: d.getUTCMonth() + 1, d: d.getUTCDate(), h: d.getUTCHours(), mi: d.getUTCMinutes(), wd: d.getUTCDay() };
}

const p2 = (n: number) => String(n).padStart(2, "0");

export function fmtClock(ms: number): string {
    const t = bjParts(ms);
    return `${p2(t.h)}:${p2(t.mi)}`;
}

export function fmtDate(ms: number): string {
    const t = bjParts(ms);
    return `${p2(t.mo)}/${p2(t.d)}`;
}

/** 北京时间当天 0 点的时间戳。 */
export function bjDayStart(ms: number): number {
    return Math.floor((ms + BJ_OFFSET) / 86400_000) * 86400_000 - BJ_OFFSET;
}

/** 剩余时间 H:MM:SS（同游戏计时器，JetBrains Mono）。 */
export function fmtRemain(ms: number): string {
    const s = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(s / 3600);
    return `${h}:${p2(Math.floor((s % 3600) / 60))}:${p2(s % 60)}`;
}

export function isLive(e: ScheduledEvent, now: number): boolean {
    return e.start <= now && now < e.end;
}
