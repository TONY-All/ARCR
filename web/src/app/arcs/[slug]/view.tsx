"use client";

import React, { useEffect, useState } from "react";
import LocalizedLink from "@/components/LocalizedLink";
import MainLayout from "@/components/MainLayout";
import { Button, Chip, LinearProgress, List, ListItem, PageContainer, SegmentedButton } from "@/components/md3";
import { mdArrowBack, mdMap } from "@/components/md3/icons";
import { useBreadcrumb } from "@/contexts/BreadcrumbContext";
import { useI18n } from "@/contexts/I18nContext";
import type { Arc } from "@/lib/data/arcs-maps";
import type { LocalizedText } from "@/lib/data/types";
import "@/styles/arcs-maps.css";

import { LocalizedName, MaskIcon, fmtInt } from "../shared";

interface ListEntry { slug: string; name: LocalizedText | null; key: string; icon: string | null }

/**
 * 图鉴条目页 = WBP_WorldBookEntryScreenWidget：
 * 左 256 条目列表（WBP_WorldBookListEntryWidget，Button 字，选中整块 Primary）→ 80 →
 * 680 正文列（上下 40；分类 H5、标题 H3，左 32 右 56）；右侧 768 宽全高配图（MediaCarousel）。
 */
export default function ArcDetailView({ arc, list, mapNames }: { arc: Arc; list: ListEntry[]; mapNames: Record<string, LocalizedText | null> }) {
    const { t } = useI18n();
    const { setDetailName } = useBreadcrumb();
    const [vi, setVi] = useState("0");
    const variant = arc.variants[Math.min(Number(vi), arc.variants.length - 1)];
    const name = arc.name?.text ?? arc.key;
    const hero = arc.landscape ?? arc.image ?? arc.tile;
    const maxHp = Math.max(1, ...variant.parts.filter((p) => !p.indestructible).map((p) => p.hp));
    const mapEntries = Object.entries(arc.maps).sort((a, b) => b[1] - a[1]);

    useEffect(() => {
        setDetailName(name);
        return () => setDetailName(null);
    }, [name, setDetailName]);

    return (
        <MainLayout>
            <PageContainer>
                <div className="ar-wb-screen">
                    <nav className="ar-wb-pages" aria-label={t("navigation.items.arcs.label")}>
                        <ul>
                            {list.map((a) => (
                                <li key={a.slug}>
                                    <LocalizedLink href={`/arcs/${a.slug}`} className="ar-wb-list-item" aria-current={a.slug === arc.slug ? "page" : undefined}>
                                        <MaskIcon url={a.icon} size={20} />
                                        <span className="min-w-0 truncate"><LocalizedName value={a.name} fallback={a.key} /></span>
                                    </LocalizedLink>
                                </li>
                            ))}
                        </ul>
                    </nav>

                    <div className="ar-wb-body">
                        {hero && (
                            <div className="ar-wb-media" aria-hidden="true">
                                <img src={hero.url} alt="" />
                            </div>
                        )}
                        <article className="ar-wb-entry">
                            <div className="ar-wb-entry__back">
                                <Button href="/arcs" variant="text" size="xs" icon={mdArrowBack}>{t("arcsPage.back")}</Button>
                            </div>
                            <p className="ar-wb-entry__cat type-ar-h5">ARC</p>
                            <h1 className="ar-wb-entry__title type-ar-h3">
                                <MaskIcon url={arc.icon?.url} size={32} />
                                <LocalizedName value={arc.name} fallback={arc.key} />
                            </h1>

                            <div className="ar-wb-entry__text">
                                {arc.cnOnly && <div><Chip>{t("arcsPage.cnOnly")}</Chip></div>}

                                <dl className="ar-stat-rows">
                                    <div>
                                        <dt>{t("arcsPage.movement")}</dt>
                                        <dd>{arc.fly ? t("arcsPage.flying") : t("arcsPage.ground")}</dd>
                                    </div>
                                    <div>
                                        <dt>{t("arcsPage.meleeVulnerable")}</dt>
                                        <dd>{arc.melee ? t("arcsPage.yes") : t("arcsPage.no")}</dd>
                                    </div>
                                    {arc.radiusM !== null && arc.heightM !== null && (
                                        <div>
                                            <dt>{t("arcsPage.size")}</dt>
                                            <dd className="type-ar-mono">{t("arcsPage.sizeValue", { r: arc.radiusM, h: arc.heightM })}</dd>
                                        </div>
                                    )}
                                </dl>
                                <p className="type-ar-details text-ar-fg-muted">{t("arcsPage.entryServer")}</p>

                                <section className="ar-wb-section">
                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                        <h2 className="type-ar-h5">{t("arcsPage.parts")}</h2>
                                        {arc.variants.length > 1 && (
                                            <SegmentedButton
                                                aria-label={t("arcsPage.variants")}
                                                value={vi}
                                                onValueChange={setVi}
                                                density={-1}
                                                options={arc.variants.map((v, i) => ({
                                                    value: String(i),
                                                    label: v.label ?? v.name?.text ?? v.asset,
                                                }))}
                                            />
                                        )}
                                    </div>
                                    {variant.parts.length === 0 ? (
                                        <p className="type-ar-body text-ar-fg-subtle">{t("arcsPage.noParts")}</p>
                                    ) : (
                                        <table className="ar-hp-table">
                                            <thead>
                                                <tr>
                                                    <th scope="col">{t("arcsPage.part")}</th>
                                                    <th scope="col" className="w-2/5"><span className="sr-only">{t("arcsPage.hp")}</span></th>
                                                    <th scope="col" className="text-right">{t("arcsPage.hp")}</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {variant.parts.map((p, i) => (
                                                    <tr key={i}>
                                                        <td title={p.tags.join("\n")}>{p.label}</td>
                                                        <td>{!p.indestructible && <LinearProgress value={p.hp / maxHp} aria-label={`${p.label} ${fmtInt(p.hp)}`} />}</td>
                                                        <td className="text-right type-ar-mono">{p.indestructible ? <span className="type-ar-details text-ar-fg-muted">{t("arcsPage.indestructible")}</span> : fmtInt(p.hp)}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    )}
                                    <p className="type-ar-details text-ar-fg-muted">
                                        {t("arcsPage.siteLabels")} <span className="type-ar-mono">{variant.balancing ?? variant.asset}</span>
                                    </p>
                                </section>

                                <section className="ar-wb-section">
                                    <h2 className="type-ar-h5">{t("arcsPage.maps")}</h2>
                                    {mapEntries.length === 0 ? (
                                        <p className="type-ar-body text-ar-fg-subtle">{t("arcsPage.mapsNone")}</p>
                                    ) : (
                                        <List className="rounded-ar-lg bg-ar-layer-1 py-0">
                                            {mapEntries.map(([slug, n]) => (
                                                <ListItem
                                                    key={slug}
                                                    href={`/maps/${slug}?arc=${arc.slug}`}
                                                    icon={mdMap}
                                                    headline={<LocalizedName value={mapNames[slug]} fallback={slug} />}
                                                    trailingText={<span className="type-ar-mono">{t("arcsPage.mapsCount", { count: fmtInt(n) })}</span>}
                                                />
                                            ))}
                                        </List>
                                    )}
                                </section>
                            </div>
                        </article>
                    </div>
                </div>
            </PageContainer>
        </MainLayout>
    );
}

