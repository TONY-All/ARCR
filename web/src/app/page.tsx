import React from "react";
import HomeClient from "./home-client";
import { withPageBreadcrumb } from "@/lib/seo-metadata";

export default withPageBreadcrumb("home", () => <HomeClient />);
