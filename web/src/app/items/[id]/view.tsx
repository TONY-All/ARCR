"use client";

import React, { useEffect } from "react";
import LocalizedLink from "@/components/LocalizedLink";
import MainLayout from "@/components/MainLayout";
import { PageContainer, PageHeader, cn } from "@/components/md3";
import { useBreadcrumb } from "@/contexts/BreadcrumbContext";
import { useI18n } from "@/contexts/I18nContext";
import type { DataSource, EntityRef, ItemDetail, ItemIndexEntry, LocalizedText } from "@/lib/data/types";
import type { RarityTier } from "@/lib/sample-catalog";
import { NAV_GROUP_LABEL_KEYS, findNavInfo } from "@/lib/navigation";
import type { CatalogEntry } from "@/lib/data/catalog";
import { ItemTile, ROMAN, formatNumber } from "../item-visuals";
import { ItemTooltipCard, ItemTooltipLayer, itemTooltipProps } from "../ItemTooltip";

/** A referenced item that exists in the catalog: linkable, with its art. */
export interface RefInfo {
    name: LocalizedText | null;
    tier: number;
    category: ItemIndexEntry["category"];
    iconUrl?: string;
    typeIconUrl?: string;
    level?: number;
    levelIconUrl?: string;
}

interface ItemDetailViewProps {
    entry: ItemIndexEntry;
    iconUrl?: string;
    typeIconUrl?: string;
    levelIconUrl?: string;
    detail: ItemDetail;
    refs: Record<string, RefInfo>;
    /** Catalog entries of the referenced items, for their hover tooltips. */
    tooltipItems: readonly CatalogEntry[];
    dataVersion: string;
    /** 「可发现于」：物品的拾取主题（UI.ItemClassification.Theme.*） */
    themes?: { label: string; iconUrl?: string }[];
    /** This item's catalog entry: rendered as the game's item info card. */
    card: CatalogEntry | null;
}

const GROUP_LABEL_KEY: string | undefined = NAV_GROUP_LABEL_KEYS[findNavInfo("/items")?.group.href ?? ""];

/* ── Small pieces ─────────────────────────────────────────────────────── */

/** Text in another language than the page (fallback): marked with lang and a short tag. */
function Localized({ value, fallback }: { value: LocalizedText | null | undefined; fallback: string }) {
    const { locale } = useI18n();
    if (!value) return <span className="text-ar-fg-muted">{fallback}</span>;
    if (value.lang === locale) return <>{value.text}</>;
    return (
        <span lang={value.lang}>
            {value.text}
            <span className="ml-1 align-middle font-mono text-[0.7em] font-bold text-ar-fg-subtle">{value.lang.slice(0, 2).toUpperCase()}</span>
        </span>
    );
}

function Section({ title, count, children }: { title: string; count?: number; children: React.ReactNode }) {
    return (
        <section className="rounded-ar-lg border border-ar-line-faint bg-ar-layer-1 p-4 sm:p-5">
            <h2 className="mb-3 flex items-baseline gap-2 type-ar-h5 text-ar-fg">
                {title}
                {count !== undefined && count > 1 && (
                    <span className="font-mono text-sm font-bold tabular-nums text-ar-fg-subtle">{count}</span>
                )}
            </h2>
            {children}
        </section>
    );
}

/** One item reference, as the game lists recipe materials: the item tile with the amount in
 *  its bar (StackSizeText), the name beside it. A link (with the item tooltip) when the item is
 *  in the catalog. */
function RefChip({ item, refs, qty }: { item: EntityRef | { id: string; qty?: number }; refs: Record<string, RefInfo>; qty?: number }) {
    const info = refs[item.id];
    const name = ("name" in item ? item.name : null) ?? info?.name ?? null;
    const amount = qty ?? item.qty;
    const body = (
        <>
            {info ? (
                <ItemTile
                    entry={{
                        category: info.category,
                        tier: info.tier as RarityTier,
                        stackSize: 1,
                        iconUrl: info.iconUrl,
                        typeIconUrl: info.typeIconUrl,
                        level: info.level,
                        levelIconUrl: info.levelIconUrl,
                    }}
                    quantity={amount ?? undefined}
                    className="size-16"
                />
            ) : null}
            <span className="min-w-0 type-ar-details font-bold">
                <Localized value={name} fallback={`#${item.id}`} />
                {!info && amount !== undefined && amount !== null && (
                    <span className="ml-2 font-mono tabular-nums text-ar-fg-muted">×{formatNumber(amount)}</span>
                )}
            </span>
        </>
    );
    const className = "inline-flex min-h-11 min-w-0 max-w-full items-center gap-3 rounded-ar-md p-1 pr-3 text-ar-fg";
    if (!info) return <span className={className}>{body}</span>;
    return (
        <LocalizedLink
            href={`/items/${item.id}`}
            className={cn(className, "transition-colors duration-ar-micro ease-ar-standard hover:bg-ar-layer-2 focus-visible:bg-ar-layer-2 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ar-fg")}
            aria-label={amount ? `${name?.text ?? `#${item.id}`} ×${amount}` : undefined}
            {...itemTooltipProps(Number(item.id))}
        >
            {body}
        </LocalizedLink>
    );
}

function RefList({ items, refs }: { items: EntityRef[]; refs: Record<string, RefInfo> }) {
    return (
        <ul className="flex flex-wrap gap-x-4 gap-y-2">
            {items.map((item, i) => (
                <li key={`${item.id}-${i}`} className="min-w-0">
                    <RefChip item={item} refs={refs} />
                </li>
            ))}
        </ul>
    );
}

/** Unlock conditions: trader tier, an unlock flag granted by another offer, or a plain item. */
function Requirements({ items, refs }: { items: EntityRef[]; refs: Record<string, RefInfo> }) {
    const { t } = useI18n();
    if (items.length === 0) return null;
    return (
        <div className="mt-2 space-y-1">
            {items.map((req, i) => (
                <div key={`${req.id}-${i}`} className="flex flex-wrap items-center gap-x-2 gap-y-1 type-ar-caption text-ar-fg-muted">
                    <span className="font-bold text-ar-fg-subtle">{t("items.page.requires")}</span>
                    {req.traderTier !== undefined ? (
                        <span>{t("items.page.traderTier", { tier: req.traderTier })}</span>
                    ) : req.unlockedBy ? (
                        <span className="inline-flex flex-wrap items-center gap-1">
                            {t("items.page.unlockedBy")}
                            {req.unlockedBy.cost.map((c) => (
                                <span key={c.id} className="inline-flex">
                                    <RefChip item={c} refs={refs} />
                                </span>
                            ))}
                        </span>
                    ) : req.name ? (
                        <Localized value={req.name} fallback={`#${req.id}`} />
                    ) : (
                        <span className="font-mono">{req.tag ?? `#${req.id}`}</span>
                    )}
                </div>
            ))}
        </div>
    );
}

function SourceTag({ src }: { src: DataSource }) {
    const { t } = useI18n();
    const label = src === "client"
        ? t("items.page.src.client")
        : src.startsWith("server@")
            ? t("items.page.src.server", { date: src.slice("server@".length) })
            : src;
    return <span className="font-mono text-[0.7rem] font-bold uppercase tracking-wide text-ar-fg-subtle">{label}</span>;
}

/* ── Page ─────────────────────────────────────────────────────────────── */

export default function ItemDetailView({ entry, detail, refs, tooltipItems, dataVersion, card }: ItemDetailViewProps) {
    const { t } = useI18n();
    const { setDetailName } = useBreadcrumb();
    const name = entry.name?.text ?? `#${entry.id}`;

    useEffect(() => {
        setDetailName(name);
        return () => setDetailName(null);
    }, [name, setDetailName]);

    const kindLabel = (kind: string) => t(`items.page.kinds.${kind}`);
    const hasAny = !!entry.recipe || detail.craft.length + detail.recycle.length + detail.salvage.length
        + detail.usedIn.length + detail.soldBy.length > 0 || detail.upgrade || detail.repair;

    return (
        <MainLayout>
            <ItemTooltipLayer items={tooltipItems} />
            <PageContainer>
                    <PageHeader
                        eyebrow={GROUP_LABEL_KEY ? t(GROUP_LABEL_KEY) : undefined}
                        title={
                            <>
                                <Localized value={entry.name} fallback={`#${entry.id}`} />
                                {entry.category === "weapon" && entry.level ? ` ${ROMAN[entry.level] ?? entry.level}` : null}
                            </>
                        }
                        backHref="/items"
                    />

                    {/* Database template (GUIDELINES 7): content on the left, the item's detail card on
                        the right (sticky, 380 × scale). The card is the game's item info pane
                        (WBP_ItemInfoContentPane), the same card the hover tooltip uses. */}
                    <div className="ar-db">
                    <div className="min-w-0 space-y-5">

                    {/* A blueprint shows the recipe it unlocks: the game's tooltip lists its materials as
                        "Required Resources" (RecipeOfferMetaData.RequiredItems). */}
                    {entry.recipe && (
                        <Section title={t("items.tooltip.requiredResources")}>
                            <RefList items={entry.recipe.inputs.map((i) => ({ ...i, name: null }))} refs={refs} />
                            <p className="mt-2 flex flex-wrap items-center gap-1 type-ar-caption text-ar-fg-muted">
                                {t("items.page.outputs")}
                                <span className="inline-flex"><RefChip item={{ id: entry.recipe.produces }} refs={refs} /></span>
                            </p>
                        </Section>
                    )}

                    {detail.craft.length > 0 && (
                        <Section title={t("items.page.craft")} count={detail.craft.length}>
                            <div className="space-y-4">
                                {detail.craft.map((recipe) => (
                                    <div key={recipe.offerId} className="rounded-ar-md border border-ar-line-faint p-3">
                                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 type-ar-caption text-ar-fg-muted">
                                            <span className="font-bold text-ar-fg">
                                                <Localized value={recipe.station.name} fallback={`#${recipe.station.id}`} />
                                                {recipe.stationLevel !== null && ` · ${t("items.page.level", { level: recipe.stationLevel })}`}
                                            </span>
                                            <SourceTag src={recipe.src} />
                                        </div>
                                        <RefList items={recipe.inputs} refs={refs} />
                                        {recipe.outputs.some((o) => o.id !== entry.id || (o.qty ?? 1) > 1) && (
                                            <p className="mt-2 flex flex-wrap items-center gap-1 type-ar-caption text-ar-fg-muted">
                                                {t("items.page.outputs")}
                                                {recipe.outputs.map((o) => (
                                                    <span key={o.id} className="inline-flex"><RefChip item={o} refs={refs} /></span>
                                                ))}
                                            </p>
                                        )}
                                        <Requirements items={recipe.requires} refs={refs} />
                                    </div>
                                ))}
                            </div>
                        </Section>
                    )}

                    {detail.upgrade && (
                        <Section title={t("items.page.upgrade")}>
                            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 type-ar-caption text-ar-fg-muted">
                                <span className="inline-flex items-center gap-1">
                                    {t("items.page.upgradeTo")}
                                    <RefChip item={detail.upgrade.to} refs={refs} />
                                </span>
                                <SourceTag src={detail.upgrade.src} />
                            </div>
                            <RefList items={detail.upgrade.cost} refs={refs} />
                        </Section>
                    )}

                    {(detail.recycle.length > 0 || detail.salvage.length > 0) && (
                        <div className="grid gap-5 md:grid-cols-2">
                            {detail.recycle.length > 0 && (
                                <Section title={t("items.page.recycle")}>
                                    <RefList items={detail.recycle} refs={refs} />
                                </Section>
                            )}
                            {detail.salvage.length > 0 && (
                                <Section title={t("items.page.salvage")}>
                                    <RefList items={detail.salvage} refs={refs} />
                                </Section>
                            )}
                        </div>
                    )}

                    {detail.repair && (
                        <Section title={t("items.page.repair")}>
                            {detail.repair.durability !== null && (
                                <p className="mb-2 type-ar-caption text-ar-fg-muted">
                                    {t("items.page.repairAmount", { percent: Math.round(detail.repair.durability * 100) })}
                                </p>
                            )}
                            <RefList items={detail.repair.cost} refs={refs} />
                        </Section>
                    )}

                    {detail.soldBy.length > 0 && (
                        <Section title={t("items.page.soldBy")} count={detail.soldBy.length}>
                            <ul className="divide-y divide-ar-line-faint">
                                {detail.soldBy.map((offer, i) => (
                                    <li key={`${offer.trader.id}-${i}`} className="py-3 first:pt-0 last:pb-0">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <span className="type-ar-details font-bold text-ar-fg">
                                                <Localized value={offer.trader.name} fallback={`#${offer.trader.id}`} />
                                                {offer.qty !== null && offer.qty > 1 && (
                                                    <span className="ml-2 font-mono text-ar-fg-muted">×{offer.qty}</span>
                                                )}
                                            </span>
                                            <SourceTag src={offer.src} />
                                        </div>
                                        <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1">
                                            {offer.price.map((p) => (
                                                <span key={p.id} className="inline-flex min-w-0"><RefChip item={p} refs={refs} /></span>
                                            ))}
                                        </div>
                                        <p className="mt-1 type-ar-caption text-ar-fg-muted">
                                            {offer.dailyLimit !== null
                                                ? t("items.page.dailyLimit", { count: offer.dailyLimit })
                                                : t("items.page.noLimit")}
                                            {(offer.start || offer.end) && ` · ${t("items.page.window", { start: offer.start ?? "…", end: offer.end ?? "…" })}`}
                                        </p>
                                        <Requirements items={offer.requires} refs={refs} />
                                    </li>
                                ))}
                            </ul>
                        </Section>
                    )}

                    {detail.usedIn.length > 0 && (
                        <Section title={t("items.page.usedIn")} count={detail.usedIn.length}>
                            <ul className="grid gap-1 sm:grid-cols-2">
                                {detail.usedIn.map((use, i) => (
                                    <li key={`${use.kind}-${use.target.id}-${i}`} className="flex min-w-0 items-center gap-2">
                                        <span className="w-16 shrink-0 type-ar-caption font-bold text-ar-fg-subtle">{kindLabel(use.kind)}</span>
                                        <span className="min-w-0 flex-1"><RefChip item={use.target} refs={refs} qty={use.qty} /></span>
                                    </li>
                                ))}
                            </ul>
                        </Section>
                    )}

                    {!hasAny && (
                        <p className="rounded-ar-lg border border-ar-line-faint p-4 type-ar-body text-ar-fg-muted">{t("items.page.noEconomy")}</p>
                    )}

                    <p className="type-ar-caption text-ar-fg-subtle">
                        {t("items.page.sources", {
                            version: dataVersion,
                            date: detail.src.economy.startsWith("server@") ? detail.src.economy.slice(7) : "—",
                        })}
                    </p>
                    </div>
                    <aside className="ar-db-detail max-[980px]:-order-1">
                        {card && <ItemTooltipCard entry={card} className="ar-tooltip--static" />}
                    </aside>
                    </div>
            </PageContainer>
        </MainLayout>
    );
}
