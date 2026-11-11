import React from "react";
import ReservedModuleView from "@/components/ReservedModuleView";
import { mdChecklist } from "@/components/md3/icons";
import { withPageBreadcrumb } from "@/lib/seo-metadata";

export default withPageBreadcrumb("tracker", () => (
    <ReservedModuleView moduleKey="tracker" iconPath={mdChecklist} />
));
