"use client";

import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion, type Transition } from "framer-motion";
import { useI18n } from "@/contexts/I18nContext";
import { copyImageFromUrl, saveImageFromUrl } from "@/lib/imageActions";
import { arEaseStandard, arTween, reducedMotionFade } from "@/lib/motion";
import { Banner, CircularProgress, IconButton } from "@/components/md3";
import { mdCheck, mdClose, mdContentCopy, mdDownload } from "@/components/md3/icons";
import { OverlayParentContext, useOverlay } from "@/components/md3/useOverlay";

/* ==========================================================================
   Image preview (DESIGN.md 8.8): a full-screen layer over a 92% page-color
   scrim with a 20px blur. The title sits top left, the image is centered
   without a frame (8px corners), and the actions are ghost round buttons in a
   pill toolbar centered at the bottom. Same overlay stack as Dialog
   (useOverlay: focus trap, scroll lock, Escape and Back close the top layer).
   ========================================================================== */

/** Exit mirrors the entry at 2/3 of its duration. */
const exitTransition: Transition = { type: "tween", duration: 0.2, ease: arEaseStandard };
/** Reduced motion: the layer appears and disappears at once. */
const instant: Transition = { duration: 0 };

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

export default function ImagePreviewModal({
    isOpen,
    onClose,
    title,
    imageUrl,
    alt,
    fileName,
}: ImagePreviewModalProps) {
    const { t } = useI18n();
    const titleId = useId();
    const reduced = useReducedMotion();
    const { mounted, close, overlayRef, overlayContext, onFocusCapture } = useOverlay(isOpen, onClose);
    const [isCopying, setIsCopying] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [copySuccess, setCopySuccess] = useState(false);
    const [saveSuccess, setSaveSuccess] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [saveClickCount, setSaveClickCount] = useState(0);
    const copyResetTimerRef = useRef<number | null>(null);
    const saveResetTimerRef = useRef<number | null>(null);

    useEffect(() => {
        return () => {
            if (copyResetTimerRef.current) {
                window.clearTimeout(copyResetTimerRef.current);
            }
            if (saveResetTimerRef.current) {
                window.clearTimeout(saveResetTimerRef.current);
            }
        };
    }, []);

    useEffect(() => {
        if (!isOpen) {
            setErrorMessage(null);
            setIsCopying(false);
            setIsSaving(false);
            setCopySuccess(false);
            setSaveSuccess(false);
            setSaveClickCount(0);
            if (copyResetTimerRef.current) {
                window.clearTimeout(copyResetTimerRef.current);
                copyResetTimerRef.current = null;
            }
            if (saveResetTimerRef.current) {
                window.clearTimeout(saveResetTimerRef.current);
                saveResetTimerRef.current = null;
            }
        }
    }, [isOpen]);

    const handleCopy = useCallback(async () => {
        setIsCopying(true);
        setErrorMessage(null);
        setCopySuccess(false);
        try {
            await copyImageFromUrl(imageUrl);
            setCopySuccess(true);
            if (copyResetTimerRef.current) {
                window.clearTimeout(copyResetTimerRef.current);
            }
            copyResetTimerRef.current = window.setTimeout(() => {
                setCopySuccess(false);
            }, 1800);
        } catch {
            setErrorMessage(t("common.imageActions.copyFailedUseSave"));
        } finally {
            setIsCopying(false);
        }
    }, [imageUrl, t]);

    const handleSave = useCallback(async () => {
        setIsSaving(true);
        setErrorMessage(null);
        setSaveSuccess(false);
        setSaveClickCount((prev) => prev + 1);
        try {
            await saveImageFromUrl(imageUrl, fileName);
            setSaveSuccess(true);
            if (saveResetTimerRef.current) {
                window.clearTimeout(saveResetTimerRef.current);
            }
            saveResetTimerRef.current = window.setTimeout(() => {
                setSaveSuccess(false);
            }, 1800);
        } catch {
            setErrorMessage(t("common.imageActions.saveFailed"));
        } finally {
            setIsSaving(false);
        }
    }, [fileName, imageUrl, t]);

    const copyIcon = copySuccess && !isCopying ? mdCheck : mdContentCopy;
    const saveIcon = saveSuccess && !isSaving ? mdCheck : mdDownload;

    // Ghost round buttons in a pill toolbar centered at the bottom (DESIGN.md 8.8).
    const toolbar = (
        <div className="pointer-events-auto flex items-center gap-1 rounded-ar-pill border border-ar-line-faint bg-ar-panel p-1 shadow-ar-overlay">
            {isCopying ? (
                <span className="inline-flex size-11 items-center justify-center" aria-label={t("common.imageActions.copying")}>
                    <CircularProgress size={20} strokeWidth={2} />
                </span>
            ) : (
                <IconButton
                    icon={copyIcon}
                    onClick={handleCopy}
                    disabled={isSaving}
                    label={t("common.imageActions.copyImage")}
                    title={copySuccess ? t("common.imageActions.copySuccess") : t("common.imageActions.copyImage")}
                    className={copySuccess ? "text-ar-accent-text" : undefined}
                />
            )}
            {isSaving ? (
                <span className="inline-flex size-11 items-center justify-center" aria-label={t("common.imageActions.saving")}>
                    <CircularProgress size={20} strokeWidth={2} />
                </span>
            ) : (
                <IconButton
                    icon={saveIcon}
                    onClick={handleSave}
                    disabled={isCopying}
                    label={t("common.imageActions.saveImage")}
                    title={saveSuccess ? t("common.imageActions.saveSuccess") : t("common.imageActions.saveImage")}
                    className={saveSuccess ? "text-ar-accent-text" : undefined}
                />
            )}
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
                            {(saveClickCount >= 2 || errorMessage) && (
                                <div className="pointer-events-auto w-full max-w-lg space-y-3">
                                    {saveClickCount >= 2 && (
                                        <Banner tone="info">
                                            {t("common.imageActions.downloadHintPrefix")}<strong className="type-emphasized">{t("common.imageActions.downloadHintAction")}</strong>{t("common.imageActions.downloadHintSuffix")}
                                            <a href="https://www.google.com/chrome/" target="_blank" rel="noopener noreferrer" className="ml-1 underline">Chrome</a>
                                            <span className="mx-0.5">/</span>
                                            <a href="https://www.firefox.com/" target="_blank" rel="noopener noreferrer" className="underline">Firefox</a>
                                        </Banner>
                                    )}
                                    {errorMessage && <Banner tone="error">{errorMessage}</Banner>}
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
