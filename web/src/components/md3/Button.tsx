"use client";
import React from "react";
import LocalizedLink from "@/components/LocalizedLink";
import { cn, withOverrides } from "./cn";
import { Icon } from "./Icon";
import { mdCheck } from "./icons";
import { composeTooltipHandlers, useTooltip, type TooltipSide } from "./Misc";

/* ==========================================================================
   ARC buttons (DESIGN.md 8.1)
   - Button: filled | tonal | outlined | text | elevated (MD3 names, ARC looks)
   - Sizes: xs (28) | s (32, compact, default) | m (44, standard) | l (56) |
     xl (64, the large action button). Heights follow --ar-scale.
   - Shape: round (pill, default) | square (8px rounded rectangle, 12px on xl).
     No shape morph: pressing only darkens the fill.
   - Hover / keyboard focus show the glow ring (.ar-glow, DESIGN.md 6.4); the
     fill and text color stay put. Text buttons have no glow, they brighten
     their text instead.
   - Sound (design system README 14): each button carries a sound tag as
     data-ar-sound (played on press by lib/uiSound.ts, silent unless the user
     turned UI sound on); glow hosts also carry data-ar-hover-sound.
   ========================================================================== */

/** Pressed sound for the one primary (amber) action of a screen. */
const SOUND_BIG = "UI.Sound.Button.Big";
/** Pressed sound for filled (non-primary) and tonal buttons, and FABs. */
const SOUND_SMALL = "UI.Sound.Button.Small";
/** Pressed sound for the dark secondary buttons: outlined, text, elevated, IconButton. */
const SOUND_SMALL_DARK = "UI.Sound.Button.Small.Dark";
/** Pressed sound for type="submit" buttons that are not the amber primary. */
const SOUND_SUBMIT = "UI.Sound.Button.Small.DarkDouble";
/** Hover sound on glow hosts. */
const SOUND_HOVER = "UI.Sound.Button.Highlight";

/** data-ar-sound / data-ar-hover-sound attributes; `false` / empty skips them. */
function soundAttrs(sound: string | false | undefined, hover: string | false | undefined) {
    return {
        "data-ar-sound": sound || undefined,
        "data-ar-hover-sound": hover || undefined,
    };
}

export type ButtonVariant = "filled" | "tonal" | "outlined" | "text" | "elevated";
export type ButtonSize = "xs" | "s" | "m" | "l" | "xl";
export type ButtonShape = "round" | "square";
export type ButtonColor = "primary" | "secondary" | "tertiary" | "error";

// The hit area grows to 40×40 on touch screens without changing what shows
// (DESIGN.md 5.3). Drawn with ::before: ::after is taken by the load-more keycap.
const TOUCH_TARGET =
    "pointer-coarse:before:absolute pointer-coarse:before:left-1/2 pointer-coarse:before:top-1/2 " +
    "pointer-coarse:before:h-full pointer-coarse:before:min-h-10 pointer-coarse:before:w-full pointer-coarse:before:min-w-10 " +
    "pointer-coarse:before:-translate-x-1/2 pointer-coarse:before:-translate-y-1/2";

const BASE =
    "focus-ring relative isolate inline-flex select-none items-center justify-center gap-2 whitespace-nowrap " +
    "font-ui uppercase leading-none [-webkit-tap-highlight-color:transparent] " +
    "cursor-pointer transition-[background-color,box-shadow,color] duration-100 ease-ar-standard " +
    "disabled:cursor-not-allowed aria-disabled:cursor-not-allowed " +
    TOUCH_TARGET;

// Pressed: the fill at 85% brightness. An inset shadow sits between the fill and
// the label, so only the fill darkens.
const PRESS = "active:shadow-[inset_0_0_0_999px_rgb(0_0_0/0.15)]";

// Label sizes: ar-button (16) on standard buttons, 13 on compact ones, H4 on
// the large ones (DESIGN.md 3.2).
const TEXT_COMPACT = "text-[length:var(--ar-text-caption)]";
const TEXT_BUTTON = "text-[length:var(--ar-text-button)]";
const TEXT_LARGE = "text-[length:var(--ar-text-h4)]";

// Each size sets --ar-btn-h to its height, so a variant that has to grow
// (HoldButton's wrapping label) can keep it as a minimum.
const SIZE: Record<ButtonSize, { box: string; text: string; round: string; square: string; glow: string; icon: number }> = {
    // The design system has two capsule heights: 40 (--sm) and 56 (standard), README 10.1.
    // xs and l are kept as aliases of them so older callers stay on spec.
    xs: { box: "[--ar-btn-h:var(--ar-h-compact)] h-[var(--ar-btn-h)] px-4 font-bold", text: TEXT_COMPACT, round: "rounded-ar-pill", square: "rounded-ar-pill", glow: "ar-glow-pill", icon: 20 },
    s: { box: "[--ar-btn-h:var(--ar-h-compact)] h-[var(--ar-btn-h)] px-4 font-bold", text: TEXT_COMPACT, round: "rounded-ar-pill", square: "rounded-ar-pill", glow: "ar-glow-pill", icon: 20 },
    m: { box: "[--ar-btn-h:var(--ar-h-button)] h-[var(--ar-btn-h)] px-6 font-bold", text: TEXT_BUTTON, round: "rounded-ar-pill", square: "rounded-ar-pill", glow: "ar-glow-pill", icon: 20 },
    l: { box: "[--ar-btn-h:var(--ar-h-button)] h-[var(--ar-btn-h)] px-6 font-bold", text: TEXT_BUTTON, round: "rounded-ar-pill", square: "rounded-ar-pill", glow: "ar-glow-pill", icon: 20 },
    // The large action button is a 12px rounded rectangle in either shape, so it
    // reads as "move the flow forward" next to the pills.
    xl: {
        box: "[--ar-btn-h:var(--ar-h-action)] h-[var(--ar-btn-h)] px-10 font-black",
        text: TEXT_LARGE,
        round: "rounded-ar-lg",
        square: "rounded-ar-lg",
        glow: "[--ar-glow-host-radius:var(--ar-radius-lg)]",
        icon: 28,
    },
};

function variantClass(variant: ButtonVariant, color: ButtonColor, selected?: boolean): string {
    // Selected toggle: SecondaryLight fill, blue-black text, trailing check.
    if (selected === true) return cn("bg-ar-secondary-light text-ar-secondary", PRESS);
    const filled: Record<ButtonColor, string> = {
        // Amber: the one primary action of a screen.
        primary: "bg-ar-complementary text-ar-secondary",
        // Contrast: cream on the dark page, blue-black on the light one.
        secondary: "bg-ar-contrast text-ar-contrast-fg",
        tertiary: "bg-ar-positive text-ar-secondary",
        error: "bg-ar-negative text-ar-primary",
    };
    switch (variant) {
        case "filled":
            // An unselected toggle steps down to the control fill: amber stays
            // reserved for the one action that matters.
            if (selected === false) return cn("bg-ar-control text-ar-fg", PRESS);
            return cn(filled[color], PRESS);
        case "tonal":
            return cn("bg-ar-control text-ar-fg", PRESS);
        case "outlined":
            return "border border-ar-line bg-transparent text-ar-fg";
        case "elevated":
            // Ghost
            return cn("bg-ar-ghost text-ar-fg", PRESS);
        case "text":
        default:
            return "bg-transparent text-ar-fg-muted hover:text-ar-fg";
    }
}

const DISABLED = "md3-disabled";
// a text or outlined button has no container to show while disabled
const DISABLED_BARE = "md3-disabled-bare";

interface ButtonOwnProps {
    variant?: ButtonVariant;
    size?: ButtonSize;
    shape?: ButtonShape;
    color?: ButtonColor;
    /** Leading icon path from `@/components/md3/icons`. */
    icon?: string;
    /** Trailing icon path. */
    trailingIcon?: string;
    /** Toggle button state. `undefined` = not a toggle. */
    selected?: boolean;
    fullWidth?: boolean;
    /** Render as Next.js link. */
    href?: string;
    /** Extra props for the link (target, prefetch, …). */
    linkProps?: Omit<React.ComponentProps<typeof LocalizedLink>, "href" | "className" | "children">;
    /** With `href`: replace the current history entry instead of pushing (runs after onClick). */
    replace?: boolean;
    /**
     * Pressed sound tag (README 14, DESIGN.md 14.10). Defaults to
     * UI.Sound.Button.Big for the amber filled primary, Small.DarkDouble for
     * other submit buttons, Small for filled / tonal and Small.Dark for
     * outlined / text / elevated; `false` mutes it.
     */
    sound?: string | false;
    /** Hover sound tag on glow hosts (default UI.Sound.Button.Highlight); `false` mutes it. */
    hoverSound?: string | false;
}

export type ButtonProps = ButtonOwnProps & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "color">;

/** Text buttons brighten on hover instead of showing the glow. */
function hasGlow(variant: ButtonVariant) {
    return variant !== "text";
}

/** Default pressed tag by consequence (DESIGN.md 14.10). */
function defaultButtonSound(
    variant: ButtonVariant,
    color: ButtonColor,
    selected: boolean | undefined,
    type: React.ButtonHTMLAttributes<HTMLButtonElement>["type"],
) {
    if (variant === "filled" && color === "primary" && selected === undefined) return SOUND_BIG;
    if (type === "submit") return SOUND_SUBMIT;
    return variant === "filled" || variant === "tonal" ? SOUND_SMALL : SOUND_SMALL_DARK;
}

export function buttonClassName({
    variant = "filled",
    size = "s",
    shape = "round",
    color = "primary",
    selected,
    fullWidth,
    disabled,
}: Pick<ButtonOwnProps, "variant" | "size" | "shape" | "color" | "selected" | "fullWidth"> & { disabled?: boolean }) {
    const s = SIZE[size];
    // Danger buttons keep a 16px label at any size: cream on red only passes
    // contrast as large text (DESIGN.md 12).
    const danger = variant === "filled" && color === "error" && selected === undefined;
    return cn(
        BASE,
        s.box,
        danger && s.text === TEXT_COMPACT ? TEXT_BUTTON : s.text,
        shape === "round" ? s.round : s.square,
        hasGlow(variant) && cn("ar-glow", s.glow),
        variantClass(variant, color, selected),
        fullWidth && "w-full",
        disabled && (variant === "text" || variant === "outlined" ? DISABLED_BARE : DISABLED),
    );
}

/** The empty span the glow ring is drawn in (DESIGN.md 6.4). */
function GlowFx() {
    return <span className="ar-glow-fx" aria-hidden="true" />;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
    {
        variant = "filled",
        size = "s",
        shape = "round",
        color = "primary",
        icon,
        trailingIcon,
        selected,
        fullWidth,
        href,
        linkProps,
        replace,
        sound,
        hoverSound,
        className,
        children,
        disabled,
        type = "button",
        ...rest
    },
    ref,
) {
    const cls = withOverrides(buttonClassName({ variant, size, shape, color, selected, fullWidth, disabled }), className);
    const sounds = soundAttrs(
        sound === undefined ? defaultButtonSound(variant, color, selected, type) : sound,
        hasGlow(variant) && !disabled ? (hoverSound ?? SOUND_HOVER) : false,
    );
    const iconSize = SIZE[size].icon;
    // A selected toggle ends in a check, which takes the trailing icon's place.
    const trailing = selected === true ? mdCheck : trailingIcon;
    const content = (
        <>
            {icon && <Icon path={icon} size={iconSize} />}
            {children}
            {trailing && <Icon path={trailing} size={iconSize} />}
            {hasGlow(variant) && <GlowFx />}
        </>
    );
    if (href && !disabled) {
        return (
            <LocalizedLink
                href={href}
                replace={replace}
                className={cls}
                {...sounds}
                {...rest as unknown as React.AnchorHTMLAttributes<HTMLAnchorElement>}
                {...linkProps}
            >
                {content}
            </LocalizedLink>
        );
    }
    return (
        <button
            ref={ref}
            type={type}
            className={cls}
            disabled={disabled}
            aria-pressed={selected === undefined ? undefined : selected}
            {...sounds}
            {...rest}
        >
            {content}
        </button>
    );
});

/* ==========================================================================
   IconButton: standard | filled | tonal | outlined, sizes xs–xl,
   widths narrow | default | wide, optional toggle.
   A round button is a circle (the "dot") centred in a larger hit box: 32 in 44
   at the default size. Standard has no fill, filled / tonal sit on the control
   fill, outlined is a 1px ring. The glow ring runs 4px outside the dot and the
   focus ring hugs it.
   ========================================================================== */

export type IconButtonVariant = "standard" | "filled" | "tonal" | "outlined";
export type IconButtonWidth = "narrow" | "default" | "wide";

// --ib-box: the hit box height; --ib-dot: the visible circle.
const ICON_SIZE: Record<ButtonSize, { vars: string; icon: number }> = {
    xs: { vars: "[--ib-box:var(--ar-h-compact)] [--ib-dot:calc(35px*var(--ar-scale))]", icon: 20 },
    s: { vars: "[--ib-box:var(--ar-h-button)] [--ib-dot:var(--ar-h-compact)]", icon: 20 },
    m: { vars: "[--ib-box:calc(70px*var(--ar-scale))] [--ib-dot:var(--ar-h-button)]", icon: 24 },
    l: { vars: "[--ib-box:var(--ar-h-action)] [--ib-dot:calc(70px*var(--ar-scale))]", icon: 28 },
    xl: { vars: "[--ib-box:calc(120px*var(--ar-scale))] [--ib-dot:var(--ar-h-action)]", icon: 32 },
};

const ICON_BOX_WIDTH: Record<IconButtonWidth, string> = {
    // narrow: no side margin around the dot
    narrow: "w-[var(--ib-dot)]",
    default: "w-[var(--ib-box)]",
    wide: "w-[calc(var(--ib-box)*1.5)]",
};

const ICON_DOT_WIDTH: Record<IconButtonWidth, string> = {
    narrow: "w-[var(--ib-dot)]",
    default: "w-[var(--ib-dot)]",
    // a pill that keeps the same margin to the box on every side
    wide: "w-[calc(var(--ib-box)*0.5_+_var(--ib-dot))]",
};

// The glow sits 4px outside the dot: the box edge minus the margin around the dot.
const ICON_GLOW_OFFSET = "[--ar-glow-offset:calc(4px_-_(var(--ib-box)_-_var(--ib-dot))_/_2)]";

export interface IconButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "color"> {
    icon: string;
    /** Icon shown when `selected` is true. Kept for compatibility; ARC marks selection with the frame and color, not a filled glyph. */
    selectedIcon?: string;
    /** Required accessible label (also the default tooltip). */
    label: string;
    /**
     * ARC simple tooltip (README 10.6) shown on hover (400ms) and keyboard
     * focus. Defaults to `title`, then `label`; `false` turns it off. The
     * native title attribute is never rendered.
     */
    tooltip?: React.ReactNode | false;
    /** Shortcut combo drawn as a keycap inside the tooltip (lib/shortcuts.ts syntax). */
    tooltipShortcut?: string;
    tooltipSide?: TooltipSide;
    variant?: IconButtonVariant;
    size?: ButtonSize;
    width?: IconButtonWidth;
    shape?: ButtonShape;
    selected?: boolean;
    href?: string;
    /** With `href`: replace the current history entry instead of pushing. */
    replace?: boolean;
    /** Pressed sound tag (default UI.Sound.Button.Small.Dark); `false` mutes it. */
    sound?: string | false;
    /** Hover sound tag (default UI.Sound.Button.Highlight); `false` mutes it. */
    hoverSound?: string | false;
}

function iconDotClass(variant: IconButtonVariant, selected: boolean | undefined, disabled: boolean | undefined): string {
    if (disabled) return variant === "standard" ? "" : "shadow-[inset_0_0_0_1px_var(--ar-c-line-faint)]";
    if (selected === true) {
        // Standard: a 2px fg frame, like a selected tab. Others: the selected fill.
        return variant === "standard"
            ? "shadow-[inset_0_0_0_2px_var(--ar-c-fg)]"
            : "bg-ar-secondary-light group-active/ib:shadow-[inset_0_0_0_999px_rgb(0_0_0/0.15)]";
    }
    switch (variant) {
        case "filled":
        case "tonal":
            return "bg-ar-control group-active/ib:shadow-[inset_0_0_0_999px_rgb(0_0_0/0.15)]";
        case "outlined":
            return "shadow-[inset_0_0_0_1px_var(--ar-c-line)]";
        case "standard":
        default:
            return "";
    }
}

function iconColorClass(variant: IconButtonVariant, selected: boolean | undefined, disabled: boolean | undefined): string {
    if (disabled) return "text-ar-fg/40";
    if (selected === true) return variant === "standard" ? "text-ar-fg" : "text-ar-secondary";
    return "text-ar-control-fg";
}

export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
    {
        icon,
        selectedIcon,
        label,
        variant = "standard",
        size = "s",
        width = "default",
        shape = "round",
        selected,
        href,
        replace,
        sound,
        hoverSound,
        tooltip,
        tooltipShortcut,
        tooltipSide,
        className,
        disabled,
        type = "button",
        title,
        onPointerEnter,
        onPointerLeave,
        onPointerDown,
        onFocus,
        onBlur,
        onKeyDown,
        ...rest
    },
    ref,
) {
    const s = ICON_SIZE[size];
    const tooltipContent = tooltip === false ? null : (tooltip ?? title ?? label);
    const tip = useTooltip<HTMLElement>({ content: tooltipContent, shortcut: tooltipShortcut, side: tooltipSide, disabled });
    const handlers = composeTooltipHandlers<HTMLElement>(tip.triggerProps, {
        onPointerEnter,
        onPointerLeave,
        onPointerDown,
        onFocus,
        onBlur,
        onKeyDown,
    } as Parameters<typeof composeTooltipHandlers<HTMLElement>>[1]);
    // The label is already the accessible name: only describe when the tooltip says more.
    const describedBy =
        cn(rest["aria-describedby"], tooltipContent !== label && tooltipContent !== null ? tip.descriptionId : undefined) || undefined;
    const sounds = soundAttrs(sound === undefined ? SOUND_SMALL_DARK : sound, disabled ? false : (hoverSound ?? SOUND_HOVER));
    const round = shape === "round";
    const cls = withOverrides(
        "group/ib relative isolate inline-flex shrink-0 cursor-pointer select-none items-center justify-center p-0",
        "[-webkit-tap-highlight-color:transparent] transition-colors duration-100 ease-ar-standard",
        // the focus ring is drawn on the dot, not the hit box
        "focus-visible:outline-none",
        s.vars,
        "h-[var(--ib-box)]",
        ICON_BOX_WIDTH[width],
        round ? "rounded-ar-pill" : "rounded-ar-md",
        !disabled && "ar-glow",
        !disabled && round && "ar-glow-pill",
        !disabled && width !== "narrow" && ICON_GLOW_OFFSET,
        TOUCH_TARGET,
        iconColorClass(variant, selected, disabled),
        disabled && "pointer-events-none cursor-not-allowed",
        className,
    );
    const path = selected && selectedIcon ? selectedIcon : icon;
    const content = (
        <>
            <span
                aria-hidden="true"
                className={cn(
                    "pointer-events-none absolute left-1/2 top-1/2 h-[var(--ib-dot)] -translate-x-1/2 -translate-y-1/2",
                    ICON_DOT_WIDTH[width],
                    round ? "rounded-ar-pill" : "rounded-ar-md",
                    "transition-[background-color,box-shadow] duration-100 ease-ar-standard",
                    "group-focus-visible/ib:outline-2 group-focus-visible/ib:outline-offset-0 group-focus-visible/ib:outline-ar-fg",
                    iconDotClass(variant, selected, disabled),
                )}
            />
            {/* positioned so it paints above the dot */}
            <Icon path={path} size={s.icon} className="relative" />
            {!disabled && <GlowFx />}
            {tooltipContent !== label && tip.description}
        </>
    );
    if (href && !disabled) {
        return (
            <>
                <LocalizedLink
                    href={href}
                    replace={replace}
                    className={cls}
                    aria-label={label}
                    {...sounds}
                    {...rest as unknown as React.AnchorHTMLAttributes<HTMLAnchorElement>}
                    {...(handlers as React.DOMAttributes<HTMLAnchorElement>)}
                    aria-describedby={describedBy}
                >
                    {content}
                </LocalizedLink>
                {tip.bubble}
            </>
        );
    }
    return (
        <>
            <button
                ref={ref}
                type={type}
                className={cls}
                aria-label={label}
                disabled={disabled}
                aria-pressed={selected === undefined ? undefined : selected}
                {...sounds}
                {...rest}
                {...(handlers as React.DOMAttributes<HTMLButtonElement>)}
                aria-describedby={describedBy}
            >
                {content}
            </button>
            {tip.bubble}
        </>
    );
});

/* ==========================================================================
   FAB / Extended FAB (DESIGN.md 8.1): a pill on the cream contrast fill with
   the overlay halo; collapsed it is a 44 circle. Sizes s 44 · m 56 · l 64.
   ========================================================================== */

export type FabSize = "s" | "m" | "l";
export type FabColor = "primary" | "secondary" | "tertiary" | "primary-container" | "secondary-container" | "tertiary-container" | "surface";

const FAB_COLOR: Record<FabColor, string> = {
    primary: "bg-ar-complementary text-ar-secondary",
    secondary: "bg-ar-contrast text-ar-contrast-fg",
    tertiary: "bg-ar-positive text-ar-secondary",
    "primary-container": "bg-ar-contrast text-ar-contrast-fg",
    "secondary-container": "bg-ar-contrast text-ar-contrast-fg",
    "tertiary-container": "bg-ar-contrast text-ar-contrast-fg",
    surface: "bg-ar-contrast text-ar-contrast-fg",
};

const FAB_SIZE: Record<FabSize, { box: string; ext: string; icon: number }> = {
    s: { box: "h-[var(--ar-h-button)] w-[var(--ar-h-button)]", ext: cn("h-[var(--ar-h-button)] px-5", TEXT_BUTTON), icon: 20 },
    m: { box: "h-[calc(70px*var(--ar-scale))] w-[calc(70px*var(--ar-scale))]", ext: cn("h-[calc(70px*var(--ar-scale))] px-6", TEXT_BUTTON), icon: 24 },
    l: { box: "h-[var(--ar-h-action)] w-[var(--ar-h-action)]", ext: cn("h-[var(--ar-h-action)] px-7", TEXT_LARGE), icon: 28 },
};

export interface FabProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "color"> {
    icon: string;
    label: string;
    /** Show the label next to the icon (Extended FAB). */
    extended?: boolean;
    size?: FabSize;
    color?: FabColor;
    /** Drop the overlay halo (a FAB resting on a surface rather than floating). */
    lowered?: boolean;
    /** Pressed sound tag (default UI.Sound.Button.Small); `false` mutes it. */
    sound?: string | false;
    /** Hover sound tag (default UI.Sound.Button.Highlight); `false` mutes it. */
    hoverSound?: string | false;
}

export const Fab = React.forwardRef<HTMLButtonElement, FabProps>(function Fab(
    { icon, label, extended, size = "s", color = "primary-container", lowered, sound, hoverSound, className, type = "button", ...rest },
    ref,
) {
    const s = FAB_SIZE[size];
    return (
        <button
            ref={ref}
            type={type}
            aria-label={extended ? undefined : label}
            title={extended ? undefined : label}
            className={withOverrides(
                BASE,
                "ar-glow ar-glow-pill rounded-ar-pill font-bold",
                extended ? s.ext : s.box,
                FAB_COLOR[color],
                PRESS,
                lowered ? "shadow-none" : "shadow-ar-overlay",
                className,
            )}
            {...soundAttrs(sound === undefined ? SOUND_SMALL : sound, rest.disabled ? false : (hoverSound ?? SOUND_HOVER))}
            {...rest}
        >
            <Icon path={icon} size={s.icon} />
            {extended && <span>{label}</span>}
            <GlowFx />
        </button>
    );
});

export default Button;
