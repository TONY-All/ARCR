"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import LocalizedLink from "@/components/LocalizedLink";
import MainLayout from "@/components/MainLayout";
import { PageContainer, PageHeader, cn } from "@/components/md3";
import { useI18n } from "@/contexts/I18nContext";
import type { CatalogEntry } from "@/lib/data/catalog";
import type { WorkshopData, WorkshopRecipe } from "@/lib/data/workshop";
import { NAV_GROUP_LABEL_KEYS, findNavInfo } from "@/lib/navigation";

import { ItemTile, formatNumber } from "../items/item-visuals";
import { ItemTooltipLayer, itemTooltipProps } from "../items/ItemTooltip";
import { buildTree, computeTotals, craftableBelow, indexRecipes, type PlanNode } from "./plan";
import {
    Coins,
    CostRow,
    ItemName,
    MaskIcon,
    MiniTile,
    QuantityStepper,
    UI_ICON,
    fmt,
    useWorkshopStrings,
} from "./workshop-ui";

interface Props {
    data: WorkshopData;
    catalog: readonly CatalogEntry[];
}

const UPGRADE = "upgrade";
/** Intermediates use their default recipe (workshop bench first, lowest level). */
const NO_CHOICE: Record<string, string> = {};
const ALL = "*";

function useStationName(data: WorkshopData) {
    const { locale } = useI18n();
    const s = useWorkshopStrings();
    const byKey = useMemo(() => new Map(data.stations.map((st) => [st.key, st])), [data.stations]);
    return useCallback(
        (key: string) => (key === UPGRADE ? s.upgrade : byKey.get(key)?.names[locale] ?? key),
        [byKey, locale, s.upgrade],
    );
}

/* ── WBP_OfferTile: output art, type icon, ×amount, station level on the right ── */

function OfferTile({ recipe, entry, levelLabel }: { recipe: WorkshopRecipe; entry: CatalogEntry | undefined; levelLabel: string | null }) {
    return (
        <span className={cn("ar-item-tile ar-ws-offer-tile", `ar-rarity-${entry?.tier ?? 0}`, entry?.category === "blueprint" && "ar-item-tile--grid")}>
            {entry?.category === "blueprint" && <span className="ar-item-tile-grid" aria-hidden="true" />}
            {entry?.iconUrl && <img src={entry.iconUrl} alt="" loading="lazy" decoding="async" draggable={false} />}
            {(recipe.blueprint || recipe.lockedUnknown) && (
                <span className="ar-ws-offer-status" aria-hidden="true">
                    <span style={{ ["--ar-mask" as string]: `url("${UI_ICON.lock}")` }} />
                </span>
            )}
            <span className="ar-item-tile-bar">
                {entry?.typeIconUrl ? (
                    <span className="ar-item-tile-type" style={{ ["--ar-type-icon" as string]: `url("${entry.typeIconUrl}")` }} />
                ) : (
                    <span className="ar-item-tile-type ar-item-tile-type--none" />
                )}
                {recipe.outQty > 1 && <span className="ar-ws-offer-text">×{recipe.outQty}</span>}
                {levelLabel && <span className="ar-ws-offer-cost"><span className="ar-ws-offer-text">{levelLabel}</span></span>}
            </span>
            <span className="ar-item-tile-edge" aria-hidden="true" />
        </span>
    );
}

/* ── WBP_ItemPurchasePreview + WBP_PurchaseBase for one recipe ── */

function RecipePreview({
    recipe,
    options,
    onPickRecipe,
    crafts,
    setCrafts,
    byId,
    stationName,
}: {
    recipe: WorkshopRecipe;
    options: WorkshopRecipe[];
    onPickRecipe: (offerId: string) => void;
    crafts: number;
    setCrafts: (n: number) => void;
    byId: Map<string, CatalogEntry>;
    stationName: (key: string) => string;
}) {
    const { locale } = useI18n();
    const s = useWorkshopStrings();
    const entry = byId.get(recipe.output);
    const tagLabel = entry?.tooltips?.[locale]?.tagLabel;
    const blueprint = recipe.blueprint ? byId.get(recipe.blueprint) : undefined;
    const levelText = (r: WorkshopRecipe) =>
        r.level ? fmt(s.benchLevel, { levelNum: r.level, stationName: stationName(r.station) }) : stationName(r.station);

    return (
        <div className="ar-ws-purchase">
            <div className="ar-ws-purchase-body">
                {tagLabel && (
                    <span className="mb-2 inline-flex h-5 items-center rounded-[2px] bg-[#090C19] px-1.5 type-ar-caption uppercase text-[#F9EEDF]">{tagLabel}</span>
                )}
                <h2 className="mb-2 type-ar-h4">
                    <LocalizedLink href={`/items/${recipe.output}`} className="underline-offset-4 hover:underline">
                        <ItemName entry={entry} id={recipe.output} />
                    </LocalizedLink>
                    {recipe.outQty > 1 && <span className="ml-2 font-mono">×{recipe.outQty}</span>}
                </h2>
                {entry?.schemaNotes[locale] && <p className="type-ar-body opacity-70">{entry.schemaNotes[locale]}</p>}
            </div>

            {options.length > 1 && (
                <div className="ar-ws-purchase-section">
                    <p className="type-ar-h6">{s.recipeOption}</p>
                    <div className="ar-ws-purchase-divider" />
                    <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={s.recipeOption}>
                        {options.map((r) => (
                            <button
                                key={r.offerId}
                                type="button"
                                role="radio"
                                aria-checked={r.offerId === recipe.offerId}
                                onClick={() => onPickRecipe(r.offerId)}
                                className={cn(
                                    "h-8 rounded-full px-3 type-ar-details font-bold transition-colors",
                                    r.offerId === recipe.offerId ? "bg-[#090C19] text-[#F9EEDF]" : "bg-[#CEC1B0]/60 text-[#090C19] hover:bg-[#CEC1B0]",
                                )}
                            >
                                {stationName(r.station)}
                                {r.level ? ` ${r.level}` : ""}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            <div className="ar-ws-purchase-section space-y-2">
                <p className="flex items-center gap-2 type-ar-body font-bold">
                    <MaskIcon src={UI_ICON.station} size={20} />
                    {levelText(recipe)}
                </p>
                {recipe.blueprint && (
                    <p className="flex items-center gap-2 type-ar-body font-bold">
                        <MaskIcon src={UI_ICON.lock} size={20} />
                        {s.blueprint}：
                        {blueprint ? (
                            <LocalizedLink href={`/items/${recipe.blueprint}`} className="underline-offset-2 hover:underline" {...itemTooltipProps(Number(recipe.blueprint))}>
                                <ItemName entry={blueprint} id={recipe.blueprint} />
                            </LocalizedLink>
                        ) : (
                            `#${recipe.blueprint}`
                        )}
                    </p>
                )}
                {recipe.lockedUnknown && (
                    <p className="flex items-center gap-2 type-ar-details">
                        <MaskIcon src={UI_ICON.lock} size={20} />
                        {s.lockedUnknown}
                    </p>
                )}
            </div>

            <div className="ar-ws-purchase-section">
                <p className="type-ar-h6">{s.requiredResources}</p>
                <div className="ar-ws-purchase-divider" />
                <ul className="space-y-2">
                    {recipe.inputs.map((input) => (
                        <CostRow key={input.id} id={input.id} qty={input.qty * crafts} entry={byId.get(input.id)} />
                    ))}
                </ul>
            </div>

            <div className="ar-ws-purchase-section ar-ws-purchase-action">
                <QuantityStepper value={crafts} onChange={setCrafts} label={s.quantity} />
                <p className="mt-3 text-center type-ar-details">
                    {fmt(s.crafts, { n: crafts })}
                    <span className="mx-1.5 opacity-50">→</span>
                    <span className="font-mono font-bold">×{formatNumber(crafts * recipe.outQty)}</span>
                </p>
            </div>
        </div>
    );
}

/* ── Material tree (WBP_QuickCraftModal columns: Source · Input · Resource Acquired) ── */

function TreeRows({
    node,
    depth,
    byId,
    stationName,
    toggle,
    s,
}: {
    node: PlanNode;
    depth: number;
    byId: Map<string, CatalogEntry>;
    stationName: (key: string) => string;
    toggle: (id: string) => void;
    s: ReturnType<typeof useWorkshopStrings>;
}) {
    const { locale } = useI18n();
    const entry = byId.get(node.id);
    const source = node.cycle
        ? s.cycle
        : node.recipe && node.expanded
            ? `${stationName(node.recipe.station)}${node.recipe.level ? ` ${node.recipe.level}` : ""}`
            : s.looted;
    return (
        <>
            <li className="ar-ws-tree-row" style={{ ["--ar-depth" as string]: depth }}>
                <span className="ar-ws-tree-indent" aria-hidden="true" />
                {depth > 0 && node.craftable && !node.cycle ? (
                    <button
                        type="button"
                        className="ar-ws-tree-toggle"
                        aria-expanded={node.expanded}
                        aria-label={`${node.expanded ? s.collapse : s.expand} ${entry?.names[locale] ?? node.id}`}
                        onClick={() => toggle(node.id)}
                    >
                        <MaskIcon src={node.expanded ? UI_ICON.up : UI_ICON.down} size={14} />
                    </button>
                ) : (
                    <span className="ar-ws-tree-toggle ar-ws-tree-toggle--none" aria-hidden="true" />
                )}
                <LocalizedLink href={`/items/${node.id}`} className="flex min-w-0 flex-1 items-center gap-3 rounded-[6px] hover:bg-ar-layer-2" {...itemTooltipProps(Number(node.id))}>
                    <span className="ar-ws-tile40"><MiniTile entry={entry} /></span>
                    <span className="min-w-0 flex-1 type-ar-body font-bold leading-tight"><ItemName entry={entry} id={node.id} /></span>
                </LocalizedLink>
                <span className="w-24 shrink-0 text-right type-ar-details leading-tight text-ar-fg-muted sm:w-32" title={source}>{source}</span>
                <span className="w-16 shrink-0 text-right font-mono type-ar-body font-bold tabular-nums">×{formatNumber(node.need)}</span>
            </li>
            {node.children.map((child) => (
                <TreeRows key={child.key} node={child} depth={depth + 1} byId={byId} stationName={stationName} toggle={toggle} s={s} />
            ))}
        </>
    );
}

/* ── Page ── */

export default function CraftingClient({ data, catalog }: Props) {
    const { t } = useI18n();
    const s = useWorkshopStrings();
    const stationName = useStationName(data);
    const byId = useMemo(() => new Map(catalog.map((e) => [String(e.id), e])), [catalog]);
    const { locale } = useI18n();

    const stationRank = useMemo(() => {
        const order = new Map(data.stations.map((st, i) => [st.key, st.field ? 900 : i]));
        return (key: string) => order.get(key) ?? 999;
    }, [data.stations]);
    // Only recipes whose output is a catalog item (outfits etc. are not).
    const recipes = useMemo(() => data.recipes.filter((r) => byId.has(r.output)), [data.recipes, byId]);
    const index = useMemo(() => indexRecipes(recipes, stationRank), [recipes, stationRank]);

    const [station, setStation] = useState<string>(ALL);
    const [query, setQuery] = useState("");
    const [selected, setSelected] = useState<string | null>(null);
    const [crafts, setCrafts] = useState(1);
    const [expanded, setExpanded] = useState<Set<string>>(() => new Set());

    // Deep link: /crafting?item=<id> opens that item's default recipe.
    useEffect(() => {
        const id = new URLSearchParams(window.location.search).get("item");
        const r = id ? index.get(id)?.[0] : undefined;
        // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time read of the URL after hydration
        if (r) setSelected(r.offerId);
    }, [index]);

    const current = recipes.find((r) => r.offerId === selected) ?? null;
    const rootId = current?.output ?? null;
    const opts = useMemo(
        () => ({ recipes: index, choice: rootId && current ? { [rootId]: current.offerId } : NO_CHOICE, expanded, expandAll: false }),
        [index, rootId, current, expanded],
    );
    const tree = useMemo(() => (current && rootId ? buildTree(rootId, crafts * current.outQty, opts) : null), [current, rootId, crafts, opts]);
    const totals = useMemo(() => (current && rootId ? computeTotals(rootId, crafts * current.outQty, opts) : null), [current, rootId, crafts, opts]);
    const expandable = useMemo(() => (rootId ? craftableBelow(rootId, opts) : new Set<string>()), [rootId, opts]);
    const allExpanded = expandable.size > 0 && [...expandable].every((id) => expanded.has(id));

    const pick = (r: WorkshopRecipe) => {
        setSelected(r.offerId);
        const url = new URL(window.location.href);
        url.searchParams.set("item", r.output);
        window.history.replaceState(window.history.state, "", url);
        if (window.innerWidth < 1024) document.getElementById("craft-preview")?.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    const toggle = (id: string) =>
        setExpanded((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });

    const q = query.trim().toLowerCase();
    const sections = useMemo(() => {
        const keys = [...data.stations.map((st) => st.key), UPGRADE];
        return keys
            .filter((key) => station === ALL || station === key)
            .map((key) => ({
                key,
                recipes: recipes
                    .filter((r) => r.station === key)
                    .filter((r) => !q || (byId.get(r.output)?.names[locale] ?? "").toLowerCase().includes(q))
                    .sort((a, b) => (a.level ?? 0) - (b.level ?? 0) || (byId.get(a.output)?.tier ?? 0) - (byId.get(b.output)?.tier ?? 0)),
            }))
            .filter((sec) => sec.recipes.length > 0);
    }, [data.stations, recipes, station, q, byId, locale]);

    const counts = useMemo(() => {
        const m = new Map<string, number>();
        for (const r of recipes) m.set(r.station, (m.get(r.station) ?? 0) + 1);
        return m;
    }, [recipes]);
    const groupKey = NAV_GROUP_LABEL_KEYS[findNavInfo("/crafting")?.group.href ?? ""];
    const baseValue = totals?.base.reduce((sum, b) => sum + (data.sell[b.id] ?? 0) * b.qty, 0) ?? 0;
    const baseUnknown = totals?.base.some((b) => data.sell[b.id] === undefined) ?? false;
    const totalCrafts = totals?.steps.reduce((sum, st) => sum + st.crafts, 0) ?? 0;

    return (
        <MainLayout>
            <ItemTooltipLayer items={catalog} />
            <PageContainer>
                <div className="mx-auto max-w-[1600px] space-y-6">
                    <PageHeader
                        eyebrow={groupKey ? t(groupKey) : undefined}
                        title={t("navigation.items.crafting.label")}
                        description={t("navigation.items.crafting.description")}
                    />

                    {/* Station tabs (ST_Chambers ID_CHAMBERS_STATIONS_TITLE) */}
                    <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label={s.stations}>
                        {[{ key: ALL, label: s.all, n: recipes.length }, ...data.stations.map((st) => ({ key: st.key, label: st.names[locale], n: counts.get(st.key) ?? 0 })), { key: UPGRADE, label: s.upgrade, n: counts.get(UPGRADE) ?? 0 }]
                            .filter((tab) => tab.n > 0)
                            .map((tab) => (
                                <button
                                    key={tab.key}
                                    type="button"
                                    role="tab"
                                    aria-selected={station === tab.key}
                                    onClick={() => setStation(tab.key)}
                                    className={cn(
                                        "h-10 rounded-[4px] px-4 type-ar-button transition-colors",
                                        station === tab.key ? "bg-[#F9EEDF] text-[#090C19]" : "text-ar-fg-muted hover:bg-ar-layer-2 hover:text-ar-fg",
                                    )}
                                >
                                    {tab.label}
                                    <span className="ml-2 font-mono text-[0.85em] opacity-70">{tab.n}</span>
                                </button>
                            ))}
                    </div>

                    <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
                        {/* WBP_GeneratorScreenCraftTab: left column 512 — search + WBP_OfferGridWidget */}
                        <div className="min-w-0 space-y-5 lg:w-[calc(512px*var(--ar-scale))] lg:shrink-0">
                            <input
                                type="search"
                                value={query}
                                onChange={(e) => setQuery(e.currentTarget.value)}
                                placeholder={s.search}
                                aria-label={s.search}
                                className="ar-ws-search"
                            />
                            {sections.length === 0 && <p className="py-8 text-center type-ar-body text-ar-fg-muted">{s.noResults}</p>}
                            {sections.map((sec) => (
                                <section key={sec.key} aria-label={stationName(sec.key)}>
                                    <div className="ar-ws-trade-section-head type-ar-body text-ar-fg">
                                        <div className="flex items-center">
                                            {stationName(sec.key)}
                                            <span className="ml-auto font-mono type-ar-caption text-ar-fg-muted">{sec.recipes.length}</span>
                                        </div>
                                    </div>
                                    <ul className="ar-ws-offer-grid">
                                        {sec.recipes.map((r) => (
                                            <li key={r.offerId}>
                                                <button
                                                    type="button"
                                                    className="ar-ws-offer-btn"
                                                    aria-pressed={selected === r.offerId}
                                                    aria-label={byId.get(r.output)?.names[locale] ?? r.output}
                                                    onClick={() => pick(r)}
                                                    {...itemTooltipProps(Number(r.output))}
                                                >
                                                    <OfferTile recipe={r} entry={byId.get(r.output)} levelLabel={r.level ? `Lv${r.level}` : null} />
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                </section>
                            ))}
                        </div>

                        <div className="flex min-w-0 flex-1 flex-col gap-6">
                        <div className="flex flex-wrap items-start gap-6">
                        {/* WBP_ItemPurchasePreview 468 */}
                        <div id="craft-preview" className="w-full scroll-mt-20 sm:w-[calc(468px*var(--ar-scale))]">
                            {current ? (
                                <RecipePreview
                                    recipe={current}
                                    options={index.get(current.output) ?? [current]}
                                    onPickRecipe={(id) => setSelected(id)}
                                    crafts={crafts}
                                    setCrafts={setCrafts}
                                    byId={byId}
                                    stationName={stationName}
                                />
                            ) : (
                                <div className="ar-ws-purchase ar-ws-purchase--empty">
                                    <MaskIcon src={UI_ICON.crafting} size={48} className="opacity-40" />
                                    <p className="mt-3 type-ar-body opacity-70">{s.selectHint}</p>
                                </div>
                            )}
                        </div>

                        {/* Totals */}
                        {current && totals && (
                            <div className="min-w-[280px] flex-1 space-y-4">
                                <section className="ar-ws-panel" aria-label={s.baseMaterials}>
                                    <header className="ar-ws-panel-head">
                                        <h2 className="type-ar-h6">{s.baseMaterials}</h2>
                                        <span className="type-ar-details text-ar-fg-muted">{fmt(s.totalCrafts, { n: totalCrafts })}</span>
                                    </header>
                                    <ul className="ar-ws-result-grid">
                                        {totals.base.map((b) => {
                                            const e = byId.get(b.id);
                                            return (
                                                <li key={b.id}>
                                                    <LocalizedLink href={`/items/${b.id}`} className="ar-ws-result" {...itemTooltipProps(Number(b.id))}>
                                                        {e ? (
                                                            <ItemTile entry={e} quantity={b.qty} />
                                                        ) : (
                                                            <span className="ar-item-tile" />
                                                        )}
                                                        <span className="mt-1 line-clamp-2 text-center type-ar-caption"><ItemName entry={e} id={b.id} /></span>
                                                    </LocalizedLink>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                    <div className="ar-ws-panel-foot">
                                        <span className="type-ar-details text-ar-fg-muted">{s.baseValue}</span>
                                        <Coins value={baseValue} className="type-ar-body font-bold" />
                                        {baseUnknown && <span className="type-ar-caption text-[#FFBC13]" title={s.unknownHint}>{s.partial}</span>}
                                    </div>
                                </section>

                                <div className="grid gap-4">
                                    <section className="ar-ws-panel" aria-label={s.stationsNeeded}>
                                        <header className="ar-ws-panel-head"><h2 className="type-ar-h6">{s.stationsNeeded}</h2></header>
                                        <ul className="space-y-1 px-4 pb-4">
                                            {[...totals.stations].map(([key, level]) => (
                                                <li key={key} className="flex items-center gap-2 type-ar-body">
                                                    <MaskIcon src={UI_ICON.station} size={20} className="text-ar-fg-muted" />
                                                    {level ? fmt(s.benchLevel, { levelNum: level, stationName: stationName(key) }) : stationName(key)}
                                                </li>
                                            ))}
                                        </ul>
                                    </section>
                                    {totals.surplus.length > 0 && (
                                        <section className="ar-ws-panel" aria-label={s.leftovers}>
                                            <header className="ar-ws-panel-head"><h2 className="type-ar-h6">{s.leftovers}</h2></header>
                                            <ul className="space-y-1 px-4 pb-4">
                                                {totals.surplus.map((x) => (
                                                    <li key={x.id} className="flex items-center gap-2 type-ar-body">
                                                        <span className="min-w-0 flex-1 truncate"><ItemName entry={byId.get(x.id)} id={x.id} /></span>
                                                        <span className="font-mono font-bold">+{formatNumber(x.qty)}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </section>
                                    )}
                                </div>
                            </div>
                        )}
                        </div>

                        {/* Material breakdown (WBP_QuickCraftModal columns) */}
                        {current && tree && (
                                <section className="ar-ws-panel" aria-label={s.materialTree}>
                                    <header className="ar-ws-panel-head">
                                        <h2 className="type-ar-h6">{s.materialTree}</h2>
                                        {expandable.size > 0 && (
                                            <button
                                                type="button"
                                                className="ar-ws-chip-btn"
                                                onClick={() => setExpanded(allExpanded ? new Set() : new Set(expandable))}
                                            >
                                                {allExpanded ? s.collapseAll : s.expandAll}
                                            </button>
                                        )}
                                    </header>
                                    <div className="ar-ws-tree-cols type-ar-h6" aria-hidden="true">
                                        <span className="flex-1">{s.input}</span>
                                        <span className="w-24 text-right sm:w-32">{s.source}</span>
                                        <span className="w-16 text-right">{s.quantity}</span>
                                    </div>
                                    <ul className="ar-ws-tree">
                                        <TreeRows node={tree} depth={0} byId={byId} stationName={stationName} toggle={toggle} s={s} />
                                    </ul>
                                    <p className="px-4 pb-3 type-ar-caption text-ar-fg-subtle">{s.treeNote}</p>
                                </section>
                        )}
                        </div>
                    </div>

                    <p className="type-ar-caption text-ar-fg-subtle">
                        {fmt(s.sources, { version: data.version, date: data.serverDate ?? "—" })}
                    </p>
                </div>
            </PageContainer>
        </MainLayout>
    );
}
