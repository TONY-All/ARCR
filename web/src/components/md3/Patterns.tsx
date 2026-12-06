"use client";
import React from "react";
import { cn, withOverrides } from "./cn";
import { Icon } from "./Icon";
import { Button } from "./Button";
import { LOADING_DELAY_MS, LoadingIndicator, useDelayedFlag } from "./Progress";
import { mdErrorFill, mdInfo, mdRefresh, mdSearchOff, mdWarningFill } from "./icons";
import { useI18n } from "@/contexts/I18nContext";

/* ==========================================================================
   Page-level MD3 patterns shared by every module page.
   ========================================================================== */

// Han and kana run together without spaces; Hangul and Latin keep word spacing.
// Script_Extensions so the shared prolonged-sound mark counts as kana.
const UNSPACED_SCRIPT = /[\p{scx=Han}\p{scx=Hiragana}\p{scx=Katakana}]/u;

/** Two Han halves join with no space; Latin + Latin or mixed words keep one. */
function titleGap(title: React.ReactNode, highlight: React.ReactNode): string {
    if (typeof title !== "string" || typeof highlight !== "string") return " ";
    return UNSPACED_SCRIPT.test(title.slice(-1)) && UNSPACED_SCRIPT.test(highlight.charAt(0)) ? "" : " ";
}

/**
 * Staggered entrance (design system README 11.1 / 11.2 rule 4, DESIGN.md 7.2):
 * class and style for the `ar-enter` utility at step `index` (50ms apart,
 * capped at step 5 by the utility). Screen changes are instant; the motion
 * comes from the target screen's first blocks rising in. Static under reduced
 * motion. Use it on the header and first-screen blocks only, never below the
 * fold (a restored scroll position would show blocks still fading in).
 */
export function arEnter(index: number): { className: string; style: React.CSSProperties } {
    return { className: "ar-enter", style: { "--i": index } as React.CSSProperties };
}

/**
 * Page header (DESIGN.md 8.12): amber eyebrow, H2 title, subtle description
 * and trailing actions over a faint 1px rule. List and data pages keep the
 * default start alignment so the content stays above the fold;
 * `align="center"` is only for pages whose body is itself a centered, narrower
 * column (auth cards, hubs, forms), so the header shares the body's axis.
 * The header enters staggered (eyebrow step 0, title 1, description 2,
 * actions 3); first-screen blocks below it continue from step 4.
 * `enter={false}` keeps it static.
 */
export function PageHeader({
    eyebrow,
    title,
    highlight,
    description,
    actions,
    align = "start",
    enter = true,
    className,
}: {
    eyebrow?: React.ReactNode;
    title: React.ReactNode;
    /** Second part of the title, marked with a highlighter stroke in the character's own color. */
    highlight?: React.ReactNode;
    description?: React.ReactNode;
    actions?: React.ReactNode;
    align?: "start" | "center";
    /** Staggered entrance on mount (default true). */
    enter?: boolean;
    className?: string;
}) {
    const centered = align === "center";
    const step = (index: number) => (enter ? arEnter(index) : { className: undefined, style: undefined });
    const eyebrowEnter = step(0);
    const titleEnter = step(1);
    const descriptionEnter = step(2);
    const actionsEnter = step(3);
    return (
        <header className={withOverrides("mb-6 border-b border-ar-line-faint pb-4 sm:mb-8 sm:pb-5", centered && "text-center", className)}>
            <div className={cn("flex flex-wrap items-end gap-x-4 gap-y-3", centered ? "justify-center" : "justify-between")}>
                <div className={cn("min-w-0", centered && "mx-auto")}>
                    {eyebrow && (
                        <div className={cn("mb-1.5 type-ar-h6 text-ar-accent-text", eyebrowEnter.className)} style={eyebrowEnter.style}>
                            {eyebrow}
                        </div>
                    )}
                    <h1 className={cn("type-ar-h3 text-ar-fg sm:type-ar-h2", titleEnter.className)} style={titleEnter.style}>
                        {title}
                        {highlight && (
                            <>
                                {titleGap(title, highlight)}
                                <span className="brand-mark">{highlight}</span>
                            </>
                        )}
                    </h1>
                    {description && (
                        <p
                            className={cn("mt-2 max-w-3xl type-ar-body text-ar-fg-subtle", centered && "mx-auto", descriptionEnter.className)}
                            style={descriptionEnter.style}
                        >
                            {description}
                        </p>
                    )}
                </div>
                {actions && (
                    <div
                        className={cn("flex min-w-0 max-w-full shrink-0 flex-wrap items-center gap-2", actionsEnter.className)}
                        style={actionsEnter.style}
                    >
                        {actions}
                    </div>
                )}
            </div>
        </header>
    );
}

/**
 * Titled content block (DESIGN.md 8.12): a dark panel on the layer ladder with
 * an H3 header row and trailing actions. Not clipped, so a glow host inside
 * (buttons, clickable cards) keeps its ring.
 */
export function SectionCard({
    title,
    subtitle,
    icon,
    actions,
    children,
    className,
    bodyClassName,
    tone = "low",
}: {
    title?: React.ReactNode;
    /** One-line description shown under the title. */
    subtitle?: React.ReactNode;
    icon?: string;
    actions?: React.ReactNode;
    children: React.ReactNode;
    className?: string;
    bodyClassName?: string;
    tone?: "low" | "default" | "high" | "lowest";
}) {
    // "low" (the default) is the filled panel, layer 1; "lowest" sits on the page
    // color and is edged by a faint line instead.
    const toneCls =
        tone === "lowest"
            ? "bg-ar-bg border border-ar-line-faint"
            : tone === "default"
              ? "bg-ar-layer-2"
              : tone === "high"
                ? "bg-ar-layer-3"
                : "bg-ar-layer-1";
    return (
        <section className={withOverrides("relative rounded-ar-lg text-ar-fg", toneCls, className)}>
            {(title || actions) && (
                <div className="flex min-h-14 items-center gap-3 px-4 pt-4 sm:px-5 sm:pt-5">
                    {icon && <Icon path={icon} size={24} className="shrink-0 text-ar-fg-muted" />}
                    <div className="min-w-0 flex-1">
                        {title && <h2 className="break-words type-ar-h3">{title}</h2>}
                        {subtitle && <p className="mt-1 type-ar-details text-ar-fg-muted">{subtitle}</p>}
                    </div>
                    {actions && <div className="flex shrink-0 items-center gap-1">{actions}</div>}
                </div>
            )}
            <div className={withOverrides("p-4 sm:p-5", title ? "pt-3 sm:pt-4" : undefined, bodyClassName)}>{children}</div>
        </section>
    );
}

/** Banner tones: the leading bar, the icon and its default glyph. */
const BANNER_TONE = {
    error: { bar: "shadow-[inset_4px_0_0_0_var(--ar-negative)]", icon: "text-ar-negative-text", glyph: mdErrorFill },
    warning: { bar: "shadow-[inset_4px_0_0_0_var(--ar-highlight)]", icon: "text-ar-highlight-text", glyph: mdWarningFill },
    info: { bar: "shadow-[inset_4px_0_0_0_var(--ar-c-fg)]", icon: "text-ar-fg", glyph: mdInfo },
} as const;

/**
 * Inline status banner (DESIGN.md 8.12): a dark panel with a 4px bar in the
 * tone's color on its leading edge and a 24 icon; the text stays fg so long
 * messages read like body copy.
 * A banner that is part of the page is static: it is read in document order,
 * not announced on load. Pass `live` only when the banner is inserted in
 * response to something the user did (an error after an action): errors are
 * then announced assertively (role=alert), other tones politely (role=status).
 */
export function Banner({
    tone = "info",
    icon: iconOverride,
    title,
    children,
    action,
    live = false,
    className,
}: {
    tone?: "error" | "warning" | "info";
    /** Explicit icon path; defaults to the tone's own glyph. */
    icon?: string;
    title?: React.ReactNode;
    children?: React.ReactNode;
    action?: React.ReactNode;
    /** Announce the banner when it appears (dynamically inserted messages only). */
    live?: boolean;
    className?: string;
}) {
    const toneDef = BANNER_TONE[tone];
    const twoPart = !!title && !!children;
    return (
        <div
            role={live ? (tone === "error" ? "alert" : "status") : undefined}
            className={withOverrides(
                "flex gap-3 rounded-ar-md bg-ar-layer-1 py-3 pl-5 pr-4 text-ar-fg",
                twoPart ? "items-start" : "items-center",
                toneDef.bar,
                className,
            )}
        >
            <Icon path={iconOverride ?? toneDef.glyph} size={24} className={cn("shrink-0", toneDef.icon)} />
            <div className="min-w-0 flex-1 self-center">
                {title && <div className="type-ar-h6">{title}</div>}
                {children && <div className={cn("type-ar-details", title ? "mt-1 text-ar-fg-subtle" : undefined)}>{children}</div>}
            </div>
            {/* Negative margins keep a button from making the banner taller than its text. */}
            {action && <div className="-my-1.5 shrink-0 self-center">{action}</div>}
        </div>
    );
}

/** The 48 round icon well of the empty and error states. */
function StateIcon({ path, className }: { path: string; className?: string }) {
    return (
        <span className={cn("flex size-12 items-center justify-center rounded-full bg-ar-control", className)}>
            <Icon path={path} size={24} />
        </span>
    );
}

/**
 * Centered error block with a retry button: there is always a way forward
 * (README 15.4). The label defaults to "Retry" and the action to reloading
 * the page.
 */
export function ErrorState({
    title,
    message,
    retryLabel,
    onRetry,
    className,
}: {
    title: React.ReactNode;
    message?: React.ReactNode;
    retryLabel?: string;
    onRetry?: () => void;
    className?: string;
}) {
    const { t } = useI18n();
    return (
        <div role="alert" className={withOverrides("flex flex-col items-center justify-center gap-3 px-6 py-12 text-center", className)}>
            <StateIcon path={mdErrorFill} className="text-ar-negative-text" />
            <div className="type-ar-h4 text-ar-fg">{title}</div>
            {message && <div className="max-w-md type-ar-body text-ar-fg-muted">{message}</div>}
            <Button variant="tonal" size="s" icon={mdRefresh} onClick={onRetry ?? (() => window.location.reload())} className="mt-1">
                {retryLabel ?? t("common.action.retry")}
            </Button>
        </div>
    );
}

/** Empty / no-result placeholder. */
export function EmptyState({
    icon = mdSearchOff,
    title,
    description,
    action,
    className,
}: {
    icon?: string;
    title: React.ReactNode;
    description?: React.ReactNode;
    action?: React.ReactNode;
    className?: string;
}) {
    return (
        <div className={withOverrides("flex flex-col items-center justify-center gap-3 px-6 py-16 text-center", className)}>
            <StateIcon path={icon} className="text-ar-control-fg" />
            <div className="type-ar-h4 text-ar-fg">{title}</div>
            {description && <div className="max-w-md type-ar-body text-ar-fg-muted">{description}</div>}
            {action && <div className="mt-1">{action}</div>}
        </div>
    );
}

/**
 * Centered loading block: the LoadingIndicator with an optional caption.
 * Both appear only after `delayMs` (300 by default), so a quick load shows
 * nothing at all; until then the block keeps its space and is aria-busy.
 */
export function LoadingState({
    label,
    delayMs = LOADING_DELAY_MS,
    className,
}: {
    label?: React.ReactNode;
    /** ms before the indicator and caption show; 0 shows them at once. */
    delayMs?: number;
    className?: string;
}) {
    const visible = useDelayedFlag(true, delayMs);
    return (
        <div
            aria-busy="true"
            className={withOverrides("flex min-h-[40vh] w-full flex-col items-center justify-center gap-4 text-ar-fg-muted", className)}
        >
            <LoadingIndicator size={48} delayMs={delayMs} />
            {label && visible && <span className="type-ar-caption">{label}</span>}
        </div>
    );
}

/**
 * "Load more" footer used by paginated list pages (keeps the keyboard shortcut
 * hook, data-shortcut-load-more; its "M" keycap is drawn in CSS for keyboard
 * input only). The count is not a live region: the page announces what was
 * loaded (lib/announce) and moves keyboard focus to the new content.
 */
export function LoadMore({
    label,
    shown,
    total,
    onLoadMore,
    allLoadedLabel,
    className,
}: {
    label: React.ReactNode;
    shown: number;
    total: number;
    /** Receives the click: `event.detail === 0` means keyboard (or shortcut) activation, so the page can move focus to the new items. */
    onLoadMore: (event: React.MouseEvent<HTMLButtonElement>) => void;
    allLoadedLabel?: React.ReactNode;
    className?: string;
}) {
    if (shown >= total) {
        return allLoadedLabel && shown > 0 ? (
            <div className={withOverrides("mt-8 text-center type-ar-caption text-ar-fg-muted", className)}>{allLoadedLabel}</div>
        ) : null;
    }
    // A full-width tonal button with the loaded count in Mono.
    return (
        <div className={withOverrides("mt-8 flex justify-center", className)}>
            <Button variant="tonal" color="secondary" size="m" onClick={onLoadMore} data-shortcut-load-more="true" className="w-full">
                {label}
                <span className="type-ar-mono opacity-80">
                    {shown} / {total}
                </span>
            </Button>
        </div>
    );
}

/** Standard page container width + gutters: 1280 / 1440 wide (DESIGN.md 5.2). */
export function PageContainer({ className, children, wide }: { className?: string; children: React.ReactNode; wide?: boolean }) {
    return <div className={withOverrides("mx-auto w-full px-4 py-6 sm:px-6 sm:py-8", wide ? "max-w-[1440px]" : "max-w-7xl", className)}>{children}</div>;
}
