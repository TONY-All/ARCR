import React from "react";
import ReservedModuleView from "@/components/ReservedModuleView";
import { mdLeaderboard } from "@/components/md3/icons";
import { withPageBreadcrumb } from "@/lib/seo-metadata";

export default withPageBreadcrumb("ranked", () => (
    <ReservedModuleView moduleKey="ranked" iconPath={mdLeaderboard} />
));
