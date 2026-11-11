import React from "react";
import LoadoutClient from "./client";
import { withPageBreadcrumb } from "@/lib/seo-metadata";

export default withPageBreadcrumb("loadout", () => <LoadoutClient />);
