"use client";

import React, { useEffect } from "react";
import LocalizedLink from "@/components/LocalizedLink";
import MainLayout from "@/components/MainLayout";
import { Icon, PageContainer, cn } from "@/components/md3";
import { mdChevronLeft, mdChevronRight } from "@/components/md3/icons";
import { useBreadcrumb } from "@/contexts/BreadcrumbContext";
import { useI18n } from "@/contexts/I18nContext";
import type { CatalogEntry } from "@/lib/data/catalog";
import type { QuestEntry, QuestLink, QuestObjective, QuestSection, QuestStrings } from "@/lib/data/quests";
import type { EntityRef, LocalizedText } from "@/lib/data/types";
import type { CatalogCategory, RarityTier } from "@/lib/sample-catalog";

import { ItemTile, formatNumber } from "../../items/item-visuals";
import { ItemTooltipLayer, itemTooltipProps } from "../../items/ItemTooltip";
import { LocalizedName, MaskIcon, UI_ICON } from "../../traders/shared";

export interface QuestRefInfo {
    tier: RarityTier;
    category: CatalogCategory;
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
    return (
        <li className="ar-quest-reward">
            <LocalizedLink href={`/items/${item.id}`} aria-label={name} className="block rounded-[8px] focus-visible:outline-2 focus-visible:outline-[#090C19]" {...itemTooltipProps(Number(item.id))}>
                <ItemTile entry={info} quantity={item.qty ?? 1} glow fluid />
            </LocalizedLink>
        </li>
    );
}

/* ── WBP_QuestObjectiveEntry: checkbox (Available diamond) + Body text (wrap 320) + progress ── */

function ObjectiveRow({ o, chained, first, last }: { o: QuestObjective; chained: boolean; first: boolean; last: boolean }) {
    const { t } = useI18n();
    const tip = o.item ? itemTooltipProps(Number(o.item.id)) : {};
    return (
        <li className="ar-quest-objective" {...tip}>
            {/* QuestStateBox: ChainedLineTop (9) · WBP_QuestObjectiveCheckbox (Available, mandatory) · ChainedLineBot */}
            <span className="ar-quest-objective-state" aria-hidden="true">
                <span className={cn("ar-quest-objective-line", (!chained || first) && "invisible")} />
                <span className="ar-quest-checkbox"><span /></span>
                <span className={cn("ar-quest-objective-line ar-quest-objective-line--fill", (last || !chained) && "invisible")} />
            </span>
            {/* Overlay padding top 4 / bottom 16 → ObjectiveContent padding 5: Body (wrap 320) + BodyTooltip progress */}
            <span className="ar-quest-objective-content">
                <span className="block type-ar-body">
                    {o.text ? <LocalizedName value={o.text} /> : <span className="opacity-60">{o.type}</span>}
                    {o.hidden && <span className="ml-2 rounded-[2px] bg-[#090C19]/10 px-1 align-middle type-ar-caption">{t("quests.page.hiddenObjective")}</span>}
                </span>
                <span className="block type-ar-details text-[#606676]">0/{formatNumber(o.amount)}</span>
            </span>
        </li>
    );
}

function Objectives({ objectives, strings }: { objectives: QuestObjective[]; strings: QuestStrings }) {
    // Consecutive objectives with the same groupId run in one round: WBP_QuestObjectives puts the
    // "In One Round" header above them and chains their checkboxes with a line.
    const blocks: { group?: string; items: QuestObjective[] }[] = [];
    for (const o of objectives) {
        const lastBlock = blocks[blocks.length - 1];
        if (o.group && lastBlock?.group === o.group) lastBlock.items.push(o);
        else blocks.push({ group: o.group, items: [o] });
    }
    return (
        <div>
            {blocks.map((b, bi) => (
                <div key={bi}>
                    {b.group ? (
                        <div className="ar-quest-oneround">
                            <span className="ar-quest-oneround-diamond" aria-hidden="true" />
                            <span className="type-ar-details">{strings.inOneRound}</span>
                        </div>
                    ) : (
                        bi === 0 && <div className="h-6" />
                    )}
                    <ul className="px-4">
                        {b.items.map((o, i) => (
                            <ObjectiveRow key={o.id ?? i} o={o} chained={!!b.group && b.items.length > 1} first={i === 0} last={i === b.items.length - 1} />
                        ))}
                    </ul>
                </div>
            ))}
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
                            <MaskIcon src={UI_ICON.quest} size={18} className="text-[#FFBC13]" />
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
                {/* WBP_TopBarTitle: back (32 circle) · divider · "Quests" — source; prev / next on the right */}
                <div className="ar-npc-topbar">
                    <LocalizedLink href="/quests" aria-label={t("quests.page.back")} className="ar-npc-back">
                        <Icon path={mdChevronLeft} size={22} />
                    </LocalizedLink>
                    <span className="ar-npc-topbar-sep" aria-hidden="true" />
                    <span className="ar-npc-topbar-title">{strings.quests}</span>
                    {source && (
                        <>
                            <span className="ar-npc-topbar-dash" aria-hidden="true" />
                            <span className="ar-npc-topbar-title">{typeof source === "string" ? source : <LocalizedName value={source} />}</span>
                        </>
                    )}
                    <span className="ml-auto flex gap-1">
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
                            {quest.image ? <img src={quest.image.url} alt="" /> : <span className="grid h-full place-items-center"><MaskIcon src={UI_ICON.quest} size={64} className="text-[#606676]" /></span>}
                        </div>
                        <div className="ar-quest-text">
                            {quest.owner && (
                                <LocalizedLink href={`/traders/${quest.owner.slug}`} className="block type-ar-h6 text-ar-fg hover:underline">
                                    <LocalizedName value={quest.owner.name} />
                                </LocalizedLink>
                            )}
                            {quest.locations && <p className="pb-1 type-ar-details text-ar-fg-muted">{quest.locations.join("、")}</p>}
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
                                        {t("quests.page.window", { start: quest.startAt ?? "…", end: quest.endAt ?? "…" })}
                                    </p>
                                )}
                            </div>
                        )}
                    </div>

                    <div className="ar-quest-panel">
                        {/* GamepadScrollbox padding 16 16 16 24 → WBP_QuestObjectives */}
                        <div className="ar-quest-objectives">
                            <Objectives objectives={quest.objectives} strings={strings} />
                        </div>
                        {(quest.granted || quest.rewards) && (
                            /* Overlay top 16: RoundedBox SecondaryPale, 32 × 1 Tertiary rule, padding 16 / 24 */
                            <div className="ar-quest-rewards">
                                {quest.granted && (
                                    <section className="pb-6">
                                        <p className="pb-2 type-ar-button">{strings.granted}</p>
                                        <ul className="ar-quest-reward-grid">{quest.granted.map((r) => <RewardTile key={r.id} item={r} refs={refs} />)}</ul>
                                    </section>
                                )}
                                {quest.rewards && (
                                    <section>
                                        <p className="pb-2 type-ar-button">{strings.rewards}</p>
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
