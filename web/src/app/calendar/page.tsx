import React from "react";
import ReservedModuleView from "@/components/ReservedModuleView";
import { mdCalendarMonth } from "@/components/md3/icons";
import { withPageBreadcrumb } from "@/lib/seo-metadata";

export default withPageBreadcrumb("calendar", () => (
    <ReservedModuleView moduleKey="calendar" iconPath={mdCalendarMonth} />
));
