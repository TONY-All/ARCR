import React from "react";
import BreadcrumbGroupPage from "@/components/BreadcrumbGroupPage";
import { NAV_GROUPS } from "@/lib/navigation";
import { withPageBreadcrumb } from "@/lib/seo-metadata";

export default withPageBreadcrumb("breadcrumbSystem", () => (
    <BreadcrumbGroupPage group={NAV_GROUPS[3]} />
));
