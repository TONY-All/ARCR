"use client";
import React from "react";
import LocalizedLink from "@/components/LocalizedLink";
import { cn, withOverrides } from "./cn";
import { Icon } from "./Icon";
import { composeTooltipHandlers, useTooltip } from "./Misc";

/* ==========================================================================
   Navigation primitives (DESIGN.md 9.1, README 10.4: navigation and tabs are
   one control)
   - NavigationDrawerItem: 40 high pill, Urbanist 700 uppercase; muted, fg on
                           hover; the current page is fg text in a 2px fg
                           pill frame (the tab language). No glow: too dense.
   - NavigationRailItem:   collapsed rail, a 24 icon only (the label stays for
                           assistive tech and shows as the ARC tooltip); the
                           current page gets a 2px ring
   - NavigationBar(Item):  bottom bar for compact windows
   - TopAppBar:            small / center-aligned / medium / large
   Selection is shown by the frame and the text color, not a filled icon:
   `activeIcon` is kept for compatibility and only used when there is no icon.

   `active` is the real current page (aria-current). `selected` is what the
   item shows, so a container can move the selection the moment an item is
   clicked, before the route has changed (defaults to `active`). With
   `sharedFrame` the item leaves the frame to its container, which slides one
   frame between items; the element the frame should hug is marked
   data-nav-frame="selected".
   ========================================================================== */

/** Pressed sound of navigation items and tabs (README 14). */
const NAV_SOUND = "UI.Sound.Button.Tab";

interface NavItemBaseProps {
    href: string;
    label: React.ReactNode;
    /** Icon path (outlined / inactive). */
    icon?: string;
    /** Icon path when active (filled). */
    activeIcon?: string;
    /** Custom leading node (overrides icon). */
    leading?: React.ReactNode;
    /** The current page: sets aria-current="page". */
    active?: boolean;
    /** Visual selection (defaults to `active`), e.g. optimistic on click. */
    selected?: boolean;
    /** The container draws one shared sliding frame; the item draws none. */
    sharedFrame?: boolean;
    badge?: React.ReactNode;
    onClick?: (event: React.MouseEvent<HTMLElement>) => void;
    prefetch?: boolean;
    className?: string;
    /** Extra data attributes (e.g. keyboard nav index). */
    dataAttrs?: Record<`data-${string}`, string | number | boolean>;
}

/** 2px fg frame drawn inside the item, so selecting never shifts the layout. */
const ACTIVE_FRAME = "shadow-[inset_0_0_0_2px_var(--ar-c-fg)]";
const NAV_COLOR = "transition-colors duration-ar-micro ease-ar-standard";

function navIcon(icon?: string, activeIcon?: string) {
    return icon ?? activeIcon;
}

export function NavigationDrawerItem({
    href,
    label,
    icon,
    activeIcon,
    leading,
    active,
    selected = active,
    sharedFrame,
    badge,
    onClick,
    prefetch = false,
    className,
    dataAttrs,
    density = "standard",
    reserved,
    reservedLabel,
}: NavItemBaseProps & {
    density?: "standard" | "compact";
    /** A placeholder module: a hollow marker after the label. */
    reserved?: boolean;
    /** Read out after the label and shown as the tooltip of a reserved item. */
    reservedLabel?: string;
}) {
    const path = navIcon(icon, activeIcon);
    // The reserved label is already read out (sr-only text): tooltip only, no aria-describedby.
    const tip = useTooltip<HTMLAnchorElement>({ content: reserved ? reservedLabel : undefined, disabled: !reserved });
    const handlers = composeTooltipHandlers<HTMLAnchorElement>(tip.triggerProps, {});
    return (
        <LocalizedLink
            href={href}
            prefetch={prefetch}
            onClick={onClick}
            aria-current={active ? "page" : undefined}
            data-ar-sound={NAV_SOUND}
            data-nav-frame={selected ? "selected" : ""}
            className={withOverrides(
                "focus-ring flex h-10 items-center gap-3 rounded-ar-pill type-ar-subheader",
                NAV_COLOR,
                density === "compact" ? "px-3 [@media(any-pointer:coarse)]:min-h-11" : "pl-4 pr-5",
                selected ? cn("text-ar-fg", !sharedFrame && ACTIVE_FRAME) : "text-ar-fg-muted hover:text-ar-fg",
                className,
            )}
            {...dataAttrs}
            {...handlers}
        >
            {leading ?? (path && <Icon path={path} size={20} />)}
            <span className="min-w-0 flex-1 truncate">{label}</span>
            {badge && <span className="shrink-0 type-ar-caption text-ar-fg-muted">{badge}</span>}
            {reserved && (
                // A hollow marker instead of a text tag: uppercase UI type leaves no
                // room for both in a 276px rail (EN/JA labels were truncated).
                <span className="flex shrink-0 items-center">
                    <span aria-hidden className="size-2 rounded-full ring-[1.5px] ring-inset ring-ar-fg-muted" />
                    {reservedLabel && <span className="sr-only">{reservedLabel}</span>}
                </span>
            )}
            {tip.bubble}
        </LocalizedLink>
    );
}

export function NavigationRailItem({
    href,
    label,
    icon,
    activeIcon,
    leading,
    active,
    selected = active,
    sharedFrame,
    badge,
    onClick,
    prefetch = false,
    className,
    dataAttrs,
}: NavItemBaseProps) {
    const path = navIcon(icon, activeIcon);
    // The label is the accessible name already (sr-only): tooltip only. It opens
    // to the right of the collapsed rail so it never covers the neighbouring icon.
    const tip = useTooltip<HTMLAnchorElement>({ content: label, side: "right" });
    const handlers = composeTooltipHandlers<HTMLAnchorElement>(tip.triggerProps, {});
    return (
        <LocalizedLink
            href={href}
            prefetch={prefetch}
            onClick={onClick}
            aria-current={active ? "page" : undefined}
            data-ar-sound={NAV_SOUND}
            className={withOverrides("group/rail flex w-full justify-center rounded-ar-pill outline-none", className)}
            {...dataAttrs}
            {...handlers}
        >
            <span
                data-nav-frame={selected ? "selected" : ""}
                className={cn(
                    "relative flex size-10 items-center justify-center rounded-full",
                    NAV_COLOR,
                    "group-focus-visible/rail:outline-2 group-focus-visible/rail:outline-offset-2 group-focus-visible/rail:outline-ar-fg",
                    selected ? cn("text-ar-fg", !sharedFrame && ACTIVE_FRAME) : "text-ar-fg-muted group-hover/rail:text-ar-fg",
                )}
            >
                {leading ?? (path && <Icon path={path} size={24} />)}
                {badge && <span className="absolute -right-0.5 -top-0.5">{badge}</span>}
            </span>
            <span className="sr-only">{label}</span>
            {tip.bubble}
        </LocalizedLink>
    );
}

export function NavigationBar({ className, children, ...rest }: React.HTMLAttributes<HTMLElement>) {
    return (
        <nav
            className={withOverrides(
                "box-content flex h-16 items-stretch justify-around border-t border-ar-line-faint bg-ar-layer-1 pb-[env(safe-area-inset-bottom)] text-ar-fg",
                className,
            )}
            {...rest}
        >
            {children}
        </nav>
    );
}

export function NavigationBarItem({
    href,
    label,
    icon,
    activeIcon,
    leading,
    active,
    badge,
    onClick,
    prefetch = false,
    className,
    asButton,
}: NavItemBaseProps & { asButton?: boolean }) {
    const path = navIcon(icon, activeIcon);
    const inner = (
        <>
            <span
                className={cn(
                    "relative flex h-8 w-14 items-center justify-center rounded-ar-pill",
                    NAV_COLOR,
                    active ? cn("text-ar-fg", ACTIVE_FRAME) : "text-ar-fg-muted group-hover/bar:text-ar-fg",
                )}
            >
                {leading ?? (path && <Icon path={path} size={24} />)}
                {badge && <span className="absolute -right-0.5 -top-0.5">{badge}</span>}
            </span>
            <span className={cn("max-w-full truncate type-ar-caption", active ? "text-ar-fg" : "text-ar-fg-muted")}>{label}</span>
        </>
    );
    const cls = withOverrides("group/bar focus-ring flex min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-1 pb-2 pt-1.5", className);
    if (asButton) {
        return (
            <button type="button" onClick={onClick} className={cls} aria-pressed={active} data-ar-sound={NAV_SOUND}>
                {inner}
            </button>
        );
    }
    return (
        <LocalizedLink href={href} prefetch={prefetch} onClick={onClick} aria-current={active ? "page" : undefined} className={cls} data-ar-sound={NAV_SOUND}>
            {inner}
        </LocalizedLink>
    );
}

/* ── Top app bar ──────────────────────────────────────────────────────── */

export type TopAppBarVariant = "small" | "center" | "medium" | "large";

export interface TopAppBarProps {
    variant?: TopAppBarVariant;
    title?: React.ReactNode;
    subtitle?: React.ReactNode;
    /** Leading navigation icon button. */
    navigation?: React.ReactNode;
    /** Trailing action icon buttons. */
    actions?: React.ReactNode;
    /** Scrolled state: content runs under the bar, which moves up a layer. */
    scrolled?: boolean;
    className?: string;
    children?: React.ReactNode;
}

export function TopAppBar({ variant = "small", title, subtitle, navigation, actions, scrolled, className, children }: TopAppBarProps) {
    const bg = scrolled ? "bg-ar-layer-1" : "bg-ar-bg";
    const row = (
        <div className="flex h-[var(--ar-h-topbar)] items-center gap-1 px-1">
            {navigation && <div className="flex shrink-0 items-center">{navigation}</div>}
            <div className={cn("min-w-0 flex-1", variant === "center" && "text-center", !navigation && "pl-3")}>
                {(variant === "small" || variant === "center") && title && (
                    <>
                        <div className="truncate type-ar-h5 text-ar-fg">{title}</div>
                        {subtitle && <div className="truncate type-ar-caption text-ar-fg-muted">{subtitle}</div>}
                    </>
                )}
            </div>
            {actions && <div className="flex shrink-0 items-center gap-0.5 pr-1">{actions}</div>}
        </div>
    );
    return (
        <header className={withOverrides("w-full text-ar-fg transition-colors duration-ar-fast ease-ar-standard", bg, className)}>
            {row}
            {(variant === "medium" || variant === "large") && title && (
                <div className={cn("px-4", variant === "medium" ? "pb-6" : "pb-7 pt-10")}>
                    <h1 className={cn("text-ar-fg", variant === "medium" ? "type-ar-h3" : "type-ar-h2")}>{title}</h1>
                    {subtitle && <p className="mt-1 type-ar-body text-ar-fg-subtle">{subtitle}</p>}
                </div>
            )}
            {children}
        </header>
    );
}
