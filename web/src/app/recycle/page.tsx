import React from "react";
import ReservedModuleView from "@/components/ReservedModuleView";
import { mdRecycling } from "@/components/md3/icons";
import { withPageBreadcrumb } from "@/lib/seo-metadata";

export default withPageBreadcrumb("recycle", () => (
    <ReservedModuleView moduleKey="recycle" iconPath={mdRecycling} />
));
