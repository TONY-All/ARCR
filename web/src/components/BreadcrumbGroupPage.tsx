"use client";
import React from "react";
import MainLayout from "@/components/MainLayout";
import { useBreadcrumb } from "@/contexts/BreadcrumbContext";
import { useI18n } from "@/contexts/I18nContext";
import { useEffect } from "react";
import { Card, Icon, PageContainer, PageHeader, cn } from "@/components/md3";
import { arEnter } from "@/components/md3/Patterns";
import type { NavGroupData } from "@/lib/navigation";
import { NAV_GROUP_LABEL_KEYS, NAV_ITEM_DESCRIPTION_KEYS, NAV_ITEM_LABEL_KEYS } from "@/lib/navigation";

interface BreadcrumbGroupPageProps {
    group: NavGroupData;
}

/** First step of the cards' entrance: right after the header's title (step 1). */
const CARD_ENTER_START = 2;
/** Cards past this many (beyond the first screen on phones) appear without an entrance. */
const CARD_ENTER_COUNT = 4;

/**
 * Group hub: the group title and one card per page in it. The header enters
 * staggered, then the first cards continue the sequence (README 11.2 rule 4).
 */
export default function BreadcrumbGroupPage({ group }: BreadcrumbGroupPageProps) {
    const { setDetailName } = useBreadcrumb();
    const { t } = useI18n();

    const groupLabel = t(NAV_GROUP_LABEL_KEYS[group.href] ?? group.href);
    const getItemLabel = (href: string) => t(NAV_ITEM_LABEL_KEYS[href] ?? href);
    const getItemDescription = (href: string) => t(NAV_ITEM_DESCRIPTION_KEYS[href] ?? "");

    useEffect(() => {
        setDetailName(null);
    }, [setDetailName]);

    return (
        <MainLayout>
            <PageContainer>
                <div className="mx-auto max-w-5xl">
                <PageHeader title={groupLabel} />

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {group.items.map((item, index) => {
                        const enter = index < CARD_ENTER_COUNT ? arEnter(CARD_ENTER_START + index) : null;
                        return (
                            <Card
                                key={item.href}
                                href={item.href}
                                variant="filled"
                                interactive
                                className={cn("p-5", enter?.className)}
                                style={enter?.style}
                            >
                                {/* Clickable dark panel: the card's glow is the hover cue, text keeps its color. */}
                                <div className="flex items-center gap-3">
                                    {item.iconPath && (
                                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ar-control text-ar-control-fg">
                                            <Icon path={item.iconPath} size={20} />
                                        </span>
                                    )}
                                    <h3 className="min-w-0 flex-1 truncate type-ar-h4 text-ar-fg">
                                        {getItemLabel(item.href)}
                                    </h3>
                                    {item.reserved && (
                                        <span className="flex h-5 shrink-0 items-center rounded-ar-xs px-1.5 type-ar-caption uppercase text-ar-fg-muted ring-1 ring-inset ring-ar-line">
                                            {t("common.placeholder.badge")}
                                        </span>
                                    )}
                                </div>
                                <p className="mt-3 type-ar-details text-ar-fg-subtle">
                                    {getItemDescription(item.href)}
                                </p>
                            </Card>
                        );
                    })}
                </div>
                </div>
            </PageContainer>
        </MainLayout>
    );
}
