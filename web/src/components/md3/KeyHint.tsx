"use client";
import React, { useSyncExternalStore } from "react";
import { formatShortcutComboForDisplay, isApplePlatform } from "@/lib/shortcuts";
import { cn, withOverrides } from "./cn";

/* ==========================================================================
   Key hints (design system README 10.3, 12; DESIGN.md 8.8)
   - KeyHint: one keycap per shortcut step (.ar-keycap). Modifiers follow the
     platform (⌘K on Apple, Ctrl+K elsewhere) via formatShortcutComboForDisplay.
   - Callout: keycap(s) + 16px + text (.ar-callout); hints sit 30px apart.
   Keycaps are decorative (aria-hidden): screen-reader users get the action
   from the control's own name and the shortcuts help.
   when="keyboard" renders data-hint="keyboard", which the stylesheet hides
   unless html[data-input="keyboard"] (the input modality flag); when="no-touch"
   renders data-hint="no-touch", hidden only on touch input (e.g. the top
   bar's ⌘K).
   ========================================================================== */

export type KeyHintWhen = "always" | "keyboard" | "no-touch";

/** data-hint value for a `when` (styles in arc-tokens.css, "Key hints"). */
function hintAttr(when: KeyHintWhen): "keyboard" | "no-touch" | undefined {
    return when === "always" ? undefined : when;
}
export type KeyHintTone = "auto" | "dark";

const noopSubscribe = () => () => {};

/** False during SSR and hydration, true afterwards: the platform is only known on the client. */
function useMounted(): boolean {
    return useSyncExternalStore(noopSubscribe, () => true, () => false);
}

/** One label per shortcut step: "⌘K" on Apple, "Ctrl+K" elsewhere. */
function formatSteps(combo: string, applePlatform: boolean): string[] {
    return formatShortcutComboForDisplay(combo, applePlatform).map((tokens) => tokens.join(applePlatform ? "" : "+"));
}

export interface KeyHintProps {
    /** Shortcut combo in lib/shortcuts.ts syntax: "Mod+K", "Esc", "Q", "G H". */
    combo: string;
    /** "dark" forces the black keycap (cream cards, pills); "auto" lets the stylesheet decide (buttons switch to dark on their own). */
    tone?: KeyHintTone;
    /** "keyboard": only shown while the user is driving the page with the keyboard; "no-touch": hidden on touch input. */
    when?: KeyHintWhen;
    /** Replaces the formatted label (e.g. "↵" for Enter). */
    children?: React.ReactNode;
    className?: string;
}

/**
 * The bare keycaps of a combo (no wrapper), aria-hidden. Until mount the label
 * renders in its non-Apple form with `visibility: hidden`, so SSR and hydration
 * agree and the layout keeps the keycap's width; after mount it shows the
 * platform's form.
 */
function Keycaps({ combo, tone = "auto", children }: Pick<KeyHintProps, "combo" | "tone" | "children">) {
    const mounted = useMounted();
    const labels = children !== undefined ? [children] : formatSteps(combo, mounted && isApplePlatform());
    return (
        <>
            {labels.map((label, index) => (
                <span
                    key={index}
                    aria-hidden="true"
                    className={cn("ar-keycap", tone === "dark" && "ar-keycap--dark")}
                    style={mounted ? undefined : { visibility: "hidden" }}
                >
                    {label}
                </span>
            ))}
        </>
    );
}

/** Keycap(s) for a shortcut, one per step ("G H" draws two). */
export function KeyHint({ combo, tone = "auto", when = "always", children, className }: KeyHintProps) {
    return (
        <span
            aria-hidden="true"
            data-hint={hintAttr(when)}
            className={withOverrides("inline-flex shrink-0 items-center gap-1", className)}
        >
            <Keycaps combo={combo} tone={tone}>
                {children}
            </Keycaps>
        </span>
    );
}

export interface CalloutProps {
    /** One combo or several ("Q", "E"); each becomes its own keycap group. */
    keys: string | string[];
    label: React.ReactNode;
    /** 0.6 opacity, for hints along the bottom of a screen or on cream cards. */
    dim?: boolean;
    /** Default "keyboard": hints follow the input device (README 12). */
    when?: KeyHintWhen;
    /** Cream pill (.ar-callout-pill), e.g. "TAB Inventory" over the page. */
    pill?: boolean;
    /** "dark": the cream-card version (.ar-callout--dark: dark text, black keycap, 0.6). */
    tone?: KeyHintTone;
    /** When given the callout is a button (e.g. "Esc Back"); otherwise a decorative span. */
    onActivate?: () => void;
    className?: string;
}

/**
 * Keycap + label. Without `onActivate` it is a hint only (aria-hidden): the
 * action it names is reachable through its real control. With `onActivate`
 * it is a real button whose name is the label.
 */
export function Callout({ keys, label, dim, when = "keyboard", pill, tone, onActivate, className }: CalloutProps) {
    const combos = Array.isArray(keys) ? keys : [keys];
    // Pills and dark callouts restyle their keycaps in CSS; the class carries the tone.
    const cls = cn(pill ? "ar-callout-pill" : "ar-callout", dim && "ar-callout--dim", tone === "dark" && !pill && "ar-callout--dark", className);
    const content = (
        <>
            {/* Direct children: the callout styles target `.ar-callout > .ar-keycap`. */}
            {combos.map((combo) => (
                <Keycaps key={combo} combo={combo} />
            ))}
            <span>{label}</span>
        </>
    );
    const hint = hintAttr(when);
    if (onActivate) {
        return (
            <button type="button" data-hint={hint} className={cls} onClick={onActivate}>
                {content}
            </button>
        );
    }
    return (
        <span aria-hidden="true" data-hint={hint} className={cls}>
            {content}
        </span>
    );
}

export default KeyHint;
