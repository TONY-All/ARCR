"use client";
import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import LocalizedLink from "@/components/LocalizedLink";
import { arEaseStandard } from "@/lib/motion";
import { Button } from "./Button";
import { cn, withOverrides } from "./cn";
import { Icon } from "./Icon";

/* ==========================================================================
   Misc ARC primitives: List / ListItem, Divider, Badge, Tooltip, Snackbar
   (DESIGN.md 8.3, 8.8, 8.10).
   ========================================================================== */

/* ── List ─────────────────────────────────────────────────────────────── */

/** Rows 1px apart on a faint line (DESIGN.md 8.10). */
export function List({ className, ...rest }: React.HTMLAttributes<HTMLUListElement>) {
    return <ul role="list" className={withOverrides("divide-y divide-ar-line-faint py-2", className)} {...rest} />;
}

export interface ListItemProps {
    headline: React.ReactNode;
    supportingText?: React.ReactNode;
    overline?: React.ReactNode;
    /** Leading icon path. */
    icon?: string;
    /** Leading custom node (avatar, image, checkbox). */
    leading?: React.ReactNode;
    trailing?: React.ReactNode;
    trailingText?: React.ReactNode;
    href?: string;
    onClick?: () => void;
    selected?: boolean;
    disabled?: boolean;
    className?: string;
}

/**
 * A list row: 44 tall (56 with a second line). Hover lifts the fill to
 * layer-2; selected is layer-3 with a 2px amber bar on the leading edge. No
 * glow: rows sit flush, the ring would cover their neighbours.
 */
export function ListItem({
    headline,
    supportingText,
    overline,
    icon,
    leading,
    trailing,
    trailingText,
    href,
    onClick,
    selected,
    disabled,
    className,
}: ListItemProps) {
    const interactive = Boolean(href || onClick);
    const lines = (overline ? 1 : 0) + (supportingText ? 1 : 0);
    const cls = withOverrides(
        "flex w-full items-center gap-3 px-4 text-left",
        lines === 0 ? "min-h-[var(--ar-h-button)] py-1.5" : lines === 1 ? "min-h-[calc(70px*var(--ar-scale))] py-2" : "min-h-[calc(90px*var(--ar-scale))] py-2.5",
        "transition-colors duration-ar-micro ease-ar-standard",
        disabled ? "pointer-events-none text-ar-fg/40" : "text-ar-fg",
        interactive && "cursor-pointer select-none [-webkit-tap-highlight-color:transparent]",
        // focus ring inside the row: the rows above and below sit flush against it
        interactive && "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ar-fg",
        selected
            ? "bg-ar-layer-3 shadow-[inset_2px_0_0_0_var(--ar-complementary)]"
            : interactive && "hover:bg-ar-layer-2",
        className,
    );
    const content = (
        <>
            {icon && <Icon path={icon} size={20} className={selected ? "" : "text-ar-fg-muted"} />}
            {leading}
            <span className="min-w-0 flex-1">
                {overline && <span className="block type-ar-caption uppercase text-ar-fg-muted">{overline}</span>}
                <span className="block truncate type-ar-body">{headline}</span>
                {supportingText && <span className="block type-ar-details text-ar-fg-muted">{supportingText}</span>}
            </span>
            {trailingText && <span className="shrink-0 type-ar-caption text-ar-fg-muted">{trailingText}</span>}
            {trailing}
        </>
    );
    return (
        <li>
            {href ? (
                <LocalizedLink
                    href={href}
                    className={cls}
                    aria-current={selected ? "page" : undefined}
                    aria-disabled={disabled || undefined}
                    tabIndex={disabled ? -1 : undefined}
                    onClick={(e) => {
                        if (disabled) e.preventDefault();
                        else onClick?.();
                    }}
                >
                    {content}
                </LocalizedLink>
            ) : onClick ? (
                <button type="button" onClick={onClick} disabled={disabled} className={cls} aria-pressed={selected}>
                    {content}
                </button>
            ) : (
                <div className={cls}>{content}</div>
            )}
        </li>
    );
}

/* ── Divider ──────────────────────────────────────────────────────────── */

/** 1px c-line; inside a cream card the role resolves to SecondaryLight. */
export function Divider({ inset, vertical, className }: { inset?: boolean; vertical?: boolean; className?: string }) {
    return (
        <div
            role="separator"
            aria-orientation={vertical ? "vertical" : "horizontal"}
            className={withOverrides(vertical ? "w-px self-stretch bg-ar-line" : "h-px w-full bg-ar-line", inset && !vertical && "ml-4", className)}
        />
    );
}

/* ── Badge ────────────────────────────────────────────────────────────── */

/**
 * New content / count marker: an amber pill with blue-black mono digits, 16
 * tall. Without a value it is a small amber dot (the static new marker).
 */
export function Badge({ value, max = 999, className }: { value?: number | string; max?: number; className?: string }) {
    if (value === undefined || value === "") {
        return <span aria-hidden className={withOverrides("inline-block h-2 w-2 rounded-ar-pill bg-ar-complementary", className)} />;
    }
    const text = typeof value === "number" && value > max ? `${max}+` : String(value);
    return (
        <span
            className={withOverrides(
                "inline-flex h-4 min-w-4 items-center justify-center rounded-ar-pill bg-ar-complementary px-1 text-ar-secondary",
                "font-mono text-[11px] font-bold leading-none tabular-nums",
                className,
            )}
        >
            {text}
        </span>
    );
}

/* ── Tooltip (plain) ──────────────────────────────────────────────────── */

/** A small cream card: 4px corners, ar-caption, the overlay halo; 150ms fade. */
export function Tooltip({
    label,
    children,
    side = "top",
    className,
}: {
    label: React.ReactNode;
    children: React.ReactElement;
    side?: "top" | "bottom";
    className?: string;
}) {
    return (
        <span className={withOverrides("group/tt relative inline-flex", className)}>
            {children}
            <span
                role="tooltip"
                data-surface="card"
                className={cn(
                    "pointer-events-none absolute left-1/2 z-[250] -translate-x-1/2 whitespace-nowrap rounded-ar-sm bg-ar-bg px-3 py-1.5 type-ar-caption text-ar-fg shadow-ar-overlay",
                    "opacity-0 transition-opacity delay-300 duration-ar-micro ease-ar-standard group-focus-within/tt:opacity-100 group-hover/tt:opacity-100",
                    side === "top" ? "bottom-full mb-1" : "top-full mt-1",
                )}
            >
                {label}
            </span>
        </span>
    );
}

/* ── Snackbar ─────────────────────────────────────────────────────────── */

export interface SnackbarProps {
    open: boolean;
    message: React.ReactNode;
    onClose: () => void;
    actionLabel?: string;
    onAction?: () => void;
    /** ms; 0 = persistent. Default 4000. */
    duration?: number;
    className?: string;
}

// A plain 250ms fade in; out at 2/3 of that (DESIGN.md 7.2).
const SNACKBAR_IN = { type: "tween", duration: 0.25, ease: arEaseStandard } as const;
const SNACKBAR_OUT = { type: "tween", duration: 0.167, ease: arEaseStandard } as const;

/**
 * A dark bar in both themes (data-surface="inverse"): 8px corners, 1px
 * SecondaryDark edge, centered 10% from the top of the screen. The message
 * reads as an H4 in cream.
 */
export function Snackbar({ open, message, onClose, actionLabel, onAction, duration = 4000, className }: SnackbarProps) {
    const [mounted, setMounted] = useState(false);
    useEffect(() => {
        const raf = requestAnimationFrame(() => setMounted(true));
        return () => cancelAnimationFrame(raf);
    }, []);
    useEffect(() => {
        if (!open || duration <= 0) return;
        const timer = window.setTimeout(onClose, duration);
        return () => window.clearTimeout(timer);
    }, [open, duration, onClose]);
    if (!mounted) return null;
    return (
        <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-[10vh] z-[260] flex justify-center px-4">
            <AnimatePresence>
                {open && (
                    <motion.div
                        role="status"
                        data-surface="inverse"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1, transition: SNACKBAR_IN }}
                        exit={{ opacity: 0, transition: SNACKBAR_OUT }}
                        className={withOverrides(
                            "pointer-events-auto flex min-h-14 w-full max-w-[calc(720px*var(--ar-scale))] items-center gap-4 rounded-ar-md bg-ar-bg py-3 pl-6 pr-4 text-ar-fg",
                            "shadow-[inset_0_0_0_1px_var(--ar-secondary-dark),var(--ar-shadow-overlay)]",
                            className,
                        )}
                    >
                        <span className="flex-1 py-1 type-ar-h4">{message}</span>
                        {actionLabel && onAction && (
                            <Button
                                variant="elevated"
                                size="s"
                                className="shrink-0"
                                onClick={() => {
                                    onAction();
                                    onClose();
                                }}
                            >
                                {actionLabel}
                            </Button>
                        )}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
