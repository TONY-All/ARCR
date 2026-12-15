import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { loadCatalog } from "@/lib/data/catalog";
import { getDataVersion, loadItemDetails } from "@/lib/data/load";
import { loadTraderPage, offerRefIds } from "@/lib/data/traders";
import { buildLocalizedMetadata, getRequestSeoLocale } from "@/lib/seo-metadata";
import "@/styles/traders.css";

import TraderDetailView, { type OfferRefInfo } from "./view";

type Params = { params: Promise<{ slug: string }> };

/** Request time on the server; the client view shows the shelf as of this moment until it reads its own clock. */
function renderTime(): number {
    return Date.now();
}

function parseSlug(raw: string): string | null {
    return /^[a-z0-9-]{1,40}$/.test(raw) ? raw : null;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
    const slug = parseSlug((await params).slug);
    const locale = await getRequestSeoLocale();
    const trader = slug ? (await loadTraderPage(locale)).traders.find((t) => t.slug === slug) : undefined;
    if (!slug || !trader) return {};
    return buildLocalizedMetadata({
        locale,
        title: trader.name?.text ?? slug,
        description: trader.description ?? "",
        path: `/traders/${slug}/`,
    });
}

export default async function TraderDetailPage({ params }: Params) {
    const slug = parseSlug((await params).slug);
    if (!slug) notFound();
    const locale = await getRequestSeoLocale();
    const [data, catalog, details, version] = await Promise.all([
        loadTraderPage(locale),
        loadCatalog(),
        loadItemDetails(locale),
        getDataVersion(),
    ]);
    const trader = data.traders.find((t) => t.slug === slug);
    if (!trader) notFound();

    const ids = offerRefIds(trader.offers);
    const refs: Record<string, OfferRefInfo> = {};
    const tooltipItems = catalog.filter((c) => ids.has(String(c.id)));
    for (const c of tooltipItems) {
        const id = String(c.id);
        refs[id] = {
            tier: c.tier,
            category: c.category,
            iconUrl: c.iconUrl,
            typeIconUrl: c.typeIconUrl,
            level: c.level,
            levelIconUrl: c.levelIconUrl,
            stackSize: c.stackSize,
            tagLabel: c.tooltips?.[locale]?.tagLabel ?? null,
            description: details[id]?.description ?? null,
        };
    }

    return (
        <TraderDetailView
            trader={trader}
            strings={data.strings}
            refs={refs}
            tooltipItems={tooltipItems}
            others={data.traders.map((t) => ({ slug: t.slug, name: t.name, portrait: t.portrait }))}
            dataVersion={version}
            renderedAt={renderTime()}
        />
    );
}
