/**
 * ARCR Tactical HUD cursor system.
 *
 * Custom-designed for ARCR (ARC Raiders Database & Tactical Viewer) with a
 * cassette-futurism / orbital-recon HUD silhouette:
 * - Split-wing chamfered recon chevron for `default`
 * - HUD target-lock bracket + striker wedge for `pointer`
 * - Caliper telemetry I-beam for `text`
 * - 4-corner tactical gimbal brackets for `grab` / `grabbing`
 * - Octagonal optic rangefinder scope for `zoom-in` / `zoom-out`
 * - Chamfered hazard lockout for `not-allowed`
 *
 * Every glyph uses a 3-layer high-contrast construction:
 * 1. `#090C19` blue-black contour + drop shadow (legible on light surfaces)
 * 2. `#F9EEDF` warm cream core (legible on dark surfaces)
 * 3. Accent geometry (`${color}`): fixed per color scheme (THEME_CURSOR_COLORS),
 *    cream on the dark theme and blue-black on the light one (DESIGN.md 11).
 */

export type ThemeCursorType =
    | "default"
    | "pointer"
    | "text"
    | "grab"
    | "grabbing"
    | "not-allowed"
    | "help"
    | "zoom-in"
    | "zoom-out";

/** Cursor accent per resolved color scheme. */
export const THEME_CURSOR_COLORS = {
    dark: "#F9EEDF",
    light: "#090C19",
} as const;

export const DEFAULT_THEME_CURSOR_COLOR: string = THEME_CURSOR_COLORS.dark;

export const THEME_CURSOR_PREVIEW_TYPES: readonly ThemeCursorType[] = [
    "default",
    "pointer",
    "text",
    "grab",
    "zoom-in",
    "not-allowed",
] as const;

interface CursorConfig {
    hotspot: [number, number];
    fallback: string;
    svg: (color: string) => string;
}

const CURSOR_CONFIGS: Record<ThemeCursorType, CursorConfig> = {
    default: {
        hotspot: [3, 3],
        fallback: "default",
        svg: (color) => `
<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28" fill="none">
  <defs>
    <filter id="arcr-cur-def" x="-25%" y="-25%" width="150%" height="150%">
      <feDropShadow dx="0.8" dy="1.4" stdDeviation="1" flood-color="#000000" flood-opacity="0.42" />
    </filter>
  </defs>
  <g filter="url(#arcr-cur-def)">
    <!-- Outer obsidian tactical hull -->
    <path d="M3 3L22.2 10.4L20.4 13.2L13.6 13.6L16.8 21.4L13.4 22.8L10.2 15L6.2 19.4L3 17.6V3Z" fill="#090C19" stroke="#090C19" stroke-width="1.2" stroke-linejoin="miter"/>
    <!-- Inner high-vis telemetry blade -->
    <path d="M4.5 4.6L20 10.6L19 12.1L12.3 12.5L15.4 20.2L13.9 20.9L10.7 13.2L6.1 17.6L4.5 16.6V4.6Z" fill="#F9EEDF"/>
    <!-- Accent leading-edge wing & tail thruster -->
    <path d="M4.5 4.6L20 10.6L19 12.1L12.3 12.5L8.6 8.8L4.5 4.6Z" fill="${color}"/>
    <path d="M11.5 15.1L13.2 14.4L15.4 20.2L13.9 20.9L11.5 15.1Z" fill="${color}"/>
    <!-- Tactical HUD fuselage notch -->
    <polygon points="6.2,8.2 9.8,9.6 7.5,11.9 6.2,10.8" fill="#090C19"/>
  </g>
</svg>`,
    },
    pointer: {
        hotspot: [6, 4],
        fallback: "pointer",
        svg: (color) => `
<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28" fill="none">
  <defs>
    <filter id="arcr-cur-ptr" x="-25%" y="-25%" width="150%" height="150%">
      <feDropShadow dx="0.8" dy="1.4" stdDeviation="1" flood-color="#000000" flood-opacity="0.42" />
    </filter>
  </defs>
  <g filter="url(#arcr-cur-ptr)">
    <!-- HUD Target-Lock Corner Brackets around hotspot (6,4) -->
    <path d="M2.2 6.2V2.2H6.2M9.8 2.2H11.8V4.2M2.2 8.2V10.2H4.2" stroke="#090C19" stroke-width="2.6" stroke-linecap="square"/>
    <path d="M2.2 6.2V2.2H6.2M9.8 2.2H11.8V4.2M2.2 8.2V10.2H4.2" stroke="${color}" stroke-width="1.4" stroke-linecap="square"/>
    <!-- Striker Wedge Body -->
    <path d="M6 4L23.5 11.2L21.5 14.2L15.6 15.2L19.4 22.2L15.6 24.1L11.8 17.1L8.2 21.5L5.2 19.5L6 4Z" fill="#090C19" stroke="#090C19" stroke-width="1.1" stroke-linejoin="miter"/>
    <path d="M7.3 5.7L21.4 11.5L20.3 13.1L14.2 14.1L17.9 21.1L16.1 22L12.4 15L8.2 19.6L6.7 18.6L7.3 5.7Z" fill="#F9EEDF"/>
    <!-- Cassette-futurism telemetry stripes -->
    <path d="M7.3 5.7L21.4 11.5L20.3 13.1L14.2 14.1L9.6 9.5L7.3 5.7Z" fill="${color}"/>
    <path d="M13.3 16.7L15.1 15.8L17.9 21.1L16.1 22L13.3 16.7Z" fill="${color}"/>
    <polygon points="8.4,11.2 12.6,13.0 11.2,14.5 8.2,13.2" fill="#090C19"/>
    <!-- Pinpoint lock dot at hotspot -->
    <rect x="4.8" y="2.8" width="2.4" height="2.4" fill="#F9EEDF" stroke="#090C19" stroke-width="0.9"/>
  </g>
</svg>`,
    },
    text: {
        hotspot: [14, 14],
        fallback: "text",
        svg: (color) => `
<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28" fill="none">
  <defs>
    <filter id="arcr-cur-txt" x="-25%" y="-25%" width="150%" height="150%">
      <feDropShadow dx="0.6" dy="1.2" stdDeviation="0.9" flood-color="#000000" flood-opacity="0.42" />
    </filter>
  </defs>
  <g filter="url(#arcr-cur-txt)">
    <!-- Chamfered caliper I-beam armor -->
    <path d="M8.5 4.5L11.2 6.5H16.8L19.5 4.5M8.5 23.5L11.2 21.5H16.8L19.5 23.5M14 6.5V21.5" stroke="#090C19" stroke-width="3.6" stroke-linecap="square" stroke-linejoin="miter"/>
    <path d="M9 4.8L11.4 6.5H16.6L19 4.8M9 23.2L11.4 21.5H16.6L19 23.2M14 6.5V21.5" stroke="#F9EEDF" stroke-width="1.6" stroke-linecap="square" stroke-linejoin="miter"/>
    <!-- Center diamond telemetry reticle -->
    <polygon points="14,10.6 17.4,14 14,17.4 10.6,14" fill="${color}" stroke="#090C19" stroke-width="1"/>
    <rect x="13.1" y="13.1" width="1.8" height="1.8" fill="#F9EEDF"/>
    <rect x="12.5" y="5.3" width="3" height="1.8" fill="${color}"/>
    <rect x="12.5" y="20.9" width="3" height="1.8" fill="${color}"/>
  </g>
</svg>`,
    },
    grab: {
        hotspot: [14, 14],
        fallback: "grab",
        svg: (color) => `
<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28" fill="none">
  <defs>
    <filter id="arcr-cur-grab" x="-25%" y="-25%" width="150%" height="150%">
      <feDropShadow dx="0.8" dy="1.4" stdDeviation="1" flood-color="#000000" flood-opacity="0.42" />
    </filter>
  </defs>
  <g filter="url(#arcr-cur-grab)">
    <!-- 4-corner open HUD gimbal brackets -->
    <path d="M5 10V5H10M18 5H23V10M23 18V23H18M10 23H5V18" stroke="#090C19" stroke-width="3.4" stroke-linecap="square"/>
    <path d="M5 10V5H10M18 5H23V10M23 18V23H18M10 23H5V18" stroke="#F9EEDF" stroke-width="1.6" stroke-linecap="square"/>
    <!-- Inner diamond gimbal ring -->
    <polygon points="14,7.8 20.2,14 14,20.2 7.8,14" fill="#090C19"/>
    <polygon points="14,9.2 18.8,14 14,18.8 9.2,14" fill="${color}"/>
    <polygon points="14,11.6 16.4,14 14,16.4 11.6,14" fill="#F9EEDF"/>
  </g>
</svg>`,
    },
    grabbing: {
        hotspot: [14, 14],
        fallback: "grabbing",
        svg: (color) => `
<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28" fill="none">
  <defs>
    <filter id="arcr-cur-grabbing" x="-25%" y="-25%" width="150%" height="150%">
      <feDropShadow dx="0.8" dy="1.4" stdDeviation="1" flood-color="#000000" flood-opacity="0.42" />
    </filter>
  </defs>
  <g filter="url(#arcr-cur-grabbing)">
    <!-- Clamped HUD gimbal brackets -->
    <path d="M7.5 11.5V7.5H11.5M16.5 7.5H20.5V11.5M20.5 16.5V20.5H16.5M11.5 20.5H7.5V16.5" stroke="#090C19" stroke-width="3.6" stroke-linecap="square"/>
    <path d="M7.5 11.5V7.5H11.5M16.5 7.5H20.5V11.5M20.5 16.5V20.5H16.5M11.5 20.5H7.5V16.5" stroke="${color}" stroke-width="1.8" stroke-linecap="square"/>
    <!-- Locked octagonal core -->
    <polygon points="11.5,9.5 16.5,9.5 18.5,11.5 18.5,16.5 16.5,18.5 11.5,18.5 9.5,16.5 9.5,11.5" fill="#090C19"/>
    <polygon points="12,10.5 16,10.5 17.5,12 17.5,16 16,17.5 12,17.5 10.5,16 10.5,12" fill="${color}"/>
    <rect x="12.6" y="12.6" width="2.8" height="2.8" fill="#F9EEDF"/>
  </g>
</svg>`,
    },
    "not-allowed": {
        hotspot: [14, 14],
        fallback: "not-allowed",
        svg: () => `
<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28" fill="none">
  <defs>
    <filter id="arcr-cur-na" x="-25%" y="-25%" width="150%" height="150%">
      <feDropShadow dx="0.8" dy="1.4" stdDeviation="1" flood-color="#000000" flood-opacity="0.42" />
    </filter>
  </defs>
  <g filter="url(#arcr-cur-na)">
    <!-- Chamfered octagonal hazard plate -->
    <polygon points="10,4.5 18,4.5 23.5,10 23.5,18 18,23.5 10,23.5 4.5,18 4.5,10" fill="#090C19" stroke="#090C19" stroke-width="1.2"/>
    <polygon points="10.6,5.8 17.4,5.8 22.2,10.6 22.2,17.4 17.4,22.2 10.6,22.2 5.8,17.4 5.8,10.6" fill="#F9EEDF"/>
    <polygon points="11.2,7.3 16.8,7.3 20.7,11.2 20.7,16.8 16.8,20.7 11.2,20.7 7.3,16.8 7.3,11.2" fill="none" stroke="#E53935" stroke-width="2.2"/>
    <line x1="9.2" y1="9.2" x2="18.8" y2="18.8" stroke="#E53935" stroke-width="2.4" stroke-linecap="square"/>
  </g>
</svg>`,
    },
    help: {
        hotspot: [3, 3],
        fallback: "help",
        svg: (color) => `
<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28" fill="none">
  <defs>
    <filter id="arcr-cur-help" x="-25%" y="-25%" width="150%" height="150%">
      <feDropShadow dx="0.8" dy="1.4" stdDeviation="1" flood-color="#000000" flood-opacity="0.42" />
    </filter>
  </defs>
  <g filter="url(#arcr-cur-help)">
    <!-- Compact recon dart -->
    <path d="M3 3L17.5 8.8L11.5 11L8.5 17L3 14.8V3Z" fill="#090C19" stroke="#090C19" stroke-width="1.1"/>
    <path d="M4.4 4.5L15.4 8.9L10.7 10.6L8.2 15.3L4.4 13.8V4.5Z" fill="#F9EEDF"/>
    <path d="M4.4 4.5L15.4 8.9L10.7 10.6L7.5 7.5L4.4 4.5Z" fill="${color}"/>
    <!-- Chamfered HUD query badge (pure vector question glyph) -->
    <polygon points="15.5,12.5 22.5,12.5 25,15 25,22 22.5,24.5 15.5,24.5 13,22 13,15" fill="#090C19"/>
    <polygon points="16.1,13.6 21.9,13.6 23.9,15.6 23.9,21.4 21.9,23.4 16.1,23.4 14.1,21.4 14.1,15.6" fill="${color}"/>
    <path d="M17.3 16.5C17.3 15.5 18.1 14.9 19.1 14.9C20.1 14.9 20.9 15.5 20.9 16.4C20.9 17.1 20.4 17.6 19.7 18C19.2 18.3 19 18.6 19 19.3V19.6 M19 21.2V22.1" stroke="#F9EEDF" stroke-width="1.7" stroke-linecap="square"/>
  </g>
</svg>`,
    },
    "zoom-in": {
        hotspot: [11, 11],
        fallback: "zoom-in",
        svg: (color) => `
<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28" fill="none">
  <defs>
    <filter id="arcr-cur-zi" x="-25%" y="-25%" width="150%" height="150%">
      <feDropShadow dx="0.8" dy="1.4" stdDeviation="1" flood-color="#000000" flood-opacity="0.42" />
    </filter>
  </defs>
  <g filter="url(#arcr-cur-zi)">
    <!-- Scope handle -->
    <path d="M16.5 16.5L23.5 23.5" stroke="#090C19" stroke-width="4.2" stroke-linecap="square"/>
    <path d="M16.8 16.8L23.2 23.2" stroke="${color}" stroke-width="2" stroke-linecap="square"/>
    <!-- Chamfered octagonal optic housing -->
    <polygon points="8,3.2 14,3.2 18.8,8 18.8,14 14,18.8 8,18.8 3.2,14 3.2,8" fill="#090C19" stroke="#090C19" stroke-width="1"/>
    <polygon points="8.6,4.5 13.4,4.5 17.5,8.6 17.5,13.4 13.4,17.5 8.6,17.5 4.5,13.4 4.5,8.6" fill="#F9EEDF"/>
    <!-- Reticle + crosshair -->
    <path d="M7.5 11H14.5M11 7.5V14.5" stroke="${color}" stroke-width="2.2" stroke-linecap="square"/>
    <rect x="10.2" y="10.2" width="1.6" height="1.6" fill="#090C19"/>
  </g>
</svg>`,
    },
    "zoom-out": {
        hotspot: [11, 11],
        fallback: "zoom-out",
        svg: (color) => `
<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28" fill="none">
  <defs>
    <filter id="arcr-cur-zo" x="-25%" y="-25%" width="150%" height="150%">
      <feDropShadow dx="0.8" dy="1.4" stdDeviation="1" flood-color="#000000" flood-opacity="0.42" />
    </filter>
  </defs>
  <g filter="url(#arcr-cur-zo)">
    <!-- Scope handle -->
    <path d="M16.5 16.5L23.5 23.5" stroke="#090C19" stroke-width="4.2" stroke-linecap="square"/>
    <path d="M16.8 16.8L23.2 23.2" stroke="${color}" stroke-width="2" stroke-linecap="square"/>
    <!-- Chamfered octagonal optic housing -->
    <polygon points="8,3.2 14,3.2 18.8,8 18.8,14 14,18.8 8,18.8 3.2,14 3.2,8" fill="#090C19" stroke="#090C19" stroke-width="1"/>
    <polygon points="8.6,4.5 13.4,4.5 17.5,8.6 17.5,13.4 13.4,17.5 8.6,17.5 4.5,13.4 4.5,8.6" fill="#F9EEDF"/>
    <!-- Reticle - range bar -->
    <path d="M7.5 11H14.5" stroke="${color}" stroke-width="2.2" stroke-linecap="square"/>
  </g>
</svg>`,
    },
};

/**
 * Encodes SVG string to standard Data URI
 */
export function svgToDataUri(svg: string): string {
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.trim())}`;
}

/**
 * Returns the raw data URI for a cursor glyph (useful for UI previews).
 */
export function getThemeCursorDataUri(
    type: ThemeCursorType,
    themeColor: string = DEFAULT_THEME_CURSOR_COLOR
): string {
    const config = CURSOR_CONFIGS[type] ?? CURSOR_CONFIGS.default;
    return svgToDataUri(config.svg(themeColor));
}

/**
 * Returns full CSS cursor value for a cursor type given an accent color
 * Example: `url("data:image/svg+xml...") 3 3, default`
 */
export function getThemeCursorCssValue(
    type: ThemeCursorType,
    themeColor: string = DEFAULT_THEME_CURSOR_COLOR
): string {
    const config = CURSOR_CONFIGS[type];
    if (!config) {
        return "default";
    }
    const svgStr = config.svg(themeColor);
    const dataUri = svgToDataUri(svgStr);
    return `url("${dataUri}") ${config.hotspot[0]} ${config.hotspot[1]}, ${config.fallback}`;
}

/**
 * Returns dictionary of all `--theme-cursor-*` CSS custom properties for an accent color
 */
export function getThemeCursorCssVariables(
    themeColor: string = DEFAULT_THEME_CURSOR_COLOR
): Record<string, string> {
    const variables: Record<string, string> = {};
    for (const key of Object.keys(CURSOR_CONFIGS) as ThemeCursorType[]) {
        variables[`--theme-cursor-${key}`] = getThemeCursorCssValue(key, themeColor);
    }
    return variables;
}

/**
 * Applies dynamic cursor CSS variables to the document element or custom root target
 */
export function applyThemeCursors(
    themeColor: string = DEFAULT_THEME_CURSOR_COLOR,
    target?: HTMLElement
): void {
    if (typeof document === "undefined") {
        return;
    }
    const elem = target || document.documentElement;
    const vars = getThemeCursorCssVariables(themeColor);
    for (const [prop, val] of Object.entries(vars)) {
        elem.style.setProperty(prop, val);
    }
}

/**
 * Removes every `--theme-cursor-*` property, which is how the feature is turned
 * off rather than by rewriting stylesheets.
 */
export function clearThemeCursors(target?: HTMLElement): void {
    if (typeof document === "undefined") {
        return;
    }
    const elem = target || document.documentElement;
    for (const key of Object.keys(CURSOR_CONFIGS) as ThemeCursorType[]) {
        elem.style.removeProperty(`--theme-cursor-${key}`);
    }
}
