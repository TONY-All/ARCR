import React from "react";
import ReservedModuleView from "@/components/ReservedModuleView";
import { mdMap } from "@/components/md3/icons";
import { withPageBreadcrumb } from "@/lib/seo-metadata";

export default withPageBreadcrumb("maps", () => (
    <ReservedModuleView moduleKey="maps" iconPath={mdMap} />
));
