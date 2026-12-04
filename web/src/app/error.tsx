"use client";

import React from "react";
import { Button } from "@/components/md3";
import { mdRefresh } from "@/components/md3/icons";
import { useI18n } from "@/contexts/I18nContext";

/* Error boundary (DESIGN.md 9.2): the 404 layout with a mono error code. */
export default function Error({
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    const { t } = useI18n();

    return (
        <section
            aria-labelledby="error-title"
            className="flex min-h-screen flex-col items-center justify-center gap-4 p-8 text-center animate-fade-in"
        >
            {/* A code-style label, like the 404 page's status code; not prose. */}
            <p className="font-mono text-[calc(160px*var(--ar-scale))] font-bold leading-none text-ar-fg-muted">ERR</p>
            <h1 id="error-title" className="type-ar-h2 text-ar-fg">
                {t("common.errorBoundary.title")}
            </h1>
            <p className="mx-auto max-w-md type-ar-body text-ar-fg-subtle">{t("common.errorBoundary.description")}</p>
            <div className="flex flex-wrap justify-center gap-4 pt-4">
                <Button variant="filled" size="m" icon={mdRefresh} onClick={() => window.location.reload()}>
                    {t("common.errorBoundary.refreshPage")}
                </Button>
                <Button variant="elevated" size="m" onClick={reset}>
                    {t("common.action.retry")}
                </Button>
            </div>
        </section>
    );
}
