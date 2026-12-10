"use client";

import React, { Suspense, useCallback, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import BrandLogo from "@/components/common/BrandLogo";
import MainLayout from "@/components/MainLayout";
import { Button, Card, Icon, LoadingState, PageContainer, buttonClassName, cn } from "@/components/md3";
import { arEnter } from "@/components/md3/Patterns";
import { mdArrowBack, mdOpenInNew, mdWarning } from "@/components/md3/icons";
import { useI18n } from "@/contexts/I18nContext";
import { localizePath } from "@/lib/localized-path";

/* ==========================================================================
   Leave (DESIGN.md 9.2; design system README 10.7, 15.3–15.5): a centered
   two-part card. The cream top segment asks the question and names the
   destination in mono; the dark bar below holds two equal-width buttons 24
   apart that state their consequence: "Stay on ARCR.cc" and "Go to External
   Site" (the contrast button: an external link is not a progression step, so
   no amber). Following the link is a plain read-only jump, so it is a single
   click, not a hold.
   ========================================================================== */

/** How long to wait for window.close() before falling back to the home page. */
const CLOSE_FALLBACK_MS = 100;

function LeaveContent() {
    const { t, routeLocale } = useI18n();
    const router = useRouter();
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

    // External links open this page in a new tab (ExternalLink, target=_blank), whose
    // history holds only this entry, so "back" alone would do nothing. Go back when
    // there is somewhere to go; otherwise close the tab (scripts may close a
    // top-level tab with a single history entry); if the browser keeps it open,
    // go to the home page instead. The button is never dead.
    const stay = useCallback(() => {
        if (window.history.length > 1) {
            window.history.back();
            return;
        }
        window.close();
        window.setTimeout(() => {
            if (!window.closed) router.replace(localizePath("/", routeLocale));
        }, CLOSE_FALLBACK_MS);
    }, [routeLocale, router]);

    const enter = arEnter(0);

    return (
        <section
            aria-labelledby="leave-title"
            className={cn("mx-auto max-w-[624px] py-12", enter.className)}
            style={enter.style}
        >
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

            {/* Button bar: stays dark in both themes. Equal-width buttons 24 apart
                (README 10.7); stacked on narrow phones. No clipping: the buttons glow. */}
            <div
                data-surface="inverse"
                className="grid grid-cols-1 gap-3 rounded-b-ar-lg border border-t-0 border-ar-line-faint bg-ar-layer-1 px-6 py-5 sm:grid-cols-2 sm:gap-6 sm:py-6"
            >
                <Button
                    variant="elevated"
                    size="m"
                    icon={mdArrowBack}
                    fullWidth
                    onClick={stay}
                    className={validatedUrl ? undefined : "sm:col-span-2"}
                >
                    {t("leave.stay")}
                </Button>
                {validatedUrl && (
                    <a
                        href={validatedUrl}
                        rel="noopener noreferrer"
                        data-ar-sound="UI.Sound.Button.Small"
                        data-ar-hover-sound="UI.Sound.Button.Highlight"
                        className={cn(
                            buttonClassName({ variant: "filled", color: "secondary", size: "m", fullWidth: true }),
                            "ar-glow ar-glow-pill",
                        )}
                    >
                        {t("leave.proceed")}
                        <Icon path={mdOpenInNew} size={20} />
                        <span className="ar-glow-fx" aria-hidden="true" />
                    </a>
                )}
            </div>
        </section>
    );
}

export default function LeaveClient() {
    // The shell sits outside the Suspense boundary, so it renders (and stays
    // mounted) while the query string is read: the wait is a delayed spinner in
    // the content area, not a full-screen takeover (README 13).
    return (
        <MainLayout>
            <PageContainer>
                <Suspense fallback={<LoadingState />}>
                    <LeaveContent />
                </Suspense>
            </PageContainer>
        </MainLayout>
    );
}
