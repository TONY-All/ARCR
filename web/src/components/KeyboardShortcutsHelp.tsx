"use client";
import React from "react";
import {
    formatShortcutComboForDisplay,
    getShortcutsByCategory,
    SHORTCUT_CATEGORY_LABEL_KEYS,
    SHORTCUT_CATEGORY_ORDER,
} from "@/lib/shortcuts";
import { useI18n } from "@/contexts/I18nContext";
import { Dialog } from "@/components/md3";

interface KeyboardShortcutsHelpProps {
    isOpen: boolean;
    onClose: () => void;
}

const KBD_CLASS = "inline-flex min-w-[1.5rem] justify-center rounded-md3-xs border border-outline-variant px-1.5 type-label-s text-on-surface-variant";
const SEP_CLASS = "mx-0.5 type-label-s text-outline";

export default function KeyboardShortcutsHelp({ isOpen, onClose }: KeyboardShortcutsHelpProps) {
    const { t } = useI18n();

    const groups = SHORTCUT_CATEGORY_ORDER.map((cat) => ({
        category: cat,
        titleKey: SHORTCUT_CATEGORY_LABEL_KEYS[cat],
        shortcuts: getShortcutsByCategory(cat),
    })).filter((g) => g.shortcuts.length > 0);

    return (
        <Dialog isOpen={isOpen} onClose={onClose} title={t("shortcuts.title")} size="md" syncHistory={false} bodyClassName="pb-4">
            {groups.map((group) => (
                <section key={group.category} className="mb-4 last:mb-0">
                    <h3 className="mb-1 type-title-s text-primary">{t(group.titleKey)}</h3>
                    <div className="divide-y divide-outline-variant">
                        {group.shortcuts.map((shortcut) => (
                            <div key={shortcut.id} className="flex items-center justify-between gap-3 py-2">
                                <span className="type-body-m text-on-surface">{t(shortcut.descriptionKey)}</span>
                                <div className="flex flex-wrap items-center justify-end gap-1">
                                    {shortcut.combos.map((combo, comboIdx) => {
                                        const steps = formatShortcutComboForDisplay(combo);
                                        return (
                                            <React.Fragment key={`${shortcut.id}-${combo}`}>
                                                {comboIdx > 0 && <span className={SEP_CLASS}>{t("common.separator.or")}</span>}
                                                {steps.map((stepKeys, stepIdx) => (
                                                    <React.Fragment key={`${shortcut.id}-${combo}-step-${stepIdx}`}>
                                                        {stepIdx > 0 && <span className={SEP_CLASS}>{t("common.separator.then")}</span>}
                                                        {stepKeys.map((keyLabel, keyIdx) => (
                                                            <React.Fragment key={`${shortcut.id}-${combo}-step-${stepIdx}-key-${keyIdx}`}>
                                                                {keyIdx > 0 && <span className={SEP_CLASS}>+</span>}
                                                                <kbd className={KBD_CLASS}>{keyLabel}</kbd>
                                                            </React.Fragment>
                                                        ))}
                                                    </React.Fragment>
                                                ))}
                                            </React.Fragment>
                                        );
                                    })}
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            ))}
            <p className="mt-4 border-t border-outline-variant pt-3 text-center type-body-s text-on-surface-variant">
                {t("shortcuts.footer")}
            </p>
        </Dialog>
    );
}
