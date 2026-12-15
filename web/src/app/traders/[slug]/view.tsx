"use client";

import React, { useEffect, useMemo, useState } from "react";
import LocalizedLink from "@/components/LocalizedLink";
import MainLayout from "@/components/MainLayout";
import { Icon, PageContainer, cn } from "@/components/md3";
import { mdChevronLeft, mdChevronRight } from "@/components/md3/icons";
import { useBreadcrumb } from "@/contexts/BreadcrumbContext";
import { useI18n } from "@/contexts/I18nContext";
import type { CatalogEntry } from "@/lib/data/catalog";
import type { OfferValueCost, TraderImage, TraderPageEntry, TraderPageOffer, TraderStrings } from "@/lib/data/traders";
import type { EntityRef, LocalizedText } from "@/lib/data/types";
import type { CatalogCategory, RarityTier } from "@/lib/sample-catalog";

import { CATEGORY_ICONS, ItemTile, formatNumber } from "../../items/item-visuals";
import { ItemTooltipLayer, itemTooltipProps } from "../../items/ItemTooltip";
import { RotationControls, TradeCountdown, useTradeMinute } from "../rotation";
import { tradeSchedule } from "../schedule";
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
    /** Server render time: the shelf the first render shows, until the browser clock takes over. */
    renderedAt: number;
}

type Tab = "trade" | "quests";

/** Tile cost text, as on the game's trade grid: 1920, 6000, then 1.5万 / 1.6万 from ten thousand on. */
function tileCost(n: number, locale: string): string {
    if (n < 10000) return String(n);
    return new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(n);
}

const UI_ICONS = {
    neg: "/assets/ui/T_UI_Icon_System_Arrow_Negative.webp",
    pos: "/assets/ui/T_UI_Icon_System_Arrow_Positive.webp",
} as const;

/* ── WBP_OfferTile: WBP_InventoryTileAndBorderWidget at the TileView entry size 152 × 96 ──────
   ContentArea: item art; status icons top-right (padding top 4 right 4, 20 × 20, Primary):
   LockIcon, TimerIcon (restocking offers). BottomBar: TypeIcon 20 · AmountTextBlock (Details,
   stock left "n/max") · fill · CostSection (CurrencyIcon 16 + right 2, CostTextBlock Details). */

function OfferTile({ offer, refs, expired, isNew = false }: { offer: TraderPageOffer; refs: Record<string, OfferRefInfo>; expired: boolean; isNew?: boolean }) {
    const { locale } = useI18n();
    const out = offer.items[0];
    const info = out ? refs[out.id] : undefined;
    const price = offer.price[0];
    const priceInfo = price ? refs[price.id] : undefined;
    const value = offer.valueCost;
    const tier = info?.tier ?? out?.art?.tier ?? 0;
    const iconUrl = info?.iconUrl ?? out?.art?.iconUrl;
    return (
        <span className={cn("ar-offer-tile", `ar-offer-q${tier > 5 ? 5 : tier}`, info?.category === "blueprint" && "ar-offer-tile--grid", expired && "opacity-45")}>
            {iconUrl ? (
                <img className="ar-offer-art" src={iconUrl} alt="" loading="lazy" decoding="async" draggable={false} />
            ) : (
                // Not in the item catalog (outfits, emotes…): the name stands in for the art.
                <span className="ar-offer-art ar-offer-art--text">
                    <span className="line-clamp-3">{out?.name?.text ?? `#${out?.id ?? offer.offerId}`}</span>
                </span>
            )}
            <span className="ar-offer-status" aria-hidden="true">
                {offer.tier !== null && <span style={{ ["--ar-mask" as string]: `url("${UI_ICON.lock}")` }} />}
                {offer.limit?.refreshS && <span style={{ ["--ar-mask" as string]: `url("${UI_ICON.timer}")` }} />}
                {/* NewIcon: M_NewThingMarker 16 × 16, Primary — here it marks offers that open with the chosen rotation */}
                {isNew && <span className="ar-new" />}
            </span>
            <span className="ar-offer-bar">
                {info?.typeIconUrl ? (
                    <span className="ar-offer-type" style={{ ["--ar-mask" as string]: `url("${info.typeIconUrl}")` }} />
                ) : info ? (
                    <span className="ar-offer-type" style={{ ["--ar-mask" as string]: `url("${CATEGORY_ICONS[info.category]}")` }} />
                ) : null}
                {offer.limit ? (
                    <span className="ar-offer-text">{`${offer.limit.max}/${offer.limit.max}`}</span>
                ) : out?.qty !== undefined && out.qty > 1 ? (
                    <span className="ar-offer-text">×{out.qty}</span>
                ) : null}
                {!price && value && (
                    // Item-value price: WBP_PurchaseBase shows it as a WBP_CurrencyAmount, so the coin glyph.
                    <span className="ar-offer-cost">
                        <span className="ar-offer-cost-icon ar-offer-cost-icon--mask" style={{ ["--ar-mask" as string]: `url("${UI_ICON.coin}")` }} />
                        <span className="ar-offer-text">{tileCost(value.value, locale)}</span>
                    </span>
                )}
                {price && (
                    <span className="ar-offer-cost">
                        {price.id === COIN_ID ? (
                            <span className="ar-offer-cost-icon ar-offer-cost-icon--mask" style={{ ["--ar-mask" as string]: `url("${UI_ICON.coin}")` }} />
                        ) : priceInfo ? (
                            // Barter: the cost item's type icon stands in for the currency glyph.
                            <span className="ar-offer-cost-icon ar-offer-cost-icon--mask" style={{ ["--ar-mask" as string]: `url("${priceInfo.typeIconUrl ?? CATEGORY_ICONS[priceInfo.category]}")` }} />
                        ) : null}
                        <span className="ar-offer-text">{tileCost(price.qty ?? 0, locale)}</span>
                    </span>
                )}
            </span>
        </span>
    );
}

/* ── WBP_CostItem: 48 tile · left 16: NameText (Details) over AmountText (BodyEmphasis);
      bottom 8, then a SecondaryLight divider across the row ─────────────────────────── */

function CostRow({ item, refs, times }: { item: EntityRef; refs: Record<string, OfferRefInfo>; times: number }) {
    const info = refs[item.id];
    const body = (
        <>
            {info ? (
                <ItemTile entry={{ category: info.category, tier: info.tier, stackSize: 1, iconUrl: info.iconUrl, typeIconUrl: info.typeIconUrl }} bar={false} className="!size-12" />
            ) : (
                <span className="size-12 shrink-0 rounded-[4px] bg-[#090C19]" />
            )}
            <span className="flex min-w-0 flex-1 flex-col pl-4">
                <span className="ar-purchase-cost-name"><LocalizedName value={item.name} fallback={`#${item.id}`} /></span>
                <span className="ar-purchase-cost-amount">{formatNumber((item.qty ?? 0) * times)}</span>
            </span>
        </>
    );
    return (
        <li className="ar-purchase-cost">
            {info ? (
                <LocalizedLink href={`/items/${item.id}`} className="flex items-center pb-2 focus-visible:outline-2 focus-visible:outline-[#090C19]" {...itemTooltipProps(Number(item.id))}>
                    {body}
                </LocalizedLink>
            ) : (
                <div className="flex items-center pb-2">{body}</div>
            )}
        </li>
    );
}

/* ── WBP_PurchaseBase ItemValueSection: ItemValueHeader1 "Required Item Value" over
      RequiredItemsValueWidget (WBP_CurrencyAmount), ItemValueHeader2 "Eligible Items" over
      CostItemsEntryBox. Item value = the item's sell value in coins. ───────────────────── */

function ValueCost({ cost, refs, strings, times }: { cost: OfferValueCost; refs: Record<string, OfferRefInfo>; strings: TraderStrings; times: number }) {
    return (
        <div className="pb-3">
            <p className="ar-purchase-value">
                <span>{strings.requiredItemValue}</span>
                <span className="ar-purchase-value-amount">
                    <MaskIcon src={UI_ICON.coin} size={20} />
                    {formatNumber(cost.value * times)}
                </span>
            </p>
            <p className="ar-purchase-head">{strings.eligibleItems}</p>
            <div className="ar-purchase-divider" />
            {cost.tags.length > 0 && (
                <p className="ar-purchase-value-tags">
                    {cost.tags.map((g) => <span key={g.tag}>{g.name ?? g.tag}</span>)}
                </p>
            )}
            {cost.items.length > 0 && (
                <ul className="ar-purchase-eligible">
                    {cost.items.map((it) => {
                        const info = refs[it.id];
                        return (
                            <li key={it.id}>
                                <LocalizedLink href={`/items/${it.id}`} title={it.name?.text ?? undefined} aria-label={it.name?.text ?? `#${it.id}`} {...itemTooltipProps(Number(it.id))}>
                                    {info ? (
                                        <ItemTile entry={{ category: info.category, tier: info.tier, stackSize: 1, iconUrl: info.iconUrl, typeIconUrl: info.typeIconUrl }} bar={false} className="!size-12" />
                                    ) : (
                                        <span className="block size-12 rounded-[4px] bg-[#090C19]" />
                                    )}
                                </LocalizedLink>
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
}

/* ── WBP_ItemPurchasePreview (468, min 756, Primary) + ActionSlot WBP_PurchaseBase ───────── */

function PurchasePreview({ offer, refs, entry, strings }: { offer: TraderPageOffer; refs: Record<string, OfferRefInfo>; entry: CatalogEntry | undefined; strings: TraderStrings }) {
    const { t, locale } = useI18n();
    const out = offer.items[0];
    const info = out ? refs[out.id] : undefined;
    const tip = entry?.tooltips?.[locale] ?? null;
    const max = Math.max(1, offer.limit?.max ?? info?.stackSize ?? 1);
    const [amount, setAmount] = useState(1);
    const n = Math.min(amount, max);
    const coinOnly = offer.price.length > 0 && offer.price.every((p) => p.id === COIN_ID);
    const lightText = !info || info.tier <= 1 || info.tier > 5 || info.tier === 4;

    return (
        <div className="ar-purchase">
            {offer.limit && (
                <div className="ar-purchase-stock">
                    <span className="ar-purchase-emph">{strings.limitedStock}</span>
                    <span className="ar-purchase-emph pl-2">{`${offer.limit.max}/${offer.limit.max}`}</span>
                    {offer.limit.refreshS && (
                        <span className="ml-auto inline-flex items-center">
                            <MaskIcon src={UI_ICON.timer} size={20} className="mr-1.5" />
                            <span className="ar-purchase-hud">{offer.limit.refreshS === 86400 ? t("traders.page.dailyRestock") : t("traders.page.restockEvery", { hours: Math.round(offer.limit.refreshS / 3600) })}</span>
                        </span>
                    )}
                </div>
            )}

            <div className="ar-purchase-body">
                {/* CategoryWidget (bottom 8): icon segment, display tag, quality */}
                {info?.tagLabel && (
                    <div className={cn("ar-tooltip__tags mb-2", lightText ? "ar-tt-tags--light" : "ar-tt-tags--dark")}>
                        <span className={cn("ar-tt-chip ar-tt-chip--icon", `ar-rarity-${info.tier}`)} aria-hidden="true">
                            {info.typeIconUrl ? (
                                <span className="ar-tt-chip__glyph" style={{ ["--ar-type-icon" as string]: `url("${info.typeIconUrl}")` }} />
                            ) : (
                                <Icon path={CATEGORY_ICONS[info.category]} size={20} />
                            )}
                        </span>
                        <span className={cn("ar-tt-chip", `ar-rarity-${info.tier}`)}>{info.tagLabel}</span>
                        {info.tier >= 1 && info.tier <= 5 && <span className={cn("ar-tt-chip", `ar-rarity-${info.tier}`)}>{t(`items.tiers.t${info.tier}`)}</span>}
                    </div>
                )}
                {/* ItemNameText H4 (bottom 8) */}
                <h2 className="ar-purchase-name">
                    {info ? (
                        <LocalizedLink href={`/items/${out!.id}`} className="hover:underline">
                            <LocalizedName value={out?.name} fallback={`#${out?.id}`} />
                        </LocalizedLink>
                    ) : (
                        <LocalizedName value={out?.name} fallback={`#${out?.id}`} />
                    )}
                    {out?.qty !== undefined && out.qty > 1 && <span className="ml-2">×{out.qty}</span>}
                </h2>
                {/* ItemDescriptionText Body, Opacity2, wrap 420 (bottom 12) */}
                {info?.description && <p className="ar-purchase-desc">{info.description.text}</p>}
                {offer.items.length > 1 && (
                    <ul className="ar-purchase-desc">
                        {offer.items.map((it) => (
                            <li key={it.id}><LocalizedName value={it.name} fallback={`#${it.id}`} />{it.qty && it.qty > 1 ? ` ×${it.qty}` : ""}</li>
                        ))}
                    </ul>
                )}
                {/* ItemEffectsList (top 8, bottom 16; entries 4 apart): the tooltip's effect rows */}
                {tip?.effects?.length ? (
                    <div className="ar-purchase-effects ar-tooltip--item">
                        {tip.effects.map((row, i) => (
                            <div key={i} className="ar-tt-stat ar-tt-stat--effect">
                                <span>{row.l}</span>
                                {row.r && <span>{row.r}</span>}
                                {row.t !== "text" && (
                                    <span
                                        aria-hidden="true"
                                        className={cn("ar-tt-uiicon", row.t === "pos" ? "text-ar-positive" : "text-ar-negative")}
                                        style={{ ["--ar-ui-icon" as string]: `url("${UI_ICONS[row.t]}")` }}
                                    />
                                )}
                            </div>
                        ))}
                    </div>
                ) : null}
                {(offer.tier !== null || offer.requires.length > 0 || offer.start || offer.end) && (
                    <ul className="ar-purchase-reqs">
                        {offer.tier !== null && (
                            <li title={t("traders.page.tierNote")}>
                                <MaskIcon src={UI_ICON.lock} size={20} />
                                {t("traders.page.traderTier", { tier: offer.tier })}
                            </li>
                        )}
                        {offer.requires.map((r) => (
                            <li key={r.id}>
                                <MaskIcon src={UI_ICON.lock} size={20} />
                                <LocalizedName value={r.name} fallback={r.tag ?? `#${r.id}`} />
                            </li>
                        ))}
                        {(offer.start || offer.end) && (
                            <li>
                                <MaskIcon src={UI_ICON.timer} size={20} />
                                {t("traders.page.window", { start: offer.start ?? "…", end: offer.end ?? "…" })}
                            </li>
                        )}
                    </ul>
                )}
            </div>

            {/* ActionSlot: WBP_PurchaseBase */}
            <div className="ar-purchase-action">
                {/* ItemAmountsSection: SecondaryPale, padding 0 24; header H6 (12 / 12), SecondaryLight divider (bottom 8), CostItems (bottom 12) */}
                <div className="ar-purchase-section">
                    {/* An item-value price swaps ItemAmountsSection for ItemValueSection, which has its own headers. */}
                    {!(offer.price.length === 0 && offer.valueCost) && (
                        <>
                            <p className="ar-purchase-head">{coinOnly ? strings.price : strings.requiredResources}</p>
                            <div className="ar-purchase-divider" />
                        </>
                    )}
                    {offer.price.length > 0 ? (
                        <ul className="space-y-2 pb-3">
                            {offer.price.map((p) => <CostRow key={p.id} item={p} refs={refs} times={n} />)}
                        </ul>
                    ) : offer.valueCost ? (
                        <ValueCost cost={offer.valueCost} refs={refs} strings={strings} times={n} />
                    ) : (
                        <p className="pb-3 type-ar-details text-[#606676]">{t("traders.page.noPrice")}</p>
                    )}
                </div>
                {/* SecondaryPale, padding 24 18 24 24: WBP_AmountSelector (54 high; 40 buttons, 128 value box, 32 apart; bottom 16) + PurchaseButton */}
                <div className="ar-purchase-buy">
                    <div className="ar-amount">
                        <button type="button" className="ar-amount-btn" disabled={n <= 1} aria-label="−" onClick={() => setAmount(Math.max(1, n - 1))}>
                            <span className="ar-amount-glyph" aria-hidden="true" />
                        </button>
                        <output className="ar-amount-value" aria-live="polite">×{n}</output>
                        <button type="button" className="ar-amount-btn" disabled={n >= max} aria-label="+" onClick={() => setAmount(Math.min(max, n + 1))}>
                            <span className="ar-amount-glyph ar-amount-glyph--plus" aria-hidden="true" />
                        </button>
                    </div>
                    {/* The site cannot buy: the button keeps the game's disabled look (SecondaryLight, Secondary × 0.4). */}
                    <button type="button" disabled className="ar-purchase-btn" title={t("traders.page.buyInGame")}>
                        {strings.purchase}
                    </button>
                </div>
            </div>
        </div>
    );
}

/* ── WBP_InventoryFilterListEntry in WBP_NPCQuickNavigationList: 46 Tertiary circle, 38 image ── */

function QuickNav({ others, current }: { others: Props["others"]; current: string }) {
    const { t } = useI18n();
    return (
        <nav aria-label={t("traders.page.others")} className="ar-npc-quicknav">
            {others.map((o) => (
                <LocalizedLink
                    key={o.slug}
                    href={`/traders/${o.slug}`}
                    aria-current={o.slug === current ? "page" : undefined}
                    title={o.name?.text}
                    className="ar-npc-quicknav-entry"
                >
                    <span className="ar-npc-quicknav-img">{o.portrait && <img src={o.portrait.url} alt={o.name?.text ?? o.slug} />}</span>
                </LocalizedLink>
            ))}
        </nav>
    );
}

/* ── Page: WBP_NPCScreenBase + WBP_TopBarTitle + WBP_NPCTradeScreen ─────────────────────── */

export default function TraderDetailView({ trader, strings, refs, tooltipItems, others, dataVersion, renderedAt }: Props) {
    const { t } = useI18n();
    const { setDetailName } = useBreadcrumb();
    const name = trader.name?.text ?? trader.slug;
    useEffect(() => {
        setDetailName(name);
        return () => setDetailName(null);
    }, [name, setDetailName]);

    const [tab, setTab] = useState<Tab>("trade");
    // Only the nomad trader has dated offers in the snapshot; the rotation tabs appear wherever there are any.
    const hasRotations = trader.offers.some((offer) => offer.start);
    const [requestedStart, setRequestedStart] = useState<string | null>(null);
    const timed = trader.offers.some((offer) => offer.start || offer.end);
    const now = useTradeMinute(timed);
    // Until the browser clock is read, use the server's render time so the first paint has a shelf.
    const clock = now ?? (timed ? renderedAt : null);
    const schedule = useMemo(
        () => tradeSchedule(trader.offers, clock, hasRotations ? requestedStart : null),
        [trader.offers, clock, hasRotations, requestedStart],
    );
    const { shelf: offers, previewStart, weeklyEnd } = schedule;
    const entries = useMemo(() => new Map(tooltipItems.map((c) => [String(c.id), c])), [tooltipItems]);

    const [selected, setSelected] = useState<string | null>(null);
    const current = offers.find((o) => o.offerId === selected)
        ?? (previewStart ? offers.find((o) => o.start === previewStart) : null)
        ?? offers[0];

    function changeRotation(start: string | null) {
        if (start === previewStart) return;
        setRequestedStart(start);
        setSelected(null);
    }

    return (
        <MainLayout>
            <ItemTooltipLayer items={tooltipItems} />
            <PageContainer>
                <div className="mx-auto max-w-[1824px]">
                    {/* WBP_TopBarTitle: back button · divider · Title – Subtitle · WBP_TabList */}
                    <div className="ar-npc-topbar">
                        <LocalizedLink href="/traders" aria-label={t("traders.page.back")} className="ar-npc-back">
                            <Icon path={mdChevronLeft} size={22} />
                        </LocalizedLink>
                        <span className="ar-npc-topbar-sep" aria-hidden="true" />
                        <h1 className="ar-npc-topbar-title"><LocalizedName value={trader.name} /></h1>
                        {trader.location && (
                            <>
                                <span className="ar-npc-topbar-dash" aria-hidden="true" />
                                <span className="ar-npc-topbar-title">{trader.location}</span>
                            </>
                        )}
                        <div role="tablist" className="ar-npc-tabs">
                            {([["trade", strings.trade], ["quests", t("traders.page.tabQuests")]] as const).map(([key, label]) => (
                                <button key={key} role="tab" type="button" aria-selected={tab === key} onClick={() => setTab(key)} className="ar-npc-tab">
                                    {label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="ar-npc-stage-wrap"><div className="ar-npc-stage">
                        {/* x < 784: the game shows the 3D trader here; the site shows the trader's dock art */}
                        <div className="ar-npc-art">
                            {trader.preview && <img src={trader.preview.url} alt="" />}
                            <QuickNav others={others} current={trader.slug} />
                        </div>

                        {tab === "trade" ? (
                            <div className="ar-npc-trade">
                                <div className="ar-npc-offers">
                                    {hasRotations && (
                                        <RotationControls schedule={schedule} onChange={changeRotation} />
                                    )}
                                    {weeklyEnd !== null && (
                                        <div className="ar-trade-section-head">
                                            <div className="flex items-center justify-between pb-2">
                                                <span>{strings.weeklyOffers}</span>
                                                <span className="text-ar-fg-muted"><TradeCountdown deadline={weeklyEnd} /></span>
                                            </div>
                                        </div>
                                    )}
                                    {!offers.length ? (
                                        <p className="ar-npc-empty" role="status">{strings.noTrades}</p>
                                    ) : (
                                        <ul key={previewStart ?? "current"} className="ar-offer-grid" aria-label={strings.trade}>
                                            {offers.map((o) => {
                                                const out = o.items[0];
                                                const label = out?.name?.text ?? `#${o.offerId}`;
                                                const added = o.start === previewStart;
                                                const phase = previewStart ? t(added ? "traders.page.added" : "traders.page.kept") : null;  // for screen readers only
                                                return (
                                                    <li key={o.offerId}>
                                                        <button
                                                            type="button"
                                                            className="ar-offer-btn"
                                                            aria-pressed={current?.offerId === o.offerId}
                                                            aria-label={phase ? `${label} · ${phase}` : label}
                                                            onClick={() => {
                                                                setSelected(o.offerId);
                                                                if (window.innerWidth < 1280) document.getElementById("trader-purchase")?.scrollIntoView({ behavior: "smooth", block: "start" });
                                                            }}
                                                            {...(out && refs[out.id] ? itemTooltipProps(Number(out.id)) : {})}
                                                        >
                                                            <OfferTile offer={o} refs={refs} expired={false} isNew={added} />
                                                        </button>
                                                    </li>
                                                );
                                            })}
                                        </ul>
                                    )}
                                </div>
                                {current && (
                                    <div id="trader-purchase" className="ar-npc-preview">
                                        <PurchasePreview key={`${previewStart}:${current.offerId}`} offer={current} refs={refs} entry={entries.get(current.items[0]?.id ?? "")} strings={strings} />
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="ar-npc-quests">
                                {trader.quests.length === 0 ? (
                                    <p className="ar-npc-empty">{t("traders.page.noQuests")}</p>
                                ) : (
                                    <ul className="space-y-2">
                                        {trader.quests.map((q) => (
                                            <li key={q.id}>
                                                <LocalizedLink href={`/quests/${q.id}`} className="ar-npc-quest">
                                                    <MaskIcon src={UI_ICON.quest} size={24} />
                                                    <span className="min-w-0 flex-1">
                                                        <span className="block truncate type-ar-body font-bold"><LocalizedName value={q.title} fallback={`#${q.id}`} /></span>
                                                        <span className="type-ar-details opacity-70">
                                                            {t("traders.page.objectives", { count: q.objectives })}
                                                            {q.after.length > 0 && ` · ${t("traders.page.questAfter", { count: q.after.length })}`}
                                                        </span>
                                                    </span>
                                                    <Icon path={mdChevronRight} size={20} className="opacity-60" />
                                                </LocalizedLink>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        )}
                    </div>
                    </div>

                    <p className="mt-6 type-ar-caption text-ar-fg-subtle">
                        {t("traders.page.sources", { version: dataVersion, date: trader.src.offers.startsWith("server@") ? trader.src.offers.slice(7) : "—" })}
                    </p>
                </div>
            </PageContainer>
        </MainLayout>
    );
}
