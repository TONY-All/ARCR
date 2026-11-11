"use client";

import React, { useState } from "react";
import BrandLogo from "@/components/common/BrandLogo";
import StarMoeLogo from "@/components/common/StarMoeLogo";
import ExternalLink from "@/components/ExternalLink";
import LocalizedLink from "@/components/LocalizedLink";
import {
    BottomSheet,
    Button,
    Divider,
    Icon,
    SegmentedButton,
    SideSheet,
    Switch,
    Tabs,
    cn,
} from "@/components/md3";
import {
    mdCheck,
    mdDarkMode,
    mdDesktopWindows,
    mdInfo,
    mdLightMode,
    mdPalette,
    mdRestartAlt,
    mdTune,
} from "@/components/md3/icons";
import { useI18n } from "@/contexts/I18nContext";
import { useTheme } from "@/contexts/ThemeContext";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { getAppVersion, getGitCommitSha } from "@/lib/app-version";
import type { ColorSchemePreference } from "@/lib/colorScheme";
import { SUPPORTED_UI_LOCALES, UI_LOCALE_LABELS, type UiLocale } from "@/lib/i18n/locales";
import { THEME_SEEDS, THEME_SEED_GROUPS, type ThemeSeedId } from "@/lib/theme-seeds";
import { THEME_CURSOR_PREVIEW_TYPES, getThemeCursorDataUri } from "@/lib/themeCursor";

interface SettingsPanelProps {
    isOpen: boolean;
    onClose: () => void;
}

type SettingsTab = "visual" | "preferences" | "about";

export default function SettingsPanel({ isOpen, onClose }: SettingsPanelProps) {
    const { locale, setLocale, t } = useI18n();
    const {
        colorMode,
        seedId,
        themeColor,
        isThemeCursorEnabled,
        isShowSpoiler,
        compactDensity,
        setColorMode,
        setSeedId,
        setThemeCursorEnabled,
        setShowSpoiler,
        setCompactDensity,
        resetPreferences,
    } = useTheme();

    const isDesktop = useMediaQuery("(min-width: 640px)", true);
    const [activeTab, setActiveTab] = useState<SettingsTab>("visual");

    const renderBody = () => (
        <div className="space-y-5">
            <Tabs
                variant="secondary"
                value={activeTab}
                onValueChange={(val) => setActiveTab(val as SettingsTab)}
                items={[
                    { value: "visual", label: t("settings.tabs.visual"), icon: mdPalette },
                    { value: "preferences", label: t("settings.tabs.preferences"), icon: mdTune },
                    { value: "about", label: t("settings.tabs.about"), icon: mdInfo },
                ]}
            />

            {activeTab === "visual" && (
                <div className="space-y-5 pt-1">
                    {/* Appearance mode */}
                    <section className="space-y-2">
                        <h3 className="type-title-s text-on-surface">{t("settings.visual.colorMode")}</h3>
                        <SegmentedButton
                            className="w-full"
                            value={colorMode}
                            onValueChange={(val) => setColorMode(val as ColorSchemePreference)}
                            options={[
                                { value: "system", label: t("settings.visual.modes.system"), icon: mdDesktopWindows },
                                { value: "light", label: t("settings.visual.modes.light"), icon: mdLightMode },
                                { value: "dark", label: t("settings.visual.modes.dark"), icon: mdDarkMode },
                            ]}
                        />
                    </section>

                    {/* UI Language */}
                    <section className="space-y-2">
                        <h3 className="type-title-s text-on-surface">{t("settings.visual.uiLanguage")}</h3>
                        <SegmentedButton
                            className="w-full"
                            value={locale}
                            onValueChange={(val) => setLocale(val as UiLocale)}
                            options={SUPPORTED_UI_LOCALES.map((loc) => ({
                                value: loc,
                                label: UI_LOCALE_LABELS[loc],
                            }))}
                        />
                    </section>

                    <Divider />

                    {/* 12 HCT Dynamic Color Seeds */}
                    <section className="space-y-3">
                        <div>
                            <h3 className="type-title-s text-on-surface">{t("settings.visual.themeSeed")}</h3>
                            <p className="mt-0.5 type-body-s text-on-surface-variant">
                                {t("settings.visual.themeSeedDesc")}
                            </p>
                        </div>

                        {THEME_SEED_GROUPS.map((group) => (
                            <div key={group.id} className="space-y-2">
                                <div className="type-label-m text-on-surface-variant">
                                    {t(group.labelKey)}
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                    {group.seeds.map((id: ThemeSeedId) => {
                                        const hex = THEME_SEEDS[id];
                                        const selected = seedId === id;
                                        return (
                                            <button
                                                key={id}
                                                type="button"
                                                onClick={() => setSeedId(id)}
                                                className={cn(
                                                    "state-layer focus-ring flex cursor-pointer items-center gap-2.5 rounded-md3-md px-3 py-2 text-left transition-colors",
                                                    selected
                                                        ? "bg-secondary-container text-on-secondary-container ring-1 ring-primary"
                                                        : "bg-surface-container text-on-surface hover:bg-surface-container-high",
                                                )}
                                            >
                                                <span
                                                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full shadow-xs"
                                                    style={{ backgroundColor: hex }}
                                                >
                                                    {selected && (
                                                        <Icon path={mdCheck} size={13} className="text-white drop-shadow-xs" />
                                                    )}
                                                </span>
                                                <span className="truncate type-label-m">
                                                    {t(`settings.visual.seeds.${id}`)}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        ))}
                    </section>

                    <Divider />

                    {/* Theme cursor toggle + live ARCR tactical cursor preview */}
                    <div className="space-y-3 rounded-md3-md bg-surface-container p-3.5">
                        <div className="flex items-center justify-between gap-4">
                            <div className="min-w-0">
                                <div className="type-title-s text-on-surface">{t("settings.visual.themeCursor")}</div>
                                <p className="mt-0.5 type-body-s text-on-surface-variant">
                                    {t("settings.visual.themeCursorDesc")}
                                </p>
                            </div>
                            <Switch
                                checked={isThemeCursorEnabled}
                                onCheckedChange={setThemeCursorEnabled}
                                aria-label={t("settings.visual.themeCursor")}
                            />
                        </div>

                        <div className="grid grid-cols-6 gap-1.5 pt-1">
                            {THEME_CURSOR_PREVIEW_TYPES.map((cursorType) => (
                                <div
                                    key={cursorType}
                                    title={cursorType}
                                    className={cn(
                                        "flex flex-col items-center justify-center gap-1 rounded-md3-sm bg-surface-container-high/80 py-2 transition-opacity",
                                        cursorType === "pointer" && "cursor-pointer",
                                        cursorType === "text" && "cursor-text",
                                        cursorType === "grab" && "cursor-grab",
                                        cursorType === "zoom-in" && "cursor-zoom-in",
                                        cursorType === "not-allowed" && "cursor-not-allowed",
                                        !isThemeCursorEnabled && "opacity-45",
                                    )}
                                >
                                    <img
                                        src={getThemeCursorDataUri(cursorType, themeColor)}
                                        alt={cursorType}
                                        width={24}
                                        height={24}
                                        className="h-6 w-6 select-none"
                                    />
                                    <span className="font-mono text-[10px] text-on-surface-variant">
                                        {cursorType === "not-allowed" ? "lock" : cursorType}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {activeTab === "preferences" && (
                <div className="space-y-3 pt-1">
                    <div className="flex items-center justify-between gap-4 rounded-md3-md bg-surface-container p-3.5">
                        <div className="min-w-0">
                            <div className="type-title-s text-on-surface">{t("settings.preferences.showSpoiler")}</div>
                            <p className="mt-0.5 type-body-s text-on-surface-variant">
                                {t("settings.preferences.showSpoilerDesc")}
                            </p>
                        </div>
                        <Switch
                            checked={isShowSpoiler}
                            onCheckedChange={setShowSpoiler}
                            aria-label={t("settings.preferences.showSpoiler")}
                        />
                    </div>

                    <div className="flex items-center justify-between gap-4 rounded-md3-md bg-surface-container p-3.5">
                        <div className="min-w-0">
                            <div className="type-title-s text-on-surface">{t("settings.preferences.compactDensity")}</div>
                            <p className="mt-0.5 type-body-s text-on-surface-variant">
                                {t("settings.preferences.compactDensityDesc")}
                            </p>
                        </div>
                        <Switch
                            checked={compactDensity}
                            onCheckedChange={setCompactDensity}
                            aria-label={t("settings.preferences.compactDensity")}
                        />
                    </div>

                    <Divider />

                    <div className="rounded-md3-md bg-surface-container p-3.5">
                        <div className="type-title-s text-on-surface">{t("settings.preferences.resetLocalState")}</div>
                        <p className="mt-0.5 mb-3 type-body-s text-on-surface-variant">
                            {t("settings.preferences.resetLocalStateDesc")}
                        </p>
                        <Button
                            variant="tonal"
                            size="s"
                            icon={mdRestartAlt}
                            onClick={resetPreferences}
                        >
                            {t("settings.preferences.resetConfirm")}
                        </Button>
                    </div>
                </div>
            )}

            {activeTab === "about" && (
                <div className="space-y-4 pt-1">
                    <div className="flex flex-col items-center rounded-md3-lg bg-surface-container p-6 text-center">
                        <BrandLogo className="h-7 w-auto text-primary" />
                        <p className="mt-2 type-body-s text-on-surface-variant">
                            {t("settings.about.subtitle")}
                        </p>
                    </div>

                    <div className="divide-y divide-outline-variant rounded-md3-lg bg-surface-container px-4">
                        <div className="flex items-center justify-between py-3">
                            <span className="type-body-m text-on-surface-variant">{t("settings.about.version")}</span>
                            <span className="font-mono type-label-m text-on-surface">{getAppVersion()}</span>
                        </div>
                        <div className="flex items-center justify-between py-3">
                            <span className="type-body-m text-on-surface-variant">{t("settings.about.commit")}</span>
                            <span className="font-mono type-label-m text-on-surface">{getGitCommitSha()}</span>
                        </div>
                        <div className="flex items-center justify-between py-3">
                            <span className="type-body-m text-on-surface-variant">{t("settings.about.architecture")}</span>
                            <span className="type-label-m text-primary">{t("settings.about.architectureValue")}</span>
                        </div>
                        <div className="flex items-center justify-between py-3">
                            <span className="type-body-m text-on-surface-variant">{t("about.uiDesign")}</span>
                            <ExternalLink
                                href="https://star.moe"
                                className="focus-ring inline-flex items-center gap-1.5 rounded-sm type-label-m text-on-surface transition-colors hover:text-primary"
                            >
                                <StarMoeLogo className="h-3.5 w-auto text-primary" />
                                <span>StarMoe</span>
                            </ExternalLink>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <div className="type-label-m text-on-surface-variant">{t("settings.about.quickLinks")}</div>
                        <div className="grid grid-cols-2 gap-2">
                            <LocalizedLink
                                href="/design-system"
                                onClick={onClose}
                                className="state-layer focus-ring rounded-md3-md bg-surface-container p-3 text-center type-label-m text-primary hover:bg-surface-container-high"
                            >
                                {t("navigation.items.designSystem.label")}
                            </LocalizedLink>
                            <LocalizedLink
                                href="/about"
                                onClick={onClose}
                                className="state-layer focus-ring rounded-md3-md bg-surface-container p-3 text-center type-label-m text-primary hover:bg-surface-container-high"
                            >
                                {t("navigation.items.about.label")}
                            </LocalizedLink>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );

    if (isDesktop) {
        return (
            <SideSheet
                isOpen={isOpen}
                onClose={onClose}
                title={t("settings.title")}
                syncHistory={false}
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
