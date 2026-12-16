/**
 * 服务端读取站点数据（只在 Server Component / 构建时调用）。
 * 数据目录：web/data/<版本>/，版本取 web/data/current.json。
 * 数据由 ArcSite/research/site_export/build_site_data.py 生成，不进 git。
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { cache } from "react";

import type { UiLocale } from "@/lib/i18n/locales";

import type { DataManifest, ItemDetail, ItemIndexEntry, Trader } from "./types";

const DATA_ROOT = path.join(process.cwd(), "data");

async function readJson<T>(file: string): Promise<T> {
    return JSON.parse(await readFile(file, "utf8")) as T;
}

export const getDataVersion = cache(async (): Promise<string> => {
    const { version } = await readJson<{ version: string }>(path.join(DATA_ROOT, "current.json"));
    return version;
});

async function readVersioned<T>(name: string): Promise<T> {
    return readJson<T>(path.join(DATA_ROOT, await getDataVersion(), name));
}

export const loadManifest = cache(() => readVersioned<DataManifest>("manifest.json"));

export const loadItemIndex = cache((locale: UiLocale) =>
    readVersioned<ItemIndexEntry[]>(`items.index.${locale}.json`));

export const loadItemDetails = cache((locale: UiLocale) =>
    readVersioned<Record<string, ItemDetail>>(`items.detail.${locale}.json`));

export async function loadItemDetail(locale: UiLocale, id: string): Promise<ItemDetail | null> {
    return (await loadItemDetails(locale))[id] ?? null;
}

export const loadTraders = cache((locale: UiLocale) =>
    readVersioned<Trader[]>(`traders.${locale}.json`));

/** 图标贴图名 → /assets/<版本>/icons/<哈希>.webp（make_icons.py 生成）。缺文件时返回空表。 */
export const loadIcons = cache(async (): Promise<Record<string, string>> => {
    try {
        return await readVersioned<Record<string, string>>("icons.json");
    } catch {
        return {};
    }
});
