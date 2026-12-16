import React from "react";
import ReservedModuleView from "@/components/ReservedModuleView";
import { mdSwords } from "@/components/md3/icons";
import { withPageBreadcrumb } from "@/lib/seo-metadata";

export default withPageBreadcrumb("weapons", () => (
    <ReservedModuleView moduleKey="weapons" iconPath={mdSwords} />
));
