import { DEFAULT_UI_LOCALE, type UiLocale } from "./locales";
import { getMessageByPath, interpolateMessage, type MessageInterpolationValues } from "./format";
import type { MessageTree } from "./messages/types";
import zhCN from "./messages/zh-CN";
import enUS from "./messages/en-US";
import jaJP from "./messages/ja-JP";

const STATIC_MESSAGES: Record<UiLocale, MessageTree> = {
    "zh-CN": zhCN,
    "en-US": enUS,
    "ja-JP": jaJP,
};

export async function loadUiMessages(locale: UiLocale): Promise<MessageTree> {
    return STATIC_MESSAGES[locale] ?? zhCN;
}

export function getInitialUiMessages(locale: UiLocale = DEFAULT_UI_LOCALE): MessageTree {
    return STATIC_MESSAGES[locale] ?? zhCN;
}

export function translateMessage(
    messages: MessageTree,
    key: string,
    values?: MessageInterpolationValues,
): string {
    const primary = getMessageByPath(messages, key);
    if (primary !== null) return interpolateMessage(primary, values);

    const fallback = getMessageByPath(zhCN, key);
    if (fallback !== null) return interpolateMessage(fallback, values);

    return key;
}

export * from "./locales";
export * from "./format";
export type { MessageTree } from "./messages/types";
