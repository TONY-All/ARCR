"use client";
import React, { useId, useRef } from "react";
import { useI18n } from "@/contexts/I18nContext";
import { isKeyboardEventComposing } from "@/lib/shortcuts";
import { UI_SOUND_NEGATIVE_TAG, playUiSound } from "@/lib/uiSound";
import { cn, withOverrides } from "./cn";
import { Icon } from "./Icon";
import { mdChevronLeft, mdChevronRight } from "./icons";
import { Switch } from "./Selection";

/* ==========================================================================
   Option row (design system README 10.8 `.ar-option`, README 12; gaps
   OPT-1, OPT-2, SEG-03, SW-1)
   - A 56 × scale pill: name on the left (45 in, room for the "changed" dot),
     the control on the right. Hover only shows the glow.
   - variant "cycle": the value followed by ‹ ›. ←/→ step through the values
     and stop at either end (no wrap; the arrow at that end dims); Home / End
     jump to the first / last value. Ignored while an IME is composing.
   - variant "switch": a Switch on the right; ← sets it off, → sets it on,
     Space toggles it as usual. The whole pill is its label.
   - variant "control": any other control on the right, drawn bare so the
     row stays one pill (e.g. Select appearance="inline": value + chevron).
     The control keeps its own keyboard model; the row adds the hover glow,
     draws the focus ring, and a click anywhere else on the pill activates
     the control, as a switch row's label does.
   - "Changed" dot: the 8px dot shows while the value differs from its
     default; the slot is always reserved, so names never shift. Screen
     readers get settings.option.changed through aria-describedby.

   Accessibility (WAI-ARIA APG):
   - cycle: the row is role="group" named by the option, and holds one focus
     target, the value, as a role="spinbutton" (aria-valuenow = index,
     aria-valuetext = the value's label, aria-valuemin / max = the ends). A
     spinbutton is what assistive tech already knows as "adjustable": its
     value changes are read without an extra live region, and touch screen
     readers can step it with their adjust gestures. ↑/↓ are accepted too,
     as the APG spinbutton expects. The ‹ › buttons are siblings of the
     spinbutton (never nested in it) with tabIndex -1, so the row is a single
     Tab stop, and they hand focus back to the value after a click.
   - switch: the native input role="switch" is the single Tab stop, named by
     the option through aria-labelledby.
   - The 2px focus ring is drawn on the whole row (:has(:focus-visible)); the
     inner control draws none.
   ========================================================================== */

/** Light click for the ‹ › arrows (README 14: UI.Sound.Button.Small.Click, silent on the web). */
const ARROW_SOUND = "UI.Sound.Button.Small.Click";
const HOVER_SOUND = "UI.Sound.Button.Highlight";

/** The ring is drawn on the row when its control has keyboard focus. */
const ROW_FOCUS = "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-0 has-[:focus-visible]:outline-ar-fg";

export interface OptionRowValue<T extends string> {
    value: T;
    label: string;
}

interface OptionRowBaseProps {
    /** Option name, shown on the left and used in the arrow labels. */
    label: string;
    /** Caption under the row. */
    description?: React.ReactNode;
    /** The value differs from its default: shows the 8px dot. */
    changed?: boolean;
    disabled?: boolean;
    className?: string;
}

export interface OptionRowCycleProps<T extends string> extends OptionRowBaseProps {
    variant?: "cycle";
    value: T;
    options: readonly OptionRowValue<T>[];
    onValueChange: (value: T) => void;
}

export interface OptionRowSwitchProps extends OptionRowBaseProps {
    variant: "switch";
    checked: boolean;
    onCheckedChange: (checked: boolean) => void;
}

export interface OptionRowControlIds {
    /** id of the visible name: point the control's aria-labelledby (or a <label htmlFor>) here. */
    labelId: string;
    /** ids to put in the control's aria-describedby (changed note, caption). */
    describedBy?: string;
}

export interface OptionRowControlProps extends OptionRowBaseProps {
    variant: "control";
    /** The control on the right, rendered with the ids it should reference. */
    children: (ids: OptionRowControlIds) => React.ReactNode;
}

export type OptionRowProps<T extends string = string> = OptionRowCycleProps<T> | OptionRowSwitchProps | OptionRowControlProps;

/** Name, dot and the sr-only "changed" note shared by every variant. */
function useRowIds(changed: boolean | undefined, hasDescription: boolean) {
    const base = useId();
    const labelId = `${base}-name`;
    const changedId = `${base}-changed`;
    const descId = `${base}-desc`;
    const describedBy = cn(changed && changedId, hasDescription && descId) || undefined;
    return { base, labelId, changedId, descId, describedBy };
}

function ChangedDot({ changed, id }: { changed?: boolean; id: string }) {
    const { t } = useI18n();
    if (!changed) return null;
    return (
        <>
            <span className="ar-option__dot" aria-hidden="true" />
            <span id={id} className="sr-only">
                {t("settings.option.changed")}
            </span>
        </>
    );
}

function RowDescription({ id, children }: { id: string; children: React.ReactNode }) {
    return (
        <p id={id} className="mt-1.5 px-4 type-ar-caption text-ar-fg-muted">
            {children}
        </p>
    );
}

function isPlainKey(event: React.KeyboardEvent) {
    return !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;
}

export function OptionRow<T extends string>(props: OptionRowProps<T>) {
    if (props.variant === "switch") return <SwitchOptionRow {...props} />;
    if (props.variant === "control") return <ControlOptionRow {...props} />;
    return <CycleOptionRow {...props} />;
}

function CycleOptionRow<T extends string>({
    label,
    description,
    changed,
    disabled,
    className,
    value,
    options,
    onValueChange,
}: OptionRowCycleProps<T>) {
    const { t } = useI18n();
    const ids = useRowIds(changed, Boolean(description));
    const hintId = `${ids.base}-hint`;
    const valueRef = useRef<HTMLSpanElement>(null);
    const found = options.findIndex((option) => option.value === value);
    const index = found >= 0 ? found : 0;
    const last = options.length - 1;
    const current = options[index];
    const atStart = disabled || index <= 0;
    const atEnd = disabled || index >= last;

    const select = (next: number) => {
        if (disabled || !options.length) return;
        const clamped = Math.max(0, Math.min(last, next));
        if (clamped !== index) onValueChange(options[clamped].value);
        // An arrow pressed at either end is a blocked action (README 14: Negative).
        else if (next !== index) playUiSound(UI_SOUND_NEGATIVE_TAG);
    };

    const onKeyDown = (event: React.KeyboardEvent<HTMLSpanElement>) => {
        if (isKeyboardEventComposing(event.nativeEvent) || !isPlainKey(event)) return;
        switch (event.key) {
            case "ArrowLeft":
            case "ArrowDown":
                event.preventDefault();
                select(index - 1);
                break;
            case "ArrowRight":
            case "ArrowUp":
                event.preventDefault();
                select(index + 1);
                break;
            case "Home":
                event.preventDefault();
                select(0);
                break;
            case "End":
                event.preventDefault();
                select(last);
                break;
        }
    };

    const onArrow = (delta: -1 | 1) => {
        select(index + delta);
        // Keep keyboard control on the row after a click; a pointer-initiated
        // focus shows no ring.
        valueRef.current?.focus({ preventScroll: true });
    };

    return (
        <div className={className}>
            <div
                role="group"
                aria-labelledby={ids.labelId}
                aria-disabled={disabled || undefined}
                data-ar-hover-sound={disabled ? undefined : HOVER_SOUND}
                className={cn("ar-option ar-glow ar-glow-pill", ROW_FOCUS)}
            >
                <ChangedDot changed={changed} id={ids.changedId} />
                <span
                    id={ids.labelId}
                    className="ar-option__name cursor-default"
                    // Clicking the name focuses the value, like a label would.
                    onClick={() => valueRef.current?.focus({ preventScroll: true })}
                >
                    {label}
                </span>
                <span
                    ref={valueRef}
                    role="spinbutton"
                    tabIndex={disabled ? -1 : 0}
                    aria-labelledby={ids.labelId}
                    aria-describedby={cn(ids.describedBy, hintId)}
                    aria-valuemin={0}
                    aria-valuemax={Math.max(0, last)}
                    aria-valuenow={index}
                    aria-valuetext={current?.label ?? ""}
                    aria-disabled={disabled || undefined}
                    onKeyDown={onKeyDown}
                    className="ar-option__value select-none outline-none"
                >
                    {current?.label}
                </span>
                <span id={hintId} hidden>
                    {t("settings.option.hint")}
                </span>
                <span className="ar-option__arrows">
                    <button
                        type="button"
                        tabIndex={-1}
                        className="ar-option__arrow"
                        aria-label={t("settings.option.prev", { name: label })}
                        disabled={atStart}
                        data-ar-sound={ARROW_SOUND}
                        // Do not take focus on press: the value keeps it.
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => onArrow(-1)}
                    >
                        <Icon path={mdChevronLeft} size={32} />
                    </button>
                    <button
                        type="button"
                        tabIndex={-1}
                        className="ar-option__arrow"
                        aria-label={t("settings.option.next", { name: label })}
                        disabled={atEnd}
                        data-ar-sound={ARROW_SOUND}
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => onArrow(1)}
                    >
                        <Icon path={mdChevronRight} size={32} />
                    </button>
                </span>
                <span className="ar-glow-fx" aria-hidden="true" />
            </div>
            {description && <RowDescription id={ids.descId}>{description}</RowDescription>}
        </div>
    );
}

function SwitchOptionRow({
    label,
    description,
    changed,
    disabled,
    className,
    checked,
    onCheckedChange,
}: OptionRowSwitchProps) {
    const ids = useRowIds(changed, Boolean(description));
    const inputId = `${ids.base}-input`;

    const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
        if (disabled || isKeyboardEventComposing(event.nativeEvent) || !isPlainKey(event)) return;
        if (event.key === "ArrowLeft") {
            event.preventDefault();
            if (checked) onCheckedChange(false);
        } else if (event.key === "ArrowRight") {
            event.preventDefault();
            if (!checked) onCheckedChange(true);
        }
    };

    return (
        <div className={className}>
            <label
                htmlFor={inputId}
                data-ar-hover-sound={disabled ? undefined : HOVER_SOUND}
                className={cn(
                    "ar-option ar-glow ar-glow-pill",
                    // The input carries the disabled state; the pill only dims.
                    disabled ? "cursor-not-allowed opacity-[var(--ar-op-locked)]" : "cursor-pointer",
                    ROW_FOCUS,
                )}
            >
                <ChangedDot changed={changed} id={ids.changedId} />
                <span id={ids.labelId} className="ar-option__name">
                    {label}
                </span>
                <Switch
                    id={inputId}
                    checked={checked}
                    onCheckedChange={onCheckedChange}
                    disabled={disabled}
                    focusRing={false}
                    aria-labelledby={ids.labelId}
                    aria-describedby={ids.describedBy}
                    onKeyDown={onKeyDown}
                />
                <span className="ar-glow-fx" aria-hidden="true" />
            </label>
            {description && <RowDescription id={ids.descId}>{description}</RowDescription>}
        </div>
    );
}

function ControlOptionRow({ label, description, changed, disabled, className, children }: OptionRowControlProps) {
    const ids = useRowIds(changed, Boolean(description));
    const controlRef = useRef<HTMLDivElement>(null);
    // A click on the name or the padding goes to the control (pointer only:
    // the control itself is the row's single Tab stop).
    const onRowClick = (event: React.MouseEvent<HTMLDivElement>) => {
        if (disabled || controlRef.current?.contains(event.target as Node)) return;
        controlRef.current?.querySelector<HTMLElement>("button, input, select, [tabindex]")?.click();
    };
    return (
        <div className={className}>
            <div
                role="group"
                aria-labelledby={ids.labelId}
                aria-disabled={disabled || undefined}
                data-ar-hover-sound={disabled ? undefined : HOVER_SOUND}
                onClick={onRowClick}
                className={cn(
                    "ar-option ar-glow ar-glow-pill",
                    disabled ? "cursor-not-allowed" : "cursor-pointer",
                    ROW_FOCUS,
                )}
            >
                <ChangedDot changed={changed} id={ids.changedId} />
                <span id={ids.labelId} className="ar-option__name">
                    {label}
                </span>
                <div ref={controlRef} className="flex min-w-0 shrink-0 items-center">
                    {children({ labelId: ids.labelId, describedBy: ids.describedBy })}
                </div>
                <span className="ar-glow-fx" aria-hidden="true" />
            </div>
            {description && <RowDescription id={ids.descId}>{description}</RowDescription>}
        </div>
    );
}

/** Group title for option rows: Subheader, a rule 32 after the text, 16 above and below (README 10.8). */
export function OptionGroupHeader({ id, children, className }: { id?: string; children: React.ReactNode; className?: string }) {
    return (
        <h3 className={withOverrides("ar-option-header", className)}>
            <span id={id} className="shrink-0">
                {children}
            </span>
        </h3>
    );
}

export default OptionRow;
