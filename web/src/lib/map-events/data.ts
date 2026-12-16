/** 地图条件图鉴数据（服务端读取，build_conditions_data.py 生成 conditions.<locale>.json）。 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { cache } from "react";

import { getDataVersion } from "@/lib/data/load";
import type { UiLocale } from "@/lib/i18n/locales";

import type { ConditionsData } from "./types";

export const loadConditions = cache(async (locale: UiLocale): Promise<ConditionsData> => {
    const file = path.join(process.cwd(), "data", await getDataVersion(), `conditions.${locale}.json`);
    try {
        return JSON.parse(await readFile(file, "utf8")) as ConditionsData;
    } catch {
        return { version: "", conditions: [] };
    }
});
