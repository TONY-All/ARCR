"use client";

import React, { useRef, useState } from "react";
import LocalizedLink from "@/components/LocalizedLink";
import MainLayout from "@/components/MainLayout";
import { PageContainer, PageHeader } from "@/components/md3";
import { useI18n } from "@/contexts/I18nContext";

import { LocalizedName, MaskIcon, UI_ICON } from "../../traders/shared";
import type { QuestCard } from "../records";
import { NODE_H, NODE_W, type GraphLayout } from "./graph-layout";

const PAD = 24;

/** Drag the board to pan (links still open on a plain click). */
function usePan() {
    const ref = useRef<HTMLDivElement>(null);
    const drag = useRef<{ x: number; y: number; left: number; top: number; moved: boolean } | null>(null);
    const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
        if (e.button !== 0 || e.pointerType !== "mouse" || !ref.current) return;
        drag.current = { x: e.clientX, y: e.clientY, left: ref.current.scrollLeft, top: ref.current.scrollTop, moved: false };
    };
    const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
        const d = drag.current;
        if (!d || !ref.current) return;
        const dx = e.clientX - d.x;
        const dy = e.clientY - d.y;
        if (!d.moved && Math.hypot(dx, dy) < 4) return;
        d.moved = true;
        ref.current.scrollLeft = d.left - dx;
        ref.current.scrollTop = d.top - dy;
    };
    const end = () => {
        const d = drag.current;
        drag.current = null;
        if (d?.moved) {
            // Swallow the click that ends a drag.
            const stop = (ev: MouseEvent) => {
                ev.preventDefault();
                ev.stopPropagation();
            };
            window.addEventListener("click", stop, { capture: true, once: true });
            setTimeout(() => window.removeEventListener("click", stop, { capture: true }), 0);
        }
    };
    return { ref, onPointerDown, onPointerMove, onPointerUp: end, onPointerLeave: () => (drag.current = null) };
}

/** The quest dependency graph: prerequisites on the left, follow-ups on the right; hovering a quest lights its links. */
export default function QuestsGraphView({ cards, total, layout }: { cards: Record<string, QuestCard>; total: number; layout: GraphLayout }) {
    const { t } = useI18n();
    const [hover, setHover] = useState<string | null>(null);
    const pan = usePan();
    const at = new Map(layout.nodes.map((n) => [n.id, n]));
    const w = layout.width + PAD * 2;
    const h = layout.height + PAD * 2;

    return (
        <MainLayout>
            <PageContainer>
                <div className="mx-auto max-w-[1440px] space-y-6">
                <PageHeader
                    eyebrow={`${layout.nodes.length} / ${total}`}
                    title={t("navigation.items.quests.children.graph")}
                    description={t("quests.graph.subtitle", { count: layout.nodes.length, links: layout.edges.length })}
                />
                <div className="ar-quest-graph" {...pan}>
                    <div className="relative" style={{ width: w, height: h }}>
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
                </div>
            </PageContainer>
        </MainLayout>
    );
}
