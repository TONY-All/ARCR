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
/** Buttons: half a level, like a wheel notch. */
const STEP = Math.SQRT2;

interface View {
    x: number;
    y: number;
    k: number;
}

const clampScale = (k: number) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, k));

/** Scale v by f keeping the board point under (cx, cy) (viewport coordinates) in place. */
function zoomView(v: View, f: number, cx: number, cy: number): View {
    const k = clampScale(v.k * f);
    return { k, x: cx - ((cx - v.x) * k) / v.k, y: cy - ((cy - v.y) * k) / v.k };
}

/** The map's smoothing (game UMapWidget PanAndZoomBlendSpeed): current chases the target by dt × 8 each frame. */
const BLEND_SPEED = 8;
/** Wheel events less than this apart belong to one stream and keep its first event's verdict. */
const STREAM_MS = 150;

/** A mouse wheel notch (wheelDeltaY a multiple of 120, or line / page steps), not a trackpad swipe. */
function isMouseWheel(e: WheelEvent): boolean {
    if (e.deltaMode !== 0) return true;
    const wdy = (e as WheelEvent & { wheelDeltaY?: number }).wheelDeltaY;
    if (typeof wdy === "number" && wdy !== 0) return wdy % 120 === 0 && e.deltaX === 0;
    return e.deltaX === 0 && Math.abs(e.deltaY) >= 50;
}

/**
 * The board's pan and zoom, with the map page's input rules (maps/[slug]/wheelInput.ts):
 * - trackpad pinch (ctrlKey wheel; Safari gesture events) zooms with the fingers;
 * - a mouse wheel zooms by notches (half a level, ×√2) about the cursor, smoothed;
 * - a trackpad two-finger swipe pans; mouse drag pans (smoothed), touch drags and pinches directly.
 * A drag that moved swallows the click that ends it, so cards still open on a plain click.
 */
function useZoomPan(contentW: number, contentH: number) {
    const ref = useRef<HTMLDivElement>(null);
    const [view, setView] = useState<View>({ x: 0, y: 0, k: START_SCALE });
    const cur = useRef<View>(view);
    const target = useRef<View>(view);
    const raf = useRef(0);
    const pointers = useRef(new Map<number, { x: number; y: number }>());
    const gesture = useRef<{ moved: boolean; dist: number; mouse: boolean } | null>(null);

    const show = useCallback((v: View) => {
        cur.current = v;
        setView(v);
    }, []);
    /** Jump: current and target both (trackpad, touch, buttons). */
    const jump = useCallback(
        (v: View) => {
            if (raf.current) cancelAnimationFrame(raf.current);
            raf.current = 0;
            target.current = v;
            show(v);
        },
        [show],
    );
    /** Glide: move the target and let current chase it (mouse). */
    const glide = useCallback(
        (v: View) => {
            target.current = v;
            if (raf.current) return;
            let last = 0;
            const step = (now: number) => {
                const dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60;
                last = now;
                const a = Math.min(1, dt * BLEND_SPEED);
                const c = cur.current;
                const t = target.current;
                const done = Math.abs(t.k - c.k) < 0.0005 && Math.hypot(t.x - c.x, t.y - c.y) < 0.5;
                show(done ? t : { k: c.k + (t.k - c.k) * a, x: c.x + (t.x - c.x) * a, y: c.y + (t.y - c.y) * a });
                raf.current = done ? 0 : requestAnimationFrame(step);
            };
            raf.current = requestAnimationFrame(step);
        },
        [show],
    );

    const zoomBy = useCallback(
        (f: number) => {
            const el = ref.current;
            if (el) glide(zoomView(target.current, f, el.clientWidth / 2, el.clientHeight / 2));
        },
        [glide],
    );

    const fit = useCallback(() => {
        const el = ref.current;
        if (!el || !contentW || !contentH) return;
        const k = clampScale(Math.min(el.clientWidth / contentW, el.clientHeight / contentH));
        glide({ k, x: (el.clientWidth - contentW * k) / 2, y: (el.clientHeight - contentH * k) / 2 });
    }, [contentW, contentH, glide]);

    // Wheel and Safari gesture events need non-passive listeners to keep the page from scrolling or zooming.
    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        let lastT = -Infinity;
        let lastMouse = false;
        let pinch: { k0: number } | null = null;
        const local = (e: { clientX: number; clientY: number }) => {
            const r = el.getBoundingClientRect();
            return [e.clientX - r.left, e.clientY - r.top] as const;
        };
        const onWheel = (e: WheelEvent) => {
            e.preventDefault();
            const [cx, cy] = local(e);
            const px = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? el.clientHeight : 1;
            if (e.ctrlKey) {
                // Pinch: deltaY 100 = one level (×2), with the fingers.
                lastT = e.timeStamp;
                if (pinch) return;
                jump(zoomView(cur.current, 2 ** ((-e.deltaY * px) / 100), cx, cy));
                return;
            }
            if (e.timeStamp - lastT >= STREAM_MS) lastMouse = isMouseWheel(e);
            lastT = e.timeStamp;
            if (lastMouse) {
                // Mouse wheel: half a level per notch (120), smoothed.
                const step = Math.max(-1, Math.min(1, (-e.deltaY * px) / 200));
                glide(zoomView(target.current, 2 ** step, cx, cy));
            } else {
                // Trackpad swipe: pan.
                const c = cur.current;
                jump({ ...c, x: c.x - e.deltaX * px, y: c.y - e.deltaY * px });
            }
        };
        const onGestureStart = (e: Event) => {
            e.preventDefault();
            pinch = { k0: cur.current.k };
        };
        const onGestureChange = (e: Event) => {
            e.preventDefault();
            const g = e as Event & { scale: number; clientX?: number; clientY?: number };
            if (!pinch) pinch = { k0: cur.current.k };
            const [cx, cy] = typeof g.clientX === "number" ? local(g as unknown as { clientX: number; clientY: number }) : [el.clientWidth / 2, el.clientHeight / 2];
            jump(zoomView(cur.current, (pinch.k0 * g.scale) / cur.current.k, cx, cy));
        };
        const onGestureEnd = (e: Event) => {
            e.preventDefault();
            pinch = null;
        };
        el.addEventListener("wheel", onWheel, { passive: false });
        el.addEventListener("gesturestart", onGestureStart);
        el.addEventListener("gesturechange", onGestureChange);
        el.addEventListener("gestureend", onGestureEnd);
        return () => {
            el.removeEventListener("wheel", onWheel);
            el.removeEventListener("gesturestart", onGestureStart);
            el.removeEventListener("gesturechange", onGestureChange);
            el.removeEventListener("gestureend", onGestureEnd);
        };
    }, [glide, jump]);

    useEffect(() => () => cancelAnimationFrame(raf.current), []);

    const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (!gesture.current) gesture.current = { moved: false, dist: 0, mouse: e.pointerType === "mouse" };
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
            // Touch pinch.
            pointers.current.set(e.pointerId, next);
            const [a, b] = [...pointers.current.values()];
            const dist = Math.hypot(a.x - b.x, a.y - b.y);
            if (g.dist > 0) {
                const r = el.getBoundingClientRect();
                jump(zoomView(cur.current, dist / g.dist, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top));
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
        if (g.mouse) {
            const t = target.current;
            glide({ ...t, x: t.x + dx, y: t.y + dy });
        } else {
            const c = cur.current;
            jump({ ...c, x: c.x + dx, y: c.y + dy });
        }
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
        zoomBy,
        fit,
        handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp },
    };
}

/** The quest dependency graph: prerequisites on the left, follow-ups on the right; hovering a quest shows the hover glow and lights its links. */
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
                                        className="ar-quest-node ar-glow"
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
                                        <span className="ar-glow-fx" aria-hidden="true" />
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
