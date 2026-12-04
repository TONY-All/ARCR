"use client";
import { useI18n } from "@/contexts/I18nContext";

/**
 * Advanced search syntax help panel, rendered inside the search box area
 * (toggled by the "?" button in BaseFilters).
 *
 * Built-in rows explain the shared grammar (space/AND/OR/parens/range/quotes);
 * `fieldItems` renders the field registry of the host page (e.g. id:, tier:, weight:, value:)
 * driven by the same list the page uses to configure the parser.
 */
export interface SearchSyntaxHelpFieldItem {
    /** Localized field description, e.g. "tier: — Tier filter (equal / list / range)" */
    label: string;
    /** Example snippet shown on the right */
    example: string;
}

interface SearchSyntaxHelpProps {
    fieldItems: SearchSyntaxHelpFieldItem[];
}

export default function SearchSyntaxHelp({ fieldItems }: SearchSyntaxHelpProps) {
    const { t } = useI18n();

    const baseRows: { label: string; example: string }[] = [
        { label: t("search.syntax.space"), example: "arc rifle" },
        { label: t("search.syntax.andExplicit"), example: "rifle AND 1-50" },
        { label: t("search.syntax.or"), example: "rifle OR shotgun" },
        { label: t("search.syntax.group"), example: "(rifle OR gadget) AND 1-50" },
        { label: t("search.syntax.range"), example: "1-100" },
        { label: t("search.syntax.quote"), example: '"MK-2" · "ARC-01"' },
        { label: t("search.syntax.numericOnly"), example: "" },
    ];

    const rows = [...baseRows, ...fieldItems];

    return (
        <div className="space-y-2.5 rounded-ar-md border border-ar-line-faint bg-ar-layer-3 p-4 text-ar-fg">
            <p className="flex items-center gap-3 type-ar-h6 text-ar-fg">
                <span className="shrink-0">{t("search.syntax.title")}</span>
                <span aria-hidden="true" className="h-px min-w-6 flex-1 bg-ar-line" />
            </p>
            {rows.map((row, i) => (
                <div key={i} className="flex items-baseline justify-between gap-3">
                    <span className="type-ar-caption text-ar-fg-muted">{row.label}</span>
                    {row.example !== "" && (
                        <code className="whitespace-nowrap rounded-ar-sm bg-ar-layer-4 px-1.5 py-0.5 type-ar-mono text-[11px] text-ar-fg">
                            {row.example}
                        </code>
                    )}
                </div>
            ))}
        </div>
    );
}
