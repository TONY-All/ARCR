import React from "react";
import { loadTraderPage } from "@/lib/data/traders";
import { getRequestSeoLocale, withPageBreadcrumb } from "@/lib/seo-metadata";
import "@/styles/traders.css";

import TradersListView from "./list-view";

async function TradersPage() {
    const data = await loadTraderPage(await getRequestSeoLocale());
    return (
        <TradersListView
            traders={data.traders.map((t) => ({
                slug: t.slug,
                name: t.name,
                location: t.location,
                description: t.description,
                preview: t.preview,
                portrait: t.portrait,
                offers: t.offers.length,
                quests: t.quests.length,
            }))}
        />
    );
}

export default withPageBreadcrumb("traders", () => <TradersPage />);
