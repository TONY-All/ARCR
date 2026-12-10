export type ShortcutCategory = "global" | "navigation" | "page";

export interface ShortcutDefinition {
    id: string;
    category: ShortcutCategory;
    combos: string[];
    descriptionKey: string;
}

export type ShortcutModifier = "mod" | "meta" | "ctrl" | "alt" | "shift";

export interface ParsedShortcutStep {
    key: string;
    modifiers: ShortcutModifier[];
}

export type ParsedShortcutCombo = ParsedShortcutStep[];

export const SHORTCUT_CATEGORY_ORDER: ShortcutCategory[] = ["global", "navigation", "page"];

export const SHORTCUT_CATEGORY_LABEL_KEYS: Record<ShortcutCategory, string> = {
    global: "shortcuts.categories.global",
    navigation: "shortcuts.categories.navigation",
    page: "shortcuts.categories.page",
};

export const SHORTCUT_DEFINITIONS: ShortcutDefinition[] = [
    {
        id: "toggle-search",
        category: "global",
        combos: ["Mod+K"],
        descriptionKey: "shortcuts.items.toggleSearch",
    },
    {
        id: "toggle-settings",
        category: "global",
        combos: ["Mod+,"],
        descriptionKey: "shortcuts.items.toggleSettings",
    },
    {
        id: "toggle-sidebar",
        category: "global",
        combos: ["["],
        descriptionKey: "shortcuts.items.toggleSidebar",
    },
    {
        id: "toggle-shortcuts-help",
        category: "global",
        combos: ["?", "/"],
        descriptionKey: "shortcuts.items.toggleShortcutsHelp",
    },
    {
        id: "navigate-back",
        category: "navigation",
        combos: ["Alt+ArrowLeft"],
        descriptionKey: "shortcuts.items.navigateBack",
    },
    {
        id: "navigate-forward",
        category: "navigation",
        combos: ["Alt+ArrowRight"],
        descriptionKey: "shortcuts.items.navigateForward",
    },
    {
        id: "navigate-home",
        category: "navigation",
        combos: ["g h"],
        descriptionKey: "shortcuts.items.navigateHome",
    },
    {
        id: "navigate-items",
        category: "navigation",
        combos: ["g i"],
        descriptionKey: "shortcuts.items.navigateItems",
    },
    {
        id: "navigate-arcs",
        category: "navigation",
        combos: ["g a"],
        descriptionKey: "shortcuts.items.navigateArcs",
    },
    {
        id: "navigate-maps",
        category: "navigation",
        combos: ["g m"],
        descriptionKey: "shortcuts.items.navigateMaps",
    },
    {
        id: "navigate-loadout",
        category: "navigation",
        combos: ["g l"],
        descriptionKey: "shortcuts.items.navigateLoadout",
    },
    {
        id: "tab-prev",
        category: "page",
        combos: ["Q"],
        descriptionKey: "shortcuts.items.tabPrev",
    },
    {
        id: "tab-next",
        category: "page",
        combos: ["E"],
        descriptionKey: "shortcuts.items.tabNext",
    },
    {
        id: "list-focus-next",
        category: "page",
        combos: ["j"],
        descriptionKey: "shortcuts.items.listFocusNext",
    },
    {
        id: "list-focus-prev",
        category: "page",
        combos: ["k"],
        descriptionKey: "shortcuts.items.listFocusPrev",
    },
    {
        id: "list-arrows",
        category: "page",
        combos: ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"],
        descriptionKey: "shortcuts.items.listArrows",
    },
    {
        id: "list-open-focused",
        category: "page",
        combos: ["Enter"],
        descriptionKey: "shortcuts.items.listOpenFocused",
    },
    {
        id: "list-clear-focus",
        category: "page",
        combos: ["Escape"],
        descriptionKey: "shortcuts.items.listClearFocus",
    },
    {
        id: "list-focus-search",
        category: "page",
        combos: ["s"],
        descriptionKey: "shortcuts.items.listFocusSearch",
    },
    {
        id: "list-focus-filters",
        category: "page",
        combos: ["f"],
        descriptionKey: "shortcuts.items.listFocusFilters",
    },
    {
        id: "list-load-more",
        category: "page",
        combos: ["m"],
        descriptionKey: "shortcuts.items.listLoadMore",
    },
];

/**
 * Clamp a list index to [0, length - 1]: keyboard navigation stops at the ends
 * instead of wrapping (README 12). Returns -1 for an empty list.
 */
export function clampIndex(index: number, length: number): number {
    if (length <= 0) return -1;
    if (!Number.isFinite(index)) return index > 0 ? length - 1 : 0;
    return Math.min(Math.max(Math.trunc(index), 0), length - 1);
}

const SHORTCUT_DEFINITION_MAP = new Map(
    SHORTCUT_DEFINITIONS.map((shortcut) => [shortcut.id, shortcut] as const)
);

const MODIFIER_ALIASES: Record<string, ShortcutModifier> = {
    mod: "mod",
    cmd: "meta",
    command: "meta",
    meta: "meta",
    ctrl: "ctrl",
    control: "ctrl",
    alt: "alt",
    option: "alt",
    shift: "shift",
};

const KEY_ALIASES: Record<string, string> = {
    esc: "escape",
    escape: "escape",
    return: "enter",
    enter: "enter",
    left: "arrowleft",
    arrowleft: "arrowleft",
    right: "arrowright",
    arrowright: "arrowright",
    up: "arrowup",
    arrowup: "arrowup",
    down: "arrowdown",
    arrowdown: "arrowdown",
    space: " ",
    spacebar: " ",
};

const SHIFTED_PUNCTUATION_KEYS = new Set([
    "?", "!", "@", "#", "$", "%", "^", "&", "*", "(", ")", "_", "+", "{", "}", "|", ":", "\"", "<", ">", "~",
]);

function normalizeKeyToken(rawKey: string): string {
    const trimmed = rawKey.trim();
    if (!trimmed) return "";
    const lowered = trimmed.toLowerCase();
    return KEY_ALIASES[lowered] ?? lowered;
}

export function getShortcutById(id: string): ShortcutDefinition | undefined {
    return SHORTCUT_DEFINITION_MAP.get(id);
}

export function getShortcutsByCategory(category: ShortcutCategory): ShortcutDefinition[] {
    return SHORTCUT_DEFINITIONS.filter((shortcut) => shortcut.category === category);
}

export function parseShortcutCombo(combo: string): ParsedShortcutCombo {
    const sequenceTokens = combo
        .trim()
        .split(/\s+/)
        .map((token) => token.trim())
        .filter(Boolean);

    const parsedSteps: ParsedShortcutStep[] = [];

    for (const sequenceToken of sequenceTokens) {
        const rawParts = sequenceToken
            .split("+")
            .map((part) => part.trim())
            .filter(Boolean);

        if (rawParts.length === 0) continue;

        const modifiers: ShortcutModifier[] = [];
        let key = "";

        rawParts.forEach((part, idx) => {
            const normalizedModifier = MODIFIER_ALIASES[part.toLowerCase()];
            const isLast = idx === rawParts.length - 1;
            if (normalizedModifier && !isLast) {
                if (!modifiers.includes(normalizedModifier)) {
                    modifiers.push(normalizedModifier);
                }
                return;
            }
            key = normalizeKeyToken(part);
        });

        if (!key) continue;
        parsedSteps.push({ key, modifiers });
    }

    return parsedSteps;
}

export function parseShortcutCombos(combos: string[]): ParsedShortcutCombo[] {
    return combos
        .map((combo) => parseShortcutCombo(combo))
        .filter((combo) => combo.length > 0);
}

export function isApplePlatform(): boolean {
    if (typeof navigator === "undefined") return false;
    const platform = `${navigator.platform} ${navigator.userAgent}`;
    return /Mac|iPhone|iPad|iPod/i.test(platform);
}

export function isEditableEventTarget(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement)) return false;

    const editableAncestor = target.closest(
        "input, textarea, select, [contenteditable=''], [contenteditable='true'], [contenteditable='plaintext-only']"
    );
    if (editableAncestor) return true;

    const role = target.getAttribute("role");
    return role === "textbox" || role === "searchbox" || role === "combobox";
}

export function isKeyboardEventComposing(event: { isComposing?: boolean; keyCode?: number }): boolean {
    return Boolean(event.isComposing) || event.keyCode === 229;
}

export function matchesShortcutStep(event: KeyboardEvent, step: ParsedShortcutStep): boolean {
    const eventKey = normalizeKeyToken(event.key);
    if (!eventKey || eventKey !== step.key) return false;

    const modifiers = new Set(step.modifiers);
    const hasMod = modifiers.has("mod");
    const expectsMeta = modifiers.has("meta");
    const expectsCtrl = modifiers.has("ctrl");
    const expectsAlt = modifiers.has("alt");
    const expectsShift = modifiers.has("shift");

    if (hasMod) {
        if (!(event.metaKey || event.ctrlKey)) return false;
    } else {
        if (event.metaKey !== expectsMeta) return false;
        if (event.ctrlKey !== expectsCtrl) return false;
    }

    if (event.altKey !== expectsAlt) return false;

    if (expectsShift) {
        if (!event.shiftKey) return false;
    } else if (event.shiftKey && !SHIFTED_PUNCTUATION_KEYS.has(step.key)) {
        return false;
    }

    return true;
}

export function matchesShortcutCombo(event: KeyboardEvent, combo: ParsedShortcutCombo): boolean {
    if (combo.length !== 1) return false;
    return matchesShortcutStep(event, combo[0]);
}

function formatModifierToken(modifier: ShortcutModifier, applePlatform: boolean): string {
    switch (modifier) {
        case "mod":
            return applePlatform ? "⌘" : "Ctrl";
        case "meta":
            return applePlatform ? "⌘" : "Win";
        case "ctrl":
            return applePlatform ? "⌃" : "Ctrl";
        case "alt":
            return applePlatform ? "⌥" : "Alt";
        case "shift":
            return applePlatform ? "⇧" : "Shift";
    }
}

function formatKeyToken(key: string): string {
    switch (key) {
        case "arrowleft":
            return "←";
        case "arrowright":
            return "→";
        case "arrowup":
            return "↑";
        case "arrowdown":
            return "↓";
        case "enter":
            return "Enter";
        case "escape":
            return "Esc";
        case " ":
            return "Space";
        default:
            return key.length === 1 ? key.toUpperCase() : key;
    }
}

export function formatShortcutComboForDisplay(
    combo: string,
    applePlatform: boolean = isApplePlatform()
): string[][] {
    const parsed = parseShortcutCombo(combo);
    return parsed.map((step) => [
        ...step.modifiers.map((modifier) => formatModifierToken(modifier, applePlatform)),
        formatKeyToken(step.key),
    ]);
}
