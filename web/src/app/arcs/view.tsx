"use client";

import React from "react";
import LocalizedLink from "@/components/LocalizedLink";
import MainLayout from "@/components/MainLayout";
import { PageContainer, PageHeader } from "@/components/md3";
import { useI18n } from "@/contexts/I18nContext";
import type { ArcsData } from "@/lib/data/arcs-maps";
import { NAV_GROUP_LABEL_KEYS, findNavInfo } from "@/lib/navigation";
import "@/styles/arcs-maps.css";

import { LocalizedName, MaskIcon } from "./shared";

const GROUP_LABEL_KEY: string | undefined = NAV_GROUP_LABEL_KEYS[findNavInfo("/arcs")?.group.href ?? ""];

export default function ArcsListView({ data }: { data: ArcsData }) {
    const { t } = useI18n();
    return (
        <MainLayout>
            <PageContainer>
                <div className="space-y-5">
                    <PageHeader
                        eyebrow={GROUP_LABEL_KEY ? t(GROUP_LABEL_KEY) : undefined}
                        title={data.strings.worldBook ? `ARC · ${data.strings.worldBook}` : t("navigation.items.arcs.label")}
                        description={
                            <>
                                {t("arcsPage.intro")}{" "}
                                <span className="font-mono text-sm opacity-70">{t("arcsPage.entryCount", { count: data.arcs.length })}</span>
                            </>
                        }
                    />
                    <ul className="ar-wb-grid">
                        {data.arcs.map((a) => {
                            const img = a.tile ?? a.image;
                            return (
                                <li key={a.slug}>
                                    <LocalizedLink href={`/arcs/${a.slug}`} className="ar-wb-card">
                                        <span
                                            className={`ar-wb-card__img${a.tile ? "" : " ar-wb-card__img--contain"}`}
                                            style={img ? { backgroundImage: `url("${img.url}")` } : undefined}
                                        />
                                        <span className="ar-wb-card__title type-ar-h4 block">
                                            <span className="mb-2 block"><MaskIcon url={a.icon?.url} size={28} /></span>
                                            <LocalizedName value={a.name} fallback={a.key} />
                                        </span>
                                        <span className="ar-wb-card__meta">
                                            {a.cnOnly && <span className="ar-tag">{t("arcsPage.cnOnly")}</span>}
                                            <span className="ar-tag ar-tag--outline">{a.fly ? t("arcsPage.flying") : t("arcsPage.ground")}</span>
                                            {a.variants.length > 1 && (
                                                <span className="ar-tag ar-tag--outline">{t("arcsPage.variants")} ×{a.variants.length}</span>
                                            )}
                                        </span>
                                    </LocalizedLink>
                                </li>
                            );
                        })}
                    </ul>
                    <p className="type-ar-caption text-ar-fg-muted">{t("arcsPage.entryServer")}</p>
                </div>
            </PageContainer>
        </MainLayout>
    );
}
