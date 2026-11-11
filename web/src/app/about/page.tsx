import React from "react";
import AboutClient from "./client";
import { withPageBreadcrumb } from "@/lib/seo-metadata";

export default withPageBreadcrumb("about", () => <AboutClient />);
