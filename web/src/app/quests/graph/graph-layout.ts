import type { QuestPageData } from "@/lib/data/quests";

export const NODE_W = 192;
export const NODE_H = 156;
const GAP_X = 80;
const GAP_Y = 24;
const GAP_COMPONENT = 72;

export interface GraphNode {
    id: string;
    x: number;
    y: number;
}

export interface GraphEdge {
    from: string;
    to: string;
}

export interface GraphLayout {
    nodes: GraphNode[];
    edges: GraphEdge[];
    width: number;
    height: number;
}

/**
 * Quests linked by prerequisites (questEdges), drawn left to right: each connected group on its own band
 * (largest first), a quest's column is its longest prerequisite path, and within a column quests sit at the
 * mean height of their prerequisites, pushed down only to avoid overlap.
 */
export function layoutQuestGraph(data: QuestPageData): GraphLayout {
    const Q = data.quests;
    const edges: GraphEdge[] = [];
    const parents = new Map<string, string[]>();
    const children = new Map<string, string[]>();
    for (const q of Object.values(Q)) {
        for (const a of q.after ?? []) {
            if (!Q[a.id]) continue;
            edges.push({ from: a.id, to: q.id });
            parents.set(q.id, [...(parents.get(q.id) ?? []), a.id]);
            children.set(a.id, [...(children.get(a.id) ?? []), q.id]);
        }
    }
    const ids = Object.keys(Q).filter((id) => parents.has(id) || children.has(id));

    // Connected groups, in data order.
    const seen = new Set<string>();
    const groups: string[][] = [];
    for (const id of ids) {
        if (seen.has(id)) continue;
        const group: string[] = [];
        const stack = [id];
        while (stack.length) {
            const x = stack.pop()!;
            if (seen.has(x)) continue;
            seen.add(x);
            group.push(x);
            stack.push(...(parents.get(x) ?? []), ...(children.get(x) ?? []));
        }
        groups.push(group);
    }
    groups.sort((a, b) => b.length - a.length);

    const depth = new Map<string, number>();
    const depthOf = (x: string, guard = new Set<string>()): number => {
        const known = depth.get(x);
        if (known !== undefined) return known;
        if (guard.has(x)) return 0;
        guard.add(x);
        const d = Math.max(-1, ...(parents.get(x) ?? []).map((p) => depthOf(p, guard))) + 1;
        depth.set(x, d);
        return d;
    };

    const order = new Map(ids.map((id, i) => [id, i]));
    const nodes: GraphNode[] = [];
    let top = 0;
    let width = 0;
    for (const group of groups) {
        const cols = new Map<number, string[]>();
        for (const x of group) {
            const d = depthOf(x);
            cols.set(d, [...(cols.get(d) ?? []), x]);
        }
        const y = new Map<string, number>();
        let bottom = top;
        for (const d of [...cols.keys()].sort((a, b) => a - b)) {
            const want = (x: string) => {
                const ps = (parents.get(x) ?? []).filter((p) => y.has(p));
                return ps.length ? ps.reduce((s, p) => s + y.get(p)!, 0) / ps.length : top;
            };
            const col = cols.get(d)!.sort((a, b) => want(a) - want(b) || order.get(a)! - order.get(b)!);
            let next = top;
            for (const x of col) {
                const at = Math.max(want(x), next);
                y.set(x, at);
                next = at + NODE_H + GAP_Y;
                nodes.push({ id: x, x: d * (NODE_W + GAP_X), y: at });
                bottom = Math.max(bottom, at + NODE_H);
                width = Math.max(width, d * (NODE_W + GAP_X) + NODE_W);
            }
        }
        top = bottom + GAP_COMPONENT;
    }
    return { nodes, edges, width, height: Math.max(0, top - GAP_COMPONENT) };
}
