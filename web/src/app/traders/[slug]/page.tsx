import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { loadCatalog } from "@/lib/data/catalog";
import { getDataVersion, loadItemDetails } from "@/lib/data/load";
import { loadItemArt, tileEntry } from "@/lib/data/item-art";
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

    const ids = offerRefIds(trader.offers, trader.services);
    const art = await loadItemArt();
    const byId = new Map(catalog.map((c) => [String(c.id), c]));
    const refs: Record<string, OfferRefInfo> = {};
    for (const id of ids) {
        const tile = tileEntry(art, id);
        const c = byId.get(id);
        if (!tile && !c) continue;
        refs[id] = {
            // Tile art always from the shared item-art table; catalog facts only for catalog items.
            ...(tile ?? { tier: c!.tier, category: c!.category }),
            level: c?.level,
            levelIconUrl: c?.levelIconUrl,
            inCatalog: !!c,
            stackSize: c?.stackSize ?? 1,
            tagLabel: c?.tooltips?.[locale]?.tagLabel ?? null,
            description: c ? details[id]?.description ?? null : null,
        };
    }
    const tooltipItems = catalog.filter((c) => ids.has(String(c.id)));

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
