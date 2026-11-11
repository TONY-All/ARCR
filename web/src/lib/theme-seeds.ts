import seedManifest from "./theme-seeds.json";

export type ThemeSeedId = keyof typeof seedManifest.seeds;

export const THEME_SEEDS: Record<ThemeSeedId, string> = seedManifest.seeds;

export const DEFAULT_SEED_ID: ThemeSeedId = seedManifest.defaultSeedId as ThemeSeedId;

export const THEME_SEED_IDS = Object.keys(THEME_SEEDS) as ThemeSeedId[];

export interface ThemeSeedGroup {
    id: "signature" | "tactical";
    labelKey: string;
    seeds: ThemeSeedId[];
}

export const THEME_SEED_GROUPS: ThemeSeedGroup[] = [
    {
        id: "signature",
        labelKey: "settings.visual.seedGroups.signature",
        seeds: ["arc-cyan", "solar-amber", "signal-orange", "raider-red"],
    },
    {
        id: "tactical",
        labelKey: "settings.visual.seedGroups.tactical",
        seeds: [
            "speranza-green",
            "orbital-blue",
            "rust-ochre",
            "phosphor-lime",
            "machine-violet",
            "flare-magenta",
            "glacier-ice",
            "steel-slate",
        ],
    },
];

export function isThemeSeedId(value: unknown): value is ThemeSeedId {
    return typeof value === "string" && Object.prototype.hasOwnProperty.call(THEME_SEEDS, value);
}

/** Normalize raw hex or legacy storage value to a valid ThemeSeedId. */
export function resolveSeedId(raw: string | null | undefined): ThemeSeedId {
    if (!raw) return DEFAULT_SEED_ID;
    if (isThemeSeedId(raw)) return raw;
    const upper = raw.trim().toUpperCase();
    for (const [id, hex] of Object.entries(THEME_SEEDS) as [ThemeSeedId, string][]) {
        if (hex.toUpperCase() === upper) return id;
    }
    return DEFAULT_SEED_ID;
}
