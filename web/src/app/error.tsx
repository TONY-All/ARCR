"use client";

import React from "react";
import { Button, cn } from "@/components/md3";
import { arEnter } from "@/components/md3/Patterns";
import { mdHome, mdRefresh } from "@/components/md3/icons";
import { useI18n } from "@/contexts/I18nContext";

/* Error boundary (DESIGN.md 9.2; design system README 15.4): the 404 layout
   with a mono error code. The title states what failed, the description the
   next step, and the actions offer it: reload, retry the view, or go home.
   Enters staggered (README 11.2 rule 4). */
export default function Error({
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    const { t } = useI18n();
    const code = arEnter(0);
    const title = arEnter(1);
    const description = arEnter(2);
    const actions = arEnter(3);

    return (
        <section
            aria-labelledby="error-title"
            className="flex min-h-screen flex-col items-center justify-center gap-4 p-8 text-center"
        >
            {/* A code-style label, like the 404 page's status code; not prose. */}
            <p
                className={cn("font-mono text-[calc(160px*var(--ar-scale))] font-bold leading-none text-ar-fg-muted", code.className)}
                style={code.style}
            >
                ERR
            </p>
            <h1 id="error-title" className={cn("type-ar-h2 text-ar-fg", title.className)} style={title.style}>
                {t("common.errorBoundary.title")}
            </h1>
            <p className={cn("mx-auto max-w-md type-ar-body text-ar-fg-subtle", description.className)} style={description.style}>
                {t("common.errorBoundary.description")}
            </p>
            <div className={cn("flex flex-wrap justify-center gap-4 pt-4", actions.className)} style={actions.style}>
                <Button variant="filled" size="m" icon={mdRefresh} onClick={() => window.location.reload()}>
                    {t("common.errorBoundary.refreshPage")}
                </Button>
                <Button variant="elevated" size="m" onClick={reset}>
                    {t("common.action.retry")}
                </Button>
                <Button href="/" variant="elevated" size="m" icon={mdHome}>
                    {t("common.action.backHome")}
                </Button>
            </div>
        </section>
    );
}
