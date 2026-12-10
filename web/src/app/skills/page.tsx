import React from "react";
import { getDataVersion } from "@/lib/data/load";
import { loadSkillPage } from "@/lib/data/quests";
import { getRequestSeoLocale, withPageBreadcrumb } from "@/lib/seo-metadata";
import "@/styles/quests.css";

import SkillTreeView from "./view";

async function SkillsPage() {
    const [data, version] = await Promise.all([loadSkillPage(await getRequestSeoLocale()), getDataVersion()]);
    return <SkillTreeView trees={data.trees} strings={data.strings} dataVersion={version} />;
}

export default withPageBreadcrumb("skills", () => <SkillsPage />);
