import React from "react";
import LeaveClient from "./client";
import { withPageBreadcrumb } from "@/lib/seo-metadata";

export default withPageBreadcrumb("leave", () => <LeaveClient />);
