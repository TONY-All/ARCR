"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import LocalizedLink from "@/components/LocalizedLink";
import MainLayout from "@/components/MainLayout";
import { IconButton, PageContainer, PageHeader } from "@/components/md3";
import { mdAdd, mdRemove } from "@/components/md3/icons";
import { useI18n } from "@/contexts/I18nContext";

import { LocalizedName, MaskIcon, UI_ICON } from "../../traders/shared";
import type { QuestCard } from "../records";
import { NODE_H, NODE_W, type GraphLayout } from "./graph-layout";

const PAD = 24;
const MIN_SCALE = 0.1;
const MAX_SCALE = 2;
/** Cards open at half size. */
const START_SCALE = 0.5;
const STEP = 1.25;

interface View {
    x: number;
    y: number;
    k: number;
}

const clampScale = (k: number) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, k));

/**
 * The board's pan and zoom: wheel zooms about the cursor, dragging pans, two fingers pinch.
 * A drag that moved swallows the click that ends it, so cards still open on a plain click.
 */
function useZoomPan(contentW: number, contentH: number) {
    const ref = useRef<HTMLDivElement>(null);
    const [view, setView] = useState<View>({ x: 0, y: 0, k: START_SCALE });
    const pointers = useRef(new Map<number, { x: number; y: number }>());
    const gesture = useRef<{ moved: boolean; dist: number } | null>(null);

    /** Zoom to scale k keeping the board point under (cx, cy) (viewport coordinates) in place. */
    const zoomAt = useCallback((k: number, cx: number, cy: number) => {
        setView((v) => {
            const nk = clampScale(k);
            return { k: nk, x: cx - ((cx - v.x) * nk) / v.k, y: cy - ((cy - v.y) * nk) / v.k };
        });
    }, []);

    const zoomBy = useCallback(
        (f: number) => {
            const el = ref.current;
            if (!el) return;
            setView((v) => {
                const nk = clampScale(v.k * f);
                const cx = el.clientWidth / 2;
                const cy = el.clientHeight / 2;
                return { k: nk, x: cx - ((cx - v.x) * nk) / v.k, y: cy - ((cy - v.y) * nk) / v.k };
            });
        },
        [],
    );

    const fit = useCallback(() => {
        const el = ref.current;
        if (!el || !contentW || !contentH) return;
        const k = clampScale(Math.min(el.clientWidth / contentW, el.clientHeight / contentH));
        setView({ k, x: (el.clientWidth - contentW * k) / 2, y: (el.clientHeight - contentH * k) / 2 });
    }, [contentW, contentH]);

    // Wheel needs a non-passive listener to keep the page from scrolling.
    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const onWheel = (e: WheelEvent) => {
            e.preventDefault();
            const r = el.getBoundingClientRect();
            const f = Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.0015));
            setView((v) => {
                const nk = clampScale(v.k * f);
                const cx = e.clientX - r.left;
                const cy = e.clientY - r.top;
                return { k: nk, x: cx - ((cx - v.x) * nk) / v.k, y: cy - ((cy - v.y) * nk) / v.k };
            });
        };
        el.addEventListener("wheel", onWheel, { passive: false });
        return () => el.removeEventListener("wheel", onWheel);
    }, []);

    const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (!gesture.current) gesture.current = { moved: false, dist: 0 };
        if (pointers.current.size === 2) {
            const [a, b] = [...pointers.current.values()];
            gesture.current.dist = Math.hypot(a.x - b.x, a.y - b.y);
        }
    };

    const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
        const prev = pointers.current.get(e.pointerId);
        const g = gesture.current;
        const el = ref.current;
        if (!prev || !g || !el) return;
        const next = { x: e.clientX, y: e.clientY };
        if (pointers.current.size >= 2) {
            pointers.current.set(e.pointerId, next);
            const [a, b] = [...pointers.current.values()];
            const dist = Math.hypot(a.x - b.x, a.y - b.y);
            if (g.dist > 0) {
                const r = el.getBoundingClientRect();
                const f = dist / g.dist;
                setView((v) => {
                    const nk = clampScale(v.k * f);
                    const cx = (a.x + b.x) / 2 - r.left;
                    const cy = (a.y + b.y) / 2 - r.top;
                    return { k: nk, x: cx - ((cx - v.x) * nk) / v.k, y: cy - ((cy - v.y) * nk) / v.k };
                });
            }
            g.dist = dist;
            g.moved = true;
            return;
        }
        const dx = next.x - prev.x;
        const dy = next.y - prev.y;
        if (!g.moved && Math.hypot(dx, dy) < 4) return;
        if (!g.moved) el.setPointerCapture(e.pointerId);
        g.moved = true;
        pointers.current.set(e.pointerId, next);
        setView((v) => ({ ...v, x: v.x + dx, y: v.y + dy }));
    };

    const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
        pointers.current.delete(e.pointerId);
        if (pointers.current.size > 0) return;
        const g = gesture.current;
        gesture.current = null;
        if (g?.moved) {
            // Swallow the click that ends a drag.
            const stop = (ev: MouseEvent) => {
                ev.preventDefault();
                ev.stopPropagation();
            };
            window.addEventListener("click", stop, { capture: true, once: true });
            setTimeout(() => window.removeEventListener("click", stop, { capture: true }), 0);
        }
    };

    return {
        ref,
        view,
        zoomAt,
        zoomBy,
        fit,
        handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp },
    };
}

/** The quest dependency graph: prerequisites on the left, follow-ups on the right; hovering a quest lights its links. */
export default function QuestsGraphView({ cards, total, layout }: { cards: Record<string, QuestCard>; total: number; layout: GraphLayout }) {
    const { t } = useI18n();
    const [hover, setHover] = useState<string | null>(null);
    const at = new Map(layout.nodes.map((n) => [n.id, n]));
    const w = layout.width + PAD * 2;
    const h = layout.height + PAD * 2;
    const { ref, view, zoomBy, fit, handlers } = useZoomPan(w, h);

    return (
        <MainLayout>
            <PageContainer>
                <div className="mx-auto max-w-[1440px] space-y-6">
                <PageHeader
                    eyebrow={`${layout.nodes.length} / ${total}`}
                    title={t("navigation.items.quests.children.graph")}
                    description={t("quests.graph.subtitle", { count: layout.nodes.length, links: layout.edges.length })}
                />
                <div className="relative">
                    <div ref={ref} className="ar-quest-graph" {...handlers}>
                        <div
                            className="ar-quest-graph-board"
                            style={{ width: w, height: h, transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})` }}
                        >
                            <svg className="ar-quest-graph-links" width={w} height={h} aria-hidden="true">
                                {layout.edges.map((e) => {
                                    const a = at.get(e.from);
                                    const b = at.get(e.to);
                                    if (!a || !b) return null;
                                    const x1 = PAD + a.x + NODE_W;
                                    const y1 = PAD + a.y + NODE_H / 2;
                                    const x2 = PAD + b.x;
                                    const y2 = PAD + b.y + NODE_H / 2;
                                    const c = Math.max(32, (x2 - x1) / 2);
                                    const lit = hover !== null && (e.from === hover || e.to === hover);
                                    return (
                                        <path
                                            key={`${e.from}-${e.to}`}
                                            d={`M${x1},${y1} C${x1 + c},${y1} ${x2 - c},${y2} ${x2},${y2}`}
                                            className={lit ? "is-lit" : hover ? "is-dim" : undefined}
                                        />
                                    );
                                })}
                            </svg>
                            {layout.nodes.map((n) => {
                                const c = cards[n.id];
                                if (!c) return null;
                                return (
                                    <LocalizedLink
                                        key={n.id}
                                        href={`/quests/${n.id}`}
                                        className="ar-quest-node"
                                        style={{ left: PAD + n.x, top: PAD + n.y, width: NODE_W, height: NODE_H }}
                                        onPointerEnter={() => setHover(n.id)}
                                        onPointerLeave={() => setHover(null)}
                                        onFocus={() => setHover(n.id)}
                                        onBlur={() => setHover(null)}
                                        draggable={false}
                                    >
                                        <span className="ar-quest-node-art">
                                            {c.thumb ? <img src={c.thumb} alt="" loading="lazy" decoding="async" draggable={false} /> : <MaskIcon src={UI_ICON.quest} size={32} />}
                                        </span>
                                        <span className="ar-quest-node-text">
                                            {c.locations.length > 0 && <span className="block truncate type-ar-caption text-ar-secondary-light">{c.locations.join(t("quests.list.locationSep"))}</span>}
                                            <span className="block truncate type-ar-button"><LocalizedName value={c.title} fallback={`#${c.id}`} /></span>
                                        </span>
                                    </LocalizedLink>
                                );
                            })}
                        </div>
                    </div>
                    {/* Zoom controls: out, the current scale, in, fit the whole graph */}
                    <div className="ar-quest-graph-zoom">
                        <IconButton icon={mdRemove} label={t("quests.graph.zoomOut")} onClick={() => zoomBy(1 / STEP)} />
                        <span className="w-12 text-center type-ar-button tabular-nums">{Math.round(view.k * 100)}%</span>
                        <IconButton icon={mdAdd} label={t("quests.graph.zoomIn")} onClick={() => zoomBy(STEP)} />
                        <button type="button" className="ar-tab" onClick={fit}>{t("quests.graph.fit")}</button>
                    </div>
                </div>
                </div>
            </PageContainer>
        </MainLayout>
    );
}
