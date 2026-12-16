"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type * as Leaflet from "leaflet";
import { useRouter, useSearchParams } from "next/navigation";
import LocalizedLink from "@/components/LocalizedLink";
import MainLayout from "@/components/MainLayout";
import { Button, Chip, Icon, IconButton, SegmentedButton, Tabs, TextField } from "@/components/md3";
import { mdAdd, mdCheck, mdClose, mdKeyboardArrowDown, mdLayers, mdRemove, mdSearch } from "@/components/md3/icons";
import { useBreadcrumb } from "@/contexts/BreadcrumbContext";
import { useI18n } from "@/contexts/I18nContext";
import type { MapInfo, MapItem, MapPoint, MapPoints, MapsData } from "@/lib/data/arcs-maps";
import type { LocalizedText } from "@/lib/data/types";
import { localizePathForBrowser } from "@/lib/localized-path";
import "leaflet/dist/leaflet.css";
import { installWheelInput } from "./wheelInput";
import InputDebug from "./InputDebug";
import { EventTimer, eventName, useConditionMap, useEventFeed, useNow } from "@/lib/map-events/client";
import { fmtClock, fmtDate, isLive, type ConditionInfo, type EventFeed } from "@/lib/map-events/types";
import "@/styles/arcs-maps.css";
import "@/styles/map-events.css";

import { LocalizedName, MaskIcon, fmtInt } from "../../arcs/shared";

type ArcInfo = { name: LocalizedText | null; icon: string | null; image: string | null };

interface MapViewProps {
    data: MapsData;
    map: MapInfo;
    points: MapPoints;
    arcs: Record<string, ArcInfo>;
    conditions: ConditionInfo[];
    feed: EventFeed;
    renderedAt: number;
}

/** 底图 4096 像素 = z4；CRS.Simple 下 z0 一个单位一像素，整图 256×256。 */
const SIZE = 256;
const toLatLng = (p: { u: number; v: number }): [number, number] => [-p.v * SIZE, p.u * SIZE];
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

/* ── 游戏的缩放可见度（Pioneer/UI/Ingame/Map/MapWidgetUtils.as）──────────────
   地图缩放倍率 ZoomScale = 1 + ZoomLevel（0–2 共三档，MaxZoomLevel = 2）。
   GetSmoothZoomVisibility(L, s) = clamp(Sigmoid(10 × (s − (1 + L) + 0.5)))。
   POI 名称（UPOIMapMarkerWidget::UpdateVisibility）：
     远 Far(0)         不透明度 = 1 − Vis(1, s)   只在整图视角显示
     近 Close(1)       不透明度 = Vis(1, s)       放大一档后显示
     很近 VeryClose(2) 不透明度 = Vis(2, s)       放大两档后显示
   再乘 1 − |当前图层 − 名称所在图层|。其他标记的 UpdateVisibility 恒为 1。
   网页里把 Leaflet 的缩放换算成倍率：s = 2^(z − 整图适配缩放)。 */
const sigmoid = (x: number) => 1 / (1 + Math.exp(-x));
const zoomVis = (level: number, s: number) => Math.min(1, Math.max(0, sigmoid(10 * (s - (1 + level) + 0.5))));
function labelOpacity(zl: number, s: number): number {
    return zl === 0 ? 1 - zoomVis(1, s) : zoomVis(zl, s);
}

/** 游戏地图本身的标记样式（WBP_*MapMarker）。 */
function markerKind(item: MapItem | undefined): "ex" | "entrance" | "arc" | "icon" | "dot" {
    if (!item?.icon) return "dot";
    if (item.id.startsWith("ex_")) return "ex";
    if (item.id === "hatch") return "entrance";
    if (item.g === "arc" || item.arc) return "arc";
    return "icon";
}

function markerHtml(item: MapItem | undefined, cn: boolean, count: number): string {
    const kind = markerKind(item);
    const icon = item?.icon ? `<span class="ar-mask" style="--ar-mask:url('${esc(item.icon)}')"></span>` : "";
    const badge = count > 1 ? `<span class="ar-map-marker__count">×${fmtInt(count)}</span>` : "";
    return `<div class="ar-map-marker ar-map-marker--${kind}${cn ? " is-cn" : ""}">${icon}${badge}</div>`;
}

function pointArcs(p: MapPoint, items: Record<string, MapItem>): string[] {
    const out = new Set<string>();
    p.sp?.forEach((s) => out.add(s[0]));
    if (!p.sp) [p.i, ...(p.ii ?? [])].forEach((i) => { const a = items[i]?.arc; if (a) out.add(a); });
    return [...out];
}

/** 同类点位在屏幕上不到这么近就合并成一个（像素）。 */
const CLUSTER_PX = 28;
/** 游戏 UMapWidget::LayerBlendSpeed：切换地表 / 地下时层值每秒逼近目标的速率。 */
const LAYER_BLEND_SPEED = 12;
/** 地名避让换位时的淡出 / 淡入时长。 */
const LABEL_FADE_MS = 150;
/** 不在当前层的图标最低透明度（游戏不按层区分图标，这是网站自加的）。 */
const OFF_LAYER_OPACITY = 0.3;

type LeafletState = {
    L: typeof Leaflet;
    map: Leaflet.Map;
    bounds: Leaflet.LatLngBounds;
    markers: Leaflet.LayerGroup;
    labels: Leaflet.LayerGroup;
    under?: Leaflet.TileLayer;
    surface?: Leaflet.TileLayer;
};

export default function MapView({ data, map, points, arcs, conditions, feed: initialFeed, renderedAt }: MapViewProps) {
    const { t } = useI18n();
    // 官方排期：本图正在进行和接下来的事件（北京时间）
    const feed = useEventFeed(initialFeed);
    const nowMs = useNow(renderedAt);
    const condMap = useConditionMap(conditions);
    const mySched = useMemo(() => feed.events.filter((e) => e.map === map.slug && e.end > nowMs), [feed.events, map.slug, nowMs]);
    const router = useRouter();
    const { setDetailName } = useBreadcrumb();
    const searchParams = useSearchParams();
    const items = useMemo(() => Object.fromEntries(data.items.map((i) => [i.id, i])), [data.items]);
    // 地图事件（回合配置）：默认「常规」；只在某些回合配置出现的点位，只在选中对应事件时显示
    const evCodes = useMemo(() => points.events ?? [], [points.events]);
    const [event, setEvent] = useState<string>(() => {
        const e = searchParams.get("event");
        return e && evCodes.includes(e) ? e : "Standard";
    });
    const evIdx = evCodes.indexOf(event);
    const inEvent = useCallback((p: MapPoint) => !p.ev || p.ev.includes(evIdx), [evIdx]);
    const evName = useCallback((c: string) => c === "Standard" ? t("mapsPage.eventStandard") : data.events?.[c]?.name?.text ?? c, [data.events, t]);
    const evOptions = useMemo(() => {
        const named = evCodes.filter((c) => c !== "Standard" && data.events?.[c]?.name).sort((a, b) => evName(a).localeCompare(evName(b)));
        const coded = evCodes.filter((c) => c !== "Standard" && !data.events?.[c]?.name).sort();
        return { named: ["Standard", ...named], coded };
    }, [evCodes, data.events, evName]);
    const [evOpen, setEvOpen] = useState(false);
    const present = useMemo(() => {
        const c: Record<string, number> = {};
        for (const p of points.points) if (inEvent(p)) c[p.i] = (c[p.i] ?? 0) + 1;
        return c;
    }, [points.points, inEvent]);
    /** Layers on by default under an event: the game's default markers that have a point in it. */
    const defaultsFor = useCallback((code: string) => {
        const idx = evCodes.indexOf(code);
        const has = new Set<string>();
        for (const p of points.points) if (!p.ev || p.ev.includes(idx)) has.add(p.i);
        return new Set(data.items.filter((i) => i.on && has.has(i.id)).map((i) => i.id));
    }, [evCodes, points.points, data.items]);
    const defaults = useMemo(() => defaultsFor(event), [defaultsFor, event]);

    const [enabled, setEnabled] = useState<Set<string>>(defaults);
    /** Layers the visitor switched on or off by hand: they keep their state when the event changes. */
    const touched = useRef<Set<string>>(new Set());
    const pickEvent = (c: string) => {
        setEvent(c);
        setSelected(null);
        setEvOpen(false);
        // The new event's default layers, except the ones switched by hand, which stay as they are.
        const next = defaultsFor(c);
        setEnabled((prev) => {
            const n = new Set(next);
            for (const id of touched.current) {
                if (prev.has(id)) n.add(id);
                else n.delete(id);
            }
            return n;
        });
    };
    const [focusArc, setFocusArc] = useState<string | null>(() => {
        const a = searchParams.get("arc");
        return a && arcs[a] ? a : null;
    });
    const [layer, setLayer] = useState<"surface" | "under">("surface");
    const [selected, setSelected] = useState<MapPoint | null>(null);
    const [query, setQuery] = useState("");
    const [legendOpen, setLegendOpen] = useState(true);
    const [zoom, setZoom] = useState(0);

    // 窄屏（< 768）图例会盖住整张地图，默认收起
    useEffect(() => {
        if (window.matchMedia("(max-width: 767px)").matches) setLegendOpen(false);
    }, []);

    const mapName = map.name?.text ?? map.slug;
    useEffect(() => {
        setDetailName(mapName);
        return () => setDetailName(null);
    }, [mapName, setDetailName]);

    const host = useRef<HTMLDivElement>(null);
    const lf = useRef<LeafletState | null>(null);
    /** 地名避让：当前地名（含屏幕尺寸）、当前图标位置与半径，declutter 在缩放/平移结束和重建后重排。 */
    const labelRef = useRef<{ l: MapPoints["labels"][number]; mk: import("leaflet").Marker; el: HTMLElement | null; hidden: boolean; dx: number; dy: number; timer: number }[]>([]);
    const iconRef = useRef<{ ll: [number, number]; r: number }[]>([]);
    const markerCache = useRef<{ map: Map<string, { mk: Leaflet.Marker; ly: number }>; deps: { items: unknown; t: unknown; group: unknown } }>({ map: new Map(), deps: { items: null, t: null, group: null } });
    const declutterRef = useRef<() => void>(() => {});
    /** 平滑后的层值（游戏 SmoothMapLayer，0 地表 … 1 地下）与地名透明度刷新函数。 */
    const layerS = useRef(0);
    const labelApplyRef = useRef<() => void>(() => {});
    /** 按平滑层值刷新图标透明度：不在当前层的图标变淡。 */
    const iconLayerApply = useCallback(() => {
        for (const { mk, ly } of markerCache.current.map.values()) mk.setOpacity(1 - (1 - OFF_LAYER_OPACITY) * Math.abs(layerS.current - ly));
    }, []);
    const [ready, setReady] = useState(false);
    // ?debug=1：显示输入调试面板（采集滚轮 / 手势事件，用于触控板调优）
    const [debug, setDebug] = useState(false);
    useEffect(() => { setDebug(new URLSearchParams(window.location.search).get("debug") === "1"); }, []);
    const getMap = useCallback(() => lf.current?.map ?? null, []);

    // Leaflet 只在浏览器里加载
    useEffect(() => {
        let disposed = false;
        let created: Leaflet.Map | null = null;
        let uninstallWheel: (() => void) | null = null;
        void import("leaflet").then((mod) => {
            const L = (mod.default ?? mod) as typeof Leaflet;
            if (disposed || !host.current) return;
            const bounds = L.latLngBounds([-SIZE, 0], [0, SIZE]);
            const m = L.map(host.current, {
                // 无级缩放：不吸附到整数档，滚轮按滚动量连续缩放；地名和合并阈值都按连续倍率算
                crs: L.CRS.Simple, minZoom: 0, maxZoom: 6, zoomSnap: 0, zoomDelta: 0.5, scrollWheelZoom: false,
                // 不许拖出地图：边界就是地图本身，拖到边缘硬停（viscosity 1）
                maxBounds: bounds, maxBoundsViscosity: 1, attributionControl: false, zoomControl: false,
            });
            created = m;
            const opts = { tileSize: 256, minZoom: 0, maxZoom: 6, maxNativeZoom: 4, noWrap: true, bounds };
            const surface = map.tiles ? L.tileLayer(map.tiles, opts).addTo(m) : undefined;
            const under = map.tilesUnder ? L.tileLayer(map.tilesUnder, { ...opts, opacity: 0 }) : undefined;
            // 最小缩放 = 地图正好铺满视口长边（cover）：缩到最小也不露出地图外的空白；窗口变化时重算
            const coverZoom = () => {
                const sz = m.getSize();
                return Math.log2(Math.max(sz.x, sz.y, 1) / SIZE);
            };
            const applyMin = () => {
                const z = coverZoom();
                m.setMinZoom(z);
                if (m.getZoom() < z) m.setZoom(z, { animate: false });
            };
            m.setView(bounds.getCenter(), coverZoom(), { animate: false });
            applyMin();
            m.on("resize", applyMin);
            // ?scale=2 打开时直接放大到游戏的第二档（倍率 = 相对最小缩放），便于分享链接
            const s0 = Number(new URLSearchParams(window.location.search).get("scale"));
            if (s0 > 1 && s0 <= 16) m.setZoom(m.getZoom() + Math.log2(s0), { animate: false });
            const labels = L.layerGroup().addTo(m);
            const markers = L.layerGroup().addTo(m);
            lf.current = { L, map: m, bounds, markers, labels, surface, under };
            layerS.current = 0;
            setLayer("surface");
            m.on("click", () => setSelected(null));
            uninstallWheel = installWheelInput(m, L);
            // 捏合时每帧都会 zoomend，点位合并等停下 120 ms 再重算
            let zt = 0;
            m.on("zoomend", () => {
                window.clearTimeout(zt);
                zt = window.setTimeout(() => setZoom(m.getZoom()), 120);
            });
            setZoom(m.getZoom());
            setReady(true);
        });
        return () => {
            disposed = true;
            uninstallWheel?.();
            created?.remove();
            lf.current = null;
        };
    }, [map.tiles, map.tilesUnder]);

    // 地表 / 地下：同游戏 UMapWidget——层值每帧按 LayerBlendSpeed 12 平滑逼近目标层，地图材质的 Layer 参数
    // 与地名的层淡出都跟着这个平滑值走。两套瓦片已按材质公式烘好（各含另一层 6% 的叠影），这里交叉淡入淡出。
    useEffect(() => {
        const c = lf.current;
        if (!c || !ready) return;
        const target = layer === "under" && c.under ? 1 : 0;
        if (target === layerS.current) return;
        if (c.under && !c.map.hasLayer(c.under)) c.under.setOpacity(layerS.current).addTo(c.map);
        // 地下层盖在地表上淡入淡出；完全切到地下后藏起地表，免得两层的透明外圈叠在一起比游戏更不透明
        c.surface?.setOpacity(1);
        let raf = 0, last = 0;
        const step = (now: number) => {
            const dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60;
            last = now;
            let v = layerS.current + (target - layerS.current) * Math.min(1, dt * LAYER_BLEND_SPEED);
            if (Math.abs(target - v) < 0.002) v = target;
            layerS.current = v;
            c.under?.setOpacity(v);
            labelApplyRef.current();
            iconLayerApply();
            if (v !== target) { raf = requestAnimationFrame(step); return; }
            raf = 0;
            if (v === 0) c.under?.remove();
            else c.surface?.setOpacity(0);
            declutterRef.current();
        };
        raf = requestAnimationFrame(step);
        return () => { if (raf) cancelAnimationFrame(raf); };
    }, [layer, ready, iconLayerApply]);

    /** 当前缩放相对最小缩放（地图铺满视口）的倍率，对应游戏的 ZoomScale（1 = 缩到最小）。 */
    const scale = useCallback(() => {
        const c = lf.current;
        if (!c) return 1;
        return 2 ** (c.map.getZoom() - c.map.getMinZoom());
    }, []);

    // 地点名称：按游戏的远 / 近 / 很近三级显示。标记只建一次，缩放过程中（zoom 事件，每一帧）只改透明度，
    // 与游戏 UpdateVisibility 每帧按 CurrentMapScale 平滑过渡一致
    useEffect(() => {
        const c = lf.current;
        if (!c || !ready) return;
        const { L, map: m, labels } = c;
        labels.clearLayers();
        const built = points.labels.map((l) => {
            const text = data.labels[l.k]?.text ?? l.k;
            const mk = L.marker(toLatLng(l), {
                interactive: false, keyboard: false, opacity: 0,
                icon: L.divIcon({ className: "", iconSize: [0, 0], html: `<div class="ar-map-label">${esc(text)}</div>` }),
            }).addTo(labels);
            const el = (mk.getElement()?.firstElementChild as HTMLElement | null) ?? null;
            if (el) el.style.transition = `opacity ${LABEL_FADE_MS}ms`;
            return { l, mk, el, hidden: true, dx: 0, dy: 0, timer: 0 };
        });
        labelRef.current = built;
        const baseOp = (l: MapPoints["labels"][number], s: number) => labelOpacity(l.zl, s) * (1 - Math.abs(layerS.current - l.layer));
        const apply = () => {
            const s = scale();
            for (const b of built) {
                const op = b.hidden ? 0 : baseOp(b.l, s);
                b.mk.setOpacity(op < 0.05 ? 0 : op);
            }
        };
        /* 碰撞避让（做法同 Mapbox/MapGenie 的文字碰撞）：按游戏层级排优先级——远景大区名先放，近 / 很近的
           小地名后放；可见图标算障碍。每个地名先放在原位，不行就依次试图标上、下、右、左，
           都和已放下的地名或图标重叠就隐藏。只在缩放 / 平移结束时重排，缩放过程中沿用上一次结果。 */
        const PAD = 2;
        const declutter = () => {
            const s = scale();
            const boxes: [number, number, number, number][] = [];
            const hit = (b: [number, number, number, number]) => boxes.some((o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]);
            for (const ic of iconRef.current) {
                const pt = m.latLngToContainerPoint(ic.ll);
                boxes.push([pt.x - ic.r, pt.y - ic.r, pt.x + ic.r, pt.y + ic.r]);
            }
            const size = m.getSize();
            const order = built.map((b, i) => ({ b, i })).filter(({ b }) => baseOp(b.l, s) >= 0.05)
                .sort((a, z) => a.b.l.zl - z.b.l.zl || a.i - z.i);
            const plan = new Map<(typeof built)[number], [number, number]>();
            for (const { b } of order) {
                const el = b.el;
                if (!el) continue;
                const pt = m.latLngToContainerPoint(toLatLng(b.l));
                if (pt.x < -400 || pt.y < -200 || pt.x > size.x + 400 || pt.y > size.y + 200) continue; // 远离视口的不显示，平移结束会重排
                const w = el.offsetWidth / 2 + PAD, h = el.offsetHeight / 2 + PAD;
                const gapY = h + 14, gapX = w + 14;
                const tries: [number, number][] = [[0, 0], [0, -gapY], [0, gapY], [gapX, 0], [-gapX, 0]];
                for (const [dx, dy] of tries) {
                    const box: [number, number, number, number] = [pt.x + dx - w, pt.y + dy - h, pt.x + dx + w, pt.y + dy + h];
                    if (hit(box)) continue;
                    boxes.push(box);
                    plan.set(b, [dx, dy]);
                    break;
                }
            }
            // 换位 / 出现 / 消失都淡入淡出，不瞬间跳：要动的先淡出，LABEL_FADE_MS 后再换位、淡入
            const place = (b: (typeof built)[number], to: [number, number] | undefined) => {
                b.hidden = !to;
                if (to && b.el) {
                    [b.dx, b.dy] = to;
                    b.el.style.transform = `translate(calc(-50% + ${to[0]}px), calc(-50% + ${to[1]}px))`;
                }
            };
            for (const b of built) {
                const to = plan.get(b);
                const same = to ? !b.hidden && b.dx === to[0] && b.dy === to[1] : b.hidden;
                window.clearTimeout(b.timer);
                b.timer = 0;
                if (!b.el) { place(b, to); continue; }
                if (same) { b.el.style.opacity = "1"; continue; }
                if (b.hidden) {
                    // 原来不显示：放到新位置，从 0 淡入
                    b.el.style.transition = "none";
                    b.el.style.opacity = "0";
                    place(b, to);
                    void b.el.offsetWidth;
                    b.el.style.transition = `opacity ${LABEL_FADE_MS}ms`;
                    b.el.style.opacity = "1";
                    continue;
                }
                b.el.style.opacity = "0";
                b.timer = window.setTimeout(() => {
                    b.timer = 0;
                    place(b, to);
                    apply();
                    if (b.el) b.el.style.opacity = "1";
                }, LABEL_FADE_MS);
            }
            apply();
        };
        declutterRef.current = declutter;
        labelApplyRef.current = apply;
        declutter();
        m.on("zoom", apply);
        m.on("zoomend moveend", declutter);
        return () => {
            m.off("zoom", apply); m.off("zoomend moveend", declutter);
            for (const b of built) window.clearTimeout(b.timer);
            declutterRef.current = () => {}; labelApplyRef.current = () => {};
        };
    }, [ready, points.labels, data.labels, scale]);

    // 标记：缩小时同类点位合并
    const visible = useMemo(() => points.points.filter((p) => inEvent(p) &&
        (focusArc ? pointArcs(p, items).includes(focusArc) : enabled.has(p.i))), [points.points, enabled, focusArc, items, inEvent]);
    useEffect(() => {
        const c = lf.current;
        if (!c || !ready) return;
        const { L, map: m, markers } = c;
        // 缩放停下后只增删变了的标记：合并结果没变的沿用原来的 DOM，避免整批重建时闪一下
        const cache = markerCache.current;
        if (cache.deps.items !== items || cache.deps.t !== t || cache.deps.group !== markers) {
            markers.clearLayers();
            cache.map.clear();
            cache.deps = { items, t, group: markers };
        }
        const keep = new Set<string>();
        const icons: { ll: [number, number]; r: number }[] = [];
        const z = m.getZoom();
        type Cl = { p: MapPoint; x: number; y: number; members: MapPoint[] };
        const byItem = new Map<string, Cl[]>();
        for (const p of visible) {
            const pt = m.project(toLatLng(p), z);
            const key = p.i + (p.cn ? "#cn" : "") + (p.ly ? "#ug" : ""); // 不同层的点不合并
            const list = byItem.get(key) ?? [];
            const hit = list.find((k) => Math.abs(k.x - pt.x) < CLUSTER_PX && Math.abs(k.y - pt.y) < CLUSTER_PX);
            if (hit) hit.members.push(p);
            else list.push({ p, x: pt.x, y: pt.y, members: [p] });
            byItem.set(key, list);
        }
        for (const list of byItem.values()) {
            for (const k of list) {
                const n = k.members.length;
                const item = items[k.p.i];
                const name = item?.name?.text ?? k.p.i;
                const pos: [number, number] = n > 1
                    ? [k.members.reduce((a, q) => a + toLatLng(q)[0], 0) / n, k.members.reduce((a, q) => a + toLatLng(q)[1], 0) / n]
                    : toLatLng(k.p);
                const kind = markerKind(item);
                const size: [number, number] = kind === "dot" ? [12, 12] : [24, 24];
                const sig = `${k.p.i}${k.p.cn ? "#cn" : ""}${k.p.ly ? "#ug" : ""}|${k.members.map((q) => `${q.u},${q.v},${q.z}`).join(";")}`;
                keep.add(sig);
                icons.push({ ll: pos, r: size[0] / 2 + 2 });
                if (cache.map.has(sig)) continue;
                const mk = L.marker(pos, {
                    icon: L.divIcon({ className: "", iconSize: size, iconAnchor: [size[0] / 2, size[1] / 2], html: markerHtml(item, Boolean(k.p.cn), n) }),
                    title: n > 1 ? t("mapsPage.cluster", { count: n, name }) : name,
                    riseOnHover: true,
                });
                mk.on("click", (e) => {
                    L.DomEvent.stopPropagation(e);
                    if (n > 1) m.setView(pos, Math.min(m.getMaxZoom(), m.getZoom() + 1.5));
                    else setSelected(k.p);
                });
                mk.addTo(markers);
                cache.map.set(sig, { mk, ly: k.p.ly ?? 0 });
            }
        }
        for (const [sig, mk] of cache.map) {
            if (!keep.has(sig)) { markers.removeLayer(mk.mk); cache.map.delete(sig); }
        }
        iconRef.current = icons;
        iconLayerApply();
        declutterRef.current();
    }, [visible, ready, items, zoom, t, iconLayerApply]);

    const toggle = (id: string) => {
        setFocusArc(null);
        touched.current.add(id);
        setEnabled((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
    };
    const q = query.trim().toLowerCase();
    const shownItems = data.items.filter((i) => present[i.id] && (!q || (i.name?.text ?? i.id).toLowerCase().includes(q)));
    const sel = selected ? items[selected.i] : null;
    const selArcs = selected ? pointArcs(selected, items) : [];
    const nearLabel = selected?.near ? points.labels[selected.near[0]] : undefined;

    return (
        <MainLayout>
            <div className="space-y-3 px-3 pb-3 sm:px-4">
                <Tabs
                    scrollable
                    className="pt-2"
                    aria-label={t("mapsPage.maps")}
                    value={map.slug}
                    onValueChange={(slug) => router.push(localizePathForBrowser(`/maps/${slug}`))}
                    items={data.maps.map((m) => ({ value: m.slug, label: <LocalizedName value={m.name} fallback={m.slug} /> }))}
                />
                <div className="ar-map-shell">
                    <div ref={host} className="h-full" />
                    {debug && ready && <InputDebug host={host} getMap={getMap} />}

                    {/* 缩放按钮与署名 */}
                    <div className="ar-map-corner">
                        <div className="flex flex-col gap-2">
                            <IconButton icon={mdAdd} label={t("mapsPage.zoomIn")} variant="filled" size="s" tooltip={false} onClick={() => lf.current?.map.zoomIn()} />
                            <IconButton icon={mdRemove} label={t("mapsPage.zoomOut")} variant="filled" size="s" tooltip={false} onClick={() => lf.current?.map.zoomOut()} />
                        </div>
                        <p className="ar-map-credit">{t("mapsPage.credit")}</p>
                    </div>

                    <div className="ar-map-overlay">
                        {/* 左：标记提示框（WBP_MapMarkerTooltip） */}
                        {selected && sel ? (
                            <div className="ar-map-tip" role="dialog" aria-label={sel.name?.text ?? sel.id}>
                                {selArcs.length === 1 && arcs[selArcs[0]]?.image && (
                                    <div className="ar-map-tip__img">
                                        <img src={arcs[selArcs[0]]!.image!} alt="" />
                                    </div>
                                )}
                                <div className="ar-map-tip__body">
                                    <div className="flex items-start gap-2">
                                        <h2 className="min-w-0 flex-1 type-ar-h5"><LocalizedName value={sel.name} fallback={sel.id} /></h2>
                                        <IconButton icon={mdClose} label={t("mapsPage.close")} size="xs" tooltip={false} onClick={() => setSelected(null)} className="-mr-2 -mt-1" />
                                    </div>
                                    {sel.site && <p className="type-ar-caption text-ar-fg-muted">{t("mapsPage.siteName")}</p>}
                                    <dl className="ar-map-tip__rows">
                                        {nearLabel && selected.near && (
                                            <>
                                                <dt>{t("mapsPage.nearLabel")}</dt>
                                                <dd>{t("mapsPage.near", { name: data.labels[nearLabel.k]?.text ?? "", m: fmtInt(selected.near[1]) })}</dd>
                                            </>
                                        )}
                                        <dt>{t("mapsPage.heightLabel")}</dt>
                                        <dd className="type-ar-mono">{t("mapsPage.height", { z: fmtInt(selected.z) })}</dd>
                                        {selected.ev && (
                                            <>
                                                <dt>{t("mapsPage.eventOnly")}</dt>
                                                <dd>{selected.ev.map((k) => evName(evCodes[k])).join("、")}</dd>
                                            </>
                                        )}
                                        {selected.sp && selected.sp.length > 0 && (
                                            <>
                                                <dt>{t("mapsPage.spawns")}</dt>
                                                <dd className="space-y-1">
                                                    {selected.sp.map(([slug, a, b]) => (
                                                        <LocalizedLink key={slug} href={`/arcs/${slug}`} className="flex items-center gap-2 hover:underline">
                                                            <MaskIcon url={arcs[slug]?.icon} size={16} />
                                                            <LocalizedName value={arcs[slug]?.name} fallback={slug} />
                                                            <span className="type-ar-mono text-ar-fg-muted">{a === b ? `×${a}` : `×${a}–${b}`}</span>
                                                        </LocalizedLink>
                                                    ))}
                                                </dd>
                                            </>
                                        )}
                                        {!selected.sp && selArcs.length > 0 && (
                                            <>
                                                <dt>ARC</dt>
                                                <dd className="flex flex-wrap gap-x-3">
                                                    {selArcs.map((slug) => (
                                                        <LocalizedLink key={slug} href={`/arcs/${slug}`} className="hover:underline">
                                                            <LocalizedName value={arcs[slug]?.name} fallback={slug} />
                                                        </LocalizedLink>
                                                    ))}
                                                </dd>
                                            </>
                                        )}
                                        {selected.egt && (<><dt>{t("mapsPage.enemyGroup")}</dt><dd className="break-all type-ar-mono">{selected.egt}</dd></>)}
                                        {selected.q && (<><dt>{t("mapsPage.questCode")}</dt><dd className="type-ar-mono">{selected.q}</dd></>)}
                                    </dl>
                                    {sel.id.startsWith("arc_dyn_") && <p className="mt-2 type-ar-details text-ar-fg-muted">{t("mapsPage.runtime")}</p>}
                                    {selected.cn && <div className="mt-3"><Chip>{t("mapsPage.cnOnly")}</Chip></div>}
                                </div>
                            </div>
                        ) : <span />}

                        {/* 右：图例（WBP_MapLegend） */}
                        {legendOpen ? (
                            <aside className="ar-map-legend" aria-label={t("mapsPage.legend")}>
                                <div className="ar-map-legend__head">
                                    <div className="ar-map-legend__line">
                                        <h1 className="type-ar-h5"><LocalizedName value={map.name} fallback={map.slug} /></h1>
                                        <IconButton icon={mdClose} label={t("mapsPage.close")} size="xs" tooltip={false} onClick={() => setLegendOpen(false)} className="order-last -mr-2" />
                                    </div>
                                    <p className="type-ar-mono text-ar-fg-muted">
                                        {fmtInt(visible.length)} / {fmtInt(points.points.length)}
                                    </p>
                                    {/* WBP_MapLegend.MapConditionSection：24 Primary 图标 + 8 + BodyEmphasis 条件名，紧跟地图名；这里可点开切换 */}
                                    {evCodes.length > 0 && (
                                        <div className="ar-map-cond">
                                            <button type="button" className="ar-map-cond__current" aria-expanded={evOpen} aria-label={`${t("mapsPage.event")}：${evName(event)}`} onClick={() => setEvOpen((o) => !o)}>
                                                {data.events?.[event]?.icon ? <MaskIcon url={data.events[event].icon} size={24} /> : <span className="inline-block size-6" />}
                                                <span className="min-w-0 flex-1 truncate text-left">{evName(event)}</span>
                                                <Icon path={mdKeyboardArrowDown} size={20} className={evOpen ? "rotate-180" : undefined} />
                                            </button>
                                            {evOpen && (
                                                <div className="ar-map-cond__list" role="listbox" aria-label={t("mapsPage.event")}>
                                                    {([["named", t("mapsPage.eventsNamed")], ["coded", t("mapsPage.eventsCoded")]] as const).map(([k, title]) => evOptions[k].length > 0 && (
                                                        <div key={k} role="group" aria-label={title}>
                                                            {k === "coded" && <p className="ar-map-cond__group type-ar-caption text-ar-fg-muted">{title}</p>}
                                                            {evOptions[k].map((c) => {
                                                                const ic = data.events?.[c]?.icon;
                                                                return (
                                                                    <button key={c} type="button" role="option" aria-selected={c === event} className="ar-map-cond__opt" onClick={() => pickEvent(c)}>
                                                                        {ic ? <MaskIcon url={ic} size={24} /> : <span className="inline-block size-6" />}
                                                                        <span className="min-w-0 flex-1 truncate text-left">{evName(c)}</span>
                                                                        {c === event && <Icon path={mdCheck} size={18} />}
                                                                    </button>
                                                                );
                                                            })}
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    )}
                                    {mySched.length > 0 && (
                                        <div className="ar-map-sched" role="group" aria-label={t("mapEvents.schedule")}>
                                            <div className="ar-map-sched__head type-ar-caption">
                                                <span>{t("mapEvents.mapSchedule")}</span>
                                                <LocalizedLink href="/calendar" className="hover:text-ar-fg">{t("mapEvents.toCalendar")}</LocalizedLink>
                                            </div>
                                            {mySched.slice(0, 4).map((e) => {
                                                const c = e.cond ? condMap[e.cond] : null;
                                                const code = c?.mapEvent && evCodes.includes(c.mapEvent) ? c.mapEvent : null;
                                                const live = isLive(e, nowMs);
                                                return (
                                                    <button
                                                        key={`${e.eid}${e.start}`}
                                                        type="button"
                                                        className="ar-map-sched__item"
                                                        aria-pressed={code !== null && code === event}
                                                        disabled={!code}
                                                        title={code ? undefined : t("mapEvents.noPoints")}
                                                        onClick={() => code && pickEvent(code)}
                                                    >
                                                        {c?.icon ? <MaskIcon url={c.icon} size={24} /> : <span className="inline-block size-6 flex-none" />}
                                                        <span className="min-w-0 flex-1 truncate"><LocalizedName value={eventName(e, condMap)} fallback={e.nameEn} /></span>
                                                        {live ? <EventTimer remain={e.end - nowMs} total={e.end - e.start} />
                                                            : <span className="ar-map-sched__time">{fmtDate(e.start) !== fmtDate(nowMs) ? `${fmtDate(e.start)} ` : ""}{fmtClock(e.start)}</span>}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                                <div className="ar-map-legend__tools">
                                    {map.tilesUnder && (
                                        <SegmentedButton
                                            aria-label={t("mapsPage.layer")}
                                            value={layer}
                                            onValueChange={setLayer}
                                            density={-1}
                                            options={(["surface", "under"] as const).map((l) => ({
                                                value: l,
                                                label: (l === "surface" ? data.strings.surface : data.strings.underground)?.text ?? l,
                                            }))}
                                        />
                                    )}
                                    {focusArc && (
                                        <div>
                                            <Chip variant="input" selected onRemove={() => setFocusArc(null)} removeLabel={t("mapsPage.close")}>
                                                <LocalizedName value={arcs[focusArc]?.name} fallback={focusArc} />
                                            </Chip>
                                        </div>
                                    )}
                                    <TextField
                                        variant="outlined"
                                        icon={mdSearch}
                                        value={query}
                                        onValueChange={setQuery}
                                        clearable
                                        clearLabel={t("mapsPage.close")}
                                        placeholder={t("mapsPage.search")}
                                        aria-label={t("mapsPage.search")}
                                    />
                                    <div className="flex flex-wrap gap-2">
                                        <Button variant="text" size="xs" onClick={() => { setFocusArc(null); Object.keys(present).forEach((id) => touched.current.add(id)); setEnabled(new Set(Object.keys(present))); }}>{t("mapsPage.showAll")}</Button>
                                        <Button variant="text" size="xs" onClick={() => { setFocusArc(null); touched.current.clear(); setEnabled(new Set(defaults)); }}>{t("mapsPage.hideDefault")}</Button>
                                    </div>
                                </div>
                                <div className="ar-map-legend__scroll">
                                    {data.groups.map((g) => {
                                        const its = shownItems.filter((i) => i.g === g.id);
                                        if (!its.length) return null;
                                        return (
                                            <section key={g.id} className="ar-map-legend__group">
                                                <h2 className="type-ar-h6 text-ar-fg-muted"><LocalizedName value={g.name} fallback={g.id} /></h2>
                                                {its.map((i) => (
                                                    <button key={i.id} type="button" className="ar-map-legend__entry" aria-pressed={!focusArc && enabled.has(i.id)} onClick={() => toggle(i.id)}>
                                                        {i.icon ? <MaskIcon url={i.icon} size={24} /> : <span className="inline-block size-6" />}
                                                        <span className="min-w-0 flex-1 truncate">
                                                            <LocalizedName value={i.name} fallback={i.id} />
                                                            {i.site && <span className="sr-only"> · {t("mapsPage.siteName")}</span>}
                                                        </span>
                                                        <span className="type-ar-mono text-ar-fg-muted">{fmtInt(present[i.id])}</span>
                                                    </button>
                                                ))}
                                            </section>
                                        );
                                    })}
                                    <p className="type-ar-details text-ar-fg-muted">{t("mapsPage.defaultNote")}</p>
                                    <p className="type-ar-details text-ar-fg-muted">{t("mapsPage.dataNote")}</p>
                                    {evCodes.length > 0 && <p className="type-ar-details text-ar-fg-muted">{t("mapsPage.eventNote")}</p>}
                                    <p className="type-ar-details text-ar-fg-muted">{t("mapsPage.socketNote")}</p>
                                </div>
                            </aside>
                        ) : (
                            <div className="self-start">
                                <IconButton icon={mdLayers} label={t("mapsPage.openLegend")} variant="filled" tooltip={false} onClick={() => setLegendOpen(true)} />
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </MainLayout>
    );
}
