import React from "react";
import ItemsClient from "./client";
import { loadCatalog } from "@/lib/data/catalog";
import { withPageBreadcrumb } from "@/lib/seo-metadata";

async function ItemsPage() {
    return <ItemsClient items={await loadCatalog()} />;
}

export default withPageBreadcrumb("items", () => <ItemsPage />);
