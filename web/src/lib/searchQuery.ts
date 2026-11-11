/**
 * Field-agnostic boolean + range search query parser and evaluator.
 *
 * Grammar (precedence high -> low):
 *   atom       = "(" or_expr ")" | field_term | range_term | quoted_term | word_term
 *   and_expr   = atom ( ["AND"] atom )*          // whitespace = implicit AND
 *   or_expr    = and_expr ( "OR" and_expr )*     // AND binds tighter than OR
 *
 * Built for instant client-side filtering across ARCR.cc catalog views.
 */

export type SearchFieldKind = "id" | "date" | "numeric";

export interface SearchFieldConfig {
    key: string;
    kind: SearchFieldKind;
    aliases?: string[];
    decimal?: boolean;
}

export const FIELD_ID: SearchFieldConfig = { key: "id", kind: "id" };
export const FIELD_DATE: SearchFieldConfig = { key: "date", kind: "date" };

/** Helper to declare numeric fields such as tier, weight, value, threat, capacity. */
export function makeNumericField(
    key: string,
    options?: { aliases?: string[]; decimal?: boolean }
): SearchFieldConfig {
    return {
        key,
        kind: "numeric",
        aliases: options?.aliases,
        decimal: options?.decimal,
    };
}

export const FIELD_TIER = makeNumericField("tier", { aliases: ["rarity"] });
export const FIELD_WEIGHT = makeNumericField("weight", { aliases: ["wt"], decimal: true });
export const FIELD_VALUE = makeNumericField("value", { aliases: ["price", "val"] });

export type NumericFieldClause =
    | { op: "eq"; value: number }
    | { op: "range"; min?: number; max?: number };

export type SearchNode =
    | { type: "and"; children: SearchNode[] }
    | { type: "or"; children: SearchNode[] }
    | { type: "text"; value: string }
    | { type: "range"; min?: number; max?: number }
    | { type: "numeric_field"; key: string; clauses: NumericFieldClause[] }
    | { type: "date"; startMs: number; endMs: number }
    | { type: "invalid" };

export interface SearchQuery {
    ast: SearchNode | null;
    isEmpty: boolean;
}

export interface SearchMatchTarget {
    id: number;
    texts: (string | undefined | null)[];
    fields?: Record<string, number | number[] | Date | string | undefined>;
}

const MAX_SAFE_ID = Number.MAX_SAFE_INTEGER;
const RANGE_RE = /^(\d+)?-(\d+)?$/;

function normalizeInput(raw: string): string {
    let out = "";
    for (let i = 0; i < raw.length; i++) {
        const code = raw.charCodeAt(i);
        if (code === 0x3000) out += " ";
        else if (code === 0xff08) out += "(";
        else if (code === 0xff09) out += ")";
        else if (code === 0xff1a) out += ":";
        else if (code === 0xff0c) out += ",";
        else if (code === 0x201c || code === 0x201d) out += '"';
        else out += raw[i];
    }
    return out;
}

type Token =
    | { type: "lparen" }
    | { type: "rparen" }
    | { type: "quoted"; value: string }
    | { type: "word"; value: string };

function tokenize(input: string): Token[] {
    const tokens: Token[] = [];
    let i = 0;
    const n = input.length;

    while (i < n) {
        const ch = input[i];
        if (/\s/.test(ch)) {
            i++;
            continue;
        }
        if (ch === "(") {
            tokens.push({ type: "lparen" });
            i++;
            continue;
        }
        if (ch === ")") {
            tokens.push({ type: "rparen" });
            i++;
            continue;
        }
        if (ch === '"') {
            i++;
            let buf = "";
            while (i < n) {
                if (input[i] === "\\" && i + 1 < n && (input[i + 1] === '"' || input[i + 1] === "\\")) {
                    buf += input[i + 1];
                    i += 2;
                    continue;
                }
                if (input[i] === '"') {
                    i++;
                    break;
                }
                buf += input[i];
                i++;
            }
            tokens.push({ type: "quoted", value: buf });
            continue;
        }
        let start = i;
        let wordBuf = "";
        while (i < n && !/\s/.test(input[i]) && input[i] !== "(" && input[i] !== ")") {
            if (input[i] === '"') {
                wordBuf += input.slice(start, i);
                i++;
                while (i < n) {
                    if (input[i] === "\\" && i + 1 < n && (input[i + 1] === '"' || input[i + 1] === "\\")) {
                        wordBuf += input[i + 1];
                        i += 2;
                        continue;
                    }
                    if (input[i] === '"') {
                        i++;
                        break;
                    }
                    wordBuf += input[i];
                    i++;
                }
                start = i;
                continue;
            }
            i++;
        }
        wordBuf += input.slice(start, i);
        if (wordBuf.length > 0) {
            tokens.push({ type: "word", value: wordBuf });
        }
    }
    return tokens;
}

function parseNonNegNumber(str: string, decimal: boolean): number | null {
    const re = decimal ? /^\d+(?:\.\d+)?$/ : /^\d+$/;
    if (!re.test(str)) return null;
    const n = Number(str);
    if (!Number.isFinite(n) || n > MAX_SAFE_ID) return null;
    return n;
}

function parseBareRange(word: string): { min?: number; max?: number } | null {
    if (word === "-") return null;
    const m = RANGE_RE.exec(word);
    if (!m) return null;
    const min = m[1] !== undefined ? parseNonNegNumber(m[1], false) : undefined;
    const max = m[2] !== undefined ? parseNonNegNumber(m[2], false) : undefined;
    if (min === null || max === null) return null;
    if (min !== undefined && max !== undefined && min > max) {
        return { min: max, max: min };
    }
    return { min: min ?? undefined, max: max ?? undefined };
}

function parseNumericClauseList(raw: string, decimal: boolean): NumericFieldClause[] | null {
    if (!raw) return null;
    const parts = raw.split(",");
    const clauses: NumericFieldClause[] = [];

    for (const part of parts) {
        if (!part || part === "-") return null;
        const dashIdx = part.indexOf("-");
        if (dashIdx === -1) {
            const val = parseNonNegNumber(part, decimal);
            if (val === null) return null;
            clauses.push({ op: "eq", value: val });
        } else {
            if (part.indexOf("-", dashIdx + 1) !== -1) return null;
            const left = part.slice(0, dashIdx);
            const right = part.slice(dashIdx + 1);
            const min = left !== "" ? parseNonNegNumber(left, decimal) : undefined;
            const max = right !== "" ? parseNonNegNumber(right, decimal) : undefined;
            if (left !== "" && min === null) return null;
            if (right !== "" && max === null) return null;
            if (min === undefined && max === undefined) return null;
            if (min !== undefined && max !== undefined && min !== null && max !== null && min > max) {
                clauses.push({ op: "range", min: max, max: min });
            } else {
                clauses.push({ op: "range", min: min ?? undefined, max: max ?? undefined });
            }
        }
    }
    return clauses.length > 0 ? clauses : null;
}

interface ParsedDatePoint {
    year: number;
    month?: number;
    day?: number;
}

function daysInMonth(year: number, month1Based: number): number {
    return new Date(year, month1Based, 0).getDate();
}

function parseDatePoint(raw: string): ParsedDatePoint | null {
    const m = /^(\d{4})(?:\.(\d{1,2})(?:\.(\d{1,2}))?)?$/.exec(raw);
    if (!m) return null;
    const year = Number(m[1]);
    if (year < 1970 || year > 2100) return null;

    if (m[2] === undefined) return { year };
    const month = Number(m[2]);
    if (month < 1 || month > 12) return null;

    if (m[3] === undefined) return { year, month };
    const day = Number(m[3]);
    if (day < 1 || day > daysInMonth(year, month)) return null;

    return { year, month, day };
}

function datePointStartMs(p: ParsedDatePoint): number {
    const month0 = (p.month ?? 1) - 1;
    const day = p.day ?? 1;
    return new Date(p.year, month0, day, 0, 0, 0, 0).getTime();
}

function datePointEndMs(p: ParsedDatePoint): number {
    if (p.month === undefined) {
        return new Date(p.year, 11, 31, 23, 59, 59, 999).getTime();
    }
    if (p.day === undefined) {
        const last = daysInMonth(p.year, p.month);
        return new Date(p.year, p.month - 1, last, 23, 59, 59, 999).getTime();
    }
    return new Date(p.year, p.month - 1, p.day, 23, 59, 59, 999).getTime();
}

function parseDateValue(raw: string): { startMs: number; endMs: number } | null {
    if (!raw || raw === "-") return null;
    const dashIdx = raw.indexOf("-");
    if (dashIdx === -1) {
        const pt = parseDatePoint(raw);
        if (!pt) return null;
        return { startMs: datePointStartMs(pt), endMs: datePointEndMs(pt) };
    }
    if (raw.indexOf("-", dashIdx + 1) !== -1) return null;
    const left = raw.slice(0, dashIdx);
    const right = raw.slice(dashIdx + 1);
    if (left === "" && right === "") return null;

    let startMs = -Infinity;
    let endMs = Infinity;
    if (left !== "") {
        const pt = parseDatePoint(left);
        if (!pt) return null;
        startMs = datePointStartMs(pt);
    }
    if (right !== "") {
        const pt = parseDatePoint(right);
        if (!pt) return null;
        endMs = datePointEndMs(pt);
    }
    if (startMs > endMs) {
        const leftPt = parseDatePoint(left)!;
        const rightPt = parseDatePoint(right)!;
        return { startMs: datePointStartMs(rightPt), endMs: datePointEndMs(leftPt) };
    }
    return { startMs, endMs };
}

function buildFieldMap(fields: SearchFieldConfig[]): Map<string, SearchFieldConfig> {
    const map = new Map<string, SearchFieldConfig>();
    for (const f of fields) {
        map.set(f.key.toLowerCase(), f);
        if (f.aliases) {
            for (const a of f.aliases) {
                map.set(a.toLowerCase(), f);
            }
        }
    }
    return map;
}

function wordToLeaf(word: string, fieldMap: Map<string, SearchFieldConfig>): SearchNode {
    const colonIdx = word.indexOf(":");
    if (colonIdx > 0) {
        const prefix = word.slice(0, colonIdx).toLowerCase();
        const cfg = fieldMap.get(prefix);
        if (cfg) {
            const valuePart = word.slice(colonIdx + 1);
            switch (cfg.kind) {
                case "id": {
                    const clauses = parseNumericClauseList(valuePart, false);
                    if (!clauses) return { type: "invalid" };
                    return { type: "numeric_field", key: cfg.key, clauses };
                }
                case "numeric": {
                    const clauses = parseNumericClauseList(valuePart, Boolean(cfg.decimal));
                    if (!clauses) return { type: "invalid" };
                    return { type: "numeric_field", key: cfg.key, clauses };
                }
                case "date": {
                    const parsed = parseDateValue(valuePart);
                    if (!parsed) return { type: "invalid" };
                    return { type: "date", startMs: parsed.startMs, endMs: parsed.endMs };
                }
            }
        }
    }

    const range = parseBareRange(word);
    if (range) {
        return { type: "range", min: range.min, max: range.max };
    }

    return { type: "text", value: word.toLowerCase() };
}

function isOperatorWord(tok: Token | undefined, op: "AND" | "OR"): boolean {
    return tok?.type === "word" && tok.value.toUpperCase() === op;
}

export function parseSearchQuery(
    raw: string,
    options?: { fields?: SearchFieldConfig[] }
): SearchQuery {
    const normalized = normalizeInput(raw);
    const tokens = tokenize(normalized);
    if (tokens.length === 0) {
        return { ast: null, isEmpty: true };
    }

    const fieldMap = buildFieldMap(options?.fields ?? []);
    let pos = 0;

    function parseOr(): SearchNode | null {
        const children: SearchNode[] = [];
        const first = parseAnd();
        if (first) children.push(first);

        while (pos < tokens.length && isOperatorWord(tokens[pos], "OR")) {
            pos++;
            const next = parseAnd();
            if (next) children.push(next);
        }

        if (children.length === 0) return null;
        if (children.length === 1) return children[0];
        return { type: "or", children };
    }

    function parseAnd(): SearchNode | null {
        const children: SearchNode[] = [];

        while (pos < tokens.length) {
            const tok = tokens[pos];
            if (tok.type === "rparen" || isOperatorWord(tok, "OR")) break;
            if (isOperatorWord(tok, "AND")) {
                pos++;
                continue;
            }
            const atom = parseAtom();
            if (atom) children.push(atom);
        }

        if (children.length === 0) return null;
        if (children.length === 1) return children[0];
        return { type: "and", children };
    }

    function parseAtom(): SearchNode | null {
        const tok = tokens[pos];
        if (!tok) return null;

        if (tok.type === "lparen") {
            pos++;
            const inner = parseOr();
            if (pos < tokens.length && tokens[pos].type === "rparen") {
                pos++;
            }
            return inner;
        }
        if (tok.type === "rparen") {
            pos++;
            return null;
        }
        if (tok.type === "quoted") {
            pos++;
            if (tok.value.length === 0) return null;
            return { type: "text", value: tok.value.toLowerCase() };
        }
        pos++;
        return wordToLeaf(tok.value, fieldMap);
    }

    const children: SearchNode[] = [];
    while (pos < tokens.length) {
        if (tokens[pos].type === "rparen") {
            pos++;
            continue;
        }
        const node = parseOr();
        if (node) children.push(node);
    }

    let ast: SearchNode | null;
    if (children.length === 0) ast = null;
    else if (children.length === 1) ast = children[0];
    else ast = { type: "and", children };

    return { ast, isEmpty: ast === null };
}

function matchesNumericClause(val: number, clause: NumericFieldClause): boolean {
    if (clause.op === "eq") return val === clause.value;
    if (clause.min !== undefined && val < clause.min) return false;
    if (clause.max !== undefined && val > clause.max) return false;
    return true;
}

function matchesNumericClauses(
    raw: number | number[] | Date | string | undefined,
    clauses: NumericFieldClause[]
): boolean {
    if (raw === undefined) return false;
    if (typeof raw === "number") {
        if (!Number.isFinite(raw)) return false;
        return clauses.some((c) => matchesNumericClause(raw, c));
    }
    if (Array.isArray(raw)) {
        return raw.some((v) => Number.isFinite(v) && clauses.some((c) => matchesNumericClause(v, c)));
    }
    return false;
}

function resolveDateMs(raw: number | number[] | Date | string | undefined): number | null {
    if (raw === undefined) return null;
    if (typeof raw === "number") return Number.isFinite(raw) ? raw : null;
    if (raw instanceof Date) {
        const ms = raw.getTime();
        return Number.isFinite(ms) ? ms : null;
    }
    if (typeof raw === "string") {
        const ms = Date.parse(raw);
        return Number.isFinite(ms) ? ms : null;
    }
    return null;
}

export function matchesSearchQuery(query: SearchQuery, target: SearchMatchTarget): boolean {
    if (query.isEmpty || !query.ast) return true;

    let loweredTexts: string[] | null = null;
    const getTexts = (): string[] => {
        if (loweredTexts === null) {
            loweredTexts = [];
            for (const t of target.texts) {
                if (t) loweredTexts.push(t.toLowerCase());
            }
            loweredTexts.push(String(target.id));
        }
        return loweredTexts;
    };

    const evalNode = (node: SearchNode): boolean => {
        switch (node.type) {
            case "invalid":
                return false;
            case "and":
                return node.children.every(evalNode);
            case "or":
                return node.children.some(evalNode);
            case "text": {
                const texts = getTexts();
                return texts.some((t) => t.includes(node.value));
            }
            case "range": {
                if (node.min !== undefined && target.id < node.min) return false;
                if (node.max !== undefined && target.id > node.max) return false;
                return true;
            }
            case "numeric_field": {
                if (node.key === "id") {
                    return node.clauses.some((c) => matchesNumericClause(target.id, c));
                }
                return matchesNumericClauses(target.fields?.[node.key], node.clauses);
            }
            case "date": {
                const ms = resolveDateMs(target.fields?.date);
                if (ms === null) return false;
                return ms >= node.startMs && ms <= node.endMs;
            }
        }
    };

    return evalNode(query.ast);
}
