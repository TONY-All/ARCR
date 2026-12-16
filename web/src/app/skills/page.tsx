import React from "react";
import ReservedModuleView from "@/components/ReservedModuleView";
import { mdAccountTree } from "@/components/md3/icons";
import { withPageBreadcrumb } from "@/lib/seo-metadata";

export default withPageBreadcrumb("skills", () => (
    <ReservedModuleView moduleKey="skills" iconPath={mdAccountTree} />
));
