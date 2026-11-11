import React from "react";
import DesignSystemClient from "./client";
import { withPageBreadcrumb } from "@/lib/seo-metadata";

export default withPageBreadcrumb("designSystem", () => <DesignSystemClient />);
