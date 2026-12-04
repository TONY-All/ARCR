"use client";

import React, { Suspense, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import BrandLogo from "@/components/common/BrandLogo";
import MainLayout from "@/components/MainLayout";
import { Button, Card, Icon, PageContainer, buttonClassName, cn } from "@/components/md3";
import { mdArrowBack, mdOpenInNew, mdWarning } from "@/components/md3/icons";
import { useI18n } from "@/contexts/I18nContext";

/* ==========================================================================
   Leave (DESIGN.md 9.2): a centered two-part card. The cream top segment
   names the destination in mono; the dark bar below holds "continue" as the
   contrast button (an external link is not a progression step, so no amber)
   next to "go back".
   ========================================================================== */

function LeaveContent() {
    const { t } = useI18n();
    const searchParams = useSearchParams();
    const rawTarget = searchParams.get("to") ?? "";

    const validatedUrl = useMemo(() => {
        if (!rawTarget) return null;
        try {
            const parsed = new URL(rawTarget);
            if (parsed.protocol === "http:" || parsed.protocol === "https:") {
                return parsed.toString();
            }
            return null;
        } catch {
            return null;
        }
    }, [rawTarget]);

    return (
        <MainLayout>
            <PageContainer>
                <section aria-labelledby="leave-title" className="mx-auto max-w-[624px] py-12 animate-fade-in">
                    {/* Top segment: cream card, upper corners only. */}
                    <Card variant="elevated" radius="lg" className="space-y-5 rounded-b-none p-6 sm:p-8">
                        <div className="flex items-center justify-between gap-4">
                            <BrandLogo className="h-6 w-auto text-ar-fg" />
                            <span className="flex size-10 items-center justify-center rounded-full bg-ar-highlight-tint text-ar-highlight-text">
                                <Icon path={mdWarning} size={24} />
                            </span>
                        </div>

                        <div className="space-y-2">
                            <h1 id="leave-title" className="type-ar-h3 text-ar-fg">
                                {t("leave.title")}
                            </h1>
                            <p className="type-ar-body text-ar-fg-subtle">
                                {validatedUrl ? t("leave.description") : t("leave.invalidUrl")}
                            </p>
                        </div>

                        {validatedUrl && (
                            <p className="break-all rounded-ar-md border border-ar-line bg-ar-layer-1 px-4 py-3 font-mono text-[length:var(--ar-text-details)] font-bold leading-[var(--ar-lh-mono)] text-ar-fg">
                                {validatedUrl}
                            </p>
                        )}
                    </Card>

                    {/* Button bar: stays dark in both themes. No clipping: the buttons glow. */}
                    <div
                        data-surface="inverse"
                        className="flex flex-wrap justify-end gap-4 rounded-b-ar-lg border border-t-0 border-ar-line-faint bg-ar-layer-1 px-6 py-5 sm:py-6"
                    >
                        <Button variant="elevated" size="m" icon={mdArrowBack} onClick={() => window.history.back()}>
                            {t("leave.goBack")}
                        </Button>
                        {validatedUrl && (
                            <a
                                href={validatedUrl}
                                rel="noopener noreferrer"
                                className={cn(buttonClassName({ variant: "filled", color: "secondary", size: "m" }), "ar-glow ar-glow-pill")}
                            >
                                {t("leave.continue")}
                                <Icon path={mdOpenInNew} size={20} />
                                <span className="ar-glow-fx" aria-hidden="true" />
                            </a>
                        )}
                    </div>
                </section>
            </PageContainer>
        </MainLayout>
    );
}

export default function LeaveClient() {
    return (
        <Suspense fallback={<MainLayout showLoader isLoading><div /></MainLayout>}>
            <LeaveContent />
        </Suspense>
    );
}
