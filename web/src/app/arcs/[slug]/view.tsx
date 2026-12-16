"use client";

import React, { useEffect, useState } from "react";
import LocalizedLink from "@/components/LocalizedLink";
import MainLayout from "@/components/MainLayout";
import { Button, Chip, PageContainer, Tabs } from "@/components/md3";
import { mdArrowBack } from "@/components/md3/icons";
import { useBreadcrumb } from "@/contexts/BreadcrumbContext";
import { useI18n } from "@/contexts/I18nContext";
import type { Arc } from "@/lib/data/arcs-maps";
import type { LocalizedText } from "@/lib/data/types";
import "@/styles/arcs-maps.css";

import { LocalizedName, MaskIcon, fmtInt } from "../shared";

type Part = Arc["variants"][number]["parts"][number];
type OddWhy = "indestructible" | "zero" | "outlier";

/** 比同一版本其余部位中位数高这么多倍的，视为占位值或实际打不坏（如「头部转轴」10,000,000） */
const OUTLIER_X = 100;

/**
 * 把部位分成两组：正常部位画血条；不可破坏、生命值为 0、远超其余部位的单独列出，不参与血条比例。
 */
function splitParts(parts: Part[]): { main: Part[]; odd: { part: Part; why: OddWhy }[] } {
    const odd: { part: Part; why: OddWhy }[] = [];
    const rest: Part[] = [];
    for (const p of parts) {
        if (p.indestructible) odd.push({ part: p, why: "indestructible" });
        else if (p.hp <= 0) odd.push({ part: p, why: "zero" });
        else rest.push(p);
    }
    const sorted = rest.map((p) => p.hp).sort((x, y) => x - y);
    const median = sorted.length ? sorted[Math.floor((sorted.length - 1) / 2)] : 0;
    const main: Part[] = [];
    for (const p of rest) {
        if (median > 0 && p.hp >= median * OUTLIER_X) odd.push({ part: p, why: "outlier" });
        else main.push(p);
    }
    return { main, odd };
}

interface ListEntry { slug: string; name: LocalizedText | null; key: string; icon: string | null }

/**
 * 图鉴条目页 = WBP_WorldBookEntryScreenWidget：
 * 左 256 条目列表（WBP_WorldBookListEntryWidget，Button 字，选中整块 Primary）→
 * 正文列最宽 680（上下 40；分类 H5、标题 H3，左 32 右 56；正文 Body）→ 右侧配图 768:1080（MediaCarousel）。
 * 游戏里配图是全屏背景、正文列右缘离配图 88；网页宽度不够放 256 + 680 + 768，配图改成独立一列，不压正文。
 * 数据行沿用游戏物品提示框的 WBP_InventoryTooltipStat（Details，左名右值，底部 1px 线），
 * 血量条沿用 WBP_RoundedProgressBar（高 8、r4）。
 */
export default function ArcDetailView({ arc, list, mapNames }: { arc: Arc; list: ListEntry[]; mapNames: Record<string, LocalizedText | null> }) {
    const { t } = useI18n();
    const { setDetailName } = useBreadcrumb();
    const [vi, setVi] = useState("0");
    // 没有部位数据的版本（如「强化 · 特效版」只换了特效）不进页签
    const variants = arc.variants.filter((v) => v.parts.length > 0);
    const variant = variants[Math.min(Number(vi), variants.length - 1)] ?? arc.variants[0];
    const { main, odd } = splitParts(variant.parts);
    const name = arc.name?.text ?? arc.key;
    const hero = arc.landscape ?? arc.image ?? arc.tile;
    const maxHp = Math.max(1, ...main.map((p) => p.hp));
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
                            <p className="ar-wb-entry__prose">{t("arcsPage.entryServer")}</p>

                            <dl className="ar-wb-stats">
                                <div className="ar-wb-stat">
                                    <dt>{t("arcsPage.movement")}</dt>
                                    <dd>{arc.fly ? t("arcsPage.flying") : t("arcsPage.ground")}</dd>
                                </div>
                                <div className="ar-wb-stat">
                                    <dt>{t("arcsPage.meleeVulnerable")}</dt>
                                    <dd>{arc.melee ? t("arcsPage.yes") : t("arcsPage.no")}</dd>
                                </div>
                                {arc.radiusM !== null && arc.heightM !== null && (
                                    <div className="ar-wb-stat">
                                        <dt>{t("arcsPage.size")}</dt>
                                        <dd>{t("arcsPage.sizeValue", { r: arc.radiusM, h: arc.heightM })}</dd>
                                    </div>
                                )}
                            </dl>

                            <section className="ar-wb-section" aria-labelledby="arc-parts">
                                <h2 id="arc-parts" className="ar-wb-section__title">{t("arcsPage.parts")}</h2>
                                {/* Part and variant names are the site's own labels: say so, and show the game's raw tags on hover */}
                                <p className="ar-wb-entry__prose ar-wb-sitenote">{t("arcsPage.siteLabels")}</p>
                                {variants.length > 1 && (
                                    <Tabs
                                        scrollable
                                        aria-label={t("arcsPage.variants")}
                                        value={vi}
                                        onValueChange={setVi}
                                        items={variants.map((v, i) => ({ value: String(i), label: <span title={v.asset}>{v.label ?? v.name?.text ?? v.asset}</span> }))}
                                    />
                                )}
                                {variant.parts.length === 0 ? (
                                    <p className="ar-wb-entry__prose">{t("arcsPage.noParts")}</p>
                                ) : (
                                    <>
                                        <dl className="ar-wb-stats">
                                            {main.map((p, i) => (
                                                <div key={i} className="ar-wb-stat ar-wb-stat--bar">
                                                    <dt className="ar-wb-sitelabel" title={p.tags.join("\n")}>{p.label}</dt>
                                                    <dd className="ar-wb-bar" aria-hidden="true"><i style={{ width: `${(p.hp / maxHp) * 100}%` }} /></dd>
                                                    <dd>{fmtInt(p.hp)}</dd>
                                                </div>
                                            ))}
                                        </dl>
                                        {odd.length > 0 && (
                                            <details className="ar-wb-odd">
                                                <summary className="ar-wb-section__title">{t("arcsPage.oddParts", { count: odd.length })}</summary>
                                                <p className="ar-wb-entry__prose">{t("arcsPage.oddNote")}</p>
                                                <dl className="ar-wb-stats">
                                                    {odd.map(({ part: p, why }, i) => (
                                                        <div key={i} className="ar-wb-stat">
                                                            <dt className="ar-wb-sitelabel" title={p.tags.join("\n")}>{p.label}</dt>
                                                            <dd className="ar-wb-stat__muted">{t(`arcsPage.odd.${why}`)}</dd>
                                                            <dd>{fmtInt(p.hp)}</dd>
                                                        </div>
                                                    ))}
                                                </dl>
                                            </details>
                                        )}
                                    </>
                                )}
                            </section>

                            <section className="ar-wb-section" aria-labelledby="arc-maps">
                                <h2 id="arc-maps" className="ar-wb-section__title">{t("arcsPage.maps")}</h2>
                                {mapEntries.length === 0 ? (
                                    <p className="ar-wb-entry__prose">{t("arcsPage.mapsNone")}</p>
                                ) : (
                                    <ul className="ar-wb-stats">
                                        {mapEntries.map(([slug, n]) => (
                                            <li key={slug}>
                                                <LocalizedLink href={`/maps/${slug}?arc=${arc.slug}`} className="ar-wb-stat ar-wb-stat--link">
                                                    <span><LocalizedName value={mapNames[slug]} fallback={slug} /></span>
                                                    <span>{t("arcsPage.mapsCount", { count: fmtInt(n) })}</span>
                                                </LocalizedLink>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </section>
                        </div>
                    </article>

                    {hero && (
                        <div className="ar-wb-media" aria-hidden="true">
                            <img src={hero.url} alt="" />
                        </div>
                    )}
                </div>
            </PageContainer>
        </MainLayout>
    );
}

