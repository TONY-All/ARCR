"use client";

import React from "react";
import LocalizedLink from "@/components/LocalizedLink";
import MainLayout from "@/components/MainLayout";
import { PageContainer, PageHeader } from "@/components/md3";
import { useI18n } from "@/contexts/I18nContext";
import type { TraderImage } from "@/lib/data/traders";
import type { LocalizedText } from "@/lib/data/types";
import { NAV_GROUP_LABEL_KEYS, findNavInfo } from "@/lib/navigation";

import { LocalizedName } from "./shared";

export interface TraderCard {
    slug: string;
    name: LocalizedText | null;
    location: string | null;
    description: string | null;
    preview: TraderImage | null;
    portrait: TraderImage | null;
    offers: number;
    quests: number;
}

const GROUP_LABEL_KEY: string | undefined = NAV_GROUP_LABEL_KEYS[findNavInfo("/traders")?.group.href ?? ""];

/** WBP_NPCTooltip, one per trader, in the order of the selection screen's buttons. */
export default function TradersListView({ traders }: { traders: TraderCard[] }) {
    const { t } = useI18n();
    return (
        <MainLayout>
            <PageContainer>
                <div className="mx-auto max-w-[1240px] space-y-8">
                    <PageHeader
                        eyebrow={GROUP_LABEL_KEY ? t(GROUP_LABEL_KEY) : undefined}
                        title={t("navigation.items.traders.label")}
                        description={t("traders.list.subtitle")}
                    />
                    <ul className="grid justify-items-center gap-x-6 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
                        {traders.map((tr) => (
                            <li key={tr.slug} className="flex w-full justify-center">
                                <LocalizedLink href={`/traders/${tr.slug}`} className="ar-npc-card">
                                    <span className="ar-npc-card-image">
                                        {tr.preview && <img src={tr.preview.url} alt="" loading="lazy" decoding="async" draggable={false} />}
                                    </span>
                                    <span className="ar-npc-card-info">
                                        {tr.location && <span className="type-ar-details opacity-80">{tr.location}</span>}
                                        <span className="mt-1 inline-flex items-center gap-2 type-ar-h4">
                                            {tr.portrait && (
                                                <span className="ar-npc-portrait size-7"><img src={tr.portrait.url} alt="" /></span>
                                            )}
                                            <LocalizedName value={tr.name} />
                                        </span>
                                    </span>
                                    {tr.description && <span className="ar-npc-card-desc type-ar-body">{tr.description}</span>}
                                    <span className="mx-6 mb-5 mt-auto flex justify-center gap-4 border-t border-[#CEC1B0] pt-3 type-ar-caption text-[#606676]">
                                        <span>{t("traders.list.offers", { count: tr.offers })}</span>
                                        <span>{t("traders.list.quests", { count: tr.quests })}</span>
                                    </span>
                                </LocalizedLink>
                            </li>
                        ))}
                    </ul>
                </div>
            </PageContainer>
        </MainLayout>
    );
}
