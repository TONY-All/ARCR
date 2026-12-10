"use client";

import React, { useEffect, useState } from "react";
import LocalizedLink from "@/components/LocalizedLink";
import MainLayout from "@/components/MainLayout";
import { Button, PageContainer } from "@/components/md3";
import { mdArrowBack } from "@/components/md3/icons";
import { useBreadcrumb } from "@/contexts/BreadcrumbContext";
import { useI18n } from "@/contexts/I18nContext";
import type { Arc } from "@/lib/data/arcs-maps";
import type { LocalizedText } from "@/lib/data/types";
import "@/styles/arcs-maps.css";

import { LocalizedName, MaskIcon } from "../shared";

interface ListEntry { slug: string; name: LocalizedText | null; key: string; icon: string | null }

export default function ArcDetailView({ arc, list, mapNames }: { arc: Arc; list: ListEntry[]; mapNames: Record<string, LocalizedText | null> }) {
    const { t } = useI18n();
    const { setDetailName } = useBreadcrumb();
    const [vi, setVi] = useState(0);
    const variant = arc.variants[Math.min(vi, arc.variants.length - 1)];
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
                <div className="flex gap-5">
                    {/* WBP_WorldBookListEntryWidget 列表：宽 256 */}
                    <nav className="hidden w-[256px] shrink-0 lg:block" aria-label={t("navigation.items.arcs.label")}>
                        <ul className="sticky top-20 max-h-[calc(100dvh-6rem)] space-y-1 overflow-y-auto rounded-ar-lg bg-[var(--ar-secondary)] p-2">
                            {list.map((a) => (
                                <li key={a.slug}>
                                    <LocalizedLink href={`/arcs/${a.slug}`} className="ar-wb-list-item gap-2 type-ar-body font-bold" aria-current={a.slug === arc.slug ? "true" : undefined}>
                                        <MaskIcon url={a.icon} size={20} />
                                        <LocalizedName value={a.name} fallback={a.key} />
                                    </LocalizedLink>
                                </li>
                            ))}
                        </ul>
                    </nav>

                    <div className="min-w-0 flex-1 space-y-5">
                        <div className="flex justify-end">
                            <Button href="/arcs" variant="tonal" size="s" icon={mdArrowBack}>{t("arcsPage.back")}</Button>
                        </div>
                        <article className="ar-wb-entry">
                            {hero && <div className="ar-wb-entry__media" style={{ backgroundImage: `url("${hero.url}")` }} />}
                            <div className="ar-wb-entry__body">
                                <p className="ar-wb-entry__cat type-ar-h5">ARC</p>
                                <h1 className="ar-wb-entry__title type-ar-h3 flex items-center gap-3">
                                    <MaskIcon url={arc.icon?.url} size={40} />
                                    <LocalizedName value={arc.name} fallback={arc.key} />
                                </h1>
                                <div className="ar-wb-entry__text space-y-4">
                                    <div className="flex flex-wrap gap-2">
                                        {arc.cnOnly && <span className="ar-tag">{t("arcsPage.cnOnly")}</span>}
                                        <span className="ar-tag ar-tag--outline">{arc.fly ? t("arcsPage.flying") : t("arcsPage.ground")}</span>
                                    </div>
                                    <dl className="grid max-w-md grid-cols-[auto_1fr] gap-x-4 gap-y-1 type-ar-body">
                                        <dt className="text-[var(--ar-secondary-light)]">{t("arcsPage.meleeVulnerable")}</dt>
                                        <dd className="font-bold">{arc.melee ? t("arcsPage.yes") : t("arcsPage.no")}</dd>
                                        {arc.radiusM !== null && arc.heightM !== null && (
                                            <>
                                                <dt className="text-[var(--ar-secondary-light)]">{t("arcsPage.size")}</dt>
                                                <dd className="font-bold">{t("arcsPage.sizeValue", { r: arc.radiusM, h: arc.heightM })}</dd>
                                            </>
                                        )}
                                    </dl>
                                    <p className="type-ar-caption text-[var(--ar-secondary-light)]">{t("arcsPage.entryServer")}</p>
                                </div>
                            </div>
                        </article>

                        <section className="rounded-ar-lg bg-[var(--ar-secondary)] p-5 text-[var(--ar-primary)]">
                            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                                <h2 className="type-ar-h5">{t("arcsPage.parts")}</h2>
                                {arc.variants.length > 1 && (
                                    <div className="ar-map-tabs" role="tablist" aria-label={t("arcsPage.variants")}>
                                        {arc.variants.map((v, i) => (
                                            <button key={v.asset} type="button" role="tab" className="ar-map-tab" aria-selected={i === vi}
                                                aria-current={i === vi ? "page" : undefined} title={v.asset} onClick={() => setVi(i)}>
                                                {v.label ?? (v.name?.text ?? v.asset)}
                                                {v.name && v.name.text !== arc.name?.text ? ` · ${v.name.text}` : ""}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                            {variant.parts.length === 0 ? (
                                <p className="type-ar-body opacity-70">{t("arcsPage.noParts")}</p>
                            ) : (
                                <table className="ar-hp-table type-ar-body">
                                    <thead>
                                        <tr><th>{t("arcsPage.part")}</th><th className="w-1/3" /><th className="text-right">{t("arcsPage.hp")}</th></tr>
                                    </thead>
                                    <tbody>
                                        {variant.parts.map((p, i) => (
                                            <tr key={i}>
                                                <td title={p.tags.join("\n")}>{p.label}</td>
                                                <td>{!p.indestructible && <div className="ar-hp-bar" style={{ width: `${(p.hp / maxHp) * 100}%` }} />}</td>
                                                <td className="num">{p.indestructible ? t("arcsPage.indestructible") : p.hp.toLocaleString()}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
                            <p className="mt-3 type-ar-caption opacity-70">
                                {t("arcsPage.siteLabels")} <span className="font-mono">{variant.balancing ?? variant.asset}</span>
                            </p>
                        </section>

                        <section className="rounded-ar-lg bg-[var(--ar-secondary)] p-5 text-[var(--ar-primary)]">
                            <h2 className="mb-3 type-ar-h5">{t("arcsPage.maps")}</h2>
                            {mapEntries.length === 0 ? (
                                <p className="type-ar-body opacity-80">{t("arcsPage.mapsNone")}</p>
                            ) : (
                                <ul className="flex flex-wrap gap-2">
                                    {mapEntries.map(([slug, n]) => (
                                        <li key={slug}>
                                            <LocalizedLink href={`/maps/${slug}?arc=${arc.slug}`} className="ar-map-tab inline-flex items-center gap-2" title={t("arcsPage.openMap")}>
                                                <LocalizedName value={mapNames[slug]} fallback={slug} />
                                                <span className="font-mono text-xs opacity-70">{t("arcsPage.mapsCount", { count: n })}</span>
                                            </LocalizedLink>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </section>
                    </div>
                </div>
            </PageContainer>
        </MainLayout>
    );
}
