import React from "react";
import { loadArcs } from "@/lib/data/arcs-maps";
import { getRequestSeoLocale, withPageBreadcrumb } from "@/lib/seo-metadata";

import ArcsListView from "./view";

async function ArcsPage() {
    const data = await loadArcs(await getRequestSeoLocale());
    return <ArcsListView data={data} />;
}

export default withPageBreadcrumb("arcs", () => <ArcsPage />);
