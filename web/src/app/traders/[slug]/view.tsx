"use client";

import React, { useEffect, useMemo, useState, useSyncExternalStore } from "react";

const noSubscribe = () => () => {};
import LocalizedLink from "@/components/LocalizedLink";
import MainLayout from "@/components/MainLayout";
import { Icon, PageContainer, cn } from "@/components/md3";
import { mdCategory, mdChevronLeft, mdChevronRight } from "@/components/md3/icons";
import { useBreadcrumb } from "@/contexts/BreadcrumbContext";
import { useI18n } from "@/contexts/I18nContext";
import type { CatalogEntry } from "@/lib/data/catalog";
import type { OfferValueCost, StashService, TraderImage, TraderPageEntry, TraderPageOffer, TraderStrings } from "@/lib/data/traders";
import type { EntityRef, LocalizedText } from "@/lib/data/types";

import { CATEGORY_ICONS, ItemTile, formatNumber, type ItemTileEntry } from "../../items/item-visuals";
import { ItemTooltipLayer, itemTooltipProps } from "../../items/ItemTooltip";
import { TradeCountdown, useTradeMinute } from "../rotation";
import { beijingTime, tradeGroups, tradeSchedule, type TradeGroup } from "../schedule";
import { COIN_ID, LocalizedName, MaskIcon, UI_ICON } from "../shared";

/** An offered or priced item: its tile from the shared item-art table, plus catalog facts when it is in the catalog. */
export interface OfferRefInfo extends ItemTileEntry {
    /** In the item catalog: has a page, a tooltip, a description. */
    inCatalog: boolean;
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

const STASH_KEY = "service:stash";

function OfferTile({ offer, refs, expired, isNew = false, upcoming = false }: { offer: TraderPageOffer; refs: Record<string, OfferRefInfo>; expired: boolean; isNew?: boolean; upcoming?: boolean }) {
    const { locale } = useI18n();
    const out = offer.items[0];
    const info = out ? refs[out.id] : undefined;
    const price = offer.price[0];
    const priceInfo = price ? refs[price.id] : undefined;
    const value = offer.valueCost;
    const costIcon = (src: string) => <span className="ar-offer-cost-icon ar-offer-cost-icon--mask" style={{ ["--ar-mask" as string]: `url("${src}")` }} />;
    // CostSection (UOfferTileWidget::OnViewModelChanged): an item-value price shows ExchangeIcon
    // (T_UI_Icon_Exchange) and RequiredItemValue; an item-amount price is shown only when it has
    // exactly one cost item (that item's type icon and RequiredAmount); otherwise it stays hidden.
    let cost: React.ReactNode = null;
    if (value && offer.price.length === 0) {
        cost = <>{costIcon(UI_ICON.exchange)}<span className="ar-offer-text">{tileCost(value.value, locale)}</span></>;
    } else if (price && offer.price.length === 1) {
        const glyph = price.id === COIN_ID
            ? UI_ICON.coin
            : priceInfo?.typeIconUrl ?? (priceInfo?.category ? CATEGORY_ICONS[priceInfo.category] : undefined);
        cost = <>{glyph && costIcon(glyph)}<span className="ar-offer-text">{tileCost(price.qty ?? 0, locale)}</span></>;
    }
    const status = offer.tier !== null || offer.limit?.refreshS || isNew || upcoming ? (
        <>
            {offer.tier !== null && <span style={{ ["--ar-mask" as string]: `url("${UI_ICON.lock}")` }} />}
            {(offer.limit?.refreshS || upcoming) && <span style={{ ["--ar-mask" as string]: `url("${UI_ICON.timer}")` }} />}
            {/* NewIcon: M_NewThingMarker 16 × 16, Primary — here it marks offers that open with the chosen rotation */}
            {isNew && <span className="ar-new" />}
        </>
    ) : null;
    return (
        <ItemTile
            size="offer"
            glow
            entry={info ?? { tier: 0 }}
            className={cn(expired && "opacity-45", upcoming && "ar-offer-tile--upcoming")}
            status={status}
            amount={offer.limit ? `${offer.limit.max}/${offer.limit.max}` : out?.qty !== undefined && out.qty > 1 ? `×${out.qty}` : undefined}
            cost={cost}
        />
    );
}

/* ── WBP_CostItem: 48 tile · left 16: NameText (Details) over AmountText (BodyEmphasis);
      bottom 8, then a SecondaryLight divider across the row ─────────────────────────── */

function CostRow({ item, refs, times }: { item: EntityRef; refs: Record<string, OfferRefInfo>; times: number }) {
    const info = refs[item.id];
    const body = (
        <>
            <ItemTile entry={info ?? { tier: 0 }} bar={false} glow={!!info?.inCatalog} className="ar-purchase-cost-tile" />
            <span className="ar-purchase-cost-text">
                <span className="ar-purchase-cost-name"><LocalizedName value={item.name} fallback={`#${item.id}`} /></span>
                <span className="ar-purchase-cost-amount">{formatNumber((item.qty ?? 0) * times)}</span>
            </span>
        </>
    );
    return (
        <li className="ar-purchase-cost">
            {info?.inCatalog ? (
                <LocalizedLink href={`/items/${item.id}`} className="ar-purchase-cost-row focus-visible:outline-2 focus-visible:outline-[#090C19]" {...itemTooltipProps(Number(item.id))}>
                    {body}
                </LocalizedLink>
            ) : (
                <div className="ar-purchase-cost-row">{body}</div>
            )}
        </li>
    );
}

/* ── WBP_PurchaseBase ItemValueSection: ItemValueHeader1 "Required Item Value" over
      RequiredItemsValueWidget (WBP_CurrencyAmount), ItemValueHeader2 "Eligible Items" over
      CostItemsEntryBox. Item value = the item's sell value in coins. ───────────────────── */

/** ItemValueSection (WBP_PurchaseBase), padding 24 16 24 16 on SecondaryPale:
 *  HorizontalBox_0 — "Eligible Items" H6 Secondary, T_UI_Icon_Exchange 24 right (bottom 12)
 *  Divider_2 SecondaryLight (bottom 8)
 *  AcceptedCategoriesEntryBox — wrap 8 × 8 of WBP_TradeInputCategory (48, RoundedBox 8 Tertiary, icon 36 SecondaryMid)
 *  Spacer 8, AcceptedItemsEntryBox — wrap 8 × 8 of WBP_TradeInputItem (48 inventory tile, no bottom bar, icon 40)
 *  Divider_1 (12 / 12), HorizontalBox_1 — "Required Item Value" H6 Secondary, WBP_CurrencyAmount right. */
function ValueCost({ cost, refs, strings, times }: { cost: OfferValueCost; refs: Record<string, OfferRefInfo>; strings: TraderStrings; times: number }) {
    return (
        <div className="ar-value">
            <p className="ar-value-row">
                <span className="ar-purchase-h6">{strings.eligibleItems}</span>
                <MaskIcon src={UI_ICON.exchange} size={24} className="ar-value-exchange" />
            </p>
            <div className="ar-purchase-divider" />
            {cost.tags.length > 0 && (
                <ul className="ar-value-entries">
                    {cost.tags.map((g) => (
                        <li key={g.tag} className="ar-value-category" title={g.name ?? g.tag} aria-label={g.name ?? g.tag}>
                            {g.iconUrl ? <MaskIcon src={g.iconUrl} size={36} /> : <Icon path={mdCategory} size={36} />}
                        </li>
                    ))}
                </ul>
            )}
            {cost.items.length > 0 && (
                <ul className="ar-value-entries ar-value-items">
                    {cost.items.map((it) => {
                        const info = refs[it.id];
                        const tile = <ItemTile entry={info ?? { tier: 0 }} bar={false} glow={!!info?.inCatalog} className="ar-value-tile" />;
                        return (
                            <li key={it.id}>
                                {info?.inCatalog ? (
                                    <LocalizedLink href={`/items/${it.id}`} aria-label={it.name?.text ?? `#${it.id}`} {...itemTooltipProps(Number(it.id))}>{tile}</LocalizedLink>
                                ) : <span title={it.name?.text ?? undefined}>{tile}</span>}
                            </li>
                        );
                    })}
                </ul>
            )}
            <div className="ar-purchase-divider ar-value-divider" />
            <p className="ar-value-row">
                <span className="ar-purchase-h6">{strings.requiredItemValue}</span>
                <span className="ar-value-amount">
                    <MaskIcon src={UI_ICON.coin} size={24} />
                    {formatNumber(cost.value * times)}
                </span>
            </p>
        </div>
    );
}

/* ── WBP_ItemPurchasePreview (468, min 756, Primary) + ActionSlot WBP_PurchaseBase ───────── */

/** The dated shelf: one section per sale window, headed by the window (Beijing time) and its countdown
 *  (to closing when live, to opening when upcoming). The sections scroll together under the services row. */
function TradeGroups({ groups, current, refs, strings, onSelect, variant }: {
    variant: "dim" | "fold";
    groups: TradeGroup[];
    current: string | null;
    refs: Record<string, OfferRefInfo>;
    strings: TraderStrings;
    onSelect: (offerId: string) => void;
}) {
    const { t } = useI18n();
    const [open, setOpen] = useState(false);
    if (!groups.length) return <p className="ar-npc-empty" role="status">{strings.noTrades}</p>;
    const upcoming = groups.filter((g) => !g.live);
    const upcomingCount = upcoming.reduce((n, g) => n + g.offers.length, 0);
    // Version B folds the upcoming windows behind one toggle; version A shows them dimmed.
    const shown = variant === "fold" && !open ? groups.filter((g) => g.live) : groups;
    const toggle = variant === "fold" && upcoming.length > 0 && (
        <button type="button" className="ar-trade-fold" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
            <span>{t("traders.page.upcomingCount", { count: upcomingCount })}</span>
            <Icon path={mdChevronRight} size={22} className={cn("ar-trade-fold-chevron", open && "rotate-90")} />
        </button>
    );
    const firstUpcoming = shown.findIndex((g) => !g.live);
    return (
        <div className="ar-trade-groups">
            {shown.map((g, gi) => (
                <React.Fragment key={g.key}>
                {variant === "fold" && gi === firstUpcoming && toggle}
                <section className={cn("ar-trade-group", !g.live && "ar-trade-group--upcoming")} aria-label={`${g.start ?? ""} – ${g.end ?? ""}`}>
                    <div className="ar-trade-section-head">
                        <div className="ar-trade-section-row">
                            <span>
                                {g.start || g.end
                                    ? `${g.start ? windowDate(g.start) : "…"} – ${g.end ? windowDate(g.end) : "…"}`
                                    : strings.trade}
                            </span>
                            {g.live ? (
                                g.to !== null && <span className="ar-trade-section-timer"><TradeCountdown deadline={g.to} /></span>
                            ) : (
                                g.from !== null && (
                                    <span className="ar-trade-section-timer ar-trade-section-timer--upcoming">
                                        {t("traders.page.startsIn")}<TradeCountdown deadline={g.from} />
                                    </span>
                                )
                            )}
                        </div>
                    </div>
                    <ul className="ar-offer-grid" aria-label={strings.trade}>
                        {g.offers.map((o) => {
                            const out = o.items[0];
                            return (
                                <li key={o.offerId}>
                                    <button
                                        type="button"
                                        className="ar-offer-btn"
                                        aria-pressed={current === o.offerId}
                                        aria-label={out?.name?.text ?? `#${o.offerId}`}
                                        onClick={() => {
                                            onSelect(o.offerId);
                                            if (window.innerWidth < 1280) document.getElementById("trader-purchase")?.scrollIntoView({ behavior: "smooth", block: "start" });
                                        }}
                                        {...(out && refs[out.id]?.inCatalog ? itemTooltipProps(Number(out.id)) : {})}
                                    >
                                        <OfferTile offer={o} refs={refs} expired={false} isNew={false} upcoming={variant === "dim" && !g.live} />
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                </section>
                </React.Fragment>
            ))}
            {variant === "fold" && firstUpcoming < 0 && toggle}
            <p className="ar-rotation-note">{t("traders.page.groupNote")} {t("traders.page.scheduleNote")}</p>
        </div>
    );
}

/** Remaining time as whole days, or hours under a day. */
function spanText(ms: number, t: (key: string, vars?: Record<string, string | number>) => string): string {
    const hours = Math.max(0, ms) / 3_600_000;
    return hours >= 24 ? t("traders.page.spanDays", { n: Math.floor(hours / 24) }) : t("traders.page.spanHours", { n: Math.max(1, Math.ceil(hours)) });
}

/** "2026-12-14 05:00" → "12-14 05:00"; the export truncates seconds, so 04:59 is the last minute. */
const windowDate = (value: string) => value.slice(5, 16);

function OfferWindow({ start, end }: { start: string | null; end: string | null }) {
    const { t } = useI18n();
    const now = useTradeMinute(true);
    const from = start ? beijingTime(start) : null;
    const to = end ? beijingTime(end) + 60_000 : null;
    let state: string | null = null;
    if (now !== null) {
        if (from !== null && now < from) state = t("traders.page.windowOpensIn", { span: spanText(from - now, t) });
        else if (to !== null && now >= to) state = t("traders.page.windowEnded");
        else if (to !== null) state = t("traders.page.windowLeft", { span: spanText(to - now, t) });
    }
    return (
        <p className="ar-purchase-reqs">
            <MaskIcon src={UI_ICON.timer} size={16} className="ar-purchase-reqs-icon" />
            {t("traders.page.window", { start: start ? windowDate(start) : "…", end: end ? windowDate(end) : "…" })}
            {state && ` · ${state}`}
        </p>
    );
}

function PurchasePreview({ offer, refs, entry, strings }: { offer: TraderPageOffer; refs: Record<string, OfferRefInfo>; entry: CatalogEntry | undefined; strings: TraderStrings }) {
    const { t, locale } = useI18n();
    const out = offer.items[0];
    const info = out ? refs[out.id] : undefined;
    const tip = entry?.tooltips?.[locale] ?? null;
    // The site cannot buy: no AmountSelector or purchase button, so the cost is for one purchase.
    const n = 1;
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
                                <Icon path={info.category ? CATEGORY_ICONS[info.category] : mdCategory} size={20} />
                            )}
                        </span>
                        <span className={cn("ar-tt-chip", `ar-rarity-${info.tier}`)}>{info.tagLabel}</span>
                        {info.tier >= 1 && info.tier <= 5 && <span className={cn("ar-tt-chip", `ar-rarity-${info.tier}`)}>{t(`items.tiers.t${info.tier}`)}</span>}
                    </div>
                )}
                {/* ItemNameText H4 (bottom 8) */}
                <h2 className="ar-purchase-name">
                    {info?.inCatalog ? (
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
                    <div className="ar-purchase-effects">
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
                {/* Site addition (not in the game, which only shows a "Locked" error bar to a player who has
                    not unlocked it): the unlock condition as a muted note. */}
                {(offer.tier !== null || offer.requires.length > 0) && (
                    <p className="ar-purchase-reqs" title={offer.tier !== null ? t("traders.page.tierNote") : undefined}>
                        <MaskIcon src={UI_ICON.lock} size={16} className="ar-purchase-reqs-icon" />
                        {[
                            ...(offer.tier !== null ? [t("traders.page.traderTier", { tier: offer.tier })] : []),
                            ...offer.requires.map((r) => r.name?.text ?? r.tag ?? `#${r.id}`),
                        ].join(" · ")}
                    </p>
                )}
                {/* Site addition: the offer's own sale window from the server snapshot (Beijing time). */}
                {(offer.start || offer.end) && <OfferWindow start={offer.start ?? null} end={offer.end ?? null} />}
            </div>

            {/* ActionSlot: WBP_PurchaseBase */}
            <div className="ar-purchase-action">
                {/* ItemAmountsSection: SecondaryPale, padding 0 24; header H6 (12 / 12), SecondaryLight divider (bottom 8), CostItems (bottom 12) */}
                <div className={offer.price.length === 0 && offer.valueCost ? undefined : "ar-purchase-section"}>
                    {/* An item-value price swaps ItemAmountsSection for ItemValueSection, which has its own headers. */}
                    {!(offer.price.length === 0 && offer.valueCost) && (
                        <>
                            <p className="ar-purchase-head">{coinOnly ? strings.price : strings.requiredResources}</p>
                            <div className="ar-purchase-divider" />
                        </>
                    )}
                    {offer.price.length > 0 ? (
                        <ul className="ar-purchase-costs">
                            {offer.price.map((p) => <CostRow key={p.id} item={p} refs={refs} times={n} />)}
                        </ul>
                    ) : offer.valueCost ? (
                        <ValueCost cost={offer.valueCost} refs={refs} strings={strings} times={n} />
                    ) : (
                        <p className="pb-3 type-ar-details text-[#606676]">{t("traders.page.noPrice")}</p>
                    )}
                </div>
            </div>
        </div>
    );
}

/* ── Services: UStashUpgradeOfferTileWidget / UStashUpgradeOfferViewData (Ermal only) ──────────
   Tile: InventoryTile with T_UI_ExpandStash at quality 0; ProgressBar with MaxLevel notches and
   CurrentLevel / MaxLevel filled; SlotCountText "+N" (always signed) while an upgrade remains. */

function stashExpansion(stash: StashService, level: number): number {
    const cur = stash.levels[level];
    const next = stash.levels[level + 1];
    return cur && next ? Math.max(0, next.slots - cur.slots) : 0;
}

function StashTile({ stash, level }: { stash: StashService; level: number }) {
    const notches = Math.max(1, stash.maxLevel);
    const expansion = stashExpansion(stash, level);
    return (
        <ItemTile
            size="offer"
            glow
            // SetSelectedIconColor(true, Secondary): the white glyph turns dark on the selected well
            entry={{ tier: 0, category: null, iconUrl: stash.iconUrl ?? undefined, invertSelected: true }}
            className="ar-offer-tile--stash"
            amount={
                <span className="ar-stash-bar" aria-hidden="true">
                    {Array.from({ length: notches }, (_, i) => <span key={i} data-on={i < level ? "true" : undefined} />)}
                </span>
            }
            cost={expansion > 0 ? <span className="ar-offer-text">+{expansion}</span> : undefined}
        />
    );
}

function StashPreview({ stash, level, onLevel, refs, strings }: { stash: StashService; level: number; onLevel: (n: number) => void; refs: Record<string, OfferRefInfo>; strings: TraderStrings }) {
    const { t } = useI18n();
    const cur = stash.levels[level];
    const expansion = stashExpansion(stash, level);
    const cost = cur?.upgradeCost ?? null;
    return (
        <div className="ar-purchase">
            <div className="ar-purchase-body">
                <h2 className="ar-purchase-name">{stash.title}</h2>
                {stash.description && <p className="ar-purchase-desc">{stash.description}</p>}
                {expansion > 0 && stash.effectFormat && (
                    <div className="ar-purchase-effects">
                        <div className="ar-tt-stat ar-tt-stat--effect"><span>{stash.effectFormat.replace("{0}", String(expansion))}</span></div>
                    </div>
                )}
                {/* Site addition: the player's stash level is account data, so the reader picks it. */}
                <div className="ar-stash-levels" role="radiogroup" aria-label={t("traders.page.stashLevel")}>
                    <span className="ar-purchase-cost-name">{t("traders.page.stashLevel")}</span>
                    <div className="flex flex-wrap gap-2">
                        {stash.levels.map((lv, i) => (
                            <button key={lv.assetId} type="button" role="radio" aria-checked={i === level} className="ar-npc-tab ar-stash-level" onClick={() => onLevel(i)}>
                                {`T${i} · ${lv.slots}`}
                            </button>
                        ))}
                    </div>
                    <p className="ar-purchase-desc !mb-0 text-[0.85em]">{cost ? t("traders.page.stashLevelNote") : t("traders.page.stashMax")}</p>
                </div>
            </div>
            {cost && (
                <div className="ar-purchase-action">
                    <ValueCost cost={cost} refs={refs} strings={strings} times={1} />
                </div>
            )}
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
    const timed = trader.offers.some((offer) => offer.start || offer.end);
    const now = useTradeMinute(timed);
    // Until the browser clock is read, use the server's render time so the first paint has a shelf.
    const clock = now ?? (timed ? renderedAt : null);
    const schedule = useMemo(
        () => tradeSchedule(trader.offers, clock, null),
        [trader.offers, clock],
    );
    const { shelf, previewStart, weeklyEnd } = schedule;
    // Dated shelves (the nomad trader): no weekly view, every offer under its own sale window.
    const groups = useMemo(() => (hasRotations ? tradeGroups(trader.offers, clock) : null), [hasRotations, trader.offers, clock]);
    const offers = groups ? groups.flatMap((g) => g.offers) : shelf;
    // Trial: two ways to set upcoming windows apart, switched with ?shelf=dim (default) or ?shelf=fold.
    const shelfVariant = useSyncExternalStore(
        noSubscribe,
        () => (new URLSearchParams(window.location.search).get("shelf") === "fold" ? "fold" : "dim"),
        () => "dim" as const,
    );
    const entries = useMemo(() => new Map(tooltipItems.map((c) => [String(c.id), c])), [tooltipItems]);

    const [selected, setSelected] = useState<string | null>(null);
    const stash = trader.services?.stash ?? null;
    const [stashLevel, setStashLevel] = useState(0);
    const stashSelected = stash !== null && selected === STASH_KEY;
    const current = offers.find((o) => o.offerId === selected)
        ?? (previewStart ? offers.find((o) => o.start === previewStart) : null)
        ?? offers[0];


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
                                    {stash && !previewStart && (
                                        // StashButtonContainer: ServicesLabel + StashUpgradeTileView; stays put while the shelf scrolls
                                        <section className="ar-trade-services" aria-label={strings.services}>
                                            <div className="ar-trade-section-head">
                                                <div className="ar-trade-section-row"><span>{strings.services}</span></div>
                                            </div>
                                            <ul className="ar-offer-grid">
                                                <li>
                                                    <button type="button" className="ar-offer-btn" aria-pressed={stashSelected} aria-label={stash.title ?? "stash"} onClick={() => setSelected(STASH_KEY)}>
                                                        <StashTile stash={stash} level={stashLevel} />
                                                    </button>
                                                </li>
                                            </ul>
                                        </section>
                                    )}
                                    {!groups && weeklyEnd !== null && (
                                        <div className="ar-trade-section-head">
                                            <div className="ar-trade-section-row">
                                                <span>{strings.weeklyOffers}</span>
                                                <span className="ar-trade-section-timer"><TradeCountdown deadline={weeklyEnd} /></span>
                                            </div>
                                        </div>
                                    )}
                                    {groups ? (
                                        <TradeGroups variant={shelfVariant} groups={groups} current={stashSelected ? null : current?.offerId ?? null} refs={refs} strings={strings} onSelect={setSelected} />
                                    ) : !offers.length ? (
                                        <p className="ar-npc-empty" role="status">{strings.noTrades}</p>
                                    ) : (
                                        <ul key={previewStart ?? "current"} className="ar-offer-grid ar-offer-grid--shelf" aria-label={strings.trade}>
                                            {offers.map((o) => {
                                                const out = o.items[0];
                                                const label = out?.name?.text ?? `#${o.offerId}`;
                                                const added = previewStart !== null && o.start === previewStart;
                                                const phase = previewStart ? t(added ? "traders.page.added" : "traders.page.kept") : null;  // for screen readers only
                                                return (
                                                    <li key={o.offerId}>
                                                        <button
                                                            type="button"
                                                            className="ar-offer-btn"
                                                            aria-pressed={!stashSelected && current?.offerId === o.offerId}
                                                            aria-label={phase ? `${label} · ${phase}` : label}
                                                            onClick={() => {
                                                                setSelected(o.offerId);
                                                                if (window.innerWidth < 1280) document.getElementById("trader-purchase")?.scrollIntoView({ behavior: "smooth", block: "start" });
                                                            }}
                                                            {...(out && refs[out.id]?.inCatalog ? itemTooltipProps(Number(out.id)) : {})}
                                                        >
                                                            <OfferTile offer={o} refs={refs} expired={false} isNew={added} />
                                                        </button>
                                                    </li>
                                                );
                                            })}
                                        </ul>
                                    )}
                                </div>
                                {stash && stashSelected ? (
                                    <div id="trader-purchase" className="ar-npc-preview">
                                        <StashPreview stash={stash} level={stashLevel} onLevel={setStashLevel} refs={refs} strings={strings} />
                                    </div>
                                ) : current && (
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
