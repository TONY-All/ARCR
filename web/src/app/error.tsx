"use client";

import React from "react";
import { Button, Icon } from "@/components/md3";
import { mdErrorFill, mdRefresh } from "@/components/md3/icons";
import { useI18n } from "@/contexts/I18nContext";

export default function Error({
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    const { t } = useI18n();

    return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-6 p-8 text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-md3-xl bg-error-container text-on-error-container">
                <Icon path={mdErrorFill} size={32} />
            </span>
            <div className="flex flex-col gap-2">
                <h2 className="type-headline-s text-on-surface">{t("common.errorBoundary.title")}</h2>
                <p className="mx-auto max-w-md type-body-l text-on-surface-variant">
                    {t("common.errorBoundary.description")}
                </p>
            </div>
            <div className="flex flex-wrap justify-center gap-3">
                <Button variant="filled" size="m" icon={mdRefresh} onClick={() => window.location.reload()}>
                    {t("common.errorBoundary.refreshPage")}
                </Button>
                <Button variant="outlined" size="m" onClick={reset}>
                    {t("common.action.retry")}
                </Button>
            </div>
        </div>
    );
}
