"use client";
import React from "react";
import {
    formatShortcutComboForDisplay,
    getShortcutsByCategory,
    SHORTCUT_CATEGORY_LABEL_KEYS,
    SHORTCUT_CATEGORY_ORDER,
} from "@/lib/shortcuts";
import { useI18n } from "@/contexts/I18nContext";
import { Callout, Dialog } from "@/components/md3";

interface KeyboardShortcutsHelpProps {
    isOpen: boolean;
    onClose: () => void;
}

/* ==========================================================================
   Shortcut list (DESIGN.md 8.8): two-part dialog, keycaps on the left and the
   description on the right. The dialog's upper part is a cream card, where
   keycaps are black with cream text (.ar-keycap--dark). It has no button bar,
   so it keeps the header ×; a dim "Esc Back" line closes the list while the
   keyboard is in use. Back (and the phone's back gesture) closes it too
   (syncHistory).
   ========================================================================== */

const KBD_CLASS = "ar-keycap ar-keycap--dark";
const SEP_CLASS = "type-ar-caption text-ar-fg-muted";

export default function KeyboardShortcutsHelp({ isOpen, onClose }: KeyboardShortcutsHelpProps) {
    const { t } = useI18n();

    const groups = SHORTCUT_CATEGORY_ORDER.map((cat) => ({
        category: cat,
        titleKey: SHORTCUT_CATEGORY_LABEL_KEYS[cat],
        shortcuts: getShortcutsByCategory(cat),
    })).filter((g) => g.shortcuts.length > 0);

    return (
        <Dialog isOpen={isOpen} onClose={onClose} title={t("shortcuts.title")} size="md" syncHistory escHint={false}>
            <div className="space-y-6">
                {groups.map((group) => (
                    <section key={group.category}>
                        {/* Group header: text + rule */}
                        <h3 className="mb-1 flex items-center gap-3 type-ar-h6 text-ar-accent-text">
                            <span className="shrink-0">{t(group.titleKey)}</span>
                            <span aria-hidden="true" className="h-px min-w-6 flex-1 bg-ar-line" />
                        </h3>
                        <div className="divide-y divide-ar-line-faint">
                            {group.shortcuts.map((shortcut) => (
                                <div
                                    key={shortcut.id}
                                    className="grid grid-cols-[minmax(7.5rem,40%)_minmax(0,1fr)] items-center gap-4 py-2.5"
                                >
                                    <div className="flex flex-wrap items-center gap-1">
                                        {shortcut.combos.map((combo, comboIdx) => {
                                            const steps = formatShortcutComboForDisplay(combo);
                                            return (
                                                <React.Fragment key={`${shortcut.id}-${combo}`}>
                                                    {comboIdx > 0 && <span className={`mx-1 ${SEP_CLASS}`}>{t("common.separator.or")}</span>}
                                                    {steps.map((stepKeys, stepIdx) => (
                                                        <React.Fragment key={`${shortcut.id}-${combo}-step-${stepIdx}`}>
                                                            {stepIdx > 0 && <span className={`mx-1 ${SEP_CLASS}`}>{t("common.separator.then")}</span>}
                                                            {stepKeys.map((keyLabel, keyIdx) => (
                                                                <React.Fragment key={`${shortcut.id}-${combo}-step-${stepIdx}-key-${keyIdx}`}>
                                                                    {keyIdx > 0 && <span className={SEP_CLASS} aria-hidden="true">+</span>}
                                                                    <kbd className={KBD_CLASS}>{keyLabel}</kbd>
                                                                </React.Fragment>
                                                            ))}
                                                        </React.Fragment>
                                                    ))}
                                                </React.Fragment>
                                            );
                                        })}
                                    </div>
                                    <span className="type-ar-details text-ar-fg">{t(shortcut.descriptionKey)}</span>
                                </div>
                            ))}
                        </div>
                    </section>
                ))}
                <div className="space-y-3 border-t border-ar-line-faint pt-4">
                    <p className="type-ar-caption text-ar-fg-muted">{t("shortcuts.footer")}</p>
                    <span data-ar-sound="UI.Sound.Button.BackExit" className="contents">
                        <Callout keys="Esc" label={t("common.action.back")} dim tone="dark" when="keyboard" onActivate={onClose} />
                    </span>
                </div>
            </div>
        </Dialog>
    );
}
