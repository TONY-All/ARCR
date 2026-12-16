import React from "react";
import ReservedModuleView from "@/components/ReservedModuleView";
import { mdCalculate } from "@/components/md3/icons";
import { withPageBreadcrumb } from "@/lib/seo-metadata";

export default withPageBreadcrumb("crafting", () => (
    <ReservedModuleView moduleKey="crafting" iconPath={mdCalculate} />
));
