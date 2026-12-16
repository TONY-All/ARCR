import React from "react";
import { loadMaps } from "@/lib/data/arcs-maps";
import { loadConditions } from "@/lib/map-events/data";
import { getEventFeed, renderTime } from "@/lib/map-events/server";
import { getRequestSeoLocale, withPageBreadcrumb } from "@/lib/seo-metadata";

import CalendarView from "./view";

async function CalendarPage() {
    const locale = await getRequestSeoLocale();
    const [conds, maps, feed] = await Promise.all([loadConditions(locale), loadMaps(locale), getEventFeed()]);
    const renderedAt = await renderTime();
    return (
        <CalendarView
            conditions={conds.conditions}
            mapNames={Object.fromEntries(maps.maps.map((m) => [m.slug, m.name]))}
            feed={feed}
            renderedAt={renderedAt}
        />
    );
}

export default withPageBreadcrumb("calendar", () => <CalendarPage />);
