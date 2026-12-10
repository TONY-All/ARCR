"use client";

import React from "react";
import LocalizedLink from "@/components/LocalizedLink";
import MainLayout from "@/components/MainLayout";
import { PageContainer, PageHeader } from "@/components/md3";
import { useI18n } from "@/contexts/I18nContext";
import type { MapInfo } from "@/lib/data/arcs-maps";
import { NAV_GROUP_LABEL_KEYS, findNavInfo } from "@/lib/navigation";
import "@/styles/arcs-maps.css";

import { LocalizedName } from "../arcs/shared";

const GROUP_LABEL_KEY: string | undefined = NAV_GROUP_LABEL_KEYS[findNavInfo("/maps")?.group.href ?? ""];

export default function MapsListView({ maps }: { maps: MapInfo[] }) {
    const { t } = useI18n();
    return (
        <MainLayout>
            <PageContainer>
                <div className="space-y-5">
                    <PageHeader
                        eyebrow={GROUP_LABEL_KEY ? t(GROUP_LABEL_KEY) : undefined}
                        title={t("navigation.items.maps.label")}
                        description={t("mapsPage.intro")}
                    />
                    <ul className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-4">
                        {maps.map((m) => (
                            <li key={m.slug}>
                                <LocalizedLink href={`/maps/${m.slug}`} className="ar-map-card">
                                    {m.tiles && (
                                        <img src={m.tiles.replace("{z}/{x}/{y}", "0/0/0")} alt="" loading="lazy" />
                                    )}
                                    <span className="ar-map-card__name">
                                        <span className="block type-ar-h5"><LocalizedName value={m.name} fallback={m.slug} /></span>
                                        <span className="font-mono text-xs opacity-75">{t("mapsPage.points", { count: m.count })}</span>
                                    </span>
                                </LocalizedLink>
                            </li>
                        ))}
                    </ul>
                    <p className="type-ar-caption text-ar-fg-muted">{t("mapsPage.dataNote")}</p>
                </div>
            </PageContainer>
        </MainLayout>
    );
}
