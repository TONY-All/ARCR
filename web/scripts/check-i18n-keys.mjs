#!/usr/bin/env node
/**
 * Verifies that zh-CN, en-US, and ja-JP message trees contain the exact same leaf keys.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const webRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const locales = ["zh-CN", "en-US", "ja-JP"];

function collectKeys(obj, prefix = "") {
    const keys = [];
    for (const [k, v] of Object.entries(obj)) {
        const next = prefix ? `${prefix}.${k}` : k;
        if (v && typeof v === "object") {
            keys.push(...collectKeys(v, next));
        } else {
            keys.push(next);
        }
    }
    return keys.sort();
}

const loaded = {};
for (const locale of locales) {
    const file = path.join(webRoot, "src/lib/i18n/messages", locale, "index.ts");
    if (!fs.existsSync(file)) {
        console.error(`[i18n] Missing locale file: ${file}`);
        process.exit(1);
    }
    // Strip `satisfies MessageTree` and type import so Node can evaluate cleanly if needed
    const mod = await import(pathToFileURL(file).href);
    loaded[locale] = collectKeys(mod.default);
}

const baseKeys = new Set(loaded["zh-CN"]);
let hasError = false;

for (const locale of locales.slice(1)) {
    const targetKeys = new Set(loaded[locale]);
    const missing = [...baseKeys].filter((k) => !targetKeys.has(k));
    const extra = [...targetKeys].filter((k) => !baseKeys.has(k));
    if (missing.length > 0 || extra.length > 0) {
        hasError = true;
        console.error(`[i18n] Key mismatch in ${locale}:`);
        if (missing.length) console.error(`  Missing (${missing.length}): ${missing.join(", ")}`);
        if (extra.length) console.error(`  Extra (${extra.length}): ${extra.join(", ")}`);
    }
}

if (hasError) {
    process.exit(1);
}
console.log(`[i18n] Verified ${baseKeys.size} keys aligned across ${locales.join(", ")}.`);
