/**
 * Input modality: which device the user is driving the UI with right now
 * (README 12, "key hints follow the input device").
 *
 * The value lives on <html data-input="keyboard|pointer|touch">, so CSS can
 * gate keyboard-only hints ([data-hint="keyboard"]) and hover effects without
 * any React state. The inline bootstrap in app/layout.tsx seeds pointer or
 * touch before first paint; installInputModality() (called once by AppShell)
 * then keeps it current from capture-phase listeners:
 *
 * - keydown of a navigation key (Tab, arrows, Esc, Enter, Space, Page/Home/End)
 *   or a registered shortcut, outside text fields and IME composition → keyboard
 * - pointerdown → touch for touch pointers, pointer for mouse and pen
 *
 * Only the DOM attribute is written, so server and client markup never differ.
 */

import { useSyncExternalStore } from "react";
import {
    isEditableEventTarget,
    isKeyboardEventComposing,
    matchesShortcutStep,
    parseShortcutCombos,
    SHORTCUT_DEFINITIONS,
    type ParsedShortcutStep,
} from "@/lib/shortcuts";

export type InputModality = "keyboard" | "pointer" | "touch";

const SERVER_SNAPSHOT: InputModality = "pointer";

/** Keys that move focus or activate controls: always keyboard navigation. */
const NAVIGATION_KEYS = new Set([
    "Tab",
    "ArrowUp",
    "ArrowDown",
    "ArrowLeft",
    "ArrowRight",
    "Escape",
    "Enter",
    " ",
    "PageUp",
    "PageDown",
    "Home",
    "End",
]);

const listeners = new Set<() => void>();
let current: InputModality | null = null;
let installCount = 0;
let removeListeners: (() => void) | null = null;
let shortcutSteps: ParsedShortcutStep[] | null = null;

function isModality(value: unknown): value is InputModality {
    return value === "keyboard" || value === "pointer" || value === "touch";
}

function readInitialModality(): InputModality {
    if (typeof document === "undefined") return SERVER_SNAPSHOT;
    const fromDom = document.documentElement.dataset.input;
    if (isModality(fromDom)) return fromDom;
    try {
        return window.matchMedia("(pointer: coarse)").matches ? "touch" : "pointer";
    } catch {
        return SERVER_SNAPSHOT;
    }
}

function getShortcutSteps(): ParsedShortcutStep[] {
    if (!shortcutSteps) {
        // Every step of every combo, so the keys of "g h" style sequences count too.
        shortcutSteps = SHORTCUT_DEFINITIONS.flatMap((shortcut) => parseShortcutCombos(shortcut.combos).flat());
    }
    return shortcutSteps;
}

function setModality(next: InputModality): void {
    if (current === next) return;
    current = next;
    if (typeof document !== "undefined") {
        document.documentElement.dataset.input = next;
    }
    listeners.forEach((listener) => listener());
}

function isKeyboardNavigation(event: KeyboardEvent): boolean {
    if (isKeyboardEventComposing(event)) return false;
    // Tab moves focus even out of a text field; every other key typed into a
    // field is text editing, not navigation.
    if (event.key === "Tab") return true;
    if (isEditableEventTarget(event.target)) return false;
    if (NAVIGATION_KEYS.has(event.key)) return true;
    return getShortcutSteps().some((step) => matchesShortcutStep(event, step));
}

function handleKeyDown(event: KeyboardEvent): void {
    if (isKeyboardNavigation(event)) setModality("keyboard");
}

function handlePointerDown(event: PointerEvent): void {
    setModality(event.pointerType === "touch" ? "touch" : "pointer");
}

/** The current modality (the server snapshot, "pointer", outside the browser). */
export function getInputModality(): InputModality {
    if (current === null) current = readInitialModality();
    return current;
}

/** Subscribe to modality changes; returns the unsubscribe function. */
export function subscribeInputModality(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

/**
 * Install the document listeners. Idempotent (reference counted): call it once
 * from the app shell and run the returned cleanup on unmount.
 */
export function installInputModality(): () => void {
    if (typeof window === "undefined") return () => {};

    installCount += 1;
    if (installCount === 1) {
        // Sync the attribute in case the bootstrap script did not run.
        const initial = getInputModality();
        document.documentElement.dataset.input = initial;

        const keyOptions: AddEventListenerOptions = { capture: true };
        const pointerOptions: AddEventListenerOptions = { capture: true, passive: true };
        document.addEventListener("keydown", handleKeyDown, keyOptions);
        document.addEventListener("pointerdown", handlePointerDown, pointerOptions);
        removeListeners = () => {
            document.removeEventListener("keydown", handleKeyDown, keyOptions);
            document.removeEventListener("pointerdown", handlePointerDown, pointerOptions);
        };
    }

    let released = false;
    return () => {
        if (released) return;
        released = true;
        installCount -= 1;
        if (installCount === 0) {
            removeListeners?.();
            removeListeners = null;
        }
    };
}

/** React binding: re-renders when the modality changes. "pointer" on the server. */
export function useInputModality(): InputModality {
    return useSyncExternalStore(subscribeInputModality, getInputModality, () => SERVER_SNAPSHOT);
}
