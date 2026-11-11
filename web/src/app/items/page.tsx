import React from "react";
import ItemsClient from "./client";
import { withPageBreadcrumb } from "@/lib/seo-metadata";

export default withPageBreadcrumb("items", () => <ItemsClient />);
