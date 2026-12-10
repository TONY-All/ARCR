"use client";
import React, { useRef } from "react";
import { useI18n } from "@/contexts/I18nContext";
import { Button } from "./Button";
import { Dialog } from "./Dialog";
import { HoldButton } from "./HoldButton";
import { KeyHint } from "./KeyHint";

/* ==========================================================================
   Confirm dialog (README 10.7, 15.4; GUIDELINES 9; gap DLG-1)
   - A question as the title ("Reset all settings?"), the consequence as the
     body, plus "This action cannot be undone." when `irreversible`.
   - Two equal buttons, 24 apart (Dialog equalActions): the ghost cancel on
     the left, the primary on the right; both are named after their
     consequence ("Keep settings" / "Reset settings"), never OK / Cancel.
   - role="alertdialog", described by the body. Esc, Back and the scrim
     cancel (useOverlay); the cancel button shows the Esc keycap while the
     keyboard is in use.
   - Initial focus: Cancel for a destructive confirm (tone="danger"), the
     primary otherwise.
   - `hold`: the confirm button is a 0.8s HoldButton (spending, irreversible
     progress). An assistive-tech activation confirms directly: the dialog is
     already the confirmation step.
   - Also the assistive-tech fallback of page-level HoldButtons, which open
     it with `hold` off.
   ========================================================================== */

export type ConfirmDialogTone = "primary" | "danger";

/** Back / close / cancel press (README 14). */
const SOUND_BACK = "UI.Sound.Button.BackExit";
/** Constructive confirm: the big amber press (README 14). */
const SOUND_BIG = "UI.Sound.Button.Big";
/** Destructive confirm: the submit double press. */
const SOUND_SUBMIT = "UI.Sound.Button.Small.DarkDouble";

export interface ConfirmDialogProps {
    open: boolean;
    /** Called for every way out: cancel, Esc, Back, the scrim, and after confirming. */
    onClose: () => void;
    /** A question naming the action ("Reset all settings?"). */
    title: React.ReactNode;
    /** The consequence ("Are you sure you want to … ?"). */
    body?: React.ReactNode;
    /** Consequence-named confirm label ("Reset settings"). */
    confirmLabel: string;
    /** Consequence-named cancel label ("Keep settings"). Default common.action.cancel. */
    cancelLabel?: string;
    /** Runs on confirm; the dialog then closes. */
    onConfirm: () => void;
    /** "danger" for destructive actions: red confirm, initial focus on Cancel. Default "primary". */
    tone?: ConfirmDialogTone;
    /** Append common.confirm.irreversible to the body. */
    irreversible?: boolean;
    /** Confirm by holding for 0.8s (HoldButton) instead of a click. */
    hold?: boolean;
    /** Sync the open state with browser history (Back cancels). Default true. */
    syncHistory?: boolean;
}

export function ConfirmDialog({
    open,
    onClose,
    title,
    body,
    confirmLabel,
    cancelLabel,
    onConfirm,
    tone = "primary",
    irreversible = false,
    hold = false,
    syncHistory = true,
}: ConfirmDialogProps) {
    const { t } = useI18n();
    const cancelRef = useRef<HTMLButtonElement>(null);
    const danger = tone === "danger";

    const confirm = () => {
        onConfirm();
        onClose();
    };

    const description =
        body || irreversible ? (
            <>
                {body}
                {body && irreversible ? " " : null}
                {irreversible ? t("common.confirm.irreversible") : null}
            </>
        ) : undefined;

    const confirmProps = {
        variant: "filled" as const,
        color: danger ? ("error" as const) : ("primary" as const),
        size: "l" as const,
        fullWidth: true,
        "data-primary": "",
    };

    return (
        <Dialog
            isOpen={open}
            onClose={onClose}
            title={title}
            supportingText={description}
            role="alertdialog"
            size="md"
            // README 10.7: about 780 wide, the button bar at least 700.
            className="max-w-[calc(780px*var(--ar-scale))]"
            equalActions
            syncHistory={syncHistory}
            initialFocus={danger ? cancelRef : "primary"}
            actions={
                <>
                    <Button ref={cancelRef} variant="elevated" size="l" fullWidth sound={SOUND_BACK} onClick={onClose}>
                        <KeyHint combo="Esc" when="keyboard" />
                        {cancelLabel ?? t("common.action.cancel")}
                    </Button>
                    {hold ? (
                        <HoldButton {...confirmProps} fallback="click" onHoldComplete={confirm}>
                            {t("common.action.holdPrefix", { action: confirmLabel })}
                        </HoldButton>
                    ) : (
                        <Button {...confirmProps} sound={danger ? SOUND_SUBMIT : SOUND_BIG} onClick={confirm}>
                            {confirmLabel}
                        </Button>
                    )}
                </>
            }
        />
    );
}

export default ConfirmDialog;
