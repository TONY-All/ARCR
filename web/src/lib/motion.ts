/**
 * Motion presets for Framer Motion, following the ARC motion rules
 * (DESIGN.md 7): one smoothstep curve, no springs, no overshoot.
 * The MD3-era export names are kept so call sites do not change; every one of
 * them is now a 300ms smoothstep tween.
 * Honour prefers-reduced-motion via getMotionTransition({ reducedMotion }).
 */

import type { Transition } from "framer-motion";

/** Smoothstep: the only easing curve (framer-motion bezier array). */
export const arEaseStandard = [0.333, 0, 0.667, 1] as const;
/** Emphasis: a slight settle, only for 0.8 → 1 scale-ins. */
export const arEaseEmphasis = [0.333, 1.1, 0.667, 1] as const;

/** Panels, drawers, dialogs, menus: 300ms smoothstep. */
export const arTween: Transition = { type: "tween", duration: 0.3, ease: arEaseStandard };

/**
 * A dragged sheet that was not pulled far or fast enough to dismiss settles
 * back: 250ms smoothstep, no spring (README 11.2 rule 1).
 */
export const arSnapBack: Transition = { type: "tween", duration: 0.25, ease: arEaseStandard };

/** Hold to confirm: a linear 0.8s fill (README 10.3; --ar-dur-hold in CSS). */
export const HOLD_MS = 800;
/** Released early, the hold progress rolls back to 0 in 0.1s (--ar-dur-hold-rollback). */
export const HOLD_ROLLBACK_MS = 100;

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

/** Instant press highlight (CSS-friendly ms) */
export const pressDurationMs = 100;

/** Opacity cross-fade when prefers-reduced-motion */
export const reducedMotionFade: Transition = {
  type: "tween",
  duration: 0.18,
  ease: arEaseStandard,
};

export type MotionPresetName = "snappy" | "soft" | "sheet" | "spatialFast" | "spatial" | "spatialSlow" | "effects";

const PRESETS: Record<MotionPresetName, Transition> = {
  snappy: springSnappy,
  soft: springSoft,
  sheet: springSheet,
  spatialFast: md3SpatialFast,
  spatial: md3SpatialDefault,
  spatialSlow: md3SpatialSlow,
  effects: md3EffectsDefault,
};

/** Pick a preset; falls back to reduced-motion fade when requested. */
export function getMotionTransition(
  name: MotionPresetName = "snappy",
  options?: { reducedMotion?: boolean }
): Transition {
  if (options?.reducedMotion) {
    return reducedMotionFade;
  }
  return PRESETS[name] ?? springSnappy;
}
