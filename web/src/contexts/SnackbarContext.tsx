"use client";

import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { SnackbarCard, useSnackbarTimer, type SnackbarTone } from "@/components/md3/Misc";
import { announce } from "@/lib/announce";
import { playUiSound } from "@/lib/uiSound";

/* ==========================================================================
   Snackbar channel (design system README 10.7, 13 tier 2; GUIDELINES 8;
   gap FB-01).
   - One host for the whole app (mounted in AppShell, so it survives page
     changes): fixed 10vh from the top, centered, stacked 12 apart, at most 3.
   - The same `key` replaces the shown bar and restarts its timer.
   - 4s, about 8s with an action; hover / focus inside a bar pauses it.
   - Text is announced through lib/announce (errors assertive); the bars have
     no live role of their own. Not part of the useOverlay stack: Esc and Back
     keep acting on overlays, and a bar never takes focus. z 260 sits above
     Dialog / Sheet (200).
   - A new bar plays UI.Sound.Message.NonCritical (Max1 PreventNew, so a burst
     sounds once; silent unless the user turned UI sound on).
   ========================================================================== */

const MAX_VISIBLE = 3;
const DEFAULT_DURATION_MS = 4000;
const ACTION_DURATION_MS = 8000;
const APPEAR_SOUND = "UI.Sound.Message.NonCritical";

export interface SnackbarAction {
    label: string;
    onAction: () => void;
    /** Combo that runs the action while the bar is shown (lib/shortcuts.ts syntax). */
    shortcut?: string;
}

export interface SnackbarOptions {
    /** De-duplication key: showing the same key again replaces that bar and restarts its timer. */
    key?: string;
    /** Small uppercase line above the title (what happened, e.g. "Settings"). */
    label?: string;
    /** The message, read as H4. State the result, plus a next step for errors (README 15.4). */
    title: string;
    /** Leading 96 item tile or thumbnail. */
    tile?: React.ReactNode;
    tone?: SnackbarTone;
    action?: SnackbarAction;
    /** ms; defaults to 4000, or 8000 with an action. 0 keeps it until dismissed. */
    duration?: number;
}

export interface SnackbarApi {
    /** Shows a bar and returns its key. */
    show: (options: SnackbarOptions) => string;
    dismiss: (key: string) => void;
}

interface SnackbarEntry extends SnackbarOptions {
    key: string;
    /** Bumped on every show, so a de-duplicated bar restarts its timer. */
    stamp: number;
}

const SnackbarContext = createContext<SnackbarApi | null>(null);

export function SnackbarProvider({ children }: { children: React.ReactNode }) {
    const [entries, setEntries] = useState<SnackbarEntry[]>([]);
    // Source of truth outside the state updater, so show() can tell new from repeated bars
    // without side effects inside setState.
    const entriesRef = useRef<SnackbarEntry[]>([]);
    const seq = useRef(0);

    const commit = useCallback((next: SnackbarEntry[]) => {
        entriesRef.current = next;
        setEntries(next);
    }, []);

    const dismiss = useCallback(
        (key: string) => {
            const list = entriesRef.current;
            if (!list.some((entry) => entry.key === key)) return;
            commit(list.filter((entry) => entry.key !== key));
        },
        [commit],
    );

    const show = useCallback(
        (options: SnackbarOptions) => {
            seq.current += 1;
            const key = options.key ?? `snackbar-${seq.current}`;
            const entry: SnackbarEntry = { ...options, key, stamp: seq.current };
            const list = entriesRef.current;
            const index = list.findIndex((item) => item.key === key);
            if (index >= 0) {
                const next = list.slice();
                next[index] = entry;
                commit(next);
            } else {
                commit([...list, entry].slice(-MAX_VISIBLE));
                playUiSound(APPEAR_SOUND);
            }
            const spoken = [options.label, options.title].filter(Boolean).join(" ");
            if (spoken) announce(spoken, options.tone === "error" ? "assertive" : "polite", { key: `snackbar:${key}` });
            return key;
        },
        [commit],
    );

    const api = useMemo<SnackbarApi>(() => ({ show, dismiss }), [show, dismiss]);

    return (
        <SnackbarContext.Provider value={api}>
            {children}
            <div className="pointer-events-none fixed inset-x-0 top-[10vh] z-[260] grid justify-items-center gap-[calc(12px*var(--ar-scale))] px-4">
                <AnimatePresence initial={false}>
                    {entries.map((entry) => (
                        <SnackbarItem key={entry.key} entry={entry} onDismiss={dismiss} />
                    ))}
                </AnimatePresence>
            </div>
        </SnackbarContext.Provider>
    );
}

function SnackbarItem({ entry, onDismiss }: { entry: SnackbarEntry; onDismiss: (key: string) => void }) {
    const [paused, setPaused] = useState(false);
    const duration = entry.duration ?? (entry.action ? ACTION_DURATION_MS : DEFAULT_DURATION_MS);
    const close = () => onDismiss(entry.key);
    useSnackbarTimer(true, duration, close, paused, entry.stamp);
    const action = entry.action;
    return (
        <SnackbarCard
            label={entry.label}
            title={entry.title}
            tile={entry.tile}
            tone={entry.tone}
            actionLabel={action?.label}
            actionShortcut={action?.shortcut}
            onAction={
                action
                    ? () => {
                          action.onAction();
                          close();
                      }
                    : undefined
            }
            onDismiss={close}
            onPausedChange={setPaused}
        />
    );
}

const noopApi: SnackbarApi = {
    show: (options) => options.key ?? "",
    dismiss: () => {},
};

/** The app-wide snackbar channel. Outside a SnackbarProvider it is a no-op. */
export function useSnackbar(): SnackbarApi {
    return useContext(SnackbarContext) ?? noopApi;
}
