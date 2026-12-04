"use client";

import React, { useId } from "react";
import BrandLogo from "@/components/common/BrandLogo";
import StarMoeLogo from "@/components/common/StarMoeLogo";
import ExternalLink from "@/components/ExternalLink";
import {
    BottomSheet,
    Button,
    SegmentedButton,
    SideSheet,
    Switch,
    cn,
} from "@/components/md3";
import {
    mdDarkMode,
    mdDesktopWindows,
    mdLightMode,
    mdRestartAlt,
} from "@/components/md3/icons";
import { useI18n } from "@/contexts/I18nContext";
import { useTheme } from "@/contexts/ThemeContext";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { getAppVersion, getGitCommitSha } from "@/lib/app-version";
import type { ColorSchemePreference } from "@/lib/colorScheme";
import { SUPPORTED_UI_LOCALES, UI_LOCALE_LABELS, type UiLocale } from "@/lib/i18n/locales";
import { THEME_CURSOR_PREVIEW_TYPES, getThemeCursorDataUri } from "@/lib/themeCursor";

interface SettingsPanelProps {
    isOpen: boolean;
    onClose: () => void;
}

/* ==========================================================================
   Settings drawer (DESIGN.md 8.8 / 8.5)
   - right side sheet with an 8px backdrop blur (bottom sheet on phones)
   - groups headed by "text + rule" (ar-subheader + 1px line), 32 apart
   - every toggle is a settings row: a 44 pill on the field fill with a 1px
     line, name on the left, switch on the right, description underneath
   ========================================================================== */

/** Group header: uppercase label followed by a 1px rule to the edge. */
function SettingsGroup({ title, children }: { title: React.ReactNode; children: React.ReactNode }) {
    const headingId = useId();
    return (
        <section aria-labelledby={headingId} className="space-y-3">
            <h3 className="flex items-center gap-3 type-ar-subheader text-ar-fg">
                <span id={headingId} className="shrink-0">{title}</span>
                <span aria-hidden="true" className="h-px min-w-6 flex-1 bg-ar-line" />
            </h3>
            {children}
        </section>
    );
}

/** Caption block under a field or row. */
function RowDescription({ id, children }: { id?: string; children: React.ReactNode }) {
    return (
        <p id={id} className="px-4 type-ar-caption text-ar-fg-muted">
            {children}
        </p>
    );
}

/** Settings row whose whole pill toggles a switch (the label wraps the input). */
function SwitchRow({
    label,
    description,
    checked,
    onCheckedChange,
}: {
    label: React.ReactNode;
    description?: React.ReactNode;
    checked: boolean;
    onCheckedChange: (checked: boolean) => void;
}) {
    const inputId = useId();
    const descId = useId();
    return (
        <div className="space-y-1.5">
            <label
                htmlFor={inputId}
                className={cn(
                    "ar-glow ar-glow-pill flex min-h-[var(--ar-h-row)] cursor-pointer items-center justify-between gap-4",
                    "rounded-ar-pill border border-ar-line bg-ar-field py-1.5 pl-4 pr-2",
                    "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ar-fg",
                )}
            >
                <span className="min-w-0 type-ar-h6 text-ar-fg">{label}</span>
                <Switch
                    id={inputId}
                    checked={checked}
                    onCheckedChange={onCheckedChange}
                    aria-describedby={description ? descId : undefined}
                />
                <span className="ar-glow-fx" aria-hidden="true" />
            </label>
            {description && <RowDescription id={descId}>{description}</RowDescription>}
        </div>
    );
}

/** Field label above a selector (DESIGN.md 8.4: labels sit above, ar-h6 muted). */
function FieldLabel({ children }: { children: React.ReactNode }) {
    return (
        <div aria-hidden="true" className="px-4 type-ar-h6 text-ar-fg-muted">
            {children}
        </div>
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

export default function SettingsPanel({ isOpen, onClose }: SettingsPanelProps) {
    const { locale, setLocale, t } = useI18n();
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

    const isDesktop = useMediaQuery("(min-width: 640px)", true);
    const resetDescId = useId();

    const renderBody = () => (
        <div className="space-y-8 pt-1">
            {/* Visual & locale */}
            <SettingsGroup title={t("settings.tabs.visual")}>
                <div className="space-y-2">
                    <FieldLabel>{t("settings.visual.colorMode")}</FieldLabel>
                    <SegmentedButton
                        className="w-full"
                        aria-label={t("settings.visual.colorMode")}
                        value={colorMode}
                        onValueChange={(val) => setColorMode(val as ColorSchemePreference)}
                        options={[
                            { value: "system", label: t("settings.visual.modes.system"), icon: mdDesktopWindows },
                            { value: "light", label: t("settings.visual.modes.light"), icon: mdLightMode },
                            { value: "dark", label: t("settings.visual.modes.dark"), icon: mdDarkMode },
                        ]}
                    />
                </div>

                <div className="space-y-2">
                    <FieldLabel>{t("settings.visual.uiLanguage")}</FieldLabel>
                    <SegmentedButton
                        className="w-full"
                        aria-label={t("settings.visual.uiLanguage")}
                        value={locale}
                        onValueChange={(val) => setLocale(val as UiLocale)}
                        options={SUPPORTED_UI_LOCALES.map((loc) => ({
                            value: loc,
                            label: UI_LOCALE_LABELS[loc],
                        }))}
                    />
                </div>

                {/* Theme cursor toggle + live ARCR tactical cursor preview */}
                <SwitchRow
                    label={t("settings.visual.themeCursor")}
                    description={t("settings.visual.themeCursorDesc")}
                    checked={isThemeCursorEnabled}
                    onCheckedChange={setThemeCursorEnabled}
                />
                <div className="grid grid-cols-6 gap-2">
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
                <SwitchRow
                    label={t("settings.preferences.showSpoiler")}
                    description={t("settings.preferences.showSpoilerDesc")}
                    checked={isShowSpoiler}
                    onCheckedChange={setShowSpoiler}
                />
                <SwitchRow
                    label={t("settings.preferences.compactDensity")}
                    description={t("settings.preferences.compactDensityDesc")}
                    checked={compactDensity}
                    onCheckedChange={setCompactDensity}
                />

                <div className="space-y-1.5">
                    <div className="flex min-h-[var(--ar-h-row)] items-center justify-between gap-4 rounded-ar-pill border border-ar-line bg-ar-field py-1.5 pl-4 pr-1.5">
                        <span className="min-w-0 type-ar-h6 text-ar-fg">{t("settings.preferences.resetLocalState")}</span>
                        <Button
                            variant="tonal"
                            size="s"
                            icon={mdRestartAlt}
                            onClick={resetPreferences}
                            aria-describedby={resetDescId}
                            className="shrink-0"
                        >
                            {t("settings.preferences.resetConfirm")}
                        </Button>
                    </div>
                    <RowDescription id={resetDescId}>{t("settings.preferences.resetLocalStateDesc")}</RowDescription>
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

                <div className="space-y-2">
                    <div className="px-4 type-ar-h6 text-ar-fg-muted">{t("settings.about.quickLinks")}</div>
                    <div className="grid grid-cols-2 gap-3">
                        <Button href="/design-system" variant="outlined" size="m" fullWidth onClick={onClose}>
                            {t("navigation.items.designSystem.label")}
                        </Button>
                        <Button href="/about" variant="outlined" size="m" fullWidth onClick={onClose}>
                            {t("navigation.items.about.label")}
                        </Button>
                    </div>
                </div>
            </SettingsGroup>
        </div>
    );

    if (isDesktop) {
        return (
            <SideSheet
                isOpen={isOpen}
                onClose={onClose}
                title={t("settings.title")}
                syncHistory={false}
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
            syncHistory={false}
        >
            {renderBody()}
        </BottomSheet>
    );
}
