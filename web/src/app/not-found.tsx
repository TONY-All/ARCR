"use client";

import React from "react";
import MainLayout from "@/components/MainLayout";
import { Button, PageContainer } from "@/components/md3";
import { mdHome } from "@/components/md3/icons";
import { useI18n } from "@/contexts/I18nContext";

/* 404 (DESIGN.md 9.2): centered large mono status code, display title,
   description and one way back. */
export default function NotFound() {
    const { t } = useI18n();

    return (
        <MainLayout>
            <PageContainer>
                <section
                    aria-labelledby="not-found-title"
                    className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center gap-4 py-16 text-center animate-fade-in"
                >
                    <p className="font-mono text-[calc(160px*var(--ar-scale))] font-bold leading-none text-ar-fg-muted tabular-nums">
                        404
                    </p>
                    <h1 id="not-found-title" className="type-ar-h2 text-ar-fg">
                        {t("common.notFound.title")}
                    </h1>
                    <p className="max-w-md type-ar-body text-ar-fg-subtle">{t("common.notFound.description")}</p>
                    <div className="pt-4">
                        <Button href="/" variant="filled" size="m" icon={mdHome}>
                            {t("common.action.backHome")}
                        </Button>
                    </div>
                </section>
            </PageContainer>
        </MainLayout>
    );
}
