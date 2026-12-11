"use client";

/* /crafting — the workbench screen of the 0.2.137.147 client, as a calculator.
   Block by block (widget trees exported from the CN package):
   - station tabs ............ md3 Tabs (ar-tabs: 40 high, selected = fg text + 2px frame, no glow)
   - search .................. md3 TextField (56 pill, c-field, 1px line, 2px on focus)
   - left column 512 ......... WBP_GeneratorScreenCraftTab SizeBox 512 → WBP_OfferGridWidget
                               (EmbarkTileView 152 × 96, spacing 8) of WBP_OfferTile
   - right card 468 .......... WBP_ItemPurchasePreview (RoundedBox Primary, padding 24:
                               WBP_ItemCategory · H4 name · Body description) with
                               WBP_PurchaseBase in its ActionSlot (SecondaryPale sections:
                               "需要资源" H6 + divider + WBP_CostItem rows; WBP_AmountSelector)
   - material breakdown ...... WBP_QuickCraftModal's columns (来源 / 输入) as list rows
   - totals .................. site panels (md3 Card filled), item tiles as in the stash grid */

import React, { useCallback, useEffect, useMemo, useState } from "react";
import LocalizedLink from "@/components/LocalizedLink";
import MainLayout from "@/components/MainLayout";
import { Button, Card, Icon, IconButton, PageContainer, PageHeader, SegmentedButton, Tabs, TextField, cn } from "@/components/md3";
import { mdBuild, mdDeployedCode, mdKeyboardArrowDown, mdKeyboardArrowUp, mdLock, mdSearch } from "@/components/md3/icons";
import { useI18n } from "@/contexts/I18nContext";
import type { CatalogEntry } from "@/lib/data/catalog";
import type { WorkshopData, WorkshopRecipe } from "@/lib/data/workshop";
import { NAV_GROUP_LABEL_KEYS, findNavInfo } from "@/lib/navigation";

import { ItemTile, formatNumber } from "../items/item-visuals";
import { ItemTooltipLayer, itemTooltipProps } from "../items/ItemTooltip";
import { buildTree, computeTotals, craftableBelow, indexRecipes, type PlanNode } from "./plan";
import { Coins, CostRow, ItemCategoryTags, ItemName, MiniTile, QuantityStepper, fmt, useWorkshopStrings } from "./workshop-ui";

interface Props {
    data: WorkshopData;
    catalog: readonly CatalogEntry[];
}

const UPGRADE = "upgrade";
/** Intermediates use their default recipe (workshop bench first, lowest level). */
const NO_CHOICE: Record<string, string> = {};
const ALL = "*";
const TILE_SOUND = "UI.Sound.Button.Small";
const TILE_HOVER_SOUND = "UI.Sound.Button.Highlight";

function useStationName(data: WorkshopData) {
    const { locale } = useI18n();
    const s = useWorkshopStrings();
    const byKey = useMemo(() => new Map(data.stations.map((st) => [st.key, st])), [data.stations]);
    return useCallback(
        (key: string) => (key === UPGRADE ? s.upgrade : byKey.get(key)?.names[locale] ?? key),
        [byKey, locale, s.upgrade],
    );
}

/* ── WBP_OfferTile: WBP_InventoryTileAndBorderWidget 152 × 96. ContentArea: status icons
   top-right (padding 4, 20 each; LockIcon for a recipe that needs a blueprint). BottomBar:
   TypeIcon 20 · AmountTextBlock (Details, the output amount) · fill · CostSection (empty
   on the workbench). ── */

function OfferTile({ recipe, entry }: { recipe: WorkshopRecipe; entry: CatalogEntry | undefined }) {
    return (
        <span className={cn("ar-item-tile ar-ws-offer-tile", `ar-rarity-${entry?.tier ?? 0}`, entry?.category === "blueprint" && "ar-item-tile--grid")}>
            {entry?.category === "blueprint" && <span className="ar-item-tile-grid" aria-hidden="true" />}
            {entry?.iconUrl && <img src={entry.iconUrl} alt="" loading="lazy" decoding="async" draggable={false} />}
            {(recipe.blueprint || recipe.lockedUnknown) && (
                <span className="ar-ws-offer-status" aria-hidden="true">
                    <span style={{ ["--ar-mask" as string]: `url("${mdLock}")` }} />
                </span>
            )}
            <span className="ar-item-tile-bar">
                {entry?.typeIconUrl ? (
                    <span className="ar-item-tile-type" style={{ ["--ar-type-icon" as string]: `url("${entry.typeIconUrl}")` }} />
                ) : (
                    <span className="ar-item-tile-type ar-item-tile-type--none" />
                )}
                {recipe.outQty > 1 && <span className="ar-ws-offer-text">×{recipe.outQty}</span>}
            </span>
            <span className="ar-item-tile-edge" aria-hidden="true" />
        </span>
    );
}

/* ── WBP_ItemPurchasePreview + WBP_PurchaseBase ── */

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
    const blueprint = recipe.blueprint ? byId.get(recipe.blueprint) : undefined;
    const benchText = (r: WorkshopRecipe) =>
        r.level ? fmt(s.benchLevel, { levelNum: r.level, stationName: stationName(r.station) }) : stationName(r.station);

    return (
        <Card variant="elevated" className="ar-ws-preview">
            <div className="ar-ws-preview-body">
                {entry && <div className="mb-[calc(8px*var(--ar-scale))]"><ItemCategoryTags entry={entry} /></div>}
                <h2 className="mb-[calc(8px*var(--ar-scale))] type-ar-h4 text-ar-fg">
                    <LocalizedLink href={`/items/${recipe.output}`} className="focus-ring rounded-ar-xs underline-offset-4 hover:underline">
                        <ItemName entry={entry} id={recipe.output} />
                    </LocalizedLink>
                    {recipe.outQty > 1 && <span className="ml-2 tabular-nums">×{recipe.outQty}</span>}
                </h2>
                {entry?.schemaNotes[locale] && (
                    <p className="mb-[calc(12px*var(--ar-scale))] max-w-[calc(420px*var(--ar-scale))] type-ar-body text-ar-fg-subtle">{entry.schemaNotes[locale]}</p>
                )}

                {/* Where it is made (ID_CHAMBERS_BENCH_TYPE_NOTIF) and what unlocks it. */}
                <ul className="mt-[calc(8px*var(--ar-scale))] space-y-[calc(8px*var(--ar-scale))] type-ar-details text-ar-fg">
                    <li className="flex items-center gap-2">
                        <Icon path={mdDeployedCode} size={20} className="text-ar-fg-muted" />
                        {benchText(recipe)}
                    </li>
                    {recipe.blueprint && (
                        <li className="flex items-center gap-2">
                            <Icon path={mdLock} size={20} className="text-ar-fg-muted" />
                            <span>
                                {s.blueprint}：
                                {blueprint ? (
                                    <LocalizedLink
                                        href={`/items/${recipe.blueprint}`}
                                        className="focus-ring rounded-ar-xs font-bold underline-offset-2 hover:underline"
                                        {...itemTooltipProps(Number(recipe.blueprint))}
                                    >
                                        <ItemName entry={blueprint} id={recipe.blueprint} />
                                    </LocalizedLink>
                                ) : (
                                    `#${recipe.blueprint}`
                                )}
                            </span>
                        </li>
                    )}
                    {recipe.lockedUnknown && (
                        <li className="flex items-center gap-2 text-ar-fg-muted">
                            <Icon path={mdLock} size={20} />
                            {s.lockedUnknown}
                        </li>
                    )}
                </ul>

                {options.length > 1 && (
                    <div className="mt-[calc(16px*var(--ar-scale))]">
                        <p className="mb-[calc(8px*var(--ar-scale))] type-ar-h6 text-ar-fg">{s.recipeOption}</p>
                        <SegmentedButton
                            density={-2}
                            aria-label={s.recipeOption}
                            value={recipe.offerId}
                            onValueChange={(v) => onPickRecipe(v)}
                            options={options.map((r) => ({ value: r.offerId, label: `${stationName(r.station)}${r.level ? ` ${r.level}` : ""}` }))}
                        />
                    </div>
                )}
            </div>

            {/* ItemAmountsSection */}
            <div className="ar-ws-purchase-section">
                <p className="ar-ws-purchase-head type-ar-h6 text-ar-fg">{s.requiredResources}</p>
                <div className="ar-ws-purchase-divider" />
                <ul className="ar-ws-purchase-list">
                    {recipe.inputs.map((input) => (
                        <CostRow key={input.id} id={input.id} qty={input.qty * crafts} entry={byId.get(input.id)} />
                    ))}
                </ul>
            </div>

            {/* Amount section: WBP_AmountSelector, then what that many crafts yield. */}
            <div className="ar-ws-purchase-section ar-ws-purchase-amount">
                <QuantityStepper value={crafts} onChange={setCrafts} label={s.quantity} className="mb-[calc(16px*var(--ar-scale))]" />
                <p className="type-ar-details text-ar-fg">
                    {fmt(s.crafts, { n: crafts })}
                    <span className="mx-1.5 text-ar-fg-muted">→</span>
                    <span className="font-bold tabular-nums">×{formatNumber(crafts * recipe.outQty)}</span>
                </p>
            </div>
        </Card>
    );
}

/* ── Material breakdown rows ── */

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
    const name = entry?.names[locale] ?? node.id;
    return (
        <>
            <li className="ar-ws-row" style={{ ["--ar-depth" as string]: depth }}>
                <span className="ar-ws-tree-indent" aria-hidden="true" />
                <span className="ar-ws-toggle-slot">
                    {depth > 0 && node.craftable && !node.cycle && (
                        <IconButton
                            size="xs"
                            icon={node.expanded ? mdKeyboardArrowUp : mdKeyboardArrowDown}
                            label={`${node.expanded ? s.collapse : s.expand} ${name}`}
                            tooltip={false}
                            aria-expanded={node.expanded}
                            onClick={() => toggle(node.id)}
                        />
                    )}
                </span>
                <LocalizedLink
                    href={`/items/${node.id}`}
                    className="focus-ring flex min-w-0 flex-1 items-center gap-[calc(12px*var(--ar-scale))] rounded-ar-md text-ar-fg"
                    {...itemTooltipProps(Number(node.id))}
                >
                    <span className="ar-ws-tile48"><MiniTile entry={entry} /></span>
                    <span className="min-w-0 flex-1 type-ar-details font-bold"><ItemName entry={entry} id={node.id} /></span>
                </LocalizedLink>
                <span className="w-24 shrink-0 text-right type-ar-details text-ar-fg-muted sm:w-36">{source}</span>
                <span className="w-16 shrink-0 text-right type-ar-details font-bold tabular-nums text-ar-fg">×{formatNumber(node.need)}</span>
            </li>
            {node.children.map((child) => (
                <TreeRows key={child.key} node={child} depth={depth + 1} byId={byId} stationName={stationName} toggle={toggle} s={s} />
            ))}
        </>
    );
}

/* ── Page ── */

export default function CraftingClient({ data, catalog }: Props) {
    const { t, locale } = useI18n();
    const s = useWorkshopStrings();
    const stationName = useStationName(data);
    const byId = useMemo(() => new Map(catalog.map((e) => [String(e.id), e])), [catalog]);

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
        // The preview sits at the top of the right column: bring it back when it is out of view.
        const preview = document.getElementById("craft-preview");
        if (preview && (window.innerWidth < 1024 || preview.getBoundingClientRect().top < 0)) {
            preview.scrollIntoView({ behavior: "smooth", block: "start" });
        }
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
    const tabs = [
        { value: ALL, label: s.all },
        ...data.stations.filter((st) => (counts.get(st.key) ?? 0) > 0).map((st) => ({ value: st.key, label: st.names[locale] })),
        ...((counts.get(UPGRADE) ?? 0) > 0 ? [{ value: UPGRADE, label: s.upgrade }] : []),
    ];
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

                    <div className="space-y-4">
                        <Tabs scrollable aria-label={s.stations} items={tabs} value={station} onValueChange={setStation} />
                        <TextField
                            icon={mdSearch}
                            clearable
                            value={query}
                            onValueChange={setQuery}
                            placeholder={s.search}
                            aria-label={s.search}
                            containerClassName="max-w-[calc(512px*var(--ar-scale))]"
                        />
                    </div>

                    <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
                        {/* WBP_GeneratorScreenCraftTab: left SizeBox 512 with the offer grid. */}
                        <div className="min-w-0 space-y-6 lg:w-[calc(512px*var(--ar-scale))] lg:shrink-0">
                            {sections.length === 0 && <p className="py-8 text-center type-ar-body text-ar-fg-muted">{s.noResults}</p>}
                            {sections.map((sec) => (
                                <section key={sec.key} aria-label={stationName(sec.key)}>
                                    <h2 className="ar-ws-section-head type-ar-body text-ar-fg">
                                        <span className="flex items-baseline">
                                            {stationName(sec.key)}
                                            <span className="ml-auto type-ar-caption tabular-nums text-ar-fg-muted">{sec.recipes.length}</span>
                                        </span>
                                    </h2>
                                    <ul className="ar-ws-offer-grid" data-shortcut-grid="true">
                                        {sec.recipes.map((r) => (
                                            <li key={r.offerId}>
                                                <button
                                                    type="button"
                                                    className="ar-ws-offer-btn ar-glow focus-ring"
                                                    aria-pressed={selected === r.offerId}
                                                    aria-label={byId.get(r.output)?.names[locale] ?? r.output}
                                                    data-shortcut-item="true"
                                                    data-ar-sound={TILE_SOUND}
                                                    data-ar-hover-sound={TILE_HOVER_SOUND}
                                                    onClick={() => pick(r)}
                                                    {...itemTooltipProps(Number(r.output))}
                                                >
                                                    <OfferTile recipe={r} entry={byId.get(r.output)} />
                                                    <span className="ar-glow-fx" aria-hidden="true" />
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                </section>
                            ))}
                        </div>

                        <div className="flex min-w-0 flex-1 flex-col gap-6">
                            <div className="flex flex-col gap-6 xl:flex-row xl:items-start">
                                {/* WBP_ItemPurchasePreview, 468 wide */}
                                <div id="craft-preview" className="w-full shrink-0 scroll-mt-20 sm:w-[calc(468px*var(--ar-scale))]">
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
                                        <Card variant="elevated" className="flex min-h-[calc(320px*var(--ar-scale))] flex-col items-center justify-center p-6 text-center">
                                            <Icon path={mdBuild} size={48} className="text-ar-fg-muted" />
                                            <p className="mt-3 type-ar-body text-ar-fg-subtle">{s.selectHint}</p>
                                        </Card>
                                    )}
                                </div>

                                {current && totals && (
                                    <div className="flex min-w-0 flex-1 flex-col gap-6">
                                        <Card aria-label={s.baseMaterials}>
                                            <header className="ar-ws-panel-head">
                                                <h2 className="type-ar-h6 text-ar-fg">{s.baseMaterials}</h2>
                                                <span className="type-ar-details text-ar-fg-muted">{fmt(s.totalCrafts, { n: totalCrafts })}</span>
                                            </header>
                                            <ul className="ar-ws-result-grid">
                                                {totals.base.map((b) => {
                                                    const e = byId.get(b.id);
                                                    return (
                                                        <li key={b.id} className="min-w-0">
                                                            <LocalizedLink
                                                                href={`/items/${b.id}`}
                                                                className="flex w-full min-w-0 flex-col gap-1.5 rounded-ar-md text-ar-fg"
                                                                data-ar-sound={TILE_SOUND}
                                                                data-ar-hover-sound={TILE_HOVER_SOUND}
                                                                {...itemTooltipProps(Number(b.id))}
                                                            >
                                                                {e ? <ItemTile entry={e} quantity={b.qty} fluid glow /> : <span className="ar-item-tile aspect-square h-auto w-full" />}
                                                                <span className="line-clamp-2 min-h-[2.6em] px-0.5 type-ar-caption font-bold leading-[1.3]">
                                                                    <ItemName entry={e} id={b.id} />
                                                                </span>
                                                            </LocalizedLink>
                                                        </li>
                                                    );
                                                })}
                                            </ul>
                                            <div className="ar-ws-panel-foot">
                                                <span className="type-ar-details text-ar-fg-muted">{s.baseValue}</span>
                                                <Coins value={baseValue} className="type-ar-details font-bold text-ar-fg" />
                                                {baseUnknown && <span className="type-ar-caption text-ar-fg-muted" title={s.unknownHint}>{s.partial}</span>}
                                            </div>
                                        </Card>

                                        <Card aria-label={s.stationsNeeded}>
                                            <header className="ar-ws-panel-head"><h2 className="type-ar-h6 text-ar-fg">{s.stationsNeeded}</h2></header>
                                            <ul>
                                                {[...totals.stations].map(([key, level]) => (
                                                    <li key={key} className="ar-ws-row type-ar-details text-ar-fg">
                                                        <Icon path={mdDeployedCode} size={20} className="text-ar-fg-muted" />
                                                        {level ? fmt(s.benchLevel, { levelNum: level, stationName: stationName(key) }) : stationName(key)}
                                                    </li>
                                                ))}
                                            </ul>
                                        </Card>

                                        {totals.surplus.length > 0 && (
                                            <Card aria-label={s.leftovers}>
                                                <header className="ar-ws-panel-head"><h2 className="type-ar-h6 text-ar-fg">{s.leftovers}</h2></header>
                                                <ul>
                                                    {totals.surplus.map((x) => (
                                                        <li key={x.id} className="ar-ws-row type-ar-details text-ar-fg">
                                                            <span className="ar-ws-tile40"><MiniTile entry={byId.get(x.id)} /></span>
                                                            <span className="min-w-0 flex-1"><ItemName entry={byId.get(x.id)} id={x.id} /></span>
                                                            <span className="font-bold tabular-nums">+{formatNumber(x.qty)}</span>
                                                        </li>
                                                    ))}
                                                </ul>
                                            </Card>
                                        )}
                                    </div>
                                )}
                            </div>

                            {current && tree && (
                                <Card aria-label={s.materialTree}>
                                    <header className="ar-ws-panel-head">
                                        <h2 className="type-ar-h6 text-ar-fg">{s.materialTree}</h2>
                                        {expandable.size > 0 && (
                                            <Button
                                                variant="tonal"
                                                size="s"
                                                icon={allExpanded ? mdKeyboardArrowUp : mdKeyboardArrowDown}
                                                onClick={() => setExpanded(allExpanded ? new Set() : new Set(expandable))}
                                            >
                                                {allExpanded ? s.collapseAll : s.expandAll}
                                            </Button>
                                        )}
                                    </header>
                                    {/* Column heads: ST_Offers ID_OFFERS_QUICK_CRAFT_INPUT / SOURCE, H6 */}
                                    <div className="ar-ws-row type-ar-h6 text-ar-fg-muted" aria-hidden="true">
                                        <span className="ar-ws-toggle-slot" />
                                        <span className="flex-1">{s.input}</span>
                                        <span className="w-24 text-right sm:w-36">{s.source}</span>
                                        <span className="w-16 text-right">{s.quantity}</span>
                                    </div>
                                    <ul className="border-t border-ar-line-faint">
                                        <TreeRows node={tree} depth={0} byId={byId} stationName={stationName} toggle={toggle} s={s} />
                                    </ul>
                                    <p className="ar-ws-panel-foot type-ar-caption text-ar-fg-subtle">{s.treeNote}</p>
                                </Card>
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
