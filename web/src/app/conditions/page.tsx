import React from "react";
import { loadMaps } from "@/lib/data/arcs-maps";
import { loadConditions } from "@/lib/map-events/data";
import { getEventFeed, renderTime } from "@/lib/map-events/server";
import { getRequestSeoLocale, withPageBreadcrumb } from "@/lib/seo-metadata";

import ConditionsView from "./view";

async function ConditionsPage() {
    const locale = await getRequestSeoLocale();
    const [conds, maps, feed] = await Promise.all([loadConditions(locale), loadMaps(locale), getEventFeed()]);
    const renderedAt = await renderTime();
    return (
        <ConditionsView
            conditions={conds.conditions}
            mapNames={Object.fromEntries(maps.maps.map((m) => [m.slug, m.name]))}
            title={maps.strings.mapCondition}
            feed={feed}
            renderedAt={renderedAt}
        />
    );
}

export default withPageBreadcrumb("conditions", () => <ConditionsPage />);
