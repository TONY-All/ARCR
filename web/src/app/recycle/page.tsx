import React from "react";
import "@/styles/workshop.css";
import { loadCatalog } from "@/lib/data/catalog";
import { loadWorkshopData } from "@/lib/data/workshop";
import { withPageBreadcrumb } from "@/lib/seo-metadata";

import RecycleClient from "./client";

async function RecyclePage() {
    const [data, catalog] = await Promise.all([loadWorkshopData(), loadCatalog()]);
    return <RecycleClient data={data} catalog={catalog} />;
}

export default withPageBreadcrumb("recycle", () => <RecyclePage />);
