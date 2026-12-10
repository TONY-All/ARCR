"use client";
import React from "react";
import { Dialog, type DialogInitialFocus } from "@/components/md3/Dialog";

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    /** Supporting line under the headline. */
    subtitle?: React.ReactNode;
    children: React.ReactNode;
    /** Modal width preset. Default: "md" */
    size?: "sm" | "md" | "lg" | "xl";
    /** Optional action buttons shown in header, left of close */
    headerActions?: React.ReactNode;
    /** Optional footer actions, shown in the dark button bar pinned under the scrolling content. Mark the primary one with data-primary. */
    actions?: React.ReactNode;
    /**
     * With `actions`: lead the button bar with a ghost "Back" button (Esc
     * keycap while the keyboard is in use). Default true; pass false when the
     * actions already include a cancel / back button.
     */
    showBack?: boolean;
    /** Where focus lands on open (see Dialog). */
    initialFocus?: DialogInitialFocus;
    /** Whether to sync modal open state to browser history. Default: true */
    syncHistory?: boolean;
}

/**
 * Shared modal: a thin wrapper over the two-part `Dialog` (DESIGN.md 8.8).
 * The cream top scrolls when the content is long; `actions`, when given, sit
 * in the dark button bar that stays at the bottom. Full-screen on compact
 * windows for the larger presets.
 *
 * Closing follows the confirm-dialog layout (README 10.7, gap OVL-15): a
 * modal with a button bar has no ×; the bar starts with a ghost "Back"
 * button instead. Without a button bar the header keeps its × button.
 * Esc, Back and the scrim close it either way.
 */
export default function Modal({
    isOpen,
    onClose,
    title,
    subtitle,
    children,
    size = "md",
    headerActions,
    actions,
    showBack = true,
    initialFocus,
    syncHistory = true,
}: ModalProps) {
    const hasActions = Boolean(actions);
    return (
        <Dialog
            isOpen={isOpen}
            onClose={onClose}
            title={title}
            supportingText={subtitle}
            size={size}
            headerActions={headerActions}
            actions={actions}
            backAction={hasActions && showBack}
            initialFocus={initialFocus}
            syncHistory={syncHistory}
            fullscreenOnMobile={size === "lg" || size === "xl"}
        >
            {children}
        </Dialog>
    );
}
