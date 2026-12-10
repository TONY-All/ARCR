/* Recursive crafting plan. Pure functions, no React. */

import type { Qty, WorkshopRecipe } from "@/lib/data/workshop";

export type RecipeIndex = Map<string, WorkshopRecipe[]>;

export function indexRecipes(recipes: readonly WorkshopRecipe[], stationRank: (key: string) => number): RecipeIndex {
    const byOutput: RecipeIndex = new Map();
    for (const r of recipes) {
        const list = byOutput.get(r.output);
        if (list) list.push(r);
        else byOutput.set(r.output, [r]);
    }
    // Default recipe first: a workshop bench before field craft and upgrades, lower level first.
    const weight = (r: WorkshopRecipe) =>
        (r.station === "upgrade" ? 2000 : 0) + stationRank(r.station) * 10 + (r.level ?? 0);
    for (const list of byOutput.values()) list.sort((a, b) => weight(a) - weight(b));
    return byOutput;
}

export interface PlanNode {
    /** Path key, unique in the tree. */
    key: string;
    id: string;
    need: number;
    recipe: WorkshopRecipe | null;
    /** Crafts of this branch alone (ceil(need / outQty)) when expanded. */
    crafts: number;
    expanded: boolean;
    craftable: boolean;
    cycle: boolean;
    children: PlanNode[];
}

export interface PlanOptions {
    recipes: RecipeIndex;
    /** Chosen recipe per item (offerId); missing = the default. */
    choice: Record<string, string>;
    /** Expanded intermediates (item ids). The root is always expanded. */
    expanded: ReadonlySet<string>;
    expandAll: boolean;
}

export function recipeFor(id: string, opts: Pick<PlanOptions, "recipes" | "choice">): WorkshopRecipe | null {
    const list = opts.recipes.get(id);
    if (!list?.length) return null;
    return list.find((r) => r.offerId === opts.choice[id]) ?? list[0];
}

export function buildTree(rootId: string, qty: number, opts: PlanOptions): PlanNode {
    const walk = (id: string, need: number, key: string, path: Set<string>, root: boolean): PlanNode => {
        const recipe = recipeFor(id, opts);
        const cycle = path.has(id);
        const expanded = !!recipe && !cycle && (root || opts.expandAll || opts.expanded.has(id));
        const crafts = expanded && recipe ? Math.ceil(need / recipe.outQty) : 0;
        const node: PlanNode = { key, id, need, recipe, crafts, expanded, craftable: !!recipe, cycle, children: [] };
        if (expanded && recipe) {
            const next = new Set(path).add(id);
            node.children = recipe.inputs.map((input, i) => walk(input.id, input.qty * crafts, `${key}/${i}`, next, false));
        }
        return node;
    };
    return walk(rootId, qty, "r", new Set(), true);
}

export interface PlanTotals {
    /** Materials not crafted (leaves), merged. */
    base: Qty[];
    /** Crafts per recipe, merged across branches. */
    steps: { recipe: WorkshopRecipe; crafts: number; need: number }[];
    /** Output beyond the demand, per item. */
    surplus: Qty[];
    /** Highest level needed per station key. */
    stations: Map<string, number | null>;
}

/**
 * Totals with demand merged before rounding: an intermediate needed in several
 * branches is crafted ceil(sum / outQty) times, not once per branch.
 */
export function computeTotals(rootId: string, qty: number, opts: PlanOptions): PlanTotals {
    const expandedRecipe = (id: string, root: boolean) => {
        const r = recipeFor(id, opts);
        return r && (root || opts.expandAll || opts.expanded.has(id)) ? r : null;
    };
    // Topological order over the expanded graph (DFS post-order, back edges cut).
    const order: string[] = [];
    const state = new Map<string, 1 | 2>();
    const cut = new Set<string>(); // "from>to" edges dropped to break a loop
    const visit = (id: string, root: boolean) => {
        state.set(id, 1);
        const r = expandedRecipe(id, root);
        if (r) {
            for (const input of r.inputs) {
                const s = state.get(input.id);
                if (s === 1) cut.add(`${id}>${input.id}`);
                else if (!s) visit(input.id, false);
            }
        }
        state.set(id, 2);
        order.push(id);
    };
    visit(rootId, true);
    order.reverse();

    const demand = new Map<string, number>([[rootId, qty]]);
    const steps: PlanTotals["steps"] = [];
    const base = new Map<string, number>();
    const surplus: Qty[] = [];
    const stations = new Map<string, number | null>();
    for (const id of order) {
        const need = demand.get(id) ?? 0;
        if (need <= 0) continue;
        const r = expandedRecipe(id, id === rootId);
        if (!r) {
            base.set(id, (base.get(id) ?? 0) + need);
            continue;
        }
        const crafts = Math.ceil(need / r.outQty);
        steps.push({ recipe: r, crafts, need });
        const extra = crafts * r.outQty - need;
        if (extra > 0) surplus.push({ id, qty: extra });
        const prev = stations.get(r.station);
        stations.set(r.station, r.level === null ? (prev ?? null) : Math.max(prev ?? 0, r.level));
        for (const input of r.inputs) {
            const amount = input.qty * crafts;
            if (cut.has(`${id}>${input.id}`)) base.set(input.id, (base.get(input.id) ?? 0) + amount);
            else demand.set(input.id, (demand.get(input.id) ?? 0) + amount);
        }
    }
    return {
        base: [...base].map(([id, q]) => ({ id, qty: q })),
        steps,
        surplus,
        stations,
    };
}

/** Every item id that can be expanded somewhere below the root (for "expand all"). */
export function craftableBelow(rootId: string, opts: Pick<PlanOptions, "recipes" | "choice">): Set<string> {
    const out = new Set<string>();
    const walk = (id: string, seen: Set<string>) => {
        const r = recipeFor(id, opts);
        if (!r || seen.has(id)) return;
        seen.add(id);
        for (const input of r.inputs) {
            if (opts.recipes.has(input.id)) out.add(input.id);
            walk(input.id, seen);
        }
    };
    walk(rootId, new Set());
    return out;
}
