import React from "react";
import ReservedModuleView from "@/components/ReservedModuleView";
import { mdThunderstorm } from "@/components/md3/icons";
import { withPageBreadcrumb } from "@/lib/seo-metadata";

export default withPageBreadcrumb("conditions", () => (
    <ReservedModuleView moduleKey="conditions" iconPath={mdThunderstorm} />
));
