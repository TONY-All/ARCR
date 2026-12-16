"use client";

/* /recycle — sell or recycle, after the 0.2.137.147 client.
   Block by block:
   - search / filters ........ md3 TextField, md3 Checkbox (18 box, 4 corners)
   - comparison list ......... list rows in a md3 Card filled (row height 56 × scale, faint
                               separators, H6 column heads); "可回收为" = WBP_InventoryTooltipRecycleTile
                               (40 tile on a SecondaryLight backplate, amount under it)
   - recycle list (right) .... WBP_ScrapNotificationWidget / WBP_SellNotificationWidget inside
                               WBP_NotificationTemplate: cream top (RoundedBox Primary, padding 40;
                               Title H3 bottom 16, Body bottom 16, SecondaryLight backplates
                               padding 16, TotalValueBox top 16) and the Secondary button bar
                               (padding 40). Titles and body text are the game's own strings
                               (ST_Inventory ID_INVENTORY_RECYCLE_*). */

import React, { useMemo, useState } from "react";
import LocalizedLink from "@/components/LocalizedLink";
import MainLayout from "@/components/MainLayout";
import { Button, Card, Checkbox, Icon, IconButton, PageContainer, PageHeader, TextField, cn } from "@/components/md3";
import { mdAdd, mdArrowDownward, mdArrowUpward, mdClose, mdSearch } from "@/components/md3/icons";
import { useI18n } from "@/contexts/I18nContext";
import type { CatalogEntry } from "@/lib/data/catalog";
import type { Qty, WorkshopData } from "@/lib/data/workshop";
import { NAV_GROUP_LABEL_KEYS, findNavInfo } from "@/lib/navigation";

import { ItemTile, TAG_TEXT, formatNumber } from "../items/item-visuals";
import { ItemTooltipLayer, itemTooltipProps } from "../items/ItemTooltip";
import { Coins, ItemName, MiniTile, QuantityStepper, fmt, useWorkshopStrings } from "../crafting/workshop-ui";

interface Props {
    data: WorkshopData;
    catalog: readonly CatalogEntry[];
}

type SortKey = "name" | "sell" | "recycle" | "diff";
type Strings = ReturnType<typeof useWorkshopStrings>;

interface Row {
    id: string;
    entry: CatalogEntry;
    sell: number | null;
    recycle: Qty[];
    salvage: Qty[];
    recycleValue: number | null;
    recycleUnknown: boolean;
    salvageValue: number | null;
    salvageUnknown: boolean;
    diff: number | null;
}

/** Output value at the outputs' sell prices; unknown when an output has no price. */
function valueOf(out: Qty[], sell: Record<string, number>): { value: number | null; unknown: boolean } {
    if (!out.length) return { value: null, unknown: false };
    let value = 0;
    let unknown = false;
    for (const o of out) {
        const p = sell[o.id];
        if (p === undefined) unknown = true;
        else value += p * o.qty;
    }
    return { value, unknown };
}

/** Tag (DESIGN 8.3: 24 high, 2px corners, caption caps). Sell and recycle are two equal
    answers, so both take the contrast tag; even takes the control fill. No amber: that is
    kept for a screen's one primary action. */
function Verdict({ diff, s }: { diff: number | null; s: Strings }) {
    if (diff === null) return <span className="type-ar-caption text-ar-fg-muted">—</span>;
    const even = diff === 0;
    return (
        <span
            className={cn(
                "inline-flex h-[var(--ar-h-tag)] items-center rounded-ar-xs px-1.5",
                TAG_TEXT,
                even ? "bg-ar-control text-ar-control-fg" : "bg-ar-contrast text-ar-contrast-fg",
            )}
        >
            {diff > 0 ? s.verdictRecycle : diff < 0 ? s.verdictSell : s.verdictEven}
        </span>
    );
}

/** WBP_InventoryTooltipRecycleTile per output: 40 tile (QualityBadgeScale 0: no badge), SecondaryLight backplate, amount under it. */
function Outputs({ out, byId }: { out: Qty[]; byId: Map<string, CatalogEntry> }) {
    return (
        <span className="flex w-max gap-[calc(4px*var(--ar-scale))]">
            {out.map((o) => (
                <LocalizedLink key={o.id} href={`/items/${o.id}`} className="ar-ws-recycle-tile focus-ring" {...itemTooltipProps(Number(o.id))}>
                    <span className="ar-ws-tile40"><MiniTile entry={byId.get(o.id)} badge={false} /></span>
                    <b>×{o.qty}</b>
                </LocalizedLink>
            ))}
        </span>
    );
}

function SortHead({
    k,
    label,
    align = "left",
    sort,
    setSort,
}: {
    k: SortKey;
    label: string;
    align?: "left" | "right";
    sort: { key: SortKey; desc: boolean };
    setSort: React.Dispatch<React.SetStateAction<{ key: SortKey; desc: boolean }>>;
}) {
    const active = sort.key === k;
    return (
        <th aria-sort={active ? (sort.desc ? "descending" : "ascending") : "none"} className={cn("px-2 py-2 font-[inherit]", align === "right" && "text-right")}>
            <button
                type="button"
                className={cn("focus-ring inline-flex items-center gap-1 rounded-ar-xs uppercase hover:text-ar-fg", active && "text-ar-fg")}
                onClick={() => setSort((prev) => ({ key: k, desc: prev.key === k ? !prev.desc : k !== "name" }))}
            >
                {label}
                {active && <Icon path={sort.desc ? mdArrowDownward : mdArrowUpward} size={16} />}
            </button>
        </th>
    );
}

function Unknown({ s }: { s: Strings }) {
    return <span className="type-ar-caption text-ar-fg-muted" title={s.unknownHint}>{s.unknown}</span>;
}

/** TotalValueBox: SecondaryLight backplate, padding 16, Body label left, WBP_CurrencyAmount right. */
function TotalRow({ label, value, note }: { label: string; value: number; note?: string | false }) {
    return (
        <div className="ar-ws-backplate">
            <p className="flex items-center gap-3 type-ar-body text-ar-fg">
                <span className="flex-1">{label}</span>
                <Coins value={value} size={20} className="font-bold" />
            </p>
            {note && <p className="mt-1 text-right type-ar-caption text-ar-fg-subtle">{note}</p>}
        </div>
    );
}

export default function RecycleClient({ data, catalog }: Props) {
    const { t, locale } = useI18n();
    const s = useWorkshopStrings();
    const byId = useMemo(() => new Map(catalog.map((e) => [String(e.id), e])), [catalog]);

    const rows = useMemo<Row[]>(() => {
        const out: Row[] = [];
        for (const entry of catalog) {
            const id = String(entry.id);
            const recycle = data.recycle[id] ?? [];
            const salvage = data.salvage[id] ?? [];
            const sell = data.sell[id] ?? null;
            if (!recycle.length && !salvage.length && sell === null) continue;
            const r = valueOf(recycle, data.sell);
            const sv = valueOf(salvage, data.sell);
            out.push({
                id,
                entry,
                sell,
                recycle,
                salvage,
                recycleValue: r.value,
                recycleUnknown: r.unknown,
                salvageValue: sv.value,
                salvageUnknown: sv.unknown,
                diff: r.value !== null && sell !== null ? r.value - sell : null,
            });
        }
        return out;
    }, [catalog, data]);

    const [query, setQuery] = useState("");
    const [onlyRecyclable, setOnlyRecyclable] = useState(true);
    const [showSalvage, setShowSalvage] = useState(false);
    const [sort, setSort] = useState<{ key: SortKey; desc: boolean }>({ key: "diff", desc: true });
    const [basket, setBasket] = useState<Record<string, number>>({});

    const q = query.trim().toLowerCase();
    const shown = useMemo(() => {
        const list = rows.filter((r) => (!onlyRecyclable || r.recycle.length > 0) && (!q || r.entry.names[locale].toLowerCase().includes(q)));
        const val = (r: Row): number | string | null =>
            sort.key === "name" ? r.entry.names[locale] : sort.key === "sell" ? r.sell : sort.key === "recycle" ? r.recycleValue : r.diff;
        return list.sort((a, b) => {
            const va = val(a), vb = val(b);
            // Unknowns always last.
            if (va === null || vb === null) return va === null ? (vb === null ? 0 : 1) : -1;
            const c = typeof va === "string" ? va.localeCompare(vb as string, locale) : va - (vb as number);
            return sort.desc ? -c : c;
        });
    }, [rows, onlyRecyclable, q, sort, locale]);

    const rowById = useMemo(() => new Map(rows.map((r) => [r.id, r])), [rows]);
    const basketRows = useMemo(
        () =>
            Object.entries(basket).flatMap(([id, n]) => {
                const r = rowById.get(id);
                return r ? [{ row: r, n }] : [];
            }),
        [basket, rowById],
    );
    const basketCount = basketRows.reduce((sum, b) => sum + b.n, 0);
    const basketOut = useMemo(() => {
        const m = new Map<string, number>();
        for (const { row, n } of basketRows) for (const o of row.recycle) m.set(o.id, (m.get(o.id) ?? 0) + o.qty * n);
        return [...m].map(([id, qty]) => ({ id, qty }));
    }, [basketRows]);
    const basketSell = basketRows.reduce((sum, b) => sum + (b.row.sell ?? 0) * b.n, 0);
    const basketSellUnknown = basketRows.some((b) => b.row.sell === null);
    const basketRecycle = valueOf(basketOut, data.sell);
    const basketNoRecycle = basketRows.some((b) => b.row.recycle.length === 0);

    const add = (id: string) => setBasket((prev) => ({ ...prev, [id]: Math.min(999, (prev[id] ?? 0) + 1) }));
    const setN = (id: string, n: number) => setBasket((prev) => ({ ...prev, [id]: n }));
    const remove = (id: string) =>
        setBasket((prev) => {
            const next = { ...prev };
            delete next[id];
            return next;
        });

    const groupKey = NAV_GROUP_LABEL_KEYS[findNavInfo("/recycle")?.group.href ?? ""];
    const numCell = "px-2 text-right tabular-nums whitespace-nowrap";
    return (
        <MainLayout>
            <ItemTooltipLayer items={catalog} />
            <PageContainer>
                <div className="mx-auto max-w-[1600px] space-y-6">
                    <PageHeader
                        eyebrow={groupKey ? t(groupKey) : undefined}
                        title={t("navigation.items.recycle.label")}
                        description={t("navigation.items.recycle.description")}
                    />

                    <div className="flex flex-col gap-8 xl:flex-row xl:items-start">
                        <div className="min-w-0 flex-1 space-y-4">
                            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                                <TextField
                                    icon={mdSearch}
                                    clearable
                                    value={query}
                                    onValueChange={setQuery}
                                    placeholder={s.search}
                                    aria-label={s.search}
                                    containerClassName="w-full max-w-[calc(512px*var(--ar-scale))]"
                                />
                                <Checkbox checked={onlyRecyclable} onCheckedChange={setOnlyRecyclable} label={s.onlyRecyclable} />
                                <Checkbox checked={showSalvage} onCheckedChange={setShowSalvage} label={s.showSalvage} />
                            </div>
                            <p className="border-b border-ar-line-faint pb-2 type-ar-h6 tabular-nums text-ar-fg-muted">{fmt(s.items, { n: shown.length })}</p>

                            <Card className="overflow-x-auto">
                                <table className="w-full border-collapse type-ar-details text-ar-fg">
                                    <thead className="type-ar-h6 text-ar-fg-muted">
                                        <tr className="border-b border-ar-line-faint text-left">
                                            <SortHead k="name" label={s.name} sort={sort} setSort={setSort} />
                                            <SortHead k="sell" label={s.sell} align="right" sort={sort} setSort={setSort} />
                                            <th className="px-2 py-2 font-[inherit]">{s.recyclesInto}</th>
                                            <SortHead k="recycle" label={s.recycleValue} align="right" sort={sort} setSort={setSort} />
                                            {showSalvage && <th className="px-2 py-2 font-[inherit]">{s.salvagesInto}</th>}
                                            {showSalvage && <th className="px-2 py-2 text-right font-[inherit]">{s.salvageValue}</th>}
                                            <SortHead k="diff" label={s.diff} align="right" sort={sort} setSort={setSort} />
                                            <th className="px-2 py-2 font-[inherit]">{s.verdict}</th>
                                            <th className="px-2 py-2"><span className="sr-only">{s.add}</span></th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-ar-line-faint">
                                        {shown.map((r) => (
                                            <tr key={r.id} className="h-[var(--ar-h-row)] transition-colors hover:bg-ar-layer-2">
                                                <td className="py-[calc(8px*var(--ar-scale))] pl-[calc(16px*var(--ar-scale))] pr-2">
                                                    <LocalizedLink
                                                        href={`/items/${r.id}`}
                                                        className="focus-ring flex min-w-[12rem] items-center gap-[calc(12px*var(--ar-scale))] rounded-ar-md"
                                                        {...itemTooltipProps(Number(r.id))}
                                                    >
                                                        <span className="ar-ws-tile48"><MiniTile entry={r.entry} /></span>
                                                        <span className="font-bold"><ItemName entry={r.entry} id={r.id} /></span>
                                                    </LocalizedLink>
                                                </td>
                                                <td className={numCell}>{r.sell !== null ? <Coins value={r.sell} /> : <Unknown s={s} />}</td>
                                                <td className="px-2 py-[calc(8px*var(--ar-scale))]">
                                                    {r.recycle.length ? <Outputs out={r.recycle} byId={byId} /> : <span className="text-ar-fg-muted">—</span>}
                                                </td>
                                                <td className={numCell}>
                                                    {r.recycleValue !== null ? (
                                                        <span className="inline-flex flex-col items-end">
                                                            <Coins value={r.recycleValue} />
                                                            {r.recycleUnknown && <span className="type-ar-caption text-ar-fg-muted" title={s.unknownHint}>{s.partial}</span>}
                                                        </span>
                                                    ) : (
                                                        <span className="text-ar-fg-muted">—</span>
                                                    )}
                                                </td>
                                                {showSalvage && (
                                                    <td className="px-2 py-[calc(8px*var(--ar-scale))]">
                                                        {r.salvage.length ? <Outputs out={r.salvage} byId={byId} /> : <span className="text-ar-fg-muted">—</span>}
                                                    </td>
                                                )}
                                                {showSalvage && (
                                                    <td className={numCell}>{r.salvageValue !== null ? <Coins value={r.salvageValue} /> : <span className="text-ar-fg-muted">—</span>}</td>
                                                )}
                                                <td className={cn(numCell, "font-bold")}>
                                                    {r.diff === null ? <span className="text-ar-fg-muted">—</span> : `${r.diff > 0 ? "+" : ""}${formatNumber(r.diff)}`}
                                                </td>
                                                <td className="px-2"><Verdict diff={r.diff} s={s} /></td>
                                                <td className="pl-2 pr-[calc(16px*var(--ar-scale))]">
                                                    <IconButton variant="tonal" size="xs" icon={mdAdd} label={`${s.add}: ${r.entry.names[locale]}`} tooltip={s.add} onClick={() => add(r.id)} />
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                                {shown.length === 0 && <p className="py-10 text-center type-ar-body text-ar-fg-muted">{s.noResults}</p>}
                            </Card>
                            <p className="type-ar-caption text-ar-fg-subtle">{s.recycleNote}</p>
                        </div>

                        {/* WBP_NotificationTemplate with the scrap / sell content. */}
                        <aside className="w-full shrink-0 xl:sticky xl:top-24 xl:w-[calc(500px*var(--ar-scale)+80px*var(--ar-scale))]" aria-label={s.basket}>
                            <div data-surface="card" className="rounded-t-ar-lg bg-ar-bg p-[calc(40px*var(--ar-scale))] text-ar-fg">
                                <h2 className="mb-[calc(16px*var(--ar-scale))] type-ar-h3">
                                    {basketCount > 0 ? fmt(s.recycleTitleMultiple, { 0: basketCount }) : s.basket}
                                </h2>
                                {basketRows.length === 0 ? (
                                    <p className="type-ar-body text-ar-fg-subtle">{s.basketEmpty}</p>
                                ) : (
                                    <div className="space-y-[calc(16px*var(--ar-scale))]">
                                        {/* The items chosen, with their amounts (WBP_AmountSelector at row size). */}
                                        <ul className="ar-ws-backplate divide-y divide-ar-line-faint">
                                            {basketRows.map(({ row, n }) => (
                                                <li key={row.id} className="flex items-center gap-[calc(8px*var(--ar-scale))] py-[calc(8px*var(--ar-scale))] first:pt-0 last:pb-0">
                                                    <span className="ar-ws-tile48"><MiniTile entry={row.entry} /></span>
                                                    <span className="min-w-0 flex-1 truncate type-ar-details font-bold"><ItemName entry={row.entry} id={row.id} /></span>
                                                    <QuantityStepper value={n} onChange={(v) => setN(row.id, v)} label={s.quantity} style={{ ["--ar-scale" as string]: "0.5" }} />
                                                    <IconButton size="xs" icon={mdClose} label={`${s.remove}: ${row.entry.names[locale]}`} tooltip={s.remove} onClick={() => remove(row.id)} />
                                                </li>
                                            ))}
                                        </ul>
                                        {/* ID_INVENTORY_RECYCLE_INFO + ScrapItemList (96 tiles, spacing 8). */}
                                        <p className="type-ar-body text-ar-fg">{fmt(s.recycleInfo, { 0: basketCount })}</p>
                                        <div className="ar-ws-backplate">
                                            {basketOut.length ? (
                                                <ul className="grid grid-cols-[repeat(auto-fill,calc(96px*var(--ar-scale)))] gap-[calc(8px*var(--ar-scale))]">
                                                    {basketOut.map((o) => {
                                                        const e = byId.get(o.id);
                                                        return (
                                                            <li key={o.id}>
                                                                <LocalizedLink href={`/items/${o.id}`} className="block rounded-ar-md" {...itemTooltipProps(Number(o.id))}>
                                                                    {e ? <ItemTile entry={e} quantity={o.qty} glow /> : `#${o.id} ×${o.qty}`}
                                                                </LocalizedLink>
                                                            </li>
                                                        );
                                                    })}
                                                </ul>
                                            ) : (
                                                <p className="type-ar-details text-ar-fg-muted">—</p>
                                            )}
                                        </div>
                                        <TotalRow label={s.sellAll} value={basketSell} note={basketSellUnknown && s.unknownHint} />
                                        <TotalRow label={s.recycleAll} value={basketRecycle.value ?? 0} note={(basketRecycle.unknown || basketNoRecycle) && s.partial} />
                                    </div>
                                )}
                            </div>
                            {/* Button bar: Secondary, padding 40, dark in both themes. */}
                            <div
                                data-surface="inverse"
                                className="flex flex-wrap items-center gap-[calc(24px*var(--ar-scale))] rounded-b-ar-lg bg-ar-bg p-[calc(40px*var(--ar-scale))] text-ar-fg shadow-[inset_0_0_0_1px_var(--ar-c-line-faint)]"
                            >
                                <span className="type-ar-h6 text-ar-fg-muted">{s.verdict}</span>
                                <Verdict diff={basketRows.length === 0 || basketSellUnknown ? null : (basketRecycle.value ?? 0) - basketSell} s={s} />
                                <Button variant="elevated" className="ml-auto" disabled={basketRows.length === 0} onClick={() => setBasket({})}>
                                    {s.clear}
                                </Button>
                            </div>
                        </aside>
                    </div>

                    <p className="type-ar-caption text-ar-fg-subtle">{fmt(s.sources, { version: data.version, date: data.serverDate ?? "—" })}</p>
                </div>
            </PageContainer>
        </MainLayout>
    );
}
