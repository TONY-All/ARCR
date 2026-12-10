"use client";

import React, { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import LocalizedLink from "@/components/LocalizedLink";
import MainLayout from "@/components/MainLayout";
import { Icon, PageContainer, cn } from "@/components/md3";
import { mdArrowBack, mdChevronRight } from "@/components/md3/icons";
import { useBreadcrumb } from "@/contexts/BreadcrumbContext";
import { useI18n } from "@/contexts/I18nContext";
import type { CatalogEntry } from "@/lib/data/catalog";
import type { TraderImage, TraderPageEntry, TraderPageOffer, TraderStrings } from "@/lib/data/traders";
import type { EntityRef, LocalizedText } from "@/lib/data/types";
import type { CatalogCategory, RarityTier } from "@/lib/sample-catalog";

import { ItemTile, formatNumber } from "../../items/item-visuals";
import { ItemTooltipLayer, itemTooltipProps } from "../../items/ItemTooltip";
import { COIN_ID, LocalizedName, MaskIcon, UI_ICON } from "../shared";

/** An offered or priced item that is in the item catalog. */
export interface OfferRefInfo {
    tier: RarityTier;
    category: CatalogCategory;
    iconUrl?: string;
    typeIconUrl?: string;
    level?: number;
    levelIconUrl?: string;
    stackSize: number;
    tagLabel: string | null;
    description: LocalizedText | null;
}

interface Props {
    trader: TraderPageEntry;
    strings: TraderStrings;
    refs: Record<string, OfferRefInfo>;
    tooltipItems: readonly CatalogEntry[];
    others: { slug: string; name: LocalizedText | null; portrait: TraderImage | null }[];
    dataVersion: string;
}

type Tab = "trade" | "quests";

const PAGE_LOADED_AT = typeof window === "undefined" ? null : Date.now();
const noopSubscribe = () => () => {};

/** Beijing time "YYYY-MM-DD HH:mm" → epoch ms. */
function cst(s: string): number {
    return Date.parse(`${s.replace(" ", "T")}:00+08:00`);
}

/* ── WBP_OfferTile ─────────────────────────────────────────────────────────── */

function OfferTile({ offer, refs, expired }: { offer: TraderPageOffer; refs: Record<string, OfferRefInfo>; expired: boolean }) {
    const out = offer.items[0];
    const info = out ? refs[out.id] : undefined;
    const price = offer.price[0];
    const priceInfo = price ? refs[price.id] : undefined;
    return (
        <span
            className={cn(
                "ar-item-tile ar-offer-tile",
                `ar-rarity-${info?.tier ?? 0}`,
                info?.category === "blueprint" && "ar-item-tile--grid",
                expired && "opacity-45",
            )}
        >
            {info?.category === "blueprint" && <span className="ar-item-tile-grid" aria-hidden="true" />}
            {info?.iconUrl ? (
                <img src={info.iconUrl} alt="" loading="lazy" decoding="async" draggable={false} />
            ) : (
                // Not in the item catalog (outfits, emotes…): the name stands in for the art.
                <span className="absolute inset-x-2 top-2 bottom-[30%] flex items-center justify-center text-center type-ar-caption leading-tight text-[#CEC1B0]">
                    <span className="line-clamp-3">{out?.name?.text ?? `#${out?.id ?? offer.offerId}`}</span>
                </span>
            )}
            {offer.items.length > 1 && <span className="ar-offer-more ar-offer-text">+{offer.items.length - 1}</span>}
            <span className="ar-offer-status" aria-hidden="true">
                {offer.tier !== null && <span style={{ ["--ar-mask" as string]: `url("${UI_ICON.lock}")` }} />}
                {(offer.start || offer.end) && <span style={{ ["--ar-mask" as string]: `url("${UI_ICON.timer}")` }} />}
            </span>
            <span className="ar-item-tile-bar">
                {info?.typeIconUrl ? (
                    <span className="ar-item-tile-type" style={{ ["--ar-type-icon" as string]: `url("${info.typeIconUrl}")` }} />
                ) : (
                    <span className="ar-item-tile-type ar-item-tile-type--none" />
                )}
                {out?.qty !== undefined && out.qty > 1 && <span className="ar-offer-text">×{out.qty}</span>}
                {price && (
                    <span className="ar-offer-cost">
                        {price.id === COIN_ID ? (
                            <span className="ar-offer-cost-icon ar-offer-cost-icon--mask" style={{ ["--ar-mask" as string]: `url("${UI_ICON.coin}")` }} />
                        ) : priceInfo?.iconUrl ? (
                            <img className="ar-offer-cost-icon ar-offer-cost-icon--img" src={priceInfo.iconUrl} alt="" />
                        ) : null}
                        <span className="ar-offer-text">{formatNumber(price.qty ?? 0)}</span>
                    </span>
                )}
            </span>
            <span className="ar-item-tile-edge" aria-hidden="true" />
        </span>
    );
}

/* ── WBP_CostItems row: 48 tile + name + amount ───────────────────────────── */

function CostRow({ item, refs }: { item: EntityRef; refs: Record<string, OfferRefInfo> }) {
    const info = refs[item.id];
    const body = (
        <>
            {info ? (
                <ItemTile
                    entry={{ category: info.category, tier: info.tier, stackSize: 1, iconUrl: info.iconUrl, typeIconUrl: info.typeIconUrl }}
                    bar={false}
                    className="!size-12"
                />
            ) : (
                <span className="size-12 shrink-0 rounded-[6px] bg-[#090C19]" />
            )}
            <span className="min-w-0 flex-1 type-ar-body font-bold"><LocalizedName value={item.name} fallback={`#${item.id}`} /></span>
            <span className="font-mono type-ar-body font-bold tabular-nums">{formatNumber(item.qty ?? 0)}</span>
        </>
    );
    const cls = "flex items-center gap-3 rounded-[6px] p-1 -mx-1";
    if (!info) return <li className={cls}>{body}</li>;
    return (
        <li>
            <LocalizedLink href={`/items/${item.id}`} className={cn(cls, "hover:bg-[#CEC1B0]/60 focus-visible:outline-2 focus-visible:outline-[#090C19]")} {...itemTooltipProps(Number(item.id))}>
                {body}
            </LocalizedLink>
        </li>
    );
}

/* ── WBP_ItemPurchasePreview + WBP_PurchaseBase ───────────────────────────── */

function PurchasePreview({ offer, refs, strings }: { offer: TraderPageOffer; refs: Record<string, OfferRefInfo>; strings: TraderStrings }) {
    const { t } = useI18n();
    const out = offer.items[0];
    const info = out ? refs[out.id] : undefined;
    return (
        <div className="ar-purchase">
            {offer.limit && (
                <div className="ar-purchase-stock">
                    <span className="type-ar-body font-bold">{strings.limitedStock}</span>
                    <span className="type-ar-body font-bold">{t("traders.page.stock", { count: offer.limit.max })}</span>
                    <span className="ml-auto inline-flex items-center gap-1.5 type-ar-caption">
                        <MaskIcon src={UI_ICON.timer} size={20} />
                        {offer.limit.refreshS === 86400 ? t("traders.page.dailyRestock") : t("traders.page.noRestock")}
                    </span>
                </div>
            )}
            <div className="ar-purchase-body">
                {info?.tagLabel && (
                    <span className="mb-2 inline-flex h-5 items-center rounded-[2px] bg-[#090C19] px-1.5 type-ar-caption uppercase text-[#F9EEDF]">
                        {info.tagLabel}
                    </span>
                )}
                <h2 className="mb-2 type-ar-h4">
                    <LocalizedName value={out?.name} fallback={`#${out?.id}`} />
                    {out?.qty !== undefined && out.qty > 1 && <span className="ml-2 font-mono">×{out.qty}</span>}
                </h2>
                {info?.description && <p className="mb-3 type-ar-body opacity-70">{info.description.text}</p>}
                {offer.items.length > 1 && (
                    <div className="mt-2">
                        <p className="mb-1 type-ar-h6 text-[#606676]">{t("traders.page.bundle", { count: offer.items.length })}</p>
                        <ul className="space-y-0.5 type-ar-details">
                            {offer.items.map((it) => (
                                <li key={it.id}><LocalizedName value={it.name} fallback={`#${it.id}`} />{it.qty && it.qty > 1 ? ` ×${it.qty}` : ""}</li>
                            ))}
                        </ul>
                    </div>
                )}
                {info && out && (
                    <LocalizedLink href={`/items/${out.id}`} className="mt-3 inline-flex items-center gap-1 type-ar-details font-bold underline-offset-2 hover:underline">
                        <LocalizedName value={out.name} />
                        <Icon path={mdChevronRight} size={16} />
                    </LocalizedLink>
                )}
            </div>
            <div className="ar-purchase-section">
                <p className="type-ar-h6">{strings.requiredResources}</p>
                <div className="ar-purchase-divider" />
                {offer.price.length > 0 ? (
                    <ul className="space-y-2">
                        {offer.price.map((p) => <CostRow key={p.id} item={p} refs={refs} />)}
                    </ul>
                ) : (
                    <p className="type-ar-details text-[#606676]">{t("traders.page.noPrice")}</p>
                )}
            </div>
            {(offer.tier !== null || offer.requires.length > 0 || offer.start || offer.end) && (
                <div className="ar-purchase-section space-y-2">
                    <p className="type-ar-h6">{t("traders.page.requires")}</p>
                    <div className="ar-purchase-divider" />
                    {offer.tier !== null && (
                        <div>
                            <p className="flex items-center gap-2 type-ar-body font-bold">
                                <MaskIcon src={UI_ICON.lock} size={20} />
                                {t("traders.page.traderTier", { tier: offer.tier })}
                            </p>
                            <p className="mt-0.5 pl-7 type-ar-caption text-[#606676]">{t("traders.page.tierNote")}</p>
                        </div>
                    )}
                    {offer.requires.map((r) => (
                        <p key={r.id} className="flex items-center gap-2 type-ar-body font-bold">
                            <MaskIcon src={UI_ICON.lock} size={20} />
                            <LocalizedName value={r.name} fallback={r.tag ?? `#${r.id}`} />
                        </p>
                    ))}
                    {(offer.start || offer.end) && (
                        <p className="flex items-center gap-2 type-ar-details">
                            <MaskIcon src={UI_ICON.timer} size={20} />
                            {t("traders.page.window", { start: offer.start ?? "…", end: offer.end ?? "…" })}
                        </p>
                    )}
                </div>
            )}
        </div>
    );
}

/* ── Page ─────────────────────────────────────────────────────────────────── */

export default function TraderDetailView({ trader, strings, refs, tooltipItems, others, dataVersion }: Props) {
    const { t } = useI18n();
    const { setDetailName } = useBreadcrumb();
    const name = trader.name?.text ?? trader.slug;
    useEffect(() => {
        setDetailName(name);
        return () => setDetailName(null);
    }, [name, setDetailName]);

    const [tab, setTab] = useState<Tab>("trade");
    // "Now" only after mount: the server and the first client render agree on nothing being expired.
    const now = useSyncExternalStore(noopSubscribe, () => PAGE_LOADED_AT, () => null);

    // Sections as in WBP_NPCTradeScreen (a labelled header, then a tile view). The data has no
    // section field: daily-restocking offers go under "Daily Offers", timed ones under a
    // limited-time header, the rest under "Trade".
    const sections = useMemo(() => {
        const timed: TraderPageOffer[] = [], daily: TraderPageOffer[] = [], rest: TraderPageOffer[] = [];
        for (const o of trader.offers) {
            if (o.start || o.end) timed.push(o);
            else if (o.limit?.refreshS === 86400) daily.push(o);
            else rest.push(o);
        }
        // Timed: running and upcoming first, then by start, latest first.
        timed.sort((a, b) => (b.start ?? "").localeCompare(a.start ?? ""));
        return [
            { key: "rest", label: strings.trade, offers: rest },
            { key: "daily", label: strings.dailyOffers, offers: daily },
            { key: "timed", label: t("traders.page.timed"), offers: timed },
        ].filter((s) => s.offers.length > 0);
    }, [trader.offers, strings, t]);

    const [selected, setSelected] = useState<string | null>(() => sections[0]?.offers[0]?.offerId ?? null);
    const current = trader.offers.find((o) => o.offerId === selected) ?? null;
    const isExpired = (o: TraderPageOffer) => now !== null && !!o.end && cst(o.end) < now;

    return (
        <MainLayout>
            <ItemTooltipLayer items={tooltipItems} />
            <PageContainer>
                <div className="mx-auto max-w-[1600px]">
                    {/* WBP_TopBarTitle: back button, separator, Title (H5) – Subtitle (H6), tab list */}
                    <div className="mb-6 flex min-h-16 flex-wrap items-center gap-y-3">
                        <LocalizedLink
                            href="/traders"
                            aria-label={t("traders.page.back")}
                            className="grid size-12 shrink-0 place-items-center rounded-full bg-[#2E3241] text-[#CEC1B0] transition-colors hover:bg-[#3a3f51] focus-visible:outline-2 focus-visible:outline-ar-fg"
                        >
                            <Icon path={mdArrowBack} size={28} />
                        </LocalizedLink>
                        <span className="mx-4 h-6 w-px bg-[#606676]" aria-hidden="true" />
                        <h1 className="type-ar-h5 text-ar-fg"><LocalizedName value={trader.name} /></h1>
                        {trader.location && (
                            <>
                                <span className="mx-2 h-px w-4 bg-[#606676]" aria-hidden="true" />
                                <span className="type-ar-h6 text-ar-fg-muted">{trader.location}</span>
                            </>
                        )}
                        <div role="tablist" className="flex gap-1 sm:ml-8">
                            {([["trade", strings.trade, trader.offers.length], ["quests", t("traders.page.tabQuests"), trader.quests.length]] as const).map(([key, label, count]) => (
                                <button
                                    key={key}
                                    role="tab"
                                    type="button"
                                    aria-selected={tab === key}
                                    onClick={() => setTab(key)}
                                    className={cn(
                                        "h-10 rounded-[4px] px-4 type-ar-button transition-colors",
                                        tab === key ? "bg-[#F9EEDF] text-[#090C19]" : "text-ar-fg-muted hover:bg-ar-layer-2 hover:text-ar-fg",
                                    )}
                                >
                                    {label}
                                    <span className="ml-2 font-mono text-[0.85em] opacity-70">{count}</span>
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="flex flex-col gap-6 xl:flex-row xl:items-start">
                        {/* WBP_NPCQuickNavigationList + the trader (the game shows the 3D character here) */}
                        <aside className="flex shrink-0 gap-4 xl:w-[360px] xl:flex-col">
                            <div className="ar-npc-card pointer-events-none !w-[200px] shrink-0 sm:!w-[280px] xl:!w-[360px]">
                                <span className="ar-npc-card-image !h-[220px] sm:!h-[300px] xl:!h-[360px]">
                                    {trader.preview && <img src={trader.preview.url} alt="" />}
                                </span>
                                <span className="ar-npc-card-info">
                                    {trader.location && <span className="type-ar-details opacity-80">{trader.location}</span>}
                                    <span className="mt-1 type-ar-h4"><LocalizedName value={trader.name} /></span>
                                </span>
                                {trader.description && <span className="ar-npc-card-desc hidden type-ar-body sm:block">{trader.description}</span>}
                            </div>
                            <nav aria-label={t("traders.page.others")} className="flex flex-col gap-1 xl:flex-row xl:flex-wrap">
                                {others.map((o) => (
                                    <LocalizedLink
                                        key={o.slug}
                                        href={`/traders/${o.slug}`}
                                        aria-current={o.slug === trader.slug ? "page" : undefined}
                                        title={o.name?.text}
                                        className={cn(
                                            "ar-npc-portrait size-12 ring-offset-2 ring-offset-ar-bg transition-[box-shadow,opacity]",
                                            o.slug === trader.slug ? "ring-2 ring-[#F9EEDF]" : "opacity-60 hover:opacity-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ar-fg",
                                        )}
                                    >
                                        {o.portrait && <img src={o.portrait.url} alt={o.name?.text ?? o.slug} />}
                                    </LocalizedLink>
                                ))}
                            </nav>
                        </aside>

                        {tab === "trade" ? (
                            trader.offers.length === 0 ? (
                                <p className="flex-1 py-16 text-center type-ar-h4 text-ar-fg-muted">{strings.noTrades}</p>
                            ) : (
                                <div className="flex min-w-0 flex-1 flex-col gap-6 lg:flex-row lg:items-start">
                                    <div className="min-w-0 flex-1 space-y-6 lg:max-w-[calc(510px*var(--ar-scale))]">
                                        {sections.map((s) => (
                                            <section key={s.key} aria-label={s.label}>
                                                <div className="ar-trade-section-head type-ar-body text-ar-fg">
                                                    <div className="flex items-center">
                                                        {s.label}
                                                        <span className="ml-auto font-mono type-ar-caption text-ar-fg-muted">{s.offers.length}</span>
                                                    </div>
                                                </div>
                                                <ul className="ar-offer-grid">
                                                    {s.offers.map((o) => {
                                                        const out = o.items[0];
                                                        return (
                                                            <li key={o.offerId}>
                                                                <button
                                                                    type="button"
                                                                    className="ar-offer-btn"
                                                                    aria-pressed={selected === o.offerId}
                                                                    aria-label={out?.name?.text ?? `#${o.offerId}`}
                                                                    onClick={() => {
                                                                        setSelected(o.offerId);
                                                                        // Narrow screens stack the preview under the grid: bring it into view.
                                                                        if (window.innerWidth < 1024) document.getElementById("trader-purchase")?.scrollIntoView({ behavior: "smooth", block: "start" });
                                                                    }}
                                                                    {...(out && refs[out.id] ? itemTooltipProps(Number(out.id)) : {})}
                                                                >
                                                                    <OfferTile offer={o} refs={refs} expired={isExpired(o)} />
                                                                </button>
                                                            </li>
                                                        );
                                                    })}
                                                </ul>
                                            </section>
                                        ))}
                                    </div>
                                    <div id="trader-purchase" className="w-full shrink-0 scroll-mt-20 lg:sticky lg:top-24 lg:w-[calc(468px*var(--ar-scale))]">
                                        {current ? (
                                            <PurchasePreview offer={current} refs={refs} strings={strings} />
                                        ) : (
                                            <p className="type-ar-body text-ar-fg-muted">{t("traders.page.selectHint")}</p>
                                        )}
                                    </div>
                                </div>
                            )
                        ) : (
                            <div className="min-w-0 flex-1">
                                {trader.quests.length === 0 ? (
                                    <p className="py-16 text-center type-ar-h4 text-ar-fg-muted">{t("traders.page.noQuests")}</p>
                                ) : (
                                    <ul className="grid gap-2 md:grid-cols-2">
                                        {trader.quests.map((q) => (
                                            <li key={q.id}>
                                                <LocalizedLink
                                                    href={`/quests/${q.id}`}
                                                    className="flex items-center gap-3 rounded-[8px] border border-ar-line-faint bg-ar-layer-1 px-4 py-3 text-ar-fg transition-colors hover:bg-ar-layer-2 focus-visible:outline-2 focus-visible:outline-ar-fg"
                                                >
                                                    <MaskIcon src={UI_ICON.quest} size={24} className="text-[#FFBC13]" />
                                                    <span className="min-w-0 flex-1">
                                                        <span className="block truncate type-ar-body font-bold"><LocalizedName value={q.title} fallback={`#${q.id}`} /></span>
                                                        <span className="type-ar-caption text-ar-fg-muted">
                                                            {t("traders.page.objectives", { count: q.objectives })}
                                                            {q.after.length > 0 && ` · ${t("traders.page.questAfter", { count: q.after.length })}`}
                                                        </span>
                                                    </span>
                                                    <Icon path={mdChevronRight} size={20} className="text-ar-fg-muted" />
                                                </LocalizedLink>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        )}
                    </div>

                    <p className="mt-8 type-ar-caption text-ar-fg-subtle">
                        {t("traders.page.sources", { version: dataVersion, date: trader.src.offers.startsWith("server@") ? trader.src.offers.slice(7) : "—" })}
                    </p>
                </div>
            </PageContainer>
        </MainLayout>
    );
}

