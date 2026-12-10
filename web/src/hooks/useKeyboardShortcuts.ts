"use client";
import { useCallback, useEffect, useRef } from "react";
import {
    getShortcutById,
    isEditableEventTarget,
    isKeyboardEventComposing,
    matchesShortcutCombo,
    parseShortcutCombo,
    parseShortcutCombos,
} from "@/lib/shortcuts";
import { hasOpenModal } from "@/lib/uiEvents";

export interface KeyboardShortcutHandlers {
    onToggleSidebar: () => void;
    onToggleSettings: () => void;
    onToggleSearch: () => void;
    onToggleShortcutsHelp: () => void;
    onNavigateBack: () => void;
    onNavigateForward: () => void;
    onNavigateHome: () => void;
    onNavigateItems: () => void;
    onNavigateArcs: () => void;
    onNavigateMaps: () => void;
    onNavigateLoadout: () => void;
}

export interface KeyboardShortcutsOptions {
    disabled?: boolean;
    sequenceTimeoutMs?: number;
}

const DEFAULT_SEQUENCE_TIMEOUT_MS = 700;

function getParsedShortcutCombosById(shortcutId: string) {
    const combos = getShortcutById(shortcutId)?.combos ?? [];
    return parseShortcutCombos(combos);
}

function getFirstParsedShortcutComboById(shortcutId: string) {
    const parsed = getParsedShortcutCombosById(shortcutId);
    return parsed[0] ?? [];
}

function getSequenceNextKey(shortcutId: string): string {
    const combo = getShortcutById(shortcutId)?.combos[0] ?? "";
    const parsed = parseShortcutCombo(combo);
    if (parsed.length < 2) return "";
    return parsed[1]?.key ?? "";
}

const COMBO_TOGGLE_SEARCH = getFirstParsedShortcutComboById("toggle-search");
const COMBO_TOGGLE_SETTINGS = getFirstParsedShortcutComboById("toggle-settings");
const COMBO_NAVIGATE_BACK = getFirstParsedShortcutComboById("navigate-back");
const COMBO_NAVIGATE_FORWARD = getFirstParsedShortcutComboById("navigate-forward");
const COMBO_TOGGLE_SIDEBAR = getFirstParsedShortcutComboById("toggle-sidebar");
const COMBO_HELP = getParsedShortcutCombosById("toggle-shortcuts-help");

const GO_HOME_KEY = getSequenceNextKey("navigate-home");
const GO_ITEMS_KEY = getSequenceNextKey("navigate-items");
const GO_ARCS_KEY = getSequenceNextKey("navigate-arcs");
const GO_MAPS_KEY = getSequenceNextKey("navigate-maps");
const GO_LOADOUT_KEY = getSequenceNextKey("navigate-loadout");

interface PendingSequence {
    key: "g";
    expiresAt: number;
}

/**
 * App-wide shortcuts (lib/shortcuts.ts). Gated on what the user is doing, not
 * on the viewport width: a keydown means a keyboard is attached, at any size.
 * - Never inside text fields or during IME composition.
 * - While a modal layer is open (item detail, filter sheet, palette…) only the
 *   overlay toggles run (⌘K, ?, ⌘,): they open on top of it as nested layers.
 *   Single keys, "g x" sequences and Alt+←/→ would change the page behind it.
 * - `disabled` turns everything off (the shell's own overlays).
 */
export function useKeyboardShortcuts(
    handlers: KeyboardShortcutHandlers,
    options: KeyboardShortcutsOptions = {}
) {
    const pendingSequenceRef = useRef<PendingSequence | null>(null);
    const sequenceTimeoutMs = options.sequenceTimeoutMs ?? DEFAULT_SEQUENCE_TIMEOUT_MS;
    const disabled = options.disabled ?? false;

    const clearPendingSequence = useCallback(() => {
        pendingSequenceRef.current = null;
    }, []);

    useEffect(() => {
        if (disabled) {
            clearPendingSequence();
        }
    }, [disabled, clearPendingSequence]);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (disabled) {
                clearPendingSequence();
                return;
            }

            if (e.defaultPrevented || isKeyboardEventComposing(e)) return;
            if (isEditableEventTarget(e.target)) {
                clearPendingSequence();
                return;
            }

            if (e.repeat) return;

            const pending = pendingSequenceRef.current;
            if (pending && pending.expiresAt < Date.now()) {
                clearPendingSequence();
            }

            if (matchesShortcutCombo(e, COMBO_TOGGLE_SEARCH)) {
                e.preventDefault();
                clearPendingSequence();
                handlers.onToggleSearch();
                return;
            }

            if (matchesShortcutCombo(e, COMBO_TOGGLE_SETTINGS)) {
                e.preventDefault();
                clearPendingSequence();
                handlers.onToggleSettings();
                return;
            }

            const isHelpShortcut = COMBO_HELP.some((combo) => matchesShortcutCombo(e, combo));
            if (isHelpShortcut) {
                e.preventDefault();
                clearPendingSequence();
                handlers.onToggleShortcutsHelp();
                return;
            }

            // Everything below acts on the page itself: not behind a modal.
            if (hasOpenModal()) {
                clearPendingSequence();
                return;
            }

            if (matchesShortcutCombo(e, COMBO_NAVIGATE_BACK)) {
                e.preventDefault();
                clearPendingSequence();
                handlers.onNavigateBack();
                return;
            }

            if (matchesShortcutCombo(e, COMBO_NAVIGATE_FORWARD)) {
                e.preventDefault();
                clearPendingSequence();
                handlers.onNavigateForward();
                return;
            }

            if (e.metaKey || e.ctrlKey || e.altKey) {
                clearPendingSequence();
                return;
            }

            if (pendingSequenceRef.current?.key === "g") {
                clearPendingSequence();
                const sequenceKey = e.key.toLowerCase();

                if (sequenceKey === GO_HOME_KEY) {
                    e.preventDefault();
                    handlers.onNavigateHome();
                } else if (sequenceKey === GO_ITEMS_KEY) {
                    e.preventDefault();
                    handlers.onNavigateItems();
                } else if (sequenceKey === GO_ARCS_KEY) {
                    e.preventDefault();
                    handlers.onNavigateArcs();
                } else if (sequenceKey === GO_MAPS_KEY) {
                    e.preventDefault();
                    handlers.onNavigateMaps();
                } else if (sequenceKey === GO_LOADOUT_KEY) {
                    e.preventDefault();
                    handlers.onNavigateLoadout();
                }
                return;
            }

            if (e.key === "g" || e.key === "G") {
                pendingSequenceRef.current = {
                    key: "g",
                    expiresAt: Date.now() + sequenceTimeoutMs,
                };
                return;
            }

            if (matchesShortcutCombo(e, COMBO_TOGGLE_SIDEBAR)) {
                e.preventDefault();
                handlers.onToggleSidebar();
            }
        };

        document.addEventListener("keydown", handleKeyDown);
        return () => {
            document.removeEventListener("keydown", handleKeyDown);
            clearPendingSequence();
        };
    }, [handlers, sequenceTimeoutMs, clearPendingSequence, disabled]);
}
