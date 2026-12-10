import React from "react";
import { loadMaps } from "@/lib/data/arcs-maps";
import { getRequestSeoLocale, withPageBreadcrumb } from "@/lib/seo-metadata";

import MapsListView from "./view";

async function MapsPage() {
    const data = await loadMaps(await getRequestSeoLocale());
    return <MapsListView maps={data.maps} />;
}

export default withPageBreadcrumb("maps", () => <MapsPage />);
