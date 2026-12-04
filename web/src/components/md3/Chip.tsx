"use client";
import React from "react";
import { cn, withOverrides } from "./cn";
import { Icon } from "./Icon";
import { mdCheck, mdClose } from "./icons";

/* ==========================================================================
   ARC tags (DESIGN.md 8.3): assist | filter | input | suggestion.
   20px tall (24 × --ar-scale), 2px corners, uppercase ar-caption, 6px sides.
   - assist / suggestion / input: layer-3 fill, fg-subtle text.
   - filter: 1px c-line + muted text; selected = SecondaryLight fill, blue-black
     text and a check (the same as a selected button).
   - rarity: the item rarity tag, up to three segments in the rarity color
     (icon · category · rarity name) 2px apart (DESIGN.md 2.2). The rarity
     name is always shown: rarity is never told by color alone.
   No glow: a tag is too small and too dense for the 4px ring; interactive tags
   brighten their text on hover instead. On touch screens the hit area grows
   to 40px tall without changing what shows (DESIGN.md 5.3).
   ========================================================================== */

export type ChipVariant = "assist" | "filter" | "input" | "suggestion";
/** Rarity tier 1–5 (Common … Legendary); 6 is reserved for Amplified. */
export type ChipRarity = 1 | 2 | 3 | 4 | 5 | 6;

export interface ChipProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "color"> {
    variant?: ChipVariant;
    /** Filter chip state (also used by input/assist/suggestion chips to show selected). */
    selected?: boolean;
    /** Leading icon path. Filter chips show a checkmark when selected instead. On a rarity chip: the category icon segment. */
    icon?: string;
    /** Leading image/avatar (input chips). */
    avatar?: React.ReactNode;
    /** Trailing icon path (e.g. dropdown arrow on filter chips). */
    trailingIcon?: string;
    /** Input chips: remove handler renders a trailing ✕ button. */
    onRemove?: () => void;
    removeLabel?: string;
    elevated?: boolean;
    /** Show the selected checkmark on filter chips (default true). */
    showCheckmark?: boolean;
    /** Force interactive (<button>) or static (<span>) rendering; defaults to Boolean(onClick). */
    interactive?: boolean;
    /**
     * Render the rarity tag in this tier's color: [icon] [children = category]
     * [rarity name]. `variant`, `selected`, `avatar`, `trailingIcon` and
     * `onRemove` do not apply to it.
     */
    rarity?: ChipRarity;
    /** The rarity segment's text, e.g. the localized "T3 Rare". Defaults to "T{tier}". */
    rarityLabel?: React.ReactNode;
}

// Grows the hit area to 40px tall on touch screens (DESIGN.md 5.3).
const TOUCH_TARGET =
    "pointer-coarse:before:absolute pointer-coarse:before:inset-x-0 pointer-coarse:before:top-1/2 " +
    "pointer-coarse:before:h-10 pointer-coarse:before:-translate-y-1/2";

// One tag face: height, corners, caption type in uppercase.
const TAG =
    "inline-flex h-[var(--ar-h-tag)] shrink-0 select-none items-center whitespace-nowrap rounded-ar-xs " +
    "type-ar-caption uppercase leading-none";

export function chipClassName({
    selected,
    elevated,
    disabled,
    interactive = true,
    variant = "filter",
}: {
    selected?: boolean;
    elevated?: boolean;
    disabled?: boolean;
    interactive?: boolean;
    /** Filter chips are outlined while unselected; the others sit on a fill. */
    variant?: ChipVariant;
}) {
    const hover = interactive && "hover:text-ar-fg";
    return cn(
        TAG,
        "relative isolate gap-1 px-1.5 border",
        "transition-[background-color,border-color,color] duration-ar-micro ease-ar-standard",
        interactive && cn("focus-ring cursor-pointer [-webkit-tap-highlight-color:transparent]", TOUCH_TARGET),
        selected
            ? "border-transparent bg-ar-secondary-light text-ar-secondary"
            : elevated
              ? cn("border-transparent bg-ar-control text-ar-fg", hover)
              : variant === "filter"
                ? cn("border-ar-line bg-transparent text-ar-fg-muted", hover)
                : cn("border-transparent bg-ar-layer-3 text-ar-fg-subtle", hover),
        disabled && "md3-disabled",
    );
}

export const Chip = React.forwardRef<HTMLButtonElement, ChipProps>(function Chip(
    {
        variant = "filter",
        selected,
        icon,
        avatar,
        trailingIcon,
        onRemove,
        removeLabel,
        elevated,
        showCheckmark = true,
        interactive,
        rarity,
        rarityLabel,
        className,
        children,
        disabled,
        type = "button",
        onClick,
        ...rest
    },
    ref,
) {
    const isInteractive = interactive ?? Boolean(onClick);

    if (rarity !== undefined) {
        return (
            <RarityTag
                ref={ref}
                rarity={rarity}
                rarityLabel={rarityLabel}
                icon={icon}
                interactive={isInteractive}
                disabled={disabled}
                type={type}
                onClick={onClick}
                className={className}
                rest={rest}
            >
                {children}
            </RarityTag>
        );
    }

    const isFilter = variant === "filter";
    const showCheck = isFilter && selected && showCheckmark;
    const leading = showCheck ? mdCheck : icon;
    const hasLeading = Boolean(leading || avatar);
    const innerClassName = cn(
        chipClassName({ selected, elevated, disabled, interactive: isInteractive, variant }),
        hasLeading && (avatar ? "pl-0.5" : "pl-1"),
        trailingIcon && !onRemove && "pr-1",
        // room for the absolutely placed 16px remove button
        onRemove && "pr-5",
    );
    const innerContent = (
        <>
            {avatar ? (
                <span className="flex h-4 w-4 items-center justify-center overflow-hidden rounded-ar-pill">{avatar}</span>
            ) : leading ? (
                <Icon path={leading} size={16} />
            ) : null}
            <span className="truncate">{children}</span>
            {trailingIcon && !onRemove && <Icon path={trailingIcon} size={16} />}
        </>
    );

    return (
        <span className={withOverrides("relative inline-flex", className)}>
            {isInteractive ? (
                <button
                    ref={ref}
                    type={type}
                    disabled={disabled}
                    onClick={onClick}
                    aria-pressed={isFilter ? Boolean(selected) : undefined}
                    className={innerClassName}
                    {...rest}
                >
                    {innerContent}
                </button>
            ) : (
                <span
                    className={innerClassName}
                    {...(rest as React.HTMLAttributes<HTMLSpanElement>)}
                >
                    {innerContent}
                </span>
            )}
            {onRemove && (
                <button
                    type="button"
                    onClick={onRemove}
                    aria-label={removeLabel}
                    title={removeLabel}
                    disabled={disabled}
                    className={cn(
                        "focus-ring absolute right-0.5 top-1/2 flex h-4 w-4 -translate-y-1/2 cursor-pointer items-center justify-center rounded-ar-xs",
                        "text-ar-fg-muted transition-colors duration-ar-micro ease-ar-standard hover:text-ar-fg disabled:pointer-events-none",
                        // a 40×40 hit area on touch screens
                        "pointer-coarse:before:absolute pointer-coarse:before:left-1/2 pointer-coarse:before:top-1/2 pointer-coarse:before:h-10 pointer-coarse:before:w-10",
                        "pointer-coarse:before:-translate-x-1/2 pointer-coarse:before:-translate-y-1/2",
                    )}
                >
                    <Icon path={mdClose} size={16} />
                </button>
            )}
        </span>
    );
});

/* ── Rarity tag ───────────────────────────────────────────────────────── */

interface RarityTagProps {
    rarity: ChipRarity;
    rarityLabel?: React.ReactNode;
    icon?: string;
    interactive: boolean;
    disabled?: boolean;
    type: "button" | "submit" | "reset";
    onClick?: React.MouseEventHandler<HTMLButtonElement>;
    className?: string;
    children?: React.ReactNode;
    rest: Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "color">;
}

const RarityTag = React.forwardRef<HTMLButtonElement, RarityTagProps>(function RarityTag(
    { rarity, rarityLabel, icon, interactive, disabled, type, onClick, className, children, rest },
    ref,
) {
    // Every segment carries the tier color (.ar-rarity-N sets fill and text).
    const segment = cn(TAG, `ar-rarity-${rarity}`);
    const hasCategory = children !== undefined && children !== null && children !== false && children !== "";
    const segments = (
        <>
            {icon && (
                // the icon segment is square and only rounds its outer corners
                <span className={cn(segment, "w-[var(--ar-h-tag)] justify-center rounded-e-none")}>
                    <Icon path={icon} size={16} />
                </span>
            )}
            {hasCategory && <span className={cn(segment, "px-1.5")}>{children}</span>}
            <span className={cn(segment, "px-1.5")}>{rarityLabel ?? `T${rarity}`}</span>
        </>
    );
    const group = withOverrides(
        "relative inline-flex shrink-0 items-center gap-0.5",
        disabled && "opacity-40",
        className,
    );
    if (interactive) {
        return (
            <button
                ref={ref}
                type={type}
                disabled={disabled}
                onClick={onClick}
                className={cn(group, "focus-ring cursor-pointer rounded-ar-xs [-webkit-tap-highlight-color:transparent]", TOUCH_TARGET)}
                {...rest}
            >
                {segments}
            </button>
        );
    }
    return (
        <span className={group} {...(rest as React.HTMLAttributes<HTMLSpanElement>)}>
            {segments}
        </span>
    );
});

export default Chip;
