"use client";

import React, { Suspense, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import BrandLogo from "@/components/common/BrandLogo";
import MainLayout from "@/components/MainLayout";
import { Button, Card, Icon, PageContainer } from "@/components/md3";
import { mdArrowBack, mdOpenInNew, mdWarning } from "@/components/md3/icons";
import { useI18n } from "@/contexts/I18nContext";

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
                <div className="mx-auto max-w-lg py-12">
                    <Card variant="filled" className="space-y-5 p-6 sm:p-8">
                        <div className="flex items-center justify-between">
                            <BrandLogo className="h-6 w-auto text-primary" />
                            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-warning-container text-on-warning-container">
                                <Icon path={mdWarning} size={22} />
                            </span>
                        </div>

                        <div className="space-y-2">
                            <h1 className="type-headline-s text-on-surface">{t("leave.title")}</h1>
                            <p className="type-body-m text-on-surface-variant">
                                {validatedUrl ? t("leave.description") : t("leave.invalidUrl")}
                            </p>
                        </div>

                        {validatedUrl && (
                            <div className="break-all rounded-md3-md bg-surface-container-high p-3.5 font-mono text-xs text-on-surface">
                                {validatedUrl}
                            </div>
                        )}

                        <div className="flex flex-wrap justify-end gap-2.5 pt-2">
                            <Button
                                variant="outlined"
                                icon={mdArrowBack}
                                onClick={() => window.history.back()}
                            >
                                {t("leave.goBack")}
                            </Button>
                            {validatedUrl && (
                                <a
                                    href={validatedUrl}
                                    rel="noopener noreferrer"
                                    className="inline-flex"
                                >
                                    <Button variant="filled" trailingIcon={mdOpenInNew}>
                                        {t("leave.continue")}
                                    </Button>
                                </a>
                            )}
                        </div>
                    </Card>
                </div>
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
