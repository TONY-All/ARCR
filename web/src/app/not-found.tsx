"use client";

import React from "react";
import MainLayout from "@/components/MainLayout";
import { Button, EmptyState, PageContainer } from "@/components/md3";
import { mdExplore, mdHome } from "@/components/md3/icons";
import { useI18n } from "@/contexts/I18nContext";

export default function NotFound() {
    const { t } = useI18n();

    return (
        <MainLayout>
            <PageContainer>
                <div className="py-16">
                    <EmptyState
                        icon={mdExplore}
                        title={t("common.notFound.title")}
                        description={t("common.notFound.description")}
                        action={
                            <Button href="/" variant="filled" icon={mdHome}>
                                {t("common.action.backHome")}
                            </Button>
                        }
                    />
                </div>
            </PageContainer>
        </MainLayout>
    );
}
