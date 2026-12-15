/**
 * ARC 图鉴与地图页的数据（服务端读取）。
 * 由 ArcSite/research/site_export/build_arcs_data.py、build_maps_data.py 生成：
 *   arcs.<locale>.json、maps.<locale>.json、maps.points.<slug>.json
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { cache } from "react";

import type { UiLocale } from "@/lib/i18n/locales";

import { getDataVersion } from "./load";
import type { LocalizedText } from "./types";

export interface ImageRef { url: string; w: number; h: number }

export interface ArcPart {
    /** 站点标注的部位名（游戏里没有部位名文本） */
    label: string;
    tags: string[];
    hp: number;
    indestructible: boolean;
}

export interface ArcVariant {
    asset: string;
    cls: string;
    id: string;
    tag: string | null;
    /** 站点标注的版本（由资产名后缀得出） */
    label: string | null;
    name: LocalizedText | null;
    balancing: string | null;
    parts: ArcPart[];
    release: string[];
}

export interface Arc {
    slug: string;
    key: string;
    name: LocalizedText | null;
    icon: ImageRef | null;
    iconName: string | null;
    image: ImageRef | null;
    tile: ImageRef | null;
    landscape: ImageRef | null;
    fly: boolean;
    melee: boolean;
    radiusM: number | null;
    heightM: number | null;
    cnOnly: boolean;
    variants: ArcVariant[];
    /** 地图 slug → 关卡里固定的刷怪器数 */
    maps: Record<string, number>;
}

export interface ArcsData {
    version: string;
    strings: { worldBook: string; entryCount: string };
    arcs: Arc[];
}

export interface MapRect { x: number; y: number; size: number; underground: boolean }

export interface MapInfo {
    id: string;
    slug: string;
    name: LocalizedText | null;
    rect: MapRect;
    count: number;
    tiles: string | null;
    tilesUnder: string | null;
    zmin: number;
    zmax: number;
}

export interface MapItem {
    id: string;
    g: string;
    name: LocalizedText | null;
    /** 名称是站点自拟（不是游戏文本） */
    site: boolean;
    icon: string | null;
    on: boolean;
    cond: string | null;
    arc: string | null;
    count: number;
}

export interface MapCondition {
    name: LocalizedText | null;
    desc: LocalizedText | null;
    image: ImageRef | null;
}

export interface MapsData {
    version: string;
    maps: MapInfo[];
    groups: { id: string; name: LocalizedText }[];
    items: MapItem[];
    labels: Record<string, LocalizedText | null>;
    conds: Record<string, MapCondition>;
    /** 回合配置代号（游戏标签 RoundConfiguration.X）→ 游戏里的地图条件名；没有对应名称的为 null，Standard 由页面文案显示。 */
    /** icon：地图条件元数据的 Icon（图例 MapConditionIcon）；image：PreviewImage（选图界面配图） */
    events: Record<string, { name: LocalizedText | null; icon: string | null; image: ImageRef | null }>;
    strings: Record<"surface" | "underground" | "mapCondition" | "world" | "notAvailable", LocalizedText | null>;
}

export interface MapPoint {
    u: number;
    v: number;
    z: number;
    /** 1 = 在游戏的地下层体积（APioneerMapLayerVolume）里；缺省为地表。只有分层地图有。 */
    ly?: number;
    i: string;
    ii?: string[];
    /** [图鉴 slug, 最少, 最多] */
    sp?: [string, number, number][];
    egt?: string;
    cn?: 1;
    /** 任务代号（游戏类名） */
    q?: string;
    /** [标签下标, 米] */
    near?: [number, number];
    /** 只在这些回合配置下出现（MapPoints.events 的下标）；没有 = 所有回合都在 */
    ev?: number[];
}

export interface MapPoints {
    version: string;
    map: string;
    /** zl：游戏 POI 名称显示层级 0 远 / 1 近 / 2 很近；layer：0 地表 / 1 地下。 */
    labels: { k: string; u: number; v: number; zl: 0 | 1 | 2; layer: 0 | 1 }[];
    /** 本图点位涉及的回合配置代号 */
    events: string[];
    points: MapPoint[];
}

const DATA_ROOT = path.join(process.cwd(), "data");

async function readVersioned<T>(name: string): Promise<T> {
    return JSON.parse(await readFile(path.join(DATA_ROOT, await getDataVersion(), name), "utf8")) as T;
}

export const loadArcs = cache((locale: UiLocale) => readVersioned<ArcsData>(`arcs.${locale}.json`));

export const loadMaps = cache((locale: UiLocale) => readVersioned<MapsData>(`maps.${locale}.json`));

export const loadMapPoints = cache((slug: string) => {
    if (!/^[a-z0-9-]+$/.test(slug)) return Promise.resolve(null);
    return readVersioned<MapPoints>(`maps.points.${slug}.json`).catch(() => null);
});
