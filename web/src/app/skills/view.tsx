"use client";

import React, { useMemo, useState } from "react";
import MainLayout from "@/components/MainLayout";
import { PageContainer, PageHeader, cn } from "@/components/md3";
import { useI18n } from "@/contexts/I18nContext";
import type { SkillNode, SkillPageData, SkillTree } from "@/lib/data/quests";

import { LocalizedName, MaskIcon, UI_ICON } from "../traders/shared";

/* Map space = the game's MapCanvas, origin at its centre (nodes anchored at 0.5, 0.5).
   Bounds cover every node of the three trees plus the large node radius. */
const VIEW = { x: -820, y: -460, w: 1660, h: 800 };
const SECONDARY_DARK = "#606676";   // EUIColorState 17: unavailable connections and nodes
const LINK_WIDTH = 3;
/** Centre of each info section in canvas space: slot padding / 2 from the canvas centre. */
const INFO_OFFSET: Record<string, [number, number]> = { Conditioning: [-125, 165], Mobility: [0, 20], Survival: [140, 165] };               // SkillTreeMapWidgetUtils::GetConnectionThickness(false)

/** Hermite (Slate DrawSpline: start, start dir, end, end dir) → cubic Bézier. */
function hermite(p0: [number, number], t0: [number, number], p1: [number, number], t1: [number, number]): string {
    const c1 = [p0[0] + t0[0] / 3, p0[1] + t0[1] / 3];
    const c2 = [p1[0] - t1[0] / 3, p1[1] - t1[1] / 3];
    return `M${p0[0]} ${p0[1]}C${c1[0]} ${c1[1]} ${c2[0]} ${c2[1]} ${p1[0]} ${p1[1]}`;
}

function pct(v: number, origin: number, size: number): string {
    return `${((v - origin) / size) * 100}%`;
}

interface Selected {
    tree: SkillTree;
    node: SkillNode;
}

/* ── WBP_SkillTreeTooltip: SizeBox 440, RoundedBox Primary, padding 20/16 ── */

function Tooltip({ sel, strings }: { sel: Selected; strings: SkillPageData["strings"] }) {
    const { node, tree } = sel;
    return (
        <div className="ar-skill-tooltip" role="status">
            <p className="type-ar-h4"><LocalizedName value={node.name} /></p>
            {node.description && <p className="pt-2 type-ar-body"><LocalizedName value={node.description} /></p>}
            {node.requiredPoints > 0 && (
                <p className="flex items-center gap-0.5 pt-2 type-ar-h6">
                    <MaskIcon src={UI_ICON.lock} size={24} className="-ml-2" />
                    {strings.lockedPoints.replace("{0}", String(node.requiredPoints)).replace("{1}", tree.name)}
                </p>
            )}
            {node.parents.length > 1 && <p className="pt-2 type-ar-h6">{strings.lockedBoth}</p>}
            <p className="pt-2 type-ar-h6">{strings.level} 0/{node.maxLevel}</p>
        </div>
    );
}

/* ── WBP_CircularSkillTreeNode (M_UI_CircularSkillTreeNode is shader-only; drawn with CSS) ── */

function NodeButton({ tree, node, active, onSelect }: { tree: SkillTree; node: SkillNode; active: boolean; onSelect: () => void }) {
    return (
        <button
            type="button"
            className={cn("ar-skill-node", node.big && "is-big", active && "is-active")}
            style={{
                left: pct(node.x, VIEW.x, VIEW.w),
                top: pct(node.y, VIEW.y, VIEW.h),
                ["--ar-skill-color" as string]: tree.color,
            }}
            aria-pressed={active}
            aria-label={node.name?.text}
            onClick={onSelect}
            onMouseEnter={onSelect}
            onFocus={onSelect}
        >
            {node.icon && <span className="ar-skill-node-icon" style={{ ["--ar-mask" as string]: `url("${node.icon.url}")` }} />}
            {node.requiredPoints > 0 && (
                <span className="ar-skill-node-lock" aria-hidden="true">
                    <MaskIcon src={UI_ICON.lock} size={16} />
                </span>
            )}
            {node.maxLevel > 1 && <span className="ar-skill-node-level">0/{node.maxLevel}</span>}
        </button>
    );
}

export default function SkillTreeView({ trees, strings, dataVersion }: SkillPageData & { dataVersion: string }) {
    const { t } = useI18n();
    const [sel, setSel] = useState<Selected>(() => ({ tree: trees[0], node: trees[0].nodes[0] }));
    const totals = useMemo(
        () => Object.fromEntries(trees.map((tr) => [tr.category, tr.nodes.reduce((n, x) => n + x.maxLevel, 0)])),
        [trees],
    );

    return (
        <MainLayout>
            <PageContainer>
                <div className="mx-auto max-w-[1600px] space-y-6">
                    <PageHeader
                        title={strings.title || t("navigation.items.skills.label")}
                        description={t("skills.subtitle")}
                    />

                    <div className="ar-skill-map-scroll">
                        <div className="ar-skill-map" style={{ aspectRatio: `${VIEW.w} / ${VIEW.h}` }}>
                            <svg className="absolute inset-0 size-full" viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`} aria-hidden="true">
                                {trees.map((tr) => (
                                    <g key={tr.category}>
                                        {/* ExtractRootSpline: the tree's colour at RootSplineThickness */}
                                        {tr.rootSpline.slice(0, -1).map((p, i) => (
                                            <path key={i} d={hermite(p.p, p.t, tr.rootSpline[i + 1].p, tr.rootSpline[i + 1].t)} fill="none" stroke={tr.color} strokeWidth={tr.rootThickness} />
                                        ))}
                                        {tr.links.map((l) => {
                                            const on = sel.tree === tr && (sel.node.id === l.from || sel.node.id === l.to);
                                            return (
                                                <path
                                                    key={`${l.from}-${l.to}`}
                                                    d={hermite(l.p0, l.t0, l.p1, l.t1)}
                                                    fill="none"
                                                    stroke={on ? tr.color : SECONDARY_DARK}
                                                    strokeWidth={LINK_WIDTH}
                                                />
                                            );
                                        })}
                                    </g>
                                ))}
                            </svg>
                            {/* Category info sections of WBP_EG_SkillTreeMapScreen, centred on the canvas and offset by their
                                slot padding: Conditioning (T330 R250), Mobility (T40), Survival (L280 T330). Subheader2 header + H3 number;
                                the game's number is the points spent, the site shows 0 / the tree's total levels. */}
                            {trees.map((tr) => {
                                const off = INFO_OFFSET[tr.category] ?? [0, 0];
                                return (
                                    <div key={tr.category} className="ar-skill-info" style={{ left: pct(off[0], VIEW.x, VIEW.w), top: pct(off[1], VIEW.y, VIEW.h) }}>
                                        <span className="ar-skill-info-head">{tr.name}</span>
                                        <span className="ar-skill-info-num">0/{totals[tr.category]}</span>
                                    </div>
                                );
                            })}
                            {trees.map((tr) =>
                                tr.nodes.map((n) => (
                                    <NodeButton key={n.id} tree={tr} node={n} active={sel.node.id === n.id} onSelect={() => setSel({ tree: tr, node: n })} />
                                )),
                            )}
                            {/* SkillTreeTooltipOverlay: the tooltip sits beside the node, on the side facing the map centre */}
                            <div
                                className="ar-skill-tooltip-dock"
                                style={{
                                    left: pct(sel.node.x, VIEW.x, VIEW.w),
                                    top: pct(sel.node.y, VIEW.y, VIEW.h),
                                    transform: `translate(${sel.node.x > 0 ? "calc(-100% - 4cqw)" : "4cqw"}, ${sel.node.y < -150 ? "-10%" : "-90%"})`,
                                }}
                            >
                                <Tooltip sel={sel} strings={strings} />
                            </div>
                        </div>
                    </div>

                    {/* The same skills as a list (narrow screens, search engines, screen readers) */}
                    <div className="grid gap-6 lg:grid-cols-3">
                        {trees.map((tr) => (
                            <section key={tr.category} aria-label={tr.name}>
                                <h2 className="mb-3 flex items-center gap-2 type-ar-h5 text-ar-fg">
                                    <span className="size-3 rounded-full" style={{ background: tr.color }} />
                                    {tr.name}
                                </h2>
                                <ul className="space-y-2">
                                    {tr.nodes.map((n) => (
                                        <li key={n.id}>
                                            <button
                                                type="button"
                                                onClick={() => setSel({ tree: tr, node: n })}
                                                className={cn("ar-skill-row", sel.node.id === n.id && "is-active")}
                                                style={{ ["--ar-skill-color" as string]: tr.color }}
                                            >
                                                {n.icon && <span className="ar-skill-row-icon" style={{ ["--ar-mask" as string]: `url("${n.icon.url}")` }} />}
                                                <span className="min-w-0 flex-1 text-left">
                                                    <span className="block type-ar-body font-bold"><LocalizedName value={n.name} /></span>
                                                    {n.description && <span className="block type-ar-details text-ar-fg-muted"><LocalizedName value={n.description} /></span>}
                                                    {n.requiredPoints > 0 && (
                                                        <span className="mt-0.5 flex items-center gap-1 type-ar-caption text-ar-fg-muted">
                                                            <MaskIcon src={UI_ICON.lock} size={14} />
                                                            {strings.lockedPoints.replace("{0}", String(n.requiredPoints)).replace("{1}", tr.name)}
                                                        </span>
                                                    )}
                                                </span>
                                                <span className="font-mono type-ar-caption text-ar-fg-muted">0/{n.maxLevel}</span>
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            </section>
                        ))}
                    </div>

                    <p className="type-ar-caption text-ar-fg-subtle">{t("skills.sources", { version: dataVersion })}</p>
                </div>
            </PageContainer>
        </MainLayout>
    );
}
