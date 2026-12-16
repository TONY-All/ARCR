import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { loadArcs, loadMapPoints, loadMaps } from "@/lib/data/arcs-maps";
import { loadConditions } from "@/lib/map-events/data";
import { getEventFeed, renderTime } from "@/lib/map-events/server";
import { buildLocalizedMetadata, getRequestSeoLocale } from "@/lib/seo-metadata";

import MapView from "./view";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
    const { slug } = await params;
    const locale = await getRequestSeoLocale();
    const m = (await loadMaps(locale)).maps.find((x) => x.slug === slug);
    if (!m) return {};
    return buildLocalizedMetadata({ locale, title: m.name?.text ?? slug, description: "", path: `/maps/${slug}/` });
}

export default async function MapPage({ params }: Params) {
    const { slug } = await params;
    const locale = await getRequestSeoLocale();
    const [data, points, arcs, conds, feed] = await Promise.all([loadMaps(locale), loadMapPoints(slug), loadArcs(locale), loadConditions(locale), getEventFeed()]);
    const renderedAt = await renderTime();
    const map = data.maps.find((m) => m.slug === slug);
    if (!map || !points) notFound();
    return (
        <MapView
            data={data}
            map={map}
            points={points}
            conditions={conds.conditions}
            feed={feed}
            renderedAt={renderedAt}
            arcs={Object.fromEntries(arcs.arcs.map((a) => [a.slug, { name: a.name, icon: a.icon?.url ?? null, image: a.image?.url ?? null }]))}
        />
    );
}
