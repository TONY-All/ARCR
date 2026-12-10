import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { loadArcs, loadMaps } from "@/lib/data/arcs-maps";
import { buildLocalizedMetadata, getRequestSeoLocale } from "@/lib/seo-metadata";

import ArcDetailView from "./view";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
    const { slug } = await params;
    const locale = await getRequestSeoLocale();
    const arc = (await loadArcs(locale)).arcs.find((a) => a.slug === slug);
    if (!arc) return {};
    return buildLocalizedMetadata({ locale, title: arc.name?.text ?? arc.key, description: "", path: `/arcs/${slug}/` });
}

export default async function ArcDetailPage({ params }: Params) {
    const { slug } = await params;
    const locale = await getRequestSeoLocale();
    const [data, maps] = await Promise.all([loadArcs(locale), loadMaps(locale)]);
    const arc = data.arcs.find((a) => a.slug === slug);
    if (!arc) notFound();
    return (
        <ArcDetailView
            arc={arc}
            list={data.arcs.map((a) => ({ slug: a.slug, name: a.name, key: a.key, icon: a.icon?.url ?? null }))}
            mapNames={Object.fromEntries(maps.maps.map((m) => [m.slug, m.name]))}
        />
    );
}
