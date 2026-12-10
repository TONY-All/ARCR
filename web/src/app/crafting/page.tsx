import React from "react";
import "@/styles/workshop.css";
import { loadCatalog } from "@/lib/data/catalog";
import { loadWorkshopData } from "@/lib/data/workshop";
import { withPageBreadcrumb } from "@/lib/seo-metadata";

import CraftingClient from "./client";

async function CraftingPage() {
    const [data, catalog] = await Promise.all([loadWorkshopData(), loadCatalog()]);
    return <CraftingClient data={data} catalog={catalog} />;
}

export default withPageBreadcrumb("crafting", () => <CraftingPage />);
