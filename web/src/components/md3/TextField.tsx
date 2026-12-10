"use client";
import React, { useCallback, useId, useImperativeHandle, useRef, useState } from "react";
import { isKeyboardEventComposing } from "@/lib/shortcuts";
import { useI18n } from "@/contexts/I18nContext";
import { cn, withOverrides } from "./cn";
import { Icon } from "./Icon";
import { mdCancel, mdErrorFill } from "./icons";

/* ==========================================================================
   Text field (DESIGN.md 8.4): a 44px pill with the label above it, leading /
   trailing icons, prefix/suffix, supporting text, error state and character
   count. The MD3 `filled` and `outlined` variants look the same.

   IME-safe: while an input method is composing (Chinese/Japanese/Korean),
   `onValueChange` is deferred until composition ends, and Escape/Enter are
   not acted upon. `onChange` (raw event) still fires for every keystroke.
   ========================================================================== */

export type TextFieldVariant = "filled" | "outlined";

export interface TextFieldProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size" | "prefix"> {
    variant?: TextFieldVariant;
    label?: string;
    /** Leading icon path. */
    icon?: string;
    /** Trailing icon path (ignored when `clearable` shows the clear button). */
    trailingIcon?: string;
    /** Custom trailing node (e.g. IconButton). Rendered after trailingIcon. */
    trailing?: React.ReactNode;
    prefixText?: string;
    suffixText?: string;
    supportingText?: React.ReactNode;
    errorText?: string;
    error?: boolean;
    /** Show a clear button when the field has a value. Requires `onValueChange`. */
    clearable?: boolean;
    clearLabel?: string;
    /** IME-aware value callback (preferred over onChange). */
    onValueChange?: (value: string) => void;
    /** Clear the value when Escape is pressed (IME-safe). Default true when clearable. */
    clearOnEscape?: boolean;
    containerClassName?: string;
}

export const TextField = React.forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
    {
        // Both variants render the same ARC pill; kept for API compatibility.
        variant: _variant = "outlined",
        label,
        icon,
        trailingIcon,
        trailing,
        prefixText,
        suffixText,
        supportingText,
        errorText,
        error,
        clearable,
        clearLabel,
        onValueChange,
        clearOnEscape,
        className,
        containerClassName,
        id,
        value,
        defaultValue,
        placeholder,
        disabled,
        readOnly,
        "aria-describedby": describedBy,
        required,
        maxLength,
        onChange,
        onKeyDown,
        onCompositionStart,
        onCompositionEnd,
        onFocus,
        onBlur,
        ...rest
    },
    ref,
) {
    const { t } = useI18n();
    const inputRef = useRef<HTMLInputElement>(null);
    useImperativeHandle(ref, () => inputRef.current as HTMLInputElement, []);
    const committedCompositionRef = useRef<string | null>(null);
    const autoId = useId();
    const inputId = id ?? `tf-${autoId}`;
    const supportId = `${inputId}-support`;
    const isComposingRef = useRef(false);
    const [focused, setFocused] = useState(false);

    // Local mirror so the field stays responsive during IME composition even when
    // the parent only updates `value` after composition ends.
    const isControlled = value !== undefined;
    const [localValue, setLocalValue] = useState<string>(String(value ?? defaultValue ?? ""));
    const [prevValue, setPrevValue] = useState(value);
    if (isControlled && value !== prevValue) {
        setPrevValue(value);
        setLocalValue(String(value ?? ""));
    }
    const current = isControlled ? localValue : undefined;
    const [uncontrolledHasValue, setUncontrolledHasValue] = useState(Boolean(defaultValue));
    const populated = isControlled ? localValue.length > 0 : uncontrolledHasValue;
    const isError = Boolean(error || errorText);
    const shouldClearOnEscape = !disabled && !readOnly && (clearOnEscape ?? Boolean(clearable));

    const emit = useCallback((next: string) => onValueChange?.(next), [onValueChange]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const next = e.target.value;
        if (isControlled) setLocalValue(next);
        else setUncontrolledHasValue(next.length > 0);
        onChange?.(e);
        if (!isComposingRef.current && !(e.nativeEvent as InputEvent).isComposing) {
            if (committedCompositionRef.current !== next) emit(next);
            committedCompositionRef.current = null;
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        const composing =
            isComposingRef.current ||
            isKeyboardEventComposing(e.nativeEvent) ||
            e.nativeEvent.isComposing ||
            e.key === "Process" ||
            (e as unknown as { keyCode?: number }).keyCode === 229;
        if (composing) {
            e.stopPropagation();
            return;
        }
        if (e.key === "Escape" && shouldClearOnEscape && (isControlled ? localValue : e.currentTarget.value)) {
            e.preventDefault();
            e.stopPropagation();
            if (isControlled) setLocalValue("");
            else {
                e.currentTarget.value = "";
                setUncontrolledHasValue(false);
            }
            emit("");
            return;
        }
        onKeyDown?.(e);
    };

    const handleClear = () => {
        if (disabled || readOnly || isComposingRef.current) return;
        if (isControlled) setLocalValue("");
        else if (inputRef.current) inputRef.current.value = "";
        setUncontrolledHasValue(false);
        committedCompositionRef.current = null;
        emit("");
        inputRef.current?.focus();
    };

    const showClear = clearable && populated && !disabled && !readOnly;
    const accessibleClearLabel = clearLabel ?? t("common.md3.clear");

    // One pill for both variants (DESIGN.md 8.4): the field fill edged by an
    // inset 1px line, 2px fg while focused, 2px negative on error. Drawn with
    // an inset shadow so the width change never shifts the content.
    const container = withOverrides(
        "group/tf relative flex h-[var(--ar-h-button)] w-full items-center gap-0 rounded-ar-pill bg-ar-field",
        "transition-shadow duration-ar-micro ease-ar-standard",
        isError
            ? "shadow-[inset_0_0_0_2px_var(--ar-negative)]"
            : focused
              ? "shadow-[inset_0_0_0_2px_var(--ar-c-fg)]"
              : "shadow-[inset_0_0_0_1px_var(--ar-c-line)] hover:shadow-[inset_0_0_0_1px_var(--ar-c-fg-muted)]",
        disabled && "pointer-events-none opacity-40",
        containerClassName,
    );

    return (
        <div className={withOverrides("w-full", className)}>
            {/* The label sits above the pill instead of floating inside it. */}
            {label && (
                <label htmlFor={inputId} className={cn("mb-1.5 block truncate px-1 type-ar-h6 [--ar-truncate-room:0px]", isError ? "text-ar-negative-text" : "text-ar-fg-muted")}>
                    {label}
                    {required && " *"}
                </label>
            )}
            <div className={container}>
                {icon && <Icon path={icon} size={20} className="ml-4 text-ar-fg-muted" />}
                <div className={cn("relative flex h-full min-w-0 flex-1 items-center gap-1 px-4", icon && "pl-2")}>
                    {prefixText && <span className="type-ar-body text-ar-fg-muted">{prefixText}</span>}
                    <input
                        ref={inputRef}
                        id={inputId}
                        value={current}
                        defaultValue={isControlled ? undefined : defaultValue}
                        placeholder={placeholder}
                        disabled={disabled}
                        readOnly={readOnly}
                        required={required}
                        maxLength={maxLength}
                        aria-invalid={isError || undefined}
                        aria-describedby={[describedBy, supportingText || errorText || maxLength ? supportId : undefined].filter(Boolean).join(" ") || undefined}
                        onChange={handleChange}
                        onKeyDown={handleKeyDown}
                        onCompositionStart={(e) => {
                            isComposingRef.current = true;
                            committedCompositionRef.current = null;
                            onCompositionStart?.(e);
                        }}
                        onCompositionEnd={(e) => {
                            isComposingRef.current = false;
                            const next = e.currentTarget.value;
                            if (isControlled) setLocalValue(next);
                            else setUncontrolledHasValue(next.length > 0);
                            committedCompositionRef.current = next;
                            emit(next);
                            onCompositionEnd?.(e);
                        }}
                        onFocus={(e) => {
                            setFocused(true);
                            onFocus?.(e);
                        }}
                        onBlur={(e) => {
                            setFocused(false);
                            onBlur?.(e);
                        }}
                        className={cn(
                            "h-full w-full min-w-0 bg-transparent py-0 text-ar-fg caret-ar-fg outline-none",
                            "type-ar-body",
                            "placeholder:text-ar-fg-muted",
                        )}
                        {...rest}
                    />
                    {suffixText && <span className="type-ar-body text-ar-fg-muted">{suffixText}</span>}
                </div>
                {isError && !showClear && <Icon path={mdErrorFill} size={20} className="mr-4 text-ar-negative-text" />}
                {showClear ? (
                    <button
                        type="button"
                        onClick={handleClear}
                        aria-label={accessibleClearLabel}
                        title={accessibleClearLabel}
                        className="focus-ring mr-1.5 flex size-8 shrink-0 items-center justify-center rounded-full text-ar-fg-muted transition-colors duration-ar-micro ease-ar-standard hover:text-ar-fg"
                    >
                        <Icon path={mdCancel} size={20} />
                    </button>
                ) : (
                    trailingIcon && !isError && <Icon path={trailingIcon} size={20} className="mr-4 text-ar-fg-muted" />
                )}
                {trailing}
            </div>
            {(supportingText || errorText || maxLength) && (
                <div id={supportId} className={cn("flex gap-4 px-4 pt-1.5 type-ar-caption", isError ? "text-ar-negative-text" : "text-ar-fg-muted")}>
                    <span className="flex-1">{errorText || supportingText}</span>
                    {maxLength && isControlled && (
                        <span className="type-ar-mono">
                            {localValue.length}/{maxLength}
                        </span>
                    )}
                </div>
            )}
        </div>
    );
});

export default TextField;
