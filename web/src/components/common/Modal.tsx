"use client";
import React from "react";
import { Dialog } from "@/components/md3/Dialog";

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
    /** Optional footer actions, shown in the dark button bar pinned under the scrolling content. */
    actions?: React.ReactNode;
    /** Whether to sync modal open state to browser history. Default: true */
    syncHistory?: boolean;
}

/**
 * Shared modal: a thin wrapper over the two-part `Dialog` (DESIGN.md 8.8).
 * The cream top scrolls when the content is long; `actions`, when given, sit
 * in the dark button bar that stays at the bottom. Full-screen on compact
 * windows for the larger presets.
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
    syncHistory = true,
}: ModalProps) {
    return (
        <Dialog
            isOpen={isOpen}
            onClose={onClose}
            title={title}
            supportingText={subtitle}
            size={size}
            headerActions={headerActions}
            actions={actions}
            syncHistory={syncHistory}
            showClose
            fullscreenOnMobile={size === "lg" || size === "xl"}
        >
            {children}
        </Dialog>
    );
}
