import React from "react";
import ReservedModuleView from "@/components/ReservedModuleView";
import { mdMilitaryTech } from "@/components/md3/icons";
import { withPageBreadcrumb } from "@/lib/seo-metadata";

export default withPageBreadcrumb("progression", () => (
    <ReservedModuleView moduleKey="progression" iconPath={mdMilitaryTech} />
));
