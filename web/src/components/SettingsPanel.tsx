"use client";

import React, { useCallback, useId, useState } from "react";
import { useRouter } from "next/navigation";
import BrandLogo from "@/components/common/BrandLogo";
import StarMoeLogo from "@/components/common/StarMoeLogo";
import ExternalLink from "@/components/ExternalLink";
import {
    BottomSheet,
    Button,
    HoldButton,
    Select,
    SideSheet,
    cn,
    useSnackbar,
} from "@/components/md3";
import { ConfirmDialog } from "@/components/md3/ConfirmDialog";
import { OptionGroupHeader, OptionRow, type OptionRowValue } from "@/components/md3/OptionRow";
import { useI18n } from "@/contexts/I18nContext";
import { hasStoredLocalState, isPreferenceChanged, useTheme } from "@/contexts/ThemeContext";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { getAppVersion, getGitCommitSha } from "@/lib/app-version";
import type { ColorSchemePreference } from "@/lib/colorScheme";
import { SUPPORTED_UI_LOCALES, UI_LOCALE_LABELS, type UiLocale } from "@/lib/i18n/locales";
import { localizePath } from "@/lib/localized-path";
import { THEME_CURSOR_PREVIEW_TYPES, getThemeCursorDataUri } from "@/lib/themeCursor";
import { setUiSoundEnabled, useUiSoundEnabled } from "@/lib/uiSound";

interface SettingsPanelProps {
    isOpen: boolean;
    onClose: () => void;
}

/* ==========================================================================
   Settings drawer (DESIGN.md 8.8 / 8.5; design system README 10.8, 10.3)
   - right side sheet with an 8px backdrop blur (bottom sheet on phones);
     both keep a history entry, so Back / the phone's back gesture closes the
     panel instead of leaving the page
   - groups headed by "text + rule" (.ar-option-header: rule 32 after the
     text, 16 above and below)
   - every setting is an ARC option row (md3/OptionRow): name on the left,
     "‹ value ›" or a switch on the right, ←/→ to change, an 8px dot while it
     differs from its default
   - the interface language is a dropdown that navigates once on commit
   - "reset local state" is hold-to-confirm (0.8s); assistive tech gets a
     confirm dialog; the result is reported in a snackbar (no undo)
   ========================================================================== */

/** Group: an option header and its rows, 8 apart. */
function SettingsGroup({ title, children }: { title: React.ReactNode; children: React.ReactNode }) {
    const headingId = useId();
    return (
        <section aria-labelledby={headingId}>
            <OptionGroupHeader id={headingId}>{title}</OptionGroupHeader>
            <div className="space-y-2">{children}</div>
        </section>
    );
}

/** Key / value line inside the about panel. */
function InfoRow({ label, children }: { label: React.ReactNode; children: React.ReactNode }) {
    return (
        <div className="flex min-h-[var(--ar-h-row)] items-center justify-between gap-4 py-2">
            <span className="type-ar-details text-ar-fg-muted">{label}</span>
            <span className="min-w-0 text-right type-ar-details text-ar-fg">{children}</span>
        </div>
    );
}

/** A plain left click that the page itself should handle (not a new tab / window). */
function isPlainLeftClick(event: React.MouseEvent) {
    return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

/** Wait this long for the panel's history entry to unwind before navigating anyway. */
const HISTORY_UNWIND_TIMEOUT_MS = 500;

export default function SettingsPanel({ isOpen, onClose }: SettingsPanelProps) {
    const { locale, routeLocale, setLocale, t } = useI18n();
    const router = useRouter();
    const snackbar = useSnackbar();
    const {
        colorMode,
        themeColor,
        isThemeCursorEnabled,
        isShowSpoiler,
        compactDensity,
        setColorMode,
        setThemeCursorEnabled,
        setShowSpoiler,
        setCompactDensity,
        resetPreferences,
    } = useTheme();
    const uiSoundEnabled = useUiSoundEnabled();

    const isDesktop = useMediaQuery("(min-width: 640px)", true);
    const resetDescId = useId();
    const languageSelectId = useId();
    const [confirmOpen, setConfirmOpen] = useState(false);
    /**
     * Keeps the reset button enabled right after a reset, so focus stays on it
     * (a disabled button would drop focus to <body>); cleared on blur.
     */
    const [resetLatched, setResetLatched] = useState(false);

    // Stored state outside the theme preferences (home layout, filter drawer),
    // read while the panel is open (a few storage reads per render). Server and
    // first client render: closed, so false on both.
    const storedStateChanged = isOpen && hasStoredLocalState();

    const changed = {
        colorMode: isPreferenceChanged("colorMode", colorMode),
        themeCursor: isPreferenceChanged("themeCursor", isThemeCursorEnabled),
        showSpoiler: isPreferenceChanged("showSpoiler", isShowSpoiler),
        compactDensity: isPreferenceChanged("compactDensity", compactDensity),
        // UI sound defaults to off (lib/uiSound.ts).
        uiSound: uiSoundEnabled,
    };
    const anyChanged = Object.values(changed).some(Boolean) || storedStateChanged;
    const resetDisabled = !anyChanged && !resetLatched;

    const colorModeOptions: OptionRowValue<ColorSchemePreference>[] = [
        { value: "system", label: t("settings.visual.modes.system") },
        { value: "light", label: t("settings.visual.modes.light") },
        { value: "dark", label: t("settings.visual.modes.dark") },
    ];

    /**
     * Close the panel, let its history entry unwind (useOverlay calls
     * history.back() when a synced layer closes), then navigate. Navigating
     * first would race that back() and could land on the previous page; this
     * way the panel leaves no duplicate entry behind.
     */
    const closeThenNavigate = useCallback(
        (navigate: () => void) => {
            const pendingBack = typeof window !== "undefined" && window.history.state?.modalToken != null;
            onClose();
            if (!pendingBack) {
                navigate();
                return;
            }
            let done = false;
            let timer = 0;
            const finish = () => {
                if (done) return;
                done = true;
                window.removeEventListener("popstate", finish);
                window.clearTimeout(timer);
                // Let the router finish handling the popstate first.
                window.setTimeout(navigate, 0);
            };
            window.addEventListener("popstate", finish);
            timer = window.setTimeout(finish, HISTORY_UNWIND_TIMEOUT_MS);
        },
        [onClose],
    );

    const onQuickLink = (href: string) => (event: React.MouseEvent<HTMLButtonElement>) => {
        if (event.defaultPrevented || !isPlainLeftClick(event)) return;
        event.preventDefault();
        closeThenNavigate(() => router.push(localizePath(href, routeLocale)));
    };

    const onLanguageCommit = (next: UiLocale) => {
        if (next === locale) return;
        closeThenNavigate(() => setLocale(next));
    };

    const performReset = () => {
        resetPreferences();
        setResetLatched(true);
        snackbar.show({
            key: "settings-reset",
            label: t("settings.title"),
            title: t("feedback.settingsReset"),
        });
    };

    const renderBody = () => (
        <div className="space-y-4 pb-2">
            {/* Visual & locale */}
            <SettingsGroup title={t("settings.tabs.visual")}>
                <OptionRow
                    label={t("settings.visual.colorMode")}
                    value={colorMode}
                    options={colorModeOptions}
                    onValueChange={setColorMode}
                    changed={changed.colorMode}
                />

                {/* No changed dot: the default language comes from negotiation (proxy.ts). */}
                <OptionRow
                    variant="control"
                    label={t("settings.language.label")}
                    description={t("settings.language.desc")}
                >
                    {({ describedBy }) => (
                        <Select<UiLocale>
                            id={languageSelectId}
                            className="w-[calc(240px*var(--ar-scale))] max-w-[55vw] shrink-0"
                            aria-label={t("settings.language.label")}
                            aria-describedby={describedBy}
                            value={locale}
                            onValueChange={onLanguageCommit}
                            options={SUPPORTED_UI_LOCALES.map((loc) => ({
                                value: loc,
                                label: UI_LOCALE_LABELS[loc],
                            }))}
                        />
                    )}
                </OptionRow>

                {/* Theme cursor toggle + live ARCR tactical cursor preview */}
                <OptionRow
                    variant="switch"
                    label={t("settings.visual.themeCursor")}
                    description={t("settings.visual.themeCursorDesc")}
                    checked={isThemeCursorEnabled}
                    onCheckedChange={setThemeCursorEnabled}
                    changed={changed.themeCursor}
                />
                <div className="grid grid-cols-6 gap-2 pt-1">
                    {THEME_CURSOR_PREVIEW_TYPES.map((cursorType) => (
                        <div
                            key={cursorType}
                            title={cursorType}
                            className={cn(
                                "flex flex-col items-center justify-center gap-1 rounded-ar-md border border-ar-line-faint bg-ar-layer-2 py-2",
                                "transition-opacity duration-ar-micro ease-ar-standard",
                                cursorType === "pointer" && "cursor-pointer",
                                cursorType === "text" && "cursor-text",
                                cursorType === "grab" && "cursor-grab",
                                cursorType === "zoom-in" && "cursor-zoom-in",
                                cursorType === "not-allowed" && "cursor-not-allowed",
                                !isThemeCursorEnabled && "opacity-40",
                            )}
                        >
                            <img
                                src={getThemeCursorDataUri(cursorType, themeColor)}
                                alt={cursorType}
                                width={24}
                                height={24}
                                className="h-6 w-6 select-none"
                            />
                            <span className="type-ar-mono text-[10px] text-ar-fg-muted">
                                {cursorType === "not-allowed" ? "lock" : cursorType}
                            </span>
                        </div>
                    ))}
                </div>
            </SettingsGroup>

            {/* Preferences */}
            <SettingsGroup title={t("settings.tabs.preferences")}>
                <OptionRow
                    variant="switch"
                    label={t("settings.preferences.showSpoiler")}
                    description={t("settings.preferences.showSpoilerDesc")}
                    checked={isShowSpoiler}
                    onCheckedChange={setShowSpoiler}
                    changed={changed.showSpoiler}
                />
                <OptionRow
                    variant="switch"
                    label={t("settings.preferences.compactDensity")}
                    description={t("settings.preferences.compactDensityDesc")}
                    checked={compactDensity}
                    onCheckedChange={setCompactDensity}
                    changed={changed.compactDensity}
                />
                {/* Silent by default (D1): sound loads only once this is on and the page had a gesture. */}
                <OptionRow
                    variant="switch"
                    label={t("settings.sound.label")}
                    description={t("settings.sound.desc")}
                    checked={uiSoundEnabled}
                    onCheckedChange={setUiSoundEnabled}
                    changed={changed.uiSound}
                />

                {/* Reset local state: hold 0.8s (README 10.3 / 12), result in a snackbar. */}
                <div className="space-y-1.5 pt-2">
                    <div className="px-4 type-ar-h6 text-ar-fg">{t("settings.preferences.resetLocalState")}</div>
                    <p id={resetDescId} className="px-4 type-ar-caption text-ar-fg-muted">
                        {t("settings.preferences.resetLocalStateDesc")}
                    </p>
                    <div className="px-4 pt-1.5">
                        <HoldButton
                            variant="tonal"
                            size="m"
                            disabled={resetDisabled}
                            aria-describedby={resetDescId}
                            onHoldComplete={performReset}
                            onFallback={() => setConfirmOpen(true)}
                            onBlur={() => setResetLatched(false)}
                        >
                            {t("common.action.holdPrefix", { action: t("settings.reset.action") })}
                        </HoldButton>
                    </div>
                </div>
            </SettingsGroup>

            {/* About */}
            <SettingsGroup title={t("settings.tabs.about")}>
                <div className="rounded-ar-lg border border-ar-line-faint bg-ar-layer-1">
                    <div className="flex flex-col items-center gap-2 border-b border-ar-line-faint px-5 py-6 text-center">
                        <BrandLogo className="h-7 w-auto text-ar-fg" />
                        <p className="type-ar-caption text-ar-fg-muted">{t("settings.about.subtitle")}</p>
                    </div>
                    <div className="divide-y divide-ar-line-faint px-5">
                        <InfoRow label={t("settings.about.version")}>
                            <span className="type-ar-mono">{getAppVersion()}</span>
                        </InfoRow>
                        <InfoRow label={t("settings.about.commit")}>
                            <span className="type-ar-mono">{getGitCommitSha()}</span>
                        </InfoRow>
                        <InfoRow label={t("settings.about.architecture")}>
                            {t("settings.about.architectureValue")}
                        </InfoRow>
                        <InfoRow label={t("about.uiDesign")}>
                            <ExternalLink
                                href="https://star.moe"
                                className={cn(
                                    "inline-flex items-center gap-1.5 rounded-ar-sm text-ar-fg underline-offset-4 hover:underline",
                                    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ar-fg",
                                )}
                            >
                                <StarMoeLogo className="h-3.5 w-auto" />
                                <span>StarMoe</span>
                            </ExternalLink>
                        </InfoRow>
                    </div>
                </div>

                <div className="space-y-2 pt-2">
                    <div className="px-4 type-ar-h6 text-ar-fg-muted">{t("settings.about.quickLinks")}</div>
                    {/* Close first, then navigate: the panel's history entry is gone before the new page is pushed. */}
                    <div className="grid grid-cols-2 gap-3">
                        <Button href="/design-system" variant="outlined" size="m" fullWidth onClick={onQuickLink("/design-system")}>
                            {t("navigation.items.designSystem.label")}
                        </Button>
                        <Button href="/about" variant="outlined" size="m" fullWidth onClick={onQuickLink("/about")}>
                            {t("navigation.items.about.label")}
                        </Button>
                    </div>
                </div>
            </SettingsGroup>

            {/* Assistive-tech fallback for the hold: a plain confirm. Rendered inside the
                sheet so it nests as the sheet's child layer (Esc / Back close it first). */}
            <ConfirmDialog
                open={confirmOpen}
                onClose={() => setConfirmOpen(false)}
                title={t("settings.reset.confirm.title")}
                body={t("settings.reset.confirm.body")}
                confirmLabel={t("settings.reset.confirm.confirm")}
                cancelLabel={t("settings.reset.confirm.cancel")}
                tone="danger"
                irreversible
                onConfirm={performReset}
            />
        </div>
    );

    if (isDesktop) {
        return (
            <SideSheet
                isOpen={isOpen}
                onClose={onClose}
                title={t("settings.title")}
                syncHistory
                className={cn(
                    // Options blur (DESIGN.md 6.1); opaque layer when blur is unavailable or unwanted.
                    "bg-ar-layer-2",
                    "supports-[backdrop-filter]:bg-ar-panel supports-[backdrop-filter]:backdrop-blur-ar-options",
                    "[@media(prefers-reduced-transparency:reduce)]:bg-ar-layer-2 [@media(prefers-reduced-transparency:reduce)]:backdrop-blur-none",
                )}
            >
                {renderBody()}
            </SideSheet>
        );
    }

    return (
        <BottomSheet
            isOpen={isOpen}
            onClose={onClose}
            title={t("settings.title")}
            syncHistory
        >
            {renderBody()}
        </BottomSheet>
    );
}
