"use client";

import React from "react";
import MainLayout from "@/components/MainLayout";
import { Card, PageContainer, PageHeader } from "@/components/md3";
import { useI18n } from "@/contexts/I18nContext";
import type { MapInfo } from "@/lib/data/arcs-maps";
import { NAV_GROUP_LABEL_KEYS, findNavInfo } from "@/lib/navigation";
import "@/styles/arcs-maps.css";

import { LocalizedName, fmtInt } from "../arcs/shared";

const GROUP_LABEL_KEY: string | undefined = NAV_GROUP_LABEL_KEYS[findNavInfo("/maps")?.group.href ?? ""];

/** 地图列表：地点卡片（design-system `.ar-place`：整卡底图 + 底部深色遮罩 + 米白字，两种主题一致）。 */
export default function MapsListView({ maps }: { maps: MapInfo[] }) {
    const { t } = useI18n();
    return (
        <MainLayout>
            <PageContainer>
                <PageHeader
                    eyebrow={GROUP_LABEL_KEY ? t(GROUP_LABEL_KEY) : undefined}
                    title={t("navigation.items.maps.label")}
                    description={t("mapsPage.intro")}
                />
                <ul className="ar-place-grid">
                    {maps.map((m) => (
                        <li key={m.slug}>
                            <Card href={`/maps/${m.slug}`} className="ar-place">
                                {m.tiles && <img className="ar-place__img" src={m.tiles.replace("{z}/{x}/{y}", "0/0/0")} alt="" loading="lazy" />}
                                <span className="ar-place__body">
                                    <span className="block type-ar-h5"><LocalizedName value={m.name} fallback={m.slug} /></span>
                                    <span className="type-ar-mono">{t("mapsPage.points", { count: fmtInt(m.count) })}</span>
                                </span>
                            </Card>
                        </li>
                    ))}
                </ul>
                <p className="mt-8 type-ar-details text-ar-fg-muted">{t("mapsPage.dataNote")}</p>
                <p className="mt-2 type-ar-details text-ar-fg-muted">{t("mapsPage.credit")}</p>
            </PageContainer>
        </MainLayout>
    );
}
