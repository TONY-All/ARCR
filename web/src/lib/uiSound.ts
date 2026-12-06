import { useSyncExternalStore } from "react";
import { hasOpenModal, PREFS_RESET_EVENT } from "@/lib/uiEvents";

/**
 * UI sound engine (design system README §14, port of ar.js `play()`).
 *
 * Sounds are tokens: a control only carries a tag (`data-ar-sound="UI.Sound.Button.Big"`
 * or `data-ar-hover-sound`), the tag maps to a cue file, a game volume multiplier and a
 * concurrency rule. The site is SILENT BY DEFAULT: nothing is created or fetched until
 * the user turns on "UI sound" in Settings AND the page has received a user gesture.
 */

export interface UiSoundToken {
    /** Public path of the rendered cue. */
    file: string;
    /** SoundCue VolumeMultiplier from the game. */
    gameVolume: number;
    /** SoundCue concurrency: `set:<group>` (shared group, keep newest), `override MaxN StopOldest|PreventNew`, or `default`. */
    concurrency: string;
}

/**
 * Mirrors the `sound` section of the design package tokens.json. Tags without a
 * rendered cue (Small.Click) map to null and stay silent.
 */
export const SOUND_TOKENS = {
    "UI.Sound.Button.Highlight": { file: "/audio/ui/cue-hover.mp3", gameVolume: 0.036, concurrency: "override Max1 StopOldest" },
    "UI.Sound.Button.Small.Click": null,
    "UI.Sound.Button.Small": { file: "/audio/ui/cue-button-small.mp3", gameVolume: 0.25, concurrency: "set:UI_Buttons_Latest" },
    "UI.Sound.Button.Small.Dark": { file: "/audio/ui/cue-button-small-dark.mp3", gameVolume: 0.25, concurrency: "set:UI_Buttons_Latest" },
    "UI.Sound.Button.Small.DarkDouble": { file: "/audio/ui/cue-submit-double.mp3", gameVolume: 0.35, concurrency: "set:UI_Buttons_Latest" },
    "UI.Sound.Button.Tab": { file: "/audio/ui/cue-button-tab.mp3", gameVolume: 0.25, concurrency: "set:UI_Buttons_Latest" },
    "UI.Sound.Button.PageShift": { file: "/audio/ui/cue-pageshift.mp3", gameVolume: 0.25, concurrency: "set:UI_Buttons_Latest" },
    "UI.Sound.Button.BackExit": { file: "/audio/ui/cue-button-backexit.mp3", gameVolume: 0.3, concurrency: "set:UI_Buttons_Latest" },
    "UI.Sound.Button.Big": { file: "/audio/ui/cue-button-big.mp3", gameVolume: 0.7, concurrency: "set:UI_Buttons_Latest" },
    "UI.Sound.Button.Negative": { file: "/audio/ui/cue-error-negative.mp3", gameVolume: 1.3, concurrency: "override Max1 StopOldest" },
    "UI.Sound.ContextualMenu.Open": { file: "/audio/ui/cue-popup-open.mp3", gameVolume: 0.25, concurrency: "override Max1 StopOldest" },
    "UI.Sound.Message.NonCritical": { file: "/audio/ui/cue-notify-noncritical.mp3", gameVolume: 0.6, concurrency: "override Max1 PreventNew" },
    "UI.Sound.Message.Critical": { file: "/audio/ui/cue-notify-critical.mp3", gameVolume: 0.37, concurrency: "override Max2 PreventNew" },
    "UI.Sound.Store.Purchase.Pending": { file: "/audio/ui/cue-purchase-pending.mp3", gameVolume: 0.5, concurrency: "override Max1 StopOldest" },
    "UI.Sound.Store.Purchase.Success": { file: "/audio/ui/cue-purchase-success.mp3", gameVolume: 0.72, concurrency: "override Max2 StopOldest" },
    "UI.Sound.Celebration.LevelUp": { file: "/audio/ui/cue-levelup.mp3", gameVolume: 0.6, concurrency: "override Max2 StopOldest" },
    "UI.Sound.Celebration.UnlockFeature": { file: "/audio/ui/cue-unlock-feature.mp3", gameVolume: 1.0, concurrency: "default" },
} as const satisfies Record<string, UiSoundToken | null>;

export type UiSoundTag = keyof typeof SOUND_TOKENS;

/** Default hover tag (README §14 rule 2). */
export const UI_SOUND_HOVER_TAG: UiSoundTag = "UI.Sound.Button.Highlight";
/** Blocked action (PressedDisabledSoundTag); played explicitly, never by the delegation. */
export const UI_SOUND_NEGATIVE_TAG: UiSoundTag = "UI.Sound.Button.Negative";
/** Back / cancel / close, also played when Esc closes an overlay. */
export const UI_SOUND_BACK_TAG: UiSoundTag = "UI.Sound.Button.BackExit";

/** Uniform web gain on top of the game multiplier (ar.js `AR.gain`). */
const UI_SOUND_GAIN = 2.5;
/** Random pitch spread, ±5% (README §14 rule 4). */
const PITCH_SPREAD = 0.05;

export const UI_SOUND_STORAGE_KEY = "arcr-ui-sound";

/* ---------------------------------------------------------------------------
 * Enabled preference (localStorage 'arcr-ui-sound' = 'on' | 'off', default off)
 * ------------------------------------------------------------------------- */

let enabledCache: boolean | null = null;
const enabledListeners = new Set<() => void>();

function readStoredEnabled(): boolean {
    if (typeof window === "undefined") return false;
    try {
        return window.localStorage.getItem(UI_SOUND_STORAGE_KEY) === "on";
    } catch {
        return false;
    }
}

function emitEnabled(): void {
    enabledListeners.forEach((listener) => listener());
}

export function getUiSoundEnabled(): boolean {
    if (enabledCache === null) enabledCache = readStoredEnabled();
    return enabledCache;
}

export function setUiSoundEnabled(enabled: boolean): void {
    if (typeof window === "undefined") return;
    try {
        window.localStorage.setItem(UI_SOUND_STORAGE_KEY, enabled ? "on" : "off");
    } catch {
        // Storage may be unavailable (private mode); keep the in-memory value.
    }
    applyEnabled(enabled);
}

/** Restores the default (off) and drops the stored key; used by "reset local state". */
export function resetUiSound(): void {
    if (typeof window === "undefined") return;
    try {
        window.localStorage.removeItem(UI_SOUND_STORAGE_KEY);
    } catch {
        // Ignore storage failures.
    }
    applyEnabled(false);
}

function applyEnabled(enabled: boolean): void {
    if (enabledCache === enabled) return;
    enabledCache = enabled;
    if (enabled) warmCoreCues();
    else stopAllUiSounds();
    emitEnabled();
}

let storageListenerInstalled = false;

function onStorage(event: StorageEvent): void {
    // Cross-tab sync; `key === null` means the other tab cleared all storage.
    if (event.key !== null && event.key !== UI_SOUND_STORAGE_KEY) return;
    applyEnabled(readStoredEnabled());
}

export function subscribeUiSoundEnabled(listener: () => void): () => void {
    enabledListeners.add(listener);
    if (!storageListenerInstalled && typeof window !== "undefined") {
        window.addEventListener("storage", onStorage);
        storageListenerInstalled = true;
    }
    return () => {
        enabledListeners.delete(listener);
        if (enabledListeners.size === 0 && storageListenerInstalled) {
            window.removeEventListener("storage", onStorage);
            storageListenerInstalled = false;
        }
    };
}

const getServerEnabled = () => false;

/** Reactive "UI sound" preference. Server snapshot is always false. */
export function useUiSoundEnabled(): boolean {
    return useSyncExternalStore(subscribeUiSoundEnabled, getUiSoundEnabled, getServerEnabled);
}

/* ---------------------------------------------------------------------------
 * Playback (ar.js play())
 * ------------------------------------------------------------------------- */

/** Source elements, one per cue file; playback always uses a clone. */
const audioCache = new Map<string, HTMLAudioElement>();
/** Live clones per concurrency group key. */
const liveGroups = new Map<string, HTMLAudioElement[]>();

let hadUserGesture = false;

function hasUserGesture(): boolean {
    if (hadUserGesture) return true;
    if (typeof navigator !== "undefined") {
        const activation = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation;
        if (activation?.hasBeenActive) {
            hadUserGesture = true;
            return true;
        }
    }
    return false;
}

function resolveToken(tag: string): UiSoundToken | null {
    return (SOUND_TOKENS as Record<string, UiSoundToken | null>)[tag] ?? null;
}

function getSource(file: string): HTMLAudioElement {
    let source = audioCache.get(file);
    if (!source) {
        source = new Audio(file);
        source.preload = "auto";
        audioCache.set(file, source);
    }
    return source;
}

function disablePitchPreservation(audio: HTMLAudioElement): void {
    const media = audio as HTMLAudioElement & {
        preservesPitch?: boolean;
        webkitPreservesPitch?: boolean;
        mozPreservesPitch?: boolean;
    };
    media.preservesPitch = false;
    media.webkitPreservesPitch = false;
    media.mozPreservesPitch = false;
}

/**
 * Plays a UI sound tag. Silent when sound is off, before the first user gesture,
 * for unknown tags and for tags without a rendered cue.
 */
export function playUiSound(tag: string): void {
    if (typeof window === "undefined") return;
    if (!getUiSoundEnabled() || !hasUserGesture()) return;
    const token = resolveToken(tag);
    if (!token) return;

    // set:<group> = all members share one group and keep the newest;
    // otherwise the tag is its own group. MaxN defaults to 1 (ar.js).
    const { concurrency } = token;
    const key = concurrency.startsWith("set:") ? concurrency.slice(4) : tag;
    const maxMatch = concurrency.match(/Max(\d+)/);
    const max = maxMatch ? Number(maxMatch[1]) : 1;
    const live = (liveGroups.get(key) ?? []).filter((audio) => !audio.ended && !audio.paused);
    liveGroups.set(key, live);

    if (live.length >= max) {
        if (/PreventNew/.test(concurrency)) return;
        live.splice(0, live.length - max + 1).forEach((audio) => audio.pause());
    }

    const audio = getSource(token.file).cloneNode() as HTMLAudioElement;
    audio.volume = Math.min(1, token.gameVolume * UI_SOUND_GAIN);
    disablePitchPreservation(audio);
    audio.playbackRate = 1 - PITCH_SPREAD + Math.random() * PITCH_SPREAD * 2;
    live.push(audio);
    audio.play().catch(() => {
        // Autoplay policy or decode failure: stay silent.
    });
}

/** Stops every playing UI sound (used when sound is turned off). */
export function stopAllUiSounds(): void {
    liveGroups.forEach((live) => live.forEach((audio) => audio.pause()));
    liveGroups.clear();
}

/** Core cues warmed after the first gesture so the first press is not late. */
const WARM_TAGS: UiSoundTag[] = [
    "UI.Sound.Button.Highlight",
    "UI.Sound.Button.Small",
    "UI.Sound.Button.Tab",
    "UI.Sound.Button.BackExit",
];

function warmCoreCues(): void {
    if (!getUiSoundEnabled() || !hasUserGesture()) return;
    WARM_TAGS.forEach((tag) => {
        const token = resolveToken(tag);
        if (token) getSource(token.file);
    });
}

/* ---------------------------------------------------------------------------
 * Document-level delegation for [data-ar-sound] / [data-ar-hover-sound]
 * ------------------------------------------------------------------------- */

function isDisabledControl(element: Element): boolean {
    return element.matches(":disabled") || element.getAttribute("aria-disabled") === "true";
}

function isEditableTarget(target: Element): boolean {
    if (target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) return true;
    if (target instanceof HTMLInputElement) {
        // Checkbox / radio / button-like inputs are activated with Space and may carry a sound.
        return !["checkbox", "radio", "button", "submit", "reset", "range", "color", "file"].includes(target.type);
    }
    return target instanceof HTMLElement && target.isContentEditable;
}

function playPressed(host: Element): void {
    // Disabled controls stay silent (DESIGN.md 14.10): Button.Negative is only
    // played explicitly at real "blocked" logic points, via playUiSound().
    if (isDisabledControl(host)) return;
    const tag = host.getAttribute("data-ar-sound");
    if (tag) playUiSound(tag);
}

function markGesture(): void {
    if (hadUserGesture) return;
    hadUserGesture = true;
    warmCoreCues();
}

function onPointerDown(event: PointerEvent): void {
    if (!event.isTrusted) return;
    markGesture();
    if (event.button !== 0) return;
    const target = event.target;
    if (!(target instanceof Element)) return;
    const host = target.closest("[data-ar-sound]");
    if (host) playPressed(host);
}

function onKeyDown(event: KeyboardEvent): void {
    if (!event.isTrusted) return;
    if (event.key === "Escape") {
        markGesture();
        // Esc closes the top overlay (useOverlay); this listener runs in the
        // capture phase before it, so useOverlay itself stays untouched.
        if (!event.repeat && !event.isComposing && hasOpenModal()) playUiSound(UI_SOUND_BACK_TAG);
        return;
    }
    if (event.key !== "Enter" && event.key !== " ") return;
    markGesture();
    if (event.repeat || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target;
    if (!(target instanceof Element) || isEditableTarget(target)) return;
    const host = target.closest("[data-ar-sound]");
    if (host) playPressed(host);
}

function onPointerOver(event: PointerEvent): void {
    if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
    const target = event.target;
    if (!(target instanceof Element)) return;
    const host = target.closest("[data-ar-hover-sound]");
    if (!host || isDisabledControl(host)) return;
    // Only when entering the host from outside, not when moving between its children.
    const related = event.relatedTarget;
    if (related instanceof Node && host.contains(related)) return;
    playUiSound(host.getAttribute("data-ar-hover-sound") || UI_SOUND_HOVER_TAG);
}

function onPrefsReset(): void {
    resetUiSound();
}

let delegationInstalled = false;

/**
 * Installs the document-level sound delegation once. Returns a cleanup so it can
 * live in a React effect (StrictMode mounts, cleans up and mounts again).
 */
export function installUiSoundDelegation(): () => void {
    if (typeof window === "undefined" || delegationInstalled) return () => {};
    delegationInstalled = true;

    // Capture phase: components that stop propagation must not swallow sounds.
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown, true);
    document.addEventListener("pointerover", onPointerOver, true);
    // Window capture sees the reset event whether it is dispatched on window or document.
    window.addEventListener(PREFS_RESET_EVENT, onPrefsReset, true);

    return () => {
        document.removeEventListener("pointerdown", onPointerDown, true);
        document.removeEventListener("keydown", onKeyDown, true);
        document.removeEventListener("pointerover", onPointerOver, true);
        window.removeEventListener(PREFS_RESET_EVENT, onPrefsReset, true);
        delegationInstalled = false;
    };
}
