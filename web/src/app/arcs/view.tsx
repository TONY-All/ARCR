"use client";

import React from "react";
import LocalizedLink from "@/components/LocalizedLink";
import MainLayout from "@/components/MainLayout";
import { Chip, PageContainer, PageHeader } from "@/components/md3";
import { useI18n } from "@/contexts/I18nContext";
import type { ArcsData } from "@/lib/data/arcs-maps";
import { NAV_GROUP_LABEL_KEYS, findNavInfo } from "@/lib/navigation";
import "@/styles/arcs-maps.css";

import { LocalizedName, MaskIcon, fmtInt } from "./shared";

const GROUP_LABEL_KEY: string | undefined = NAV_GROUP_LABEL_KEYS[findNavInfo("/arcs")?.group.href ?? ""];

/**
 * 图鉴分类页。卡片取 WBP_WorldBookPreviewEntryWidget 的结构（Secondary 底 + 1px 边 + 配图 + 标题），
 * 按用户要求缩小（游戏 336 × 528 一屏只放 4 张）：配图 4:3，标题 H6，下面三行
 * WBP_InventoryTooltipStat 式数据行（Details，左名右值）。
 */
export default function ArcsListView({ data }: { data: ArcsData }) {
    const { t } = useI18n();
    return (
        <MainLayout>
            <PageContainer>
                <PageHeader
                    eyebrow={GROUP_LABEL_KEY ? t(GROUP_LABEL_KEY) : undefined}
                    title={data.strings.worldBook ? `ARC · ${data.strings.worldBook}` : t("navigation.items.arcs.label")}
                    description={t("arcsPage.intro")}
                    actions={<span className="type-ar-h6 text-ar-fg-muted">{t("arcsPage.entryCount", { count: fmtInt(data.arcs.length) })}</span>}
                />
                <ul className="ar-wb-grid">
                    {data.arcs.map((a) => {
                        const img = a.tile ?? a.image;
                        const nMaps = Object.keys(a.maps).length;
                        return (
                            <li key={a.slug}>
                                <LocalizedLink href={`/arcs/${a.slug}`} className="ar-wb-card ar-glow focus-ring">
                                    <span
                                        className={`ar-wb-card__img${a.tile ? "" : " ar-wb-card__img--contain"}`}
                                        style={img ? { backgroundImage: `url("${img.url}")` } : undefined}
                                    >
                                        {a.cnOnly && <span className="ar-wb-card__flag"><Chip>{t("arcsPage.cnOnly")}</Chip></span>}
                                    </span>
                                    <span className="ar-wb-card__title">
                                        <MaskIcon url={a.icon?.url} size={20} />
                                        <span className="min-w-0 truncate"><LocalizedName value={a.name} fallback={a.key} /></span>
                                    </span>
                                    <dl className="ar-wb-card__stats">
                                        <div><dt>{t("arcsPage.movement")}</dt><dd>{a.fly ? t("arcsPage.flying") : t("arcsPage.ground")}</dd></div>
                                        <div><dt>{t("arcsPage.size")}</dt><dd>{a.heightM !== null ? t("arcsPage.heightValue", { h: a.heightM }) : "—"}</dd></div>
                                        <div><dt>{t("arcsPage.maps")}</dt><dd>{nMaps ? t("arcsPage.mapsShort", { count: fmtInt(nMaps) }) : "—"}</dd></div>
                                    </dl>
                                    <span className="ar-glow-fx" aria-hidden="true" />
                                </LocalizedLink>
                            </li>
                        );
                    })}
                </ul>
                <p className="mt-8 type-ar-details text-ar-fg-muted">{t("arcsPage.entryServer")}</p>
            </PageContainer>
        </MainLayout>
    );
}
