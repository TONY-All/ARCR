import React from "react";
import { loadMaps } from "@/lib/data/arcs-maps";
import { loadConditions } from "@/lib/map-events/data";
import { getEventFeed, renderTime } from "@/lib/map-events/server";
import { getRequestSeoLocale, withPageBreadcrumb } from "@/lib/seo-metadata";

import MapsListView from "./view";

async function MapsPage() {
    const locale = await getRequestSeoLocale();
    const [data, conds, feed] = await Promise.all([loadMaps(locale), loadConditions(locale), getEventFeed()]);
    const renderedAt = await renderTime();
    return <MapsListView maps={data.maps} conditions={conds.conditions} feed={feed} renderedAt={renderedAt} />;
}

export default withPageBreadcrumb("maps", () => <MapsPage />);
