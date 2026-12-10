"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import type * as Leaflet from "leaflet";
import { useSearchParams } from "next/navigation";
import LocalizedLink from "@/components/LocalizedLink";
import MainLayout from "@/components/MainLayout";
import { useBreadcrumb } from "@/contexts/BreadcrumbContext";
import { useI18n } from "@/contexts/I18nContext";
import type { MapInfo, MapItem, MapPoint, MapPoints, MapsData } from "@/lib/data/arcs-maps";
import type { LocalizedText } from "@/lib/data/types";
import "leaflet/dist/leaflet.css";
import "@/styles/arcs-maps.css";

import { LocalizedName, MaskIcon } from "../../arcs/shared";

type ArcInfo = { name: LocalizedText | null; icon: string | null; image: string | null };

interface MapViewProps {
    data: MapsData;
    map: MapInfo;
    points: MapPoints;
    arcs: Record<string, ArcInfo>;
}

/** 底图 4096 像素 = z4；CRS.Simple 下 z0 一个单位一像素，整图 256×256。 */
const SIZE = 256;
const toLatLng = (p: { u: number; v: number }): [number, number] => [-p.v * SIZE, p.u * SIZE];

function markerHtml(item: MapItem | undefined, p: MapPoint): string {
    const icon = item?.icon ? `<span class="ar-mask" style="--ar-mask:url('${item.icon}')"></span>` : "";
    const cn = p.cn ? " ar-map-marker--cn" : "";
    if (item?.id.startsWith("ex_") || item?.id === "hatch") {
        return `<div class="ar-map-marker ar-map-marker--ex${cn}"><span class="ar-map-marker__plate">${icon}</span></div>`;
    }
    const kind = !item?.icon ? " ar-map-marker--dot" : item.g === "arc" ? " ar-map-marker--arc" : "";
    return `<div class="ar-map-marker${kind}${cn}">${icon}</div>`;
}

function pointArcs(p: MapPoint, items: Record<string, MapItem>): string[] {
    const out = new Set<string>();
    p.sp?.forEach((s) => out.add(s[0]));
    if (!p.sp) [p.i, ...(p.ii ?? [])].forEach((i) => { const a = items[i]?.arc; if (a) out.add(a); });
    return [...out];
}

export default function MapView({ data, map, points, arcs }: MapViewProps) {
    const { t } = useI18n();
    const { setDetailName } = useBreadcrumb();
    const searchParams = useSearchParams();
    const items = useMemo(() => Object.fromEntries(data.items.map((i) => [i.id, i])), [data.items]);
    const present = useMemo(() => {
        const c: Record<string, number> = {};
        for (const p of points.points) c[p.i] = (c[p.i] ?? 0) + 1;
        return c;
    }, [points.points]);
    const defaults = useMemo(() => new Set(data.items.filter((i) => i.on && present[i.id]).map((i) => i.id)), [data.items, present]);

    const [enabled, setEnabled] = useState<Set<string>>(defaults);
    const [focusArc, setFocusArc] = useState<string | null>(() => {
        const a = searchParams.get("arc");
        return a && arcs[a] ? a : null;
    });
    const [layer, setLayer] = useState<"surface" | "under">("surface");
    const [selected, setSelected] = useState<MapPoint | null>(null);
    const [query, setQuery] = useState("");
    const [legendOpen, setLegendOpen] = useState(true);

    const mapName = map.name?.text ?? map.slug;
    useEffect(() => {
        setDetailName(mapName);
        return () => setDetailName(null);
    }, [mapName, setDetailName]);

    const host = useRef<HTMLDivElement>(null);
    const lf = useRef<{ L: typeof Leaflet; map: Leaflet.Map; markers: Leaflet.LayerGroup; labels: Leaflet.LayerGroup; under?: Leaflet.TileLayer; surface?: Leaflet.TileLayer } | null>(null);
    const [ready, setReady] = useState(false);

    // Leaflet 只在浏览器里加载
    useEffect(() => {
        let disposed = false;
        let created: Leaflet.Map | null = null;
        void import("leaflet").then((mod) => {
            const L = (mod.default ?? mod) as typeof Leaflet;
            if (disposed || !host.current) return;
            const bounds = L.latLngBounds([-SIZE, 0], [0, SIZE]);
            const m = L.map(host.current, {
                crs: L.CRS.Simple, minZoom: 0, maxZoom: 6, zoomSnap: 0.25, zoomDelta: 0.5,
                maxBounds: bounds.pad(0.25), attributionControl: false, zoomControl: true,
            });
            created = m;
            const opts = { tileSize: 256, minZoom: 0, maxZoom: 6, maxNativeZoom: 4, noWrap: true, bounds };
            const surface = map.tiles ? L.tileLayer(map.tiles, opts).addTo(m) : undefined;
            const under = map.tilesUnder ? L.tileLayer(map.tilesUnder, { ...opts, opacity: 0.85 }) : undefined;
            m.fitBounds(bounds);
            const labels = L.layerGroup().addTo(m);
            const markers = L.layerGroup().addTo(m);
            lf.current = { L, map: m, markers, labels, surface, under };
            m.on("click", () => setSelected(null));
            setReady(true);
        });
        return () => {
            disposed = true;
            created?.remove();
            lf.current = null;
        };
    }, [map.tiles, map.tilesUnder]);

    // 地表 / 地下
    useEffect(() => {
        const c = lf.current;
        if (!c || !ready) return;
        if (layer === "under" && c.under) {
            c.under.addTo(c.map);
            c.surface?.setOpacity(0.3);
        } else {
            c.under?.remove();
            c.surface?.setOpacity(1);
        }
    }, [layer, ready]);

    // 地点标签（地区常显，地标放大后显示）
    useEffect(() => {
        const c = lf.current;
        if (!c || !ready) return;
        const { L, map: m, labels } = c;
        const draw = () => {
            labels.clearLayers();
            const z = m.getZoom();
            for (const l of points.labels) {
                if (!l.main && z < 2.5) continue;
                const text = data.labels[l.k]?.text ?? l.k;
                L.marker(toLatLng(l), {
                    interactive: false, keyboard: false,
                    icon: L.divIcon({ className: "", iconSize: [0, 0], html: `<div class="ar-map-label ${l.main ? "ar-map-label--main" : "ar-map-label--sub"}">${text.replace(/</g, "&lt;")}</div>` }),
                }).addTo(labels);
            }
        };
        draw();
        m.on("zoomend", draw);
        return () => { m.off("zoomend", draw); };
    }, [ready, points.labels, data.labels]);

    // 标记
    const visible = useMemo(() => points.points.filter((p) =>
        focusArc ? pointArcs(p, items).includes(focusArc) : enabled.has(p.i)), [points.points, enabled, focusArc, items]);
    useEffect(() => {
        const c = lf.current;
        if (!c || !ready) return;
        const { L, markers } = c;
        markers.clearLayers();
        for (const p of visible) {
            const item = items[p.i];
            const mk = L.marker(toLatLng(p), {
                icon: L.divIcon({ className: "", iconSize: [26, 26], iconAnchor: [13, 13], html: markerHtml(item, p) }),
                title: item?.name?.text ?? p.i,
                riseOnHover: true,
            });
            mk.on("click", (e) => { L.DomEvent.stopPropagation(e); setSelected(p); });
            mk.addTo(markers);
        }
    }, [visible, ready, items]);

    const toggle = (id: string) => {
        setFocusArc(null);
        setEnabled((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
    };
    const q = query.trim().toLowerCase();
    const shownItems = data.items.filter((i) => present[i.id] && (!q || (i.name?.text ?? i.id).toLowerCase().includes(q)));
    const sel = selected ? items[selected.i] : null;
    const selArcs = selected ? pointArcs(selected, items) : [];

    return (
        <MainLayout>
            <div className="space-y-3 px-3 pb-3 sm:px-4">
                <nav className="ar-map-tabs pt-2" aria-label={t("mapsPage.maps")}>
                    {data.maps.map((m) => (
                        <LocalizedLink key={m.slug} href={`/maps/${m.slug}`} className="ar-map-tab" aria-current={m.slug === map.slug ? "page" : undefined}>
                            <LocalizedName value={m.name} fallback={m.slug} />
                        </LocalizedLink>
                    ))}
                </nav>
                <div className="ar-map-shell">
                    <div ref={host} className="h-full" />
                    <div className="ar-map-overlay">
                        {/* 左侧：标记提示框（WBP_MapMarkerTooltip） */}
                        {selected && sel ? (
                            <div className="ar-map-tip self-start">
                                {selArcs.length === 1 && arcs[selArcs[0]]?.image && (
                                    <img className="ar-map-tip__img" src={arcs[selArcs[0]]!.image!} alt="" />
                                )}
                                <div className="ar-map-tip__body">
                                    <div className="flex items-start gap-2">
                                        <MaskIcon url={sel.icon} size={24} />
                                        <h2 className="type-ar-h5 flex-1"><LocalizedName value={sel.name} fallback={sel.id} /></h2>
                                        <button type="button" className="opacity-70 hover:opacity-100" onClick={() => setSelected(null)} aria-label={t("mapsPage.close")}>✕</button>
                                    </div>
                                    {sel.site && <p className="mt-1 type-ar-caption opacity-60">{t("mapsPage.siteName")}</p>}
                                    <dl>
                                        {selected.near && points.labels[selected.near[0]] && (
                                            <>
                                                <dt>📍</dt>
                                                <dd>{t("mapsPage.near", { name: data.labels[points.labels[selected.near[0]].k]?.text ?? "", m: selected.near[1] })}</dd>
                                            </>
                                        )}
                                        <dt>Z</dt>
                                        <dd>{t("mapsPage.height", { z: Math.round(selected.z) })}</dd>
                                        {selected.sp && selected.sp.length > 0 && (
                                            <>
                                                <dt>{t("mapsPage.spawns")}</dt>
                                                <dd className="space-y-1">
                                                    {selected.sp.map(([slug, a, b]) => (
                                                        <LocalizedLink key={slug} href={`/arcs/${slug}`} className="flex items-center gap-1 font-bold underline-offset-2 hover:underline">
                                                            <MaskIcon url={arcs[slug]?.icon} size={16} />
                                                            <LocalizedName value={arcs[slug]?.name} fallback={slug} />
                                                            <span className="font-mono text-xs opacity-70">{a === b ? `×${a}` : `×${a}–${b}`}</span>
                                                        </LocalizedLink>
                                                    ))}
                                                </dd>
                                            </>
                                        )}
                                        {!selected.sp && selArcs.length > 0 && (
                                            <>
                                                <dt>ARC</dt>
                                                <dd>
                                                    {selArcs.map((slug) => (
                                                        <LocalizedLink key={slug} href={`/arcs/${slug}`} className="mr-2 font-bold hover:underline">
                                                            <LocalizedName value={arcs[slug]?.name} fallback={slug} />
                                                        </LocalizedLink>
                                                    ))}
                                                </dd>
                                            </>
                                        )}
                                        {selected.egt && (<><dt>{t("mapsPage.enemyGroup")}</dt><dd className="break-all font-mono text-xs">{selected.egt}</dd></>)}
                                        {selected.q && (<><dt>{t("mapsPage.questCode")}</dt><dd className="font-mono text-xs">{selected.q}</dd></>)}
                                    </dl>
                                    {sel.id.startsWith("arc_dyn_") && <p className="mt-3 type-ar-caption opacity-75">{t("mapsPage.runtime")}</p>}
                                    {selected.cn && <p className="mt-3"><span className="ar-tag">{t("mapsPage.cnOnly")}</span></p>}
                                </div>
                            </div>
                        ) : <span />}

                        {/* 右侧：图例（WBP_MapLegend） */}
                        {legendOpen ? (
                            <aside className="ar-map-legend" aria-label={t("mapsPage.legend")}>
                                <div className="ar-map-legend__head">
                                    <div className="ar-map-legend__line">
                                        <h1 className="type-ar-h5"><LocalizedName value={map.name} fallback={map.slug} /></h1>
                                        <button type="button" className="ml-auto order-last opacity-70 hover:opacity-100" onClick={() => setLegendOpen(false)} aria-label={t("mapsPage.close")}>✕</button>
                                    </div>
                                    <p className="mt-1 font-mono text-xs opacity-70">{t("mapsPage.points", { count: visible.length })} / {points.points.length}</p>
                                    {map.tilesUnder && (
                                        <div className="mt-3 flex gap-2">
                                            {(["surface", "under"] as const).map((l) => (
                                                <button key={l} type="button" className="ar-map-tab" aria-current={layer === l ? "page" : undefined} onClick={() => setLayer(l)}>
                                                    {(l === "surface" ? data.strings.surface : data.strings.underground)?.text ?? l}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                    {focusArc && (
                                        <button type="button" className="ar-tag mt-3 gap-1" onClick={() => setFocusArc(null)}>
                                            <LocalizedName value={arcs[focusArc]?.name} fallback={focusArc} /> ✕
                                        </button>
                                    )}
                                    <input
                                        type="search"
                                        value={query}
                                        onChange={(e) => setQuery(e.target.value)}
                                        placeholder={t("mapsPage.search")}
                                        className="mt-3 w-full rounded-ar-sm border border-[color-mix(in_srgb,var(--ar-primary)_30%,transparent)] bg-transparent px-2 py-1 text-sm"
                                    />
                                    <div className="mt-2 flex gap-3 text-xs">
                                        <button type="button" className="underline-offset-2 hover:underline" onClick={() => { setFocusArc(null); setEnabled(new Set(Object.keys(present))); }}>{t("mapsPage.showAll")}</button>
                                        <button type="button" className="underline-offset-2 hover:underline" onClick={() => { setFocusArc(null); setEnabled(new Set(defaults)); }}>{t("mapsPage.hideDefault")}</button>
                                    </div>
                                </div>
                                <div className="ar-map-legend__scroll">
                                    {data.groups.map((g) => {
                                        const its = shownItems.filter((i) => i.g === g.id);
                                        if (!its.length) return null;
                                        return (
                                            <div key={g.id} className="ar-map-legend__group">
                                                <h2 className="mb-1 type-ar-h6 opacity-70"><LocalizedName value={g.name} fallback={g.id} /></h2>
                                                {its.map((i) => (
                                                    <button key={i.id} type="button" className="ar-map-legend__entry" aria-pressed={!focusArc && enabled.has(i.id)} onClick={() => toggle(i.id)}
                                                        title={i.site ? t("mapsPage.siteName") : undefined}>
                                                        {i.icon ? <MaskIcon url={i.icon} size={24} /> : <span className="inline-block size-6" />}
                                                        <span className="min-w-0 truncate"><LocalizedName value={i.name} fallback={i.id} /></span>
                                                        <span className="count">{present[i.id]}</span>
                                                    </button>
                                                ))}
                                            </div>
                                        );
                                    })}
                                    <p className="mt-4 type-ar-caption opacity-60">{t("mapsPage.dataNote")}</p>
                                </div>
                            </aside>
                        ) : (
                            <button type="button" className="ar-map-tab self-start" onClick={() => setLegendOpen(true)}>{t("mapsPage.legend")}</button>
                        )}
                    </div>
                </div>
            </div>
        </MainLayout>
    );
}
