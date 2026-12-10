"use client";
import React from "react";
import { useI18n } from "@/contexts/I18nContext";
import { cn, withOverrides } from "./cn";
import { IconButton, type IconButtonVariant } from "./Button";
import { Callout, type KeyHintTone } from "./KeyHint";
import { mdArrowBack } from "./icons";

/* ==========================================================================
   Title bar (design system README 10.4 WBP_TopBarTitle; gap OVL-6)
   64 tall: back button (a 32 circle in a 44 box, tonal fill) → 16 → 1×24
   divider → 16 → ar-h5 title → 8.5 → 16×1 rule → 8.5 → ar-h6 subtitle, then
   the header actions and the "Esc Back" hint on the right.
   Used by SideSheet, the modal FilterDrawer (the docked one swaps the back
   arrow for its collapse icon) and the full-screen Dialog on phones.
   The Esc hint is decorative (aria-hidden) and keyboard-only: the back button
   is the real control, and Esc itself is handled by useOverlay.
   ========================================================================== */

/** Back / close / cancel press (README 14). */
const SOUND_BACK = "UI.Sound.Button.BackExit";

export interface TitleBarProps {
    title: React.ReactNode;
    /** id for the heading, so the surrounding dialog can point aria-labelledby at it. */
    titleId?: string;
    /** Secondary line after the 16×1 rule (e.g. "24 / 120"). */
    subtitle?: React.ReactNode;
    /** Back / close action. Without it the bar starts with the title. */
    onBack?: () => void;
    /** Accessible name of the back button (default common.action.back). */
    backLabel?: string;
    /** Icon of the back button (default mdArrowBack). */
    backIcon?: string;
    /** Back button fill (default tonal: the filled circle of the game's title bar). */
    backVariant?: IconButtonVariant;
    /** Pressed sound of the back button (default UI.Sound.Button.BackExit). */
    backSound?: string | false;
    backButtonRef?: React.Ref<HTMLButtonElement>;
    /** Extra controls on the right, before the Esc hint. */
    headerActions?: React.ReactNode;
    /** Show the keyboard-only "Esc Back" hint on the right. */
    escHint?: boolean;
    /** "dark" on cream cards (black keycap, dark text). */
    escHintTone?: KeyHintTone;
    /** Heading element (default h2). */
    as?: "h2" | "h3";
    className?: string;
}

export function TitleBar({
    title,
    titleId,
    subtitle,
    onBack,
    backLabel,
    backIcon = mdArrowBack,
    backVariant = "tonal",
    backSound = SOUND_BACK,
    backButtonRef,
    headerActions,
    escHint = false,
    escHintTone = "auto",
    as: Heading = "h2",
    className,
}: TitleBarProps) {
    const { t } = useI18n();
    /** A count or tag-sized subtitle (e.g. "12 / 12") that should never be cut. */
    const shortSubtitle = (typeof subtitle === "string" || typeof subtitle === "number") && String(subtitle).length <= 12;
    return (
        <div
            className={withOverrides(
                // 8px left inset leaves room for the back button's hover glow.
                "flex h-[var(--ar-h-topbar)] min-w-0 shrink-0 items-center pr-5",
                onBack ? "pl-2" : "pl-6",
                className,
            )}
        >
            {onBack && (
                <>
                    <IconButton
                        ref={backButtonRef}
                        icon={backIcon}
                        label={backLabel ?? t("common.action.back")}
                        variant={backVariant}
                        sound={backSound}
                        data-titlebar-back=""
                        onClick={(event) => {
                            // The bar may sit inside a clickable surface (scrims, rails).
                            event.stopPropagation();
                            onBack();
                        }}
                    />
                    {/* The IconButton box already leaves 8 around its 40 circle: 8 + 8 = 16. */}
                    <span aria-hidden="true" className="ml-[calc(8px*var(--ar-scale))] mr-[calc(16px*var(--ar-scale))] h-[calc(24px*var(--ar-scale))] w-px shrink-0 bg-ar-line" />
                </>
            )}
            <div className="flex min-w-0 flex-1 items-center">
                <Heading id={titleId} className={cn("min-w-0 max-w-full truncate type-ar-h5 text-ar-fg", !shortSubtitle && "shrink-0")}>
                    {title}
                </Heading>
                {subtitle !== undefined && subtitle !== null && subtitle !== "" && (
                    <>
                        <span aria-hidden="true" className="mx-[calc(8.5px*var(--ar-scale))] h-px w-[calc(16px*var(--ar-scale))] shrink-0 bg-ar-line" />
                        {/* A long subtitle gives way first (the title is the layer's name); a
                            short one, like a "12 / 12" count, keeps its width and the title truncates. */}
                        <span className={cn("min-w-0 truncate type-ar-h6 text-ar-fg-subtle", shortSubtitle && "shrink-0")}>{subtitle}</span>
                    </>
                )}
            </div>
            {(headerActions || escHint) && (
                <div className={cn("ml-3 flex shrink-0 items-center gap-[calc(16px*var(--ar-scale))]")}>
                    {headerActions}
                    {escHint && <Callout keys="Esc" label={t("common.action.back")} dim tone={escHintTone} when="keyboard" />}
                </div>
            )}
        </div>
    );
}

export default TitleBar;
