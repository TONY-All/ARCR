"use client";

import { useRef } from "react";
import { useServerInsertedHTML } from "next/navigation";

interface RootHeadScriptsProps {
    themeScript: string;
    websiteJsonLd: string;
}

export default function RootHeadScripts({
    themeScript,
    websiteJsonLd,
}: RootHeadScriptsProps) {
    const inserted = useRef(false);

    useServerInsertedHTML(() => {
        if (inserted.current) return null;
        inserted.current = true;

        return (
            <>
                <script
                    id="arcr-theme-bootstrap"
                    dangerouslySetInnerHTML={{ __html: themeScript }}
                />
                <script
                    id="arcr-website-jsonld"
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: websiteJsonLd }}
                />
            </>
        );
    });

    return null;
}
