import type { MetadataRoute } from "next";

import { getCanonicalOrigin } from "@/lib/site-origin";

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
    const origin = getCanonicalOrigin();

    return {
        rules: [
            {
                userAgent: "*",
                allow: "/",
                disallow: ["/leave/", "/design-system/", "/internal-healthz", "/_next/"],
            },
        ],
        host: new URL(origin).host,
        sitemap: `${origin}/sitemap.xml`,
    };
}
