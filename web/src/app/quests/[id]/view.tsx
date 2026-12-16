"use client";

import React, { useEffect, useSyncExternalStore } from "react";
import LocalizedLink from "@/components/LocalizedLink";
import MainLayout from "@/components/MainLayout";
import { Icon, IconButton, PageContainer, cn } from "@/components/md3";
import { mdArrowBack, mdChevronLeft, mdChevronRight } from "@/components/md3/icons";
import { useBreadcrumb } from "@/contexts/BreadcrumbContext";
import { useI18n } from "@/contexts/I18nContext";
import type { CatalogEntry } from "@/lib/data/catalog";
import type { QuestEntry, QuestLink, QuestObjective, QuestSection, QuestStrings } from "@/lib/data/quests";
import type { EntityRef, LocalizedText } from "@/lib/data/types";
import type { CatalogCategory, RarityTier } from "@/lib/sample-catalog";

import { ItemTile, type ItemTileEntry, formatNumber } from "../../items/item-visuals";
import { ItemTooltipLayer, itemTooltipProps } from "../../items/ItemTooltip";
import { LocalizedName, MaskIcon, UI_ICON } from "../../traders/shared";

export interface QuestRefInfo extends ItemTileEntry {
    tier: RarityTier | number;
    category?: CatalogCategory | null;
    /** In the item catalog: links to its page and has a tooltip. Cosmetics are not. */
    inCatalog: boolean;
    iconUrl?: string;
    typeIconUrl?: string;
    level?: number;
    levelIconUrl?: string;
    stackSize: number;
}

interface Props {
    quest: QuestEntry;
    strings: QuestStrings;
    refs: Record<string, QuestRefInfo>;
    tooltipItems: readonly CatalogEntry[];
    siblings: QuestLink[];
    sectionKey: QuestSection["key"] | null;
    dataVersion: string;
}

/** Server time (Unix seconds, as a string) → Beijing time "YYYY-MM-DD HH:mm"; the same on server and client. */
function beijingTime(raw: string | undefined): string {
    const sec = Number(raw);
    if (!raw || !Number.isFinite(sec)) return "…";
    const d = new Date((sec + 8 * 3600) * 1000);
    const p = (n: number) => String(n).padStart(2, "0");
    return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`;
}

/* ── Reward / granted item: EmbarkTileView entry 96 × 96, spacing 8 ───────── */

function RewardTile({ item, refs }: { item: EntityRef; refs: Record<string, QuestRefInfo> }) {
    const info = refs[item.id];
    const name = item.name?.text ?? item.tag?.split(".").pop() ?? `#${item.id}`;
    if (!info) {
        // Not an item in the catalog (raider-manual XP, a workshop room…): the name stands in for the tile.
        return (
            <li className="ar-quest-reward ar-quest-reward--text" title={name}>
                <span className="line-clamp-3">{name}</span>
                {item.qty !== undefined && item.qty > 1 && <span className="ar-quest-reward-qty">×{formatNumber(item.qty)}</span>}
            </li>
        );
    }
    if (!info.inCatalog) {
        // A cosmetic (outfit, emote, colour option…): InitFromCosmeticViewModel sets no amount
        // display, so the tile shows no count. No item page to link to.
        return (
            <li className="ar-quest-reward" title={name}>
                <ItemTile entry={info} fluid />
            </li>
        );
    }
    // UQuestDescriptionWidget::OnItemEntryInitialized → InitGeneric(…, Amount): SetAmount hides the
    // count for a single item that cannot stack (amount ≤ 1 and max stack ≤ 1), else "×amount".
    const qty = item.qty ?? 1;
    const showQty = !(qty <= 1 && (info.stackSize ?? 1) <= 1);
    return (
        <li className="ar-quest-reward">
            <LocalizedLink href={`/items/${item.id}`} aria-label={name} className="ar-quest-reward-link" {...itemTooltipProps(Number(item.id))}>
                <ItemTile entry={info} quantity={showQty ? qty : undefined} glow fluid />
            </LocalizedLink>
        </li>
    );
}

/* ── WBP_QuestObjectiveEntry: checkbox (Available diamond) + Body text (wrap 320) + progress ── */

/*
 * Objective rows as the quest screen shows them right after the quest is accepted, nothing done yet
 * (UQuestObjectiveEntryWidget::UpdateVisuals → UQuestObjectiveCheckbox::UpdateActiveVisibility):
 * - active: no prerequisite left (UQuestViewModel::IsObjectiveActive; optional prerequisites do not
 *   block). On a quest without prerequisites (not chained) every objective is active.
 * - current: active on a chained quest → CurrentChainedSize 22, else DefaultSize 16 (optional: 16).
 * - box: ActiveBorder, BorderWidth 1, radius 0 (optional: a circle), Mandatory/OptionalPrimaryColor
 *   (Secondary / Tertiary) at ActiveOpacityState Default when active, else Opacity3 (0.4).
 * - text: Mandatory/OptionalColor, Default opacity when active, else Opacity2 (0.7).
 * - ChainedLineTop: SizeBox 17 − size / 2, Default when active else Opacity3; ChainedLineBot: Default
 *   on a quest that is not chained, else Opacity3. Both only on in-one-round quests (bot not on the last).
 * - ProgressText only when more than one is needed.
 */
interface ObjectiveState { active: boolean; current: boolean; done?: boolean }

/**
 * Which state the objective list draws: "accepted" (just taken, nothing done) or "completed" (every
 * objective done, the quest ready to claim: bQuestCompleted / bCanClaim). Kept for later use; the
 * page shows "accepted". Preview: ?objectives=completed.
 */
export type ObjectivesVariant = "accepted" | "completed";

const noopSubscribe = () => () => {};
function usePreviewVariant(): ObjectivesVariant | null {
    return useSyncExternalStore(
        noopSubscribe,
        () => (new URLSearchParams(window.location.search).get("objectives") === "completed" ? "completed" : null),
        () => null,
    );
}

const QUOTES = new Set(['"', "'", "“", "”", "‘", "’", "「", "」", "『", "』", "《", "》"]);

/**
 * Where the item's name sits in the objective text ("将“常青计划”蓝图交给天玟" holds "常青计划蓝图"):
 * compared without quote marks and case, then widened over the quotes around it. Null when the text
 * words the item differently.
 */
function findItemName(text: string, name: string): [number, number] | null {
    const keep: number[] = [];
    let flat = "";
    for (let i = 0; i < text.length; i++) {
        if (QUOTES.has(text[i])) continue;
        keep.push(i);
        flat += text[i].toLowerCase();
    }
    const needle = [...name].filter((c) => !QUOTES.has(c)).join("").toLowerCase();
    const at = needle ? flat.indexOf(needle) : -1;
    if (at < 0) return null;
    let start = keep[at];
    let end = keep[at + needle.length - 1] + 1;
    while (start > 0 && QUOTES.has(text[start - 1])) start--;
    while (end < text.length && QUOTES.has(text[end])) end++;
    return [start, end];
}

/** The objective text; with an item card, the item's name is marked and alone opens the card on hover (the whole text when the name is not found). */
function ObjectiveLabel({ text, itemName, itemId }: { text: LocalizedText; itemName: LocalizedText | null; itemId?: string }) {
    const { locale } = useI18n();
    if (!itemName || !itemId) return <LocalizedName value={text} />;
    const tip = itemTooltipProps(Number(itemId));
    const span = itemName.lang === text.lang ? findItemName(text.text, itemName.text) : null;
    const body = span ? (
        <>
            {text.text.slice(0, span[0])}
            <span className="ar-quest-objective-item" {...tip}>{text.text.slice(span[0], span[1])}</span>
            {text.text.slice(span[1])}
        </>
    ) : (
        <span className="ar-quest-objective-item" {...tip}>{text.text}</span>
    );
    if (text.lang === locale) return body;
    return (
        <span lang={text.lang}>
            {body}
            <span className="ml-1 align-middle font-mono text-[0.6em] font-bold opacity-60">{text.lang.slice(0, 2).toUpperCase()}</span>
        </span>
    );
}

function ObjectiveRow({ o, state, inOneRound, chained, last }: { o: QuestObjective; state: ObjectiveState; inOneRound: boolean; chained: boolean; last: boolean }) {
    const { t } = useI18n();
    const size = state.current && !o.optional ? 22 : 16;
    return (
        <li
            className={cn("ar-quest-objective", !state.active && "ar-quest-objective--inactive", state.done && "ar-quest-objective--done", o.optional && "ar-quest-objective--optional")}
            style={{ ["--ar-quest-box" as string]: size }}
        >
            <span className="ar-quest-objective-state" aria-hidden="true">
                <span className={cn("ar-quest-objective-line ar-quest-objective-line--top", !inOneRound && "invisible")} />
                <span className="ar-quest-checkbox"><span /></span>
                <span className={cn("ar-quest-objective-line ar-quest-objective-line--fill", chained && "ar-quest-objective-line--faint", (!inOneRound || last) && "invisible")} />
            </span>
            {/* Overlay padding top 4 / bottom 16 → ObjectiveContent padding 5: Body (wrap 320) + BodyTooltip progress */}
            <span className="ar-quest-objective-content">
                <span className="ar-quest-objective-text block type-ar-body">
                    {o.text ? <ObjectiveLabel text={o.text} itemName={o.item?.name ?? null} itemId={o.item?.id} /> : <span className="opacity-60">{o.type}</span>}
                    {o.hidden && <span className="ar-quest-hidden-tag type-ar-caption">{t("quests.page.hiddenObjective")}</span>}
                </span>
                {o.amount > 1 && <span className="ar-quest-progress block">{state.done ? formatNumber(o.amount) : 0}/{formatNumber(o.amount)}</span>}
            </span>
        </li>
    );
}

function Objectives({ objectives, strings, variant: given = "accepted" }: { objectives: QuestObjective[]; strings: QuestStrings; variant?: ObjectivesVariant }) {
    const variant = usePreviewVariant() ?? given;
    const completed = variant === "completed";
    // UQuestViewModel: bIsInOneMission when any objective has a Group, bIsChainedQuest when any has
    // ParentObjectiveIds. WBP_QuestObjectives shows the In-progress "In One Round" header (outlined
    // diamond + line down to the first box) or a 24 spacer; a chained quest keeps the given order.
    const inOneRound = objectives.some((o) => o.group);
    const chained = objectives.some((o) => o.after?.length);
    const optional = new Set(objectives.filter((o) => o.optional).map((o) => o.id));
    return (
        <div>
            {inOneRound ? (
                <div className={cn("ar-quest-oneround", completed && "ar-quest-oneround--completed")}>
                    <span className="ar-quest-oneround-mark" aria-hidden="true"><span /></span>
                    <span className="type-ar-details">{strings.inOneRound}</span>
                </div>
            ) : (
                <div className="h-6" />
            )}
            <ul className="px-4">
                {objectives.map((o, i) => {
                    // Completed quest: every box is the filled check, and bQuestCompleted makes them all
                    // inactive (Opacity3 box and lines, Opacity2 text); no current objective.
                    const active = !completed && (!chained || (o.after ?? []).every((id) => optional.has(id)));
                    return (
                        <ObjectiveRow key={o.id ?? i} o={o} state={{ active, current: chained && active, done: completed }} inOneRound={inOneRound} chained={chained || completed} last={i === objectives.length - 1} />
                    );
                })}
            </ul>
        </div>
    );
}

function QuestLinkRow({ label, links }: { label: string; links: QuestLink[] }) {
    return (
        <div>
            <p className="mb-1 type-ar-h6 text-ar-fg-muted">{label}</p>
            <ul className="space-y-1">
                {links.map((l) => (
                    <li key={l.id}>
                        <LocalizedLink href={`/quests/${l.id}`} className="inline-flex items-center gap-2 type-ar-body font-bold text-ar-fg hover:underline">
                            <MaskIcon src={UI_ICON.quest} size={18} className="text-ar-accent-text" />
                            <LocalizedName value={l.title} fallback={`#${l.id}`} />
                        </LocalizedLink>
                    </li>
                ))}
            </ul>
        </div>
    );
}

export default function QuestDetailView({ quest, strings, refs, tooltipItems, siblings, sectionKey, dataVersion }: Props) {
    const { t } = useI18n();
    const { setDetailName } = useBreadcrumb();
    const title = quest.title?.text ?? `#${quest.id}`;
    useEffect(() => {
        setDetailName(title);
        return () => setDetailName(null);
    }, [title, setDetailName]);

    const idx = siblings.findIndex((s) => s.id === quest.id);
    const prev = idx > 0 ? siblings[idx - 1] : null;
    const next = idx >= 0 && idx < siblings.length - 1 ? siblings[idx + 1] : null;
    const source: LocalizedText | string | null = quest.owner?.name ?? (sectionKey && sectionKey !== "trader" ? t(`quests.groups.${sectionKey}`) : null);

    return (
        <MainLayout>
            <ItemTooltipLayer items={tooltipItems} />
            <PageContainer>
                <div className="mx-auto max-w-[1100px]">
                {/* WBP_TopBarTitle as the shared .ar-titlebar (role colours): back (tonal circle) · 1×24 divider ·
                    "Quests" (H5) · 16×1 rule · source (H6); prev / next on the right */}
                <div className="ar-titlebar">
                    <IconButton href="/quests" icon={mdArrowBack} label={t("quests.page.back")} variant="tonal" sound="UI.Sound.Button.BackExit" />
                    <span className="ar-titlebar__sep" aria-hidden="true" />
                    <span className="ar-titlebar__title">{strings.quests}</span>
                    {source && (
                        <>
                            <span className="ar-titlebar__line" aria-hidden="true" />
                            <span className="ar-titlebar__sub">{typeof source === "string" ? source : <LocalizedName value={source} />}</span>
                        </>
                    )}
                    <span className="ar-titlebar__actions">
                        {([[prev, mdChevronLeft, "quests.page.prev"], [next, mdChevronRight, "quests.page.next"]] as const).map(([link, icon, key]) =>
                            link ? (
                                <LocalizedLink key={key} href={`/quests/${link.id}`} title={link.title?.text} aria-label={t(key)} className="ar-quest-step">
                                    <Icon path={icon} size={24} />
                                </LocalizedLink>
                            ) : (
                                <span key={key} className="ar-quest-step is-disabled" aria-hidden="true"><Icon path={icon} size={24} /></span>
                            ),
                        )}
                    </span>
                </div>

                {/* WBP_EG_QuestDescription_Entrophy: left SizeBox 512 (padding right 50) · right SizeBox 468, aligned right */}
                <div className="ar-quest-layout">
                    <div className="ar-quest-desc">
                        <div className="ar-quest-image">
                            {quest.image ? <img src={quest.image.url} alt="" /> : <span className="grid h-full place-items-center"><MaskIcon src={UI_ICON.quest} size={64} /></span>}
                        </div>
                        <div className="ar-quest-text">
                            {quest.owner && (
                                <LocalizedLink href={`/traders/${quest.owner.slug}`} className="block type-ar-h6 text-ar-fg hover:underline">
                                    <LocalizedName value={quest.owner.name} />
                                </LocalizedLink>
                            )}
                            {quest.locations && <p className="pb-1 type-ar-details text-ar-fg-muted">{quest.locations.join(t("quests.list.locationSep"))}</p>}
                            <h1 className="pb-4 type-ar-h4 text-ar-fg"><LocalizedName value={quest.title} fallback={`#${quest.id}`} /></h1>
                            {quest.description && <p className="whitespace-pre-line type-ar-body text-ar-fg"><LocalizedName value={quest.description} /></p>}
                        </div>
                        {/* InteractionSlot: the site puts the quest chain and sale window here instead of the accept button */}
                        {(quest.after || quest.next || quest.startAt || quest.endAt) && (
                            <div className="ar-quest-chain">
                                {quest.after && <QuestLinkRow label={t("quests.page.after")} links={quest.after} />}
                                {quest.next && <QuestLinkRow label={strings.nextQuest} links={quest.next} />}
                                {(quest.startAt || quest.endAt) && (
                                    <p className="flex items-center gap-2 type-ar-details text-ar-fg-muted">
                                        <MaskIcon src={UI_ICON.timer} size={18} />
                                        {t("quests.page.window", { start: beijingTime(quest.startAt), end: beijingTime(quest.endAt) })}
                                    </p>
                                )}
                            </div>
                        )}
                    </div>

                    <div className="ar-quest-panel">
                        {/* GamepadScrollbox padding 16 16 16 24 → WBP_QuestObjectives */}
                        <div className="ar-quest-objectives" data-surface="card">
                            <Objectives objectives={quest.objectives} strings={strings} />
                        </div>
                        {(quest.granted || quest.rewards) && (
                            /* Overlay top 16: RoundedBox SecondaryPale (bottom corners), padding 16 / 24; its 32 × 1 rule is disabled */
                            <div className="ar-quest-rewards" data-surface="card">
                                {quest.granted && (
                                    <section className="pb-6">
                                        <p className="ar-quest-reward-title type-ar-button">{strings.granted}</p>
                                        <ul className="ar-quest-reward-grid">{quest.granted.map((r) => <RewardTile key={r.id} item={r} refs={refs} />)}</ul>
                                    </section>
                                )}
                                {quest.rewards && (
                                    <section>
                                        <p className="ar-quest-reward-title type-ar-button">{strings.rewards}</p>
                                        <ul className="ar-quest-reward-grid">{quest.rewards.map((r) => <RewardTile key={r.id} item={r} refs={refs} />)}</ul>
                                    </section>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                <p className="mt-8 type-ar-caption text-ar-fg-subtle">{t("quests.page.sources", { version: dataVersion })}</p>
                </div>
            </PageContainer>
        </MainLayout>
    );
}
