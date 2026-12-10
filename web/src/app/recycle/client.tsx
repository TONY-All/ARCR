"use client";

import React, { useMemo, useState } from "react";
import LocalizedLink from "@/components/LocalizedLink";
import MainLayout from "@/components/MainLayout";
import { PageContainer, PageHeader, cn } from "@/components/md3";
import { useI18n } from "@/contexts/I18nContext";
import type { CatalogEntry } from "@/lib/data/catalog";
import type { Qty, WorkshopData } from "@/lib/data/workshop";
import { NAV_GROUP_LABEL_KEYS, findNavInfo } from "@/lib/navigation";

import { ItemTile, formatNumber } from "../items/item-visuals";
import { ItemTooltipLayer, itemTooltipProps } from "../items/ItemTooltip";
import { Coins, ItemName, MaskIcon, MiniTile, QuantityStepper, UI_ICON, fmt, useWorkshopStrings } from "../crafting/workshop-ui";

interface Props {
    data: WorkshopData;
    catalog: readonly CatalogEntry[];
}

type SortKey = "name" | "sell" | "recycle" | "diff";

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

function Verdict({ diff, s }: { diff: number | null; s: ReturnType<typeof useWorkshopStrings> }) {
    if (diff === null) return <span className="type-ar-caption text-ar-fg-subtle">—</span>;
    if (diff > 0) return <span className="ar-ws-verdict ar-ws-verdict--recycle">{s.verdictRecycle}</span>;
    if (diff < 0) return <span className="ar-ws-verdict ar-ws-verdict--sell">{s.verdictSell}</span>;
    return <span className="ar-ws-verdict ar-ws-verdict--even">{s.verdictEven}</span>;
}

function Outputs({ out, byId }: { out: Qty[]; byId: Map<string, CatalogEntry> }) {
    return (
        <span className="ar-ws-out">
            {out.map((o) => (
                <LocalizedLink key={o.id} href={`/items/${o.id}`} className="ar-ws-out-item ar-ws-tile32" {...itemTooltipProps(Number(o.id))}>
                    <MiniTile entry={byId.get(o.id)} />
                    <b>{o.qty}</b>
                </LocalizedLink>
            ))}
        </span>
    );
}

function SortHead({
    k,
    label,
    className,
    sort,
    setSort,
}: {
    k: SortKey;
    label: string;
    className?: string;
    sort: { key: SortKey; desc: boolean };
    setSort: React.Dispatch<React.SetStateAction<{ key: SortKey; desc: boolean }>>;
}) {
    return (
        <th aria-sort={sort.key === k ? (sort.desc ? "descending" : "ascending") : "none"} className={className}>
            <button type="button" onClick={() => setSort((prev) => ({ key: k, desc: prev.key === k ? !prev.desc : k !== "name" }))}>
                {label}
                {sort.key === k && <MaskIcon src={sort.desc ? UI_ICON.down : UI_ICON.up} size={12} />}
            </button>
        </th>
    );
}

function Unknown({ s }: { s: ReturnType<typeof useWorkshopStrings> }) {
    return <span className="type-ar-caption text-[#FFBC13]" title={s.unknownHint}>{s.unknown}</span>;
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

                    <div className="flex flex-col gap-6 xl:flex-row xl:items-start">
                        <div className="min-w-0 flex-1 space-y-4">
                            <div className="flex flex-wrap items-center gap-3">
                                <input
                                    type="search"
                                    value={query}
                                    onChange={(e) => setQuery(e.currentTarget.value)}
                                    placeholder={s.search}
                                    aria-label={s.search}
                                    className="ar-ws-search max-w-sm"
                                />
                                <label className="inline-flex cursor-pointer items-center gap-2 type-ar-body">
                                    <input type="checkbox" checked={onlyRecyclable} onChange={(e) => setOnlyRecyclable(e.currentTarget.checked)} className="size-4 accent-[#FFBC13]" />
                                    {s.onlyRecyclable}
                                </label>
                                <label className="inline-flex cursor-pointer items-center gap-2 type-ar-body">
                                    <input type="checkbox" checked={showSalvage} onChange={(e) => setShowSalvage(e.currentTarget.checked)} className="size-4 accent-[#FFBC13]" />
                                    {s.showSalvage}
                                </label>
                                <span className="ml-auto type-ar-details text-ar-fg-muted">{fmt(s.items, { n: shown.length })}</span>
                            </div>

                            <div className="ar-ws-panel overflow-x-auto">
                                <table className="ar-ws-table type-ar-body">
                                    <thead className="type-ar-h6">
                                        <tr>
                                            <SortHead k="name" label={s.name} sort={sort} setSort={setSort} />
                                            <SortHead k="sell" label={s.sell} className="ar-ws-num" sort={sort} setSort={setSort} />
                                            <th>{s.recyclesInto}</th>
                                            <SortHead k="recycle" label={s.recycleValue} className="ar-ws-num" sort={sort} setSort={setSort} />
                                            {showSalvage && <th>{s.salvagesInto}</th>}
                                            {showSalvage && <th className="ar-ws-num">{s.salvageValue}</th>}
                                            <SortHead k="diff" label={s.diff} className="ar-ws-num" sort={sort} setSort={setSort} />
                                            <th>{s.verdict}</th>
                                            <th><span className="sr-only">{s.add}</span></th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {shown.map((r) => (
                                            <tr key={r.id}>
                                                <td>
                                                    <LocalizedLink href={`/items/${r.id}`} className="flex min-w-[12rem] items-center gap-3" {...itemTooltipProps(Number(r.id))}>
                                                        <span className="ar-ws-tile40"><MiniTile entry={r.entry} /></span>
                                                        <span className="font-bold"><ItemName entry={r.entry} id={r.id} /></span>
                                                    </LocalizedLink>
                                                </td>
                                                <td className="ar-ws-num">{r.sell !== null ? <Coins value={r.sell} /> : <Unknown s={s} />}</td>
                                                <td>{r.recycle.length ? <Outputs out={r.recycle} byId={byId} /> : <span className="text-ar-fg-subtle">—</span>}</td>
                                                <td className="ar-ws-num">
                                                    {r.recycleValue !== null ? (
                                                        <span className="inline-flex flex-col items-end">
                                                            <Coins value={r.recycleValue} />
                                                            {r.recycleUnknown && <span className="type-ar-caption text-[#FFBC13]" title={s.unknownHint}>{s.partial}</span>}
                                                        </span>
                                                    ) : (
                                                        <span className="text-ar-fg-subtle">—</span>
                                                    )}
                                                </td>
                                                {showSalvage && <td>{r.salvage.length ? <Outputs out={r.salvage} byId={byId} /> : <span className="text-ar-fg-subtle">—</span>}</td>}
                                                {showSalvage && (
                                                    <td className="ar-ws-num">
                                                        {r.salvageValue !== null ? <Coins value={r.salvageValue} /> : <span className="text-ar-fg-subtle">—</span>}
                                                    </td>
                                                )}
                                                <td className={cn("ar-ws-num font-mono font-bold", r.diff !== null && r.diff > 0 && "text-[#F9EEDF]", r.diff !== null && r.diff < 0 && "text-[#FFBC13]")}>
                                                    {r.diff === null ? "—" : `${r.diff > 0 ? "+" : ""}${formatNumber(r.diff)}`}
                                                </td>
                                                <td><Verdict diff={r.diff} s={s} /></td>
                                                <td>
                                                    <button type="button" className="ar-ws-add" onClick={() => add(r.id)} aria-label={`${s.add}: ${r.entry.names[locale]}`} title={s.add}>
                                                        <MaskIcon src={UI_ICON.plus} size={14} />
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                                {shown.length === 0 && <p className="py-10 text-center text-ar-fg-muted">{s.noResults}</p>}
                            </div>
                            <p className="type-ar-caption text-ar-fg-subtle">{s.recycleNote}</p>
                        </div>

                        {/* The game's recycle confirmation (ST_Inventory ID_INVENTORY_RECYCLE_*), as a WBP_ItemPurchasePreview panel */}
                        <aside className="w-full shrink-0 xl:sticky xl:top-24 xl:w-[calc(468px*var(--ar-scale))]">
                            <div className="ar-ws-purchase">
                                <div className="ar-ws-purchase-body">
                                    <div className="flex items-center gap-2">
                                        <h2 className="type-ar-h4">{basketCount > 0 ? fmt(s.recycleTitleMultiple, { 0: basketCount }) : s.basket}</h2>
                                        {basketRows.length > 0 && (
                                            <button type="button" className="ml-auto type-ar-details font-bold underline-offset-2 hover:underline" onClick={() => setBasket({})}>
                                                {s.clear}
                                            </button>
                                        )}
                                    </div>
                                    {basketRows.length === 0 && <p className="mt-2 type-ar-body opacity-70">{s.basketEmpty}</p>}
                                </div>
                                {basketRows.length > 0 && (
                                    <>
                                        <div className="ar-ws-purchase-section">
                                            <ul className="space-y-2">
                                                {basketRows.map(({ row, n }) => (
                                                    <li key={row.id} className="flex items-center gap-2">
                                                        <span className="ar-ws-tile40"><MiniTile entry={row.entry} /></span>
                                                        <span className="min-w-0 flex-1 truncate type-ar-details font-bold"><ItemName entry={row.entry} id={row.id} /></span>
                                                        <QuantityStepper value={n} onChange={(v) => setN(row.id, v)} label={s.quantity} small />
                                                        <button type="button" onClick={() => remove(row.id)} aria-label={`${s.remove}: ${row.entry.names[locale]}`} className="grid size-6 place-items-center rounded-full hover:bg-[#CEC1B0]">
                                                            <MaskIcon src={UI_ICON.cross} size={12} />
                                                        </button>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                        <div className="ar-ws-purchase-section">
                                            <p className="type-ar-body">{fmt(s.recycleInfo, { 0: basketCount })}</p>
                                            <div className="ar-ws-purchase-divider" />
                                            {basketOut.length ? (
                                                <ul className="flex flex-wrap gap-2">
                                                    {basketOut.map((o) => (
                                                        <li key={o.id}>
                                                            <LocalizedLink href={`/items/${o.id}`} className="ar-ws-tile64 block" {...itemTooltipProps(Number(o.id))}>
                                                                {byId.get(o.id) ? <ItemTile entry={byId.get(o.id)!} quantity={o.qty} /> : `#${o.id} ×${o.qty}`}
                                                            </LocalizedLink>
                                                        </li>
                                                    ))}
                                                </ul>
                                            ) : (
                                                <p className="type-ar-details opacity-70">—</p>
                                            )}
                                        </div>
                                        <div className="ar-ws-purchase-section space-y-2">
                                            <p className="flex items-center gap-2 type-ar-body">
                                                <span className="flex-1">{s.sellAll}</span>
                                                <Coins value={basketSell} className="font-bold" />
                                            </p>
                                            {basketSellUnknown && <p className="text-right type-ar-caption text-[#9a6b00]">{s.unknownHint}</p>}
                                            <p className="flex items-center gap-2 type-ar-body">
                                                <span className="flex-1">{s.recycleAll}</span>
                                                <Coins value={basketRecycle.value ?? 0} className="font-bold" />
                                            </p>
                                            {(basketRecycle.unknown || basketNoRecycle) && <p className="text-right type-ar-caption text-[#9a6b00]">{s.partial}</p>}
                                            <div className="flex items-center justify-between pt-1">
                                                <span className="type-ar-h6">{s.verdict}</span>
                                                <Verdict diff={basketSellUnknown ? null : (basketRecycle.value ?? 0) - basketSell} s={s} />
                                            </div>
                                        </div>
                                    </>
                                )}
                            </div>
                        </aside>
                    </div>

                    <p className="type-ar-caption text-ar-fg-subtle">{fmt(s.sources, { version: data.version, date: data.serverDate ?? "—" })}</p>
                </div>
            </PageContainer>
        </MainLayout>
    );
}
