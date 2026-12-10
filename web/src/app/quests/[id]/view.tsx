"use client";

import React, { useEffect } from "react";
import LocalizedLink from "@/components/LocalizedLink";
import MainLayout from "@/components/MainLayout";
import { Icon, PageContainer, cn } from "@/components/md3";
import { mdArrowBack, mdChevronLeft, mdChevronRight } from "@/components/md3/icons";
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

function ObjectiveRow({ o, chained, last, refs }: { o: QuestObjective; chained: boolean; last: boolean; refs: Record<string, QuestRefInfo> }) {
    const { t } = useI18n();
    return (
        <li className="ar-quest-objective">
            <span className="ar-quest-objective-state" aria-hidden="true">
                <span className={cn("ar-quest-objective-line", !chained && "invisible")} />
                <span className="ar-quest-checkbox" />
                <span className={cn("ar-quest-objective-line ar-quest-objective-line--fill", (last || !chained) && "invisible")} />
            </span>
            <span className="min-w-0 flex-1 pb-4">
                <span className="block type-ar-body">
                    {o.text ? <LocalizedName value={o.text} /> : <span className="opacity-60">{o.type}</span>}
                    {o.hidden && <span className="ml-2 rounded-[2px] bg-[#090C19]/10 px-1 align-middle type-ar-caption">{t("quests.page.hiddenObjective")}</span>}
                </span>
                <span className="block type-ar-details text-[#606676]">0/{formatNumber(o.amount)}</span>
                {o.item && (
                    <span className="mt-1 inline-flex items-center gap-2">
                        {refs[o.item.id] ? (
                            <LocalizedLink href={`/items/${o.item.id}`} className="inline-flex items-center gap-2 rounded-[4px] pr-2 hover:bg-[#CEC1B0]/60" {...itemTooltipProps(Number(o.item.id))}>
                                <ItemTile entry={refs[o.item.id]} bar={false} className="!size-9" />
                                <span className="type-ar-details font-bold"><LocalizedName value={o.item.name} /></span>
                            </LocalizedLink>
                        ) : (
                            <span className="type-ar-details font-bold"><LocalizedName value={o.item.name} fallback={`#${o.item.id}`} /></span>
                        )}
                    </span>
                )}
            </span>
        </li>
    );
}

function Objectives({ objectives, refs, strings }: { objectives: QuestObjective[]; refs: Record<string, QuestRefInfo>; strings: QuestStrings }) {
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
                            <ObjectiveRow key={o.id ?? i} o={o} chained={!!b.group && b.items.length > 1} last={i === b.items.length - 1} refs={refs} />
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
                    {/* WBP_TopBarTitle */}
                    <div className="mb-6 flex min-h-16 flex-wrap items-center gap-y-3">
                        <LocalizedLink
                            href="/quests"
                            aria-label={t("quests.page.back")}
                            className="grid size-12 shrink-0 place-items-center rounded-full bg-[#2E3241] text-[#CEC1B0] transition-colors hover:bg-[#3a3f51] focus-visible:outline-2 focus-visible:outline-ar-fg"
                        >
                            <Icon path={mdArrowBack} size={28} />
                        </LocalizedLink>
                        <span className="mx-4 h-6 w-px bg-[#606676]" aria-hidden="true" />
                        <span className="type-ar-h5 text-ar-fg">{strings.quests}</span>
                        {source && (
                            <>
                                <span className="mx-2 h-px w-4 bg-[#606676]" aria-hidden="true" />
                                <span className="type-ar-h6 text-ar-fg-muted">{typeof source === "string" ? source : <LocalizedName value={source} />}</span>
                            </>
                        )}
                        <span className="ml-auto flex gap-1">
                            {[[prev, mdChevronLeft, "quests.page.prev"], [next, mdChevronRight, "quests.page.next"]].map(([s, icon, key]) => {
                                const link = s as QuestLink | null;
                                return link ? (
                                    <LocalizedLink
                                        key={key as string}
                                        href={`/quests/${link.id}`}
                                        title={link.title?.text}
                                        aria-label={t(key as string)}
                                        className="grid size-10 place-items-center rounded-[4px] text-ar-fg-muted hover:bg-ar-layer-2 hover:text-ar-fg focus-visible:outline-2 focus-visible:outline-ar-fg"
                                    >
                                        <Icon path={icon as string} size={24} />
                                    </LocalizedLink>
                                ) : (
                                    <span key={key as string} className="grid size-10 place-items-center text-ar-fg-subtle opacity-40"><Icon path={icon as string} size={24} /></span>
                                );
                            })}
                        </span>
                    </div>

                    {/* WBP_EG_QuestDescription_Entrophy: left SizeBox 512 (padding right 50), right SizeBox 468 */}
                    <div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:justify-between">
                        <div className="ar-quest-desc">
                            <div className="ar-quest-image">
                                {quest.image ? <img src={quest.image.url} alt="" /> : <span className="grid h-full place-items-center"><MaskIcon src={UI_ICON.quest} size={64} className="text-[#606676]" /></span>}
                            </div>
                            <div className="pt-6">
                                {quest.owner && (
                                    <LocalizedLink href={`/traders/${quest.owner.slug}`} className="inline-flex items-center gap-2 type-ar-h6 text-ar-fg hover:underline">
                                        {quest.owner.portrait && <span className="ar-npc-portrait size-6"><img src={quest.owner.portrait.url} alt="" /></span>}
                                        <LocalizedName value={quest.owner.name} />
                                    </LocalizedLink>
                                )}
                                {quest.locations && <p className="pb-1 type-ar-details text-ar-fg-muted">{quest.locations.join("、")}</p>}
                                <h1 className="pb-4 type-ar-h4 text-ar-fg"><LocalizedName value={quest.title} fallback={`#${quest.id}`} /></h1>
                                {quest.description && <p className="whitespace-pre-line type-ar-body text-ar-fg"><LocalizedName value={quest.description} /></p>}
                            </div>
                            {(quest.after || quest.next) && (
                                <div className="mt-8 space-y-4 border-t border-ar-line-faint pt-6">
                                    {quest.after && <QuestLinkRow label={t("quests.page.after")} links={quest.after} />}
                                    {quest.next && <QuestLinkRow label={strings.nextQuest} links={quest.next} />}
                                </div>
                            )}
                            {(quest.startAt || quest.endAt) && (
                                <p className="mt-4 flex items-center gap-2 type-ar-details text-ar-fg-muted">
                                    <MaskIcon src={UI_ICON.timer} size={18} />
                                    {t("quests.page.window", { start: quest.startAt ?? "…", end: quest.endAt ?? "…" })}
                                </p>
                            )}
                        </div>

                        <div className="ar-quest-panel">
                            <div className="px-4 pt-4 pb-6">
                                <p className="px-4 type-ar-h6">{strings.objectives}</p>
                                <Objectives objectives={quest.objectives} refs={refs} strings={strings} />
                            </div>
                            {(quest.granted || quest.rewards) && (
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
