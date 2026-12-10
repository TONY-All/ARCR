"use client";

import React from "react";
import { useRouter } from "next/navigation";
import MainLayout from "@/components/MainLayout";
import { Button, KeyHint, PageContainer, cn } from "@/components/md3";
import { arEnter } from "@/components/md3/Patterns";
import { mdHome, mdSearch } from "@/components/md3/icons";
import { useI18n } from "@/contexts/I18nContext";
import { localizePath } from "@/lib/localized-path";
import { OPEN_SEARCH_EVENT } from "@/lib/uiEvents";

/* 404 (DESIGN.md 9.2; design system README 15.4): centered large mono status
   code, display title, the fact plus the next step, and two ways forward:
   home, or the global search (⌘K). Enters staggered (README 11.2 rule 4). */
export default function NotFound() {
    const { t, routeLocale } = useI18n();
    const router = useRouter();

    const openSearch = () => {
        const event = new CustomEvent(OPEN_SEARCH_EVENT, { cancelable: true });
        // Not handled (no palette mounted): the item catalog is the next best place to search.
        if (window.dispatchEvent(event)) router.push(localizePath("/items/", routeLocale));
    };

    const code = arEnter(0);
    const title = arEnter(1);
    const description = arEnter(2);
    const actions = arEnter(3);

    return (
        <MainLayout>
            <PageContainer>
                <section
                    aria-labelledby="not-found-title"
                    className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center gap-4 py-16 text-center"
                >
                    <p
                        className={cn("font-mono text-[calc(160px*var(--ar-scale))] font-bold leading-none text-ar-fg-muted tabular-nums", code.className)}
                        style={code.style}
                    >
                        404
                    </p>
                    <h1 id="not-found-title" className={cn("type-ar-h2 text-ar-fg", title.className)} style={title.style}>
                        {t("common.notFound.title")}
                    </h1>
                    <p className={cn("max-w-md type-ar-body text-ar-fg-subtle", description.className)} style={description.style}>
                        {t("common.notFound.description")}
                    </p>
                    <div className={cn("flex flex-wrap justify-center gap-4 pt-4", actions.className)} style={actions.style}>
                        <Button href="/" variant="filled" size="m" icon={mdHome}>
                            {t("common.action.backHome")}
                        </Button>
                        <Button variant="elevated" size="m" icon={mdSearch} onClick={openSearch}>
                            {t("common.notFound.search")}
                            <KeyHint combo="Mod+K" when="no-touch" />
                        </Button>
                    </div>
                </section>
            </PageContainer>
        </MainLayout>
    );
}
