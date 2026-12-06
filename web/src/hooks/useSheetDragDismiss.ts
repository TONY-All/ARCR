"use client";
import { useCallback, type RefObject } from "react";
import { animate, useMotionValue, type MotionValue, type PanInfo } from "framer-motion";
import { arSnapBack } from "@/lib/motion";

/**
 * Swipe-down-to-dismiss for bottom sheets (BottomSheet, the compact
 * FilterDrawer), shared so both behave the same (gaps OVL-12, MOT-5):
 *
 * - Dismiss when the sheet is pulled down further than min(120px, 25% of its
 *   height), or flicked down faster than 500px/s.
 * - Otherwise it settles back with a 250ms smoothstep tween (arSnapBack), never
 *   a spring or inertia (README 11.2 rule 1): dragMomentum is off, and the
 *   snap-back framer starts towards the constraint is replaced by the tween.
 * - Upward drags are blocked; downward drags meet a 0.6 elastic resistance.
 *
 * Spread `dragProps` on the sheet's motion element. The returned `y` motion
 * value is bound through `style`, so the sheet's own enter / exit animations
 * (y: "100%" ↔ 0) drive the same value the drag does.
 */

/** Pull distance that always dismisses, in px. */
const DISMISS_OFFSET_PX = 120;
/** Share of the sheet height that dismisses when that is shorter than DISMISS_OFFSET_PX. */
const DISMISS_OFFSET_RATIO = 0.25;
/** Downward flick speed that dismisses regardless of distance, in px/s. */
const DISMISS_VELOCITY = 500;

const DRAG_CONSTRAINTS = { top: 0, bottom: 0 } as const;
const DRAG_ELASTIC = { top: 0, bottom: 0.6 } as const;

export interface UseSheetDragDismissOptions {
    /** The sheet element, measured on release for the 25% threshold. */
    panelRef: RefObject<HTMLElement | null>;
    /** Called when a drag ends past the threshold (usually the overlay's close). */
    onDismiss: () => void;
    /** Turn dragging off (reduced motion, non-sheet presentations). */
    disabled?: boolean;
}

export interface SheetDragProps {
    drag: "y" | false;
    dragConstraints: { top: number; bottom: number };
    dragElastic: { top: number; bottom: number };
    dragMomentum: false;
    onDragEnd: (event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => void;
    style: { y: MotionValue<number | string> };
}

export interface UseSheetDragDismissResult {
    y: MotionValue<number | string>;
    dragProps: SheetDragProps;
}

/** True when a released drag should dismiss a sheet `height` px tall. */
export function shouldDismissSheet(offsetY: number, velocityY: number, height: number): boolean {
    const threshold = height > 0 ? Math.min(DISMISS_OFFSET_PX, height * DISMISS_OFFSET_RATIO) : DISMISS_OFFSET_PX;
    return offsetY > threshold || velocityY > DISMISS_VELOCITY;
}

export function useSheetDragDismiss({ panelRef, onDismiss, disabled = false }: UseSheetDragDismissOptions): UseSheetDragDismissResult {
    const y = useMotionValue<number | string>(0);

    const onDragEnd = useCallback(
        (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
            const height = panelRef.current?.getBoundingClientRect().height ?? 0;
            if (shouldDismissSheet(info.offset.y, info.velocity.y, height)) {
                onDismiss();
                return;
            }
            // Starting a new animation on the value stops framer's own
            // constraint snap-back, so the sheet glides home on the ARC tween.
            animate(y, 0, arSnapBack);
        },
        [onDismiss, panelRef, y],
    );

    return {
        y,
        dragProps: {
            drag: disabled ? false : "y",
            dragConstraints: DRAG_CONSTRAINTS,
            dragElastic: DRAG_ELASTIC,
            dragMomentum: false,
            onDragEnd,
            style: { y },
        },
    };
}

export default useSheetDragDismiss;
