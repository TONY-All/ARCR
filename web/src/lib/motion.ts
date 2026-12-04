/**
 * Motion presets for Framer Motion, following the ARC motion rules
 * (DESIGN.md 7): one smoothstep curve, no springs, no overshoot.
 * The MD3-era export names are kept so call sites do not change; every one of
 * them is now a 300ms smoothstep tween, except `springMomentum`, which still
 * hands a finger's release velocity to a spring (bottom sheet flicks).
 * Honour prefers-reduced-motion via getMotionTransition({ reducedMotion }).
 */

import type { Transition } from "framer-motion";

/** Smoothstep: the only easing curve (framer-motion bezier array). */
export const arEaseStandard = [0.333, 0, 0.667, 1] as const;
/** Emphasis: a slight settle, only for 0.8 → 1 scale-ins. */
export const arEaseEmphasis = [0.333, 1.1, 0.667, 1] as const;

/** Panels, drawers, dialogs, menus: 300ms smoothstep. */
export const arTween: Transition = { type: "tween", duration: 0.3, ease: arEaseStandard };

/* ------------------------------------------------------------------------
 * Former Material 3 Expressive spring tokens, now all the standard tween.
 * ---------------------------------------------------------------------- */
export const md3SpatialFast: Transition = arTween;
export const md3SpatialDefault: Transition = arTween;
export const md3SpatialSlow: Transition = arTween;
export const md3EffectsFast: Transition = arTween;
export const md3EffectsDefault: Transition = arTween;
export const md3EffectsSlow: Transition = arTween;

/** Former M3 easing curves: all smoothstep now. */
export const md3EasingEmphasizedDecelerate = arEaseStandard;
export const md3EasingEmphasizedAccelerate = arEaseStandard;
export const md3EasingStandard = arEaseStandard;

/* Legacy preset names, backed by the standard tween. */

/** Menus, modals, chrome, toggles */
export const springSnappy: Transition = arTween;

/** Large panels / layout shifts */
export const springSoft: Transition = arTween;

/** Sheet / drawer */
export const springSheet: Transition = arTween;

/** Momentum / flick handoff: still a spring, it carries the release velocity. */
export const springMomentum: Transition = {
  type: "spring",
  bounce: 0.2,
  duration: 0.4,
};

/** Instant press highlight (CSS-friendly ms) */
export const pressDurationMs = 100;

/** Opacity cross-fade when prefers-reduced-motion */
export const reducedMotionFade: Transition = {
  type: "tween",
  duration: 0.18,
  ease: arEaseStandard,
};

export type MotionPresetName = "snappy" | "soft" | "sheet" | "momentum" | "spatialFast" | "spatial" | "spatialSlow" | "effects";

/**
 * Filter drawer enter/exit — slides in from the left edge with a short
 * horizontal offset. Kept subtle (14px) because the drawer is a docked panel at
 * `lg` and up, where a large travel distance would read as a layout glitch
 * rather than a transition. Exit mirrors the entry at 2/3 of its duration.
 */
export const filterDrawerVariants = {
  initial: { opacity: 0, x: -14 },
  animate: { opacity: 1, x: 0, transition: md3SpatialDefault },
  exit: { opacity: 0, x: -10, transition: { type: "tween", duration: 0.2, ease: arEaseStandard } },
} as const;
const PRESETS: Record<MotionPresetName, Transition> = {
  snappy: springSnappy,
  soft: springSoft,
  sheet: springSheet,
  momentum: springMomentum,
  spatialFast: md3SpatialFast,
  spatial: md3SpatialDefault,
  spatialSlow: md3SpatialSlow,
  effects: md3EffectsDefault,
};

/** Pick a preset; falls back to reduced-motion fade when requested. Velocity only applies to springs. */
export function getMotionTransition(
  name: MotionPresetName = "snappy",
  options?: { reducedMotion?: boolean; velocity?: number }
): Transition {
  if (options?.reducedMotion) {
    return reducedMotionFade;
  }
  const base = PRESETS[name] ?? springSnappy;
  if (base.type === "spring" && typeof options?.velocity === "number" && Number.isFinite(options.velocity)) {
    return { ...base, velocity: options.velocity };
  }
  return base;
}

/**
 * Apple scroll-style momentum projection (exponential decay).
 * Returns how far motion would coast from release velocity (px).
 */
export function projectMomentum(
  initialVelocityPxPerSec: number,
  decelerationRate = 0.998
): number {
  if (!Number.isFinite(initialVelocityPxPerSec) || decelerationRate >= 1 || decelerationRate <= 0) {
    return 0;
  }
  return ((initialVelocityPxPerSec / 1000) * decelerationRate) / (1 - decelerationRate);
}

/** Rubber-band resistance past a boundary (Apple sample form). */
export function rubberband(
  overshoot: number,
  dimension: number,
  constant = 0.55
): number {
  if (!dimension) return 0;
  return (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot));
}
