"use client";
import { useEffect, type RefObject } from "react";

/**
 * A closed overlay stays in the DOM while its exit animation plays (framer
 * AnimatePresence keeps the last rendered element, aria-modal="true"
 * included). From the moment it closes it is no longer modal: this drops
 * aria-modal on that element, so everything that looks for the top-most
 * [aria-modal="true"] (lib/announce's live region, shortcut gating, tooltip
 * suppression) moves on to the layer below at once instead of writing into a
 * node that is about to be removed.
 *
 * Call it next to useOverlay with the same open flag and the ref placed on the
 * aria-modal element. The next open mounts a fresh element, so nothing needs
 * restoring.
 */
export function useReleaseModalOnExit(isOpen: boolean, ref: RefObject<HTMLElement | null>): void {
    useEffect(() => {
        if (isOpen) return;
        const node = ref.current;
        if (node?.getAttribute("aria-modal") === "true") node.setAttribute("aria-modal", "false");
    }, [isOpen, ref]);
}

export default useReleaseModalOnExit;
