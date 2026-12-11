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

/** 图鉴分类页：条目卡片 = WBP_WorldBookPreviewEntryWidget（336 × 528，可点击，悬停流光）。 */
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
                        return (
                            <li key={a.slug}>
                                <LocalizedLink href={`/arcs/${a.slug}`} className="ar-wb-card ar-glow focus-ring">
                                    <span
                                        className={`ar-wb-card__img${a.tile ? "" : " ar-wb-card__img--contain"}`}
                                        style={img ? { backgroundImage: `url("${img.url}")` } : undefined}
                                    />
                                    <span className="ar-wb-card__title">
                                        <MaskIcon url={a.icon?.url} size={20} />
                                        <span className="type-ar-h4"><LocalizedName value={a.name} fallback={a.key} /></span>
                                    </span>
                                    <span className="ar-wb-card__meta">
                                        {a.cnOnly && <Chip>{t("arcsPage.cnOnly")}</Chip>}
                                        <Chip>{a.fly ? t("arcsPage.flying") : t("arcsPage.ground")}</Chip>
                                        {a.variants.length > 1 && <Chip>{t("arcsPage.variants")} ×{a.variants.length}</Chip>}
                                    </span>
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
