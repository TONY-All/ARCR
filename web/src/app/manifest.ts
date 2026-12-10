import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
    return {
        name: "ARCR.cc — ARC Raiders Viewer",
        short_name: "ARCR.cc",
        description:
            "A fast, legible Material 3 Expressive database and tactical toolkit for ARC Raiders.",
        id: "/",
        start_url: "/",
        scope: "/",
        display: "standalone",
        orientation: "any",
        background_color: "#090C19",
        theme_color: "#090C19",
        lang: "zh-CN",
        dir: "ltr",
        categories: ["games", "reference", "utilities"],
        icons: [
            {
                src: "/icon.svg",
                sizes: "any",
                type: "image/svg+xml",
                purpose: "any",
            },
        ],
        shortcuts: [
            { name: "Items", short_name: "Items", url: "/items/" },
            { name: "Loadout", short_name: "Loadout", url: "/loadout/" },
            { name: "Design System", short_name: "Design", url: "/design-system/" },
        ],
    };
}
