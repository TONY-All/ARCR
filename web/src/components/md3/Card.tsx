import React from "react";
import LocalizedLink from "@/components/LocalizedLink";
import { cn, withOverrides } from "./cn";

/* ==========================================================================
   Card (DESIGN.md 8.2): elevated | filled | outlined.
   - filled (default): dark panel, layer 1, 12 corners
   - outlined:         dark panel with a 1px line
   - elevated:         cream card, 8 corners; a [data-surface="card"] context
                       so the text roles inside flip to dark ink
   Interactive when onClick/href given: the hover glow, no lift or shadow.
   ========================================================================== */

export type CardVariant = "elevated" | "filled" | "outlined";

const CARD_VARIANT: Record<CardVariant, string> = {
    filled: "bg-ar-layer-1 text-ar-fg",
    outlined: "bg-ar-layer-1 text-ar-fg border border-ar-line",
    // Inside the card context --ar-c-bg is the card fill (cream on the dark page,
    // paper white on the light one), and --ar-c-line its 1px edge, shown on the
    // light page only.
    elevated: "bg-ar-bg text-ar-fg shadow-[inset_0_0_0_1px_var(--ar-c-line)] dark:shadow-none",
};

/** Glow ring radius per corner radius: the ring sits 4px out at host radius + 4. */
const GLOW_RADIUS = {
    md: "[--ar-glow-host-radius:var(--ar-radius-md)]",
    lg: "[--ar-glow-host-radius:var(--ar-radius-lg)]",
    xl: "[--ar-glow-host-radius:var(--ar-radius-xl)]",
} as const;

export interface CardStyleOptions {
    variant?: CardVariant;
    interactive?: boolean;
    /**
     * Corner radius. Defaults to the variant's own: 12 for the dark panels, 8 for
     * the cream card. `lg` is the 12 panel radius, `xl` the large 28 block.
     */
    radius?: "md" | "lg" | "xl";
}

function cardRadius(variant: CardVariant, radius?: CardStyleOptions["radius"]): "md" | "lg" | "xl" {
    return radius ?? (variant === "elevated" ? "md" : "lg");
}

export function cardClassName({ variant = "filled", interactive, radius }: CardStyleOptions = {}) {
    const r = cardRadius(variant, radius);
    return cn(
        // A glow host must not clip: the ring is drawn 4px outside the card.
        "relative block",
        !interactive && "overflow-hidden",
        r === "md" ? "rounded-ar-md" : r === "lg" ? "rounded-ar-lg" : "rounded-ar-xl",
        CARD_VARIANT[variant],
        interactive && cn("ar-glow focus-ring cursor-pointer text-left", GLOW_RADIUS[r]),
    );
}

/** The cream card re-declares the text roles for its subtree (DESIGN.md 2.4). */
function surfaceAttr(variant: CardVariant | undefined): { "data-surface"?: "card" } {
    return variant === "elevated" ? { "data-surface": "card" } : {};
}

const GlowFx = () => <span className="ar-glow-fx" aria-hidden="true" />;

type CardBaseProps = CardStyleOptions & { className?: string; children?: React.ReactNode };

export type CardProps =
    | (CardBaseProps & { href: string; onClick?: never } & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href">)
    | (CardBaseProps & { href?: undefined; onClick: React.MouseEventHandler<HTMLButtonElement> } & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "onClick">)
    | (CardBaseProps & { href?: undefined; onClick?: undefined } & React.HTMLAttributes<HTMLDivElement>);

export function Card(props: CardProps) {
    const { variant, radius, className, children } = props;
    if (props.href !== undefined) {
        const { href, variant: _v, radius: _r, interactive: _i, className: _c, children: _ch, ...rest } = props;
        return (
            <LocalizedLink
                href={href}
                className={withOverrides(cardClassName({ variant, radius, interactive: true }), className)}
                {...surfaceAttr(variant)}
                {...rest}
            >
                {children}
                <GlowFx />
            </LocalizedLink>
        );
    }
    if (props.onClick !== undefined) {
        const { variant: _v, radius: _r, interactive: _i, className: _c, children: _ch, href: _h, type, ...rest } = props as CardBaseProps &
            React.ButtonHTMLAttributes<HTMLButtonElement> & { href?: undefined };
        return (
            <button
                type={type ?? "button"}
                className={withOverrides(cardClassName({ variant, radius, interactive: true }), "w-full", className)}
                {...surfaceAttr(variant)}
                {...rest}
            >
                {children}
                <GlowFx />
            </button>
        );
    }
    const { variant: _v, radius: _r, interactive, className: _c, children: _ch, href: _h, onClick: _o, ...rest } = props as CardBaseProps &
        React.HTMLAttributes<HTMLDivElement> & { href?: undefined; onClick?: undefined };
    return (
        <div className={withOverrides(cardClassName({ variant, radius, interactive }), className)} {...surfaceAttr(variant)} {...rest}>
            {children}
            {interactive && <GlowFx />}
        </div>
    );
}

/* ==========================================================================
   Surface: plain container on the layer ladder (DESIGN.md 2.3), no card
   semantics. Use for page sections, panels and grouped content.
   ========================================================================== */

export type SurfaceTone = "card" | "lowest" | "low" | "default" | "high" | "highest" | "surface";

const SURFACE_TONE: Record<SurfaceTone, string> = {
    surface: "bg-ar-bg",
    // The default data-page panel: layer 1 edged by a faint line.
    card: "bg-ar-layer-1 border border-ar-line-faint",
    lowest: "bg-ar-bg",
    low: "bg-ar-layer-1",
    default: "bg-ar-layer-2",
    high: "bg-ar-layer-3",
    highest: "bg-ar-layer-4",
};

export interface SurfaceProps extends React.HTMLAttributes<HTMLElement> {
    tone?: SurfaceTone;
    /** Corner radius token. */
    radius?: "none" | "sm" | "md" | "lg" | "lg-inc" | "xl" | "xl-inc";
    elevation?: 0 | 1 | 2 | 3;
    as?: "div" | "section" | "aside" | "header" | "footer" | "article" | "nav";
}

/* The MD3 radius names mapped onto the ARC ladder (DESIGN.md 4.1). */
const RADIUS: Record<NonNullable<SurfaceProps["radius"]>, string> = {
    none: "",
    sm: "rounded-ar-md",
    md: "rounded-ar-md",
    lg: "rounded-ar-lg",
    "lg-inc": "rounded-ar-pill",
    xl: "rounded-ar-lg",
    "xl-inc": "rounded-ar-lg",
};

/* Almost no shadows (DESIGN.md 6.2): only raised surfaces get the overlay halo. */
const ELEVATION = ["", "", "shadow-ar-overlay", "shadow-ar-overlay"] as const;

export function Surface({ tone = "low", radius = "lg", elevation = 0, as: Tag = "div", className, ...rest }: SurfaceProps) {
    return <Tag className={withOverrides(SURFACE_TONE[tone], "text-ar-fg", RADIUS[radius], ELEVATION[elevation], className)} {...rest} />;
}

export default Card;
