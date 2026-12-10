"use client";

import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion, type Transition } from "framer-motion";
import { useI18n } from "@/contexts/I18nContext";
import { useSnackbar } from "@/contexts/SnackbarContext";
import { copyImageFromUrl, saveImageFromUrl } from "@/lib/imageActions";
import { arEaseStandard, arTween, reducedMotionFade } from "@/lib/motion";
import { Banner, IconButton, LoadingIndicator, cn } from "@/components/md3";
import { useDelayedFlag } from "@/components/md3/Progress";
import { mdCheck, mdClose, mdContentCopy, mdDownload } from "@/components/md3/icons";
import { OverlayParentContext, useOverlay } from "@/components/md3/useOverlay";
import { useReleaseModalOnExit } from "@/components/md3/useReleaseModalOnExit";

/* ==========================================================================
   Image preview (DESIGN.md 8.8): a full-screen layer over a 92% page-color
   scrim with a 20px blur. The title sits top left, the image is centered
   without a frame (8px corners), and the actions are ghost round buttons in a
   pill toolbar centered at the bottom. Same overlay stack as Dialog
   (useOverlay: focus trap, scroll lock, Escape and Back close the top layer).
   Feedback (design system README 13):
   - Busy: the button stays mounted and focused, marked aria-busy; after
     300ms its icon gives way to the LoadingIndicator.
   - Success: a tier-2 snackbar (label "Copied" / "Download started", the
     image title, a thumbnail tile), announced by the snackbar channel; the
     button shows a check for --ar-dur-confirm (1.5s).
   - Failure: an inline error banner with the next step, announced once
     (role=alert) and kept until the next attempt or close.
   ========================================================================== */

/** Exit mirrors the entry at 2/3 of its duration. */
const exitTransition: Transition = { type: "tween", duration: 0.2, ease: arEaseStandard };
/** Reduced motion: the layer appears and disappears at once. */
const instant: Transition = { duration: 0 };
/** How long a button keeps its success check (--ar-dur-confirm, README 11.1). */
const CONFIRM_MS = 1500;

type ImageAction = "copy" | "save";

interface ImagePreviewModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    imageUrl: string;
    alt: string;
    fileName: string;
    /** Kept for API compatibility: the preview is always full screen now. */
    size?: "sm" | "md" | "lg" | "xl";
}

/** The snackbar's leading tile: the image on the light checkerboard used by the stage. */
function Thumbnail({ src }: { src: string }) {
    return (
        <img
            src={src}
            alt=""
            aria-hidden="true"
            className="size-[calc(56px*var(--ar-scale))] rounded-ar-sm bg-[repeating-conic-gradient(var(--ar-primary)_0_25%,var(--ar-secondary-pale)_0_50%)] bg-[length:12px_12px] object-contain p-1"
        />
    );
}

/** A toolbar action: always mounted, aria-busy while working, spinner after the delay. */
function ToolbarAction({
    icon,
    label,
    busyLabel,
    busy,
    succeeded,
    onActivate,
}: {
    icon: string;
    label: string;
    busyLabel: string;
    busy: boolean;
    succeeded: boolean;
    onActivate: () => void;
}) {
    const showSpinner = useDelayedFlag(busy);
    return (
        <span className="relative inline-flex">
            <IconButton
                icon={succeeded && !busy ? mdCheck : icon}
                onClick={onActivate}
                label={busy ? busyLabel : label}
                tooltip={label}
                aria-busy={busy || undefined}
                className={cn(succeeded && !busy && "text-ar-accent-text", showSpinner && "[&>svg]:opacity-0")}
            />
            {showSpinner && (
                <span aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <LoadingIndicator size={20} delayMs={0} />
                </span>
            )}
        </span>
    );
}

export default function ImagePreviewModal({
    isOpen,
    onClose,
    title,
    imageUrl,
    alt,
    fileName,
}: ImagePreviewModalProps) {
    const { t } = useI18n();
    const snackbar = useSnackbar();
    const titleId = useId();
    const reduced = useReducedMotion();
    const { mounted, close, overlayRef, overlayContext, onFocusCapture } = useOverlay(isOpen, onClose);
    useReleaseModalOnExit(isOpen, overlayRef);
    const [busy, setBusy] = useState<ImageAction | null>(null);
    const [succeeded, setSucceeded] = useState<ImageAction | null>(null);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    // The running action, read synchronously so a second press while busy is ignored
    // (the buttons stay enabled so keyboard focus never drops out of the toolbar).
    const busyRef = useRef<ImageAction | null>(null);
    const confirmTimerRef = useRef<number | null>(null);

    const clearConfirmTimer = useCallback(() => {
        if (confirmTimerRef.current) {
            window.clearTimeout(confirmTimerRef.current);
            confirmTimerRef.current = null;
        }
    }, []);

    useEffect(() => clearConfirmTimer, [clearConfirmTimer]);

    useEffect(() => {
        if (!isOpen) {
            busyRef.current = null;
            setErrorMessage(null);
            setBusy(null);
            setSucceeded(null);
            clearConfirmTimer();
        }
    }, [isOpen, clearConfirmTimer]);

    const run = useCallback(
        async (action: ImageAction) => {
            if (busyRef.current) return;
            busyRef.current = action;
            setBusy(action);
            setErrorMessage(null);
            setSucceeded(null);
            clearConfirmTimer();
            try {
                if (action === "copy") {
                    await copyImageFromUrl(imageUrl);
                } else {
                    await saveImageFromUrl(imageUrl, fileName);
                }
                setSucceeded(action);
                confirmTimerRef.current = window.setTimeout(() => setSucceeded(null), CONFIRM_MS);
                snackbar.show({
                    key: "image-preview-action",
                    label: t(action === "copy" ? "feedback.copied" : "feedback.downloadStarted"),
                    title: title || fileName,
                    tile: <Thumbnail src={imageUrl} />,
                });
            } catch {
                setErrorMessage(t(action === "copy" ? "common.imageActions.copyFailedUseSave" : "common.imageActions.saveFailed"));
            } finally {
                busyRef.current = null;
                setBusy(null);
            }
        },
        [clearConfirmTimer, fileName, imageUrl, snackbar, t, title],
    );

    // Ghost round buttons in a pill toolbar centered at the bottom (DESIGN.md 8.8).
    const toolbar = (
        <div className="pointer-events-auto flex items-center gap-1 rounded-ar-pill border border-ar-line-faint bg-ar-panel p-1 shadow-ar-overlay">
            <ToolbarAction
                icon={mdContentCopy}
                label={t("common.imageActions.copyImage")}
                busyLabel={t("common.imageActions.copying")}
                busy={busy === "copy"}
                succeeded={succeeded === "copy"}
                onActivate={() => void run("copy")}
            />
            <ToolbarAction
                icon={mdDownload}
                label={t("common.imageActions.saveImage")}
                busyLabel={t("common.imageActions.saving")}
                busy={busy === "save"}
                succeeded={succeeded === "save"}
                onActivate={() => void run("save")}
            />
            <span aria-hidden="true" className="mx-1 h-5 w-px shrink-0 bg-ar-line" />
            <IconButton icon={mdClose} onClick={close} label={t("common.md3.close")} />
        </div>
    );

    if (!mounted) return null;

    return createPortal(
        <OverlayParentContext.Provider value={overlayContext}>
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[200] isolate">
                    {/* Full-screen scrim: page color at 92% with a 20px blur. */}
                    <motion.div
                        className="absolute inset-0 bg-ar-scrim backdrop-blur-ar-fullscreen"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0, transition: reduced ? reducedMotionFade : exitTransition }}
                        transition={reduced ? reducedMotionFade : arTween}
                        onClick={close}
                    />
                    {/* The layer lets clicks through to the scrim; only its controls and the image take them. */}
                    <motion.div
                        ref={overlayRef}
                        onFocusCapture={onFocusCapture}
                        role="dialog"
                        aria-modal="true"
                        tabIndex={-1}
                        aria-labelledby={titleId}
                        className="pointer-events-none relative flex h-full w-full flex-col text-ar-fg outline-none"
                        initial={reduced ? { opacity: 0 } : { opacity: 0, y: 24 }}
                        animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0 }}
                        exit={reduced ? { opacity: 0 } : { opacity: 0, y: 24, transition: exitTransition }}
                        transition={reduced ? instant : arTween}
                    >
                        <div className="flex shrink-0 items-center px-4 pb-3 pt-[max(1rem,env(safe-area-inset-top))] sm:px-6">
                            <h2 id={titleId} className="min-w-0 flex-1 truncate type-ar-h5 text-ar-fg">
                                {title}
                            </h2>
                        </div>

                        <div className="flex min-h-0 flex-1 items-center justify-center px-4 sm:px-6">
                            {/* Light checkerboard: transparent artwork (dark logos, icons) stays visible on the dark stage. */}
                            <img
                                src={imageUrl}
                                alt={alt}
                                className="pointer-events-auto max-h-full max-w-full rounded-ar-md bg-[repeating-conic-gradient(var(--ar-primary)_0_25%,var(--ar-secondary-pale)_0_50%)] bg-[length:16px_16px] object-contain p-2"
                            />
                        </div>

                        <div className="flex shrink-0 flex-col items-center gap-3 px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-4 sm:px-6">
                            {errorMessage && (
                                <div className="pointer-events-auto w-full max-w-lg">
                                    <Banner tone="error" live>
                                        {errorMessage}
                                    </Banner>
                                </div>
                            )}
                            {toolbar}
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
        </OverlayParentContext.Provider>,
        document.body,
    );
}
