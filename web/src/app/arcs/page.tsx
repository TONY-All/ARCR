import React from "react";
import ReservedModuleView from "@/components/ReservedModuleView";
import { mdPrecisionManufacturing } from "@/components/md3/icons";
import { withPageBreadcrumb } from "@/lib/seo-metadata";

export default withPageBreadcrumb("arcs", () => (
    <ReservedModuleView moduleKey="arcs" iconPath={mdPrecisionManufacturing} />
));
