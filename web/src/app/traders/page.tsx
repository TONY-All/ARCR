import React from "react";
import ReservedModuleView from "@/components/ReservedModuleView";
import { mdStorefront } from "@/components/md3/icons";
import { withPageBreadcrumb } from "@/lib/seo-metadata";

export default withPageBreadcrumb("traders", () => (
    <ReservedModuleView moduleKey="traders" iconPath={mdStorefront} />
));
