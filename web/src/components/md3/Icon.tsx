import React from "react";
import { withOverrides } from "./cn";

export interface IconProps extends Omit<React.SVGProps<SVGSVGElement>, "children"> {
    /** Path data from `@/components/md3/icons` (Material Symbols Rounded), or a game texture URL. */
    path: string;
    /** Size in px (default 24). ARC uses 16 / 20 / 24 / 28 / 32 only (DESIGN.md 10). */
    size?: number;
    /** Accessible label. When omitted the icon is decorative (aria-hidden). */
    label?: string;
}

/**
 * Material Symbols Rounded icon rendered as inline SVG (SSR-safe, no icon font).
 * Single color: it follows `currentColor`, so set the color on the icon or its
 * host with an ARC role (text-ar-fg, text-ar-control-fg …). Selected states do
 * not swap in a filled glyph; they show through the frame and text color.
 */
export function Icon({ path, size = 24, label, className, style, ...rest }: IconProps) {
    // Game textures (icons.ts maps most names to /assets/ui/icons/*.webp): drawn as a
    // mask so they still follow currentColor; "#flip" mirrors the texture.
    if (path.startsWith("/")) {
        const [src, flag] = path.split("#");
        return (
            <span
                aria-hidden={label ? undefined : true}
                role={label ? "img" : undefined}
                aria-label={label}
                className={withOverrides("ar-game-icon shrink-0", className)}
                style={{
                    width: size,
                    height: size,
                    ["--ar-game-icon" as string]: `url("${src}")`,
                    ...(flag === "flip" ? { transform: "scaleX(-1)" } : null),
                    ...(style as React.CSSProperties),
                }}
            />
        );
    }
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 -960 960 960"
            width={size}
            height={size}
            fill="currentColor"
            aria-hidden={label ? undefined : true}
            role={label ? "img" : undefined}
            aria-label={label}
            focusable="false"
            className={withOverrides("shrink-0", className)}
            {...rest}
        >
            <path d={path} />
        </svg>
    );
}

export default Icon;
