/**
 * 任务页与技能树页数据：web/data/<版本>/{quests,skills}.page.<locale>.json，由
 * ArcSite/research/site_export/build_quests_skills_data.py 生成。只在服务端读取。
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { cache } from "react";

import type { UiLocale } from "@/lib/i18n/locales";

import { getDataVersion } from "./load";
import type { EntityRef, LocalizedText } from "./types";

export interface PageImage {
    url: string;
    w: number;
    h: number;
}

export type QuestGroup = "narrative" | "project" | "milestone" | "mastery" | "bpSeason" | "bpWeekly" | "bpDaily" | "other";

export interface QuestOwner {
    slug: string;
    name: LocalizedText | null;
    portrait: PageImage | null;
}

export interface QuestObjective {
    id: string;
    type: string;
    text: LocalizedText | null;
    amount: number;
    /** 交付 / 获取 / 制作类目标的物品 */
    item?: EntityRef;
    hidden?: boolean;
    /** 可选目标（UQuestObjectiveViewModel.bIsOptional）：圆点代替菱形，文字用 Tertiary */
    optional?: boolean;
    /** 同一 groupId 的目标须在同一局内完成（WBP_QuestObjectives 的「In One Round」） */
    group?: string;
    after?: string[];
}

export interface QuestLink {
    id: string;
    title: LocalizedText | null;
}

export interface QuestEntry {
    id: string;
    group: QuestGroup;
    title: LocalizedText | null;
    description: LocalizedText | null;
    owner?: QuestOwner;
    locations?: string[];
    /** DA_MetaData_QuestImages BigImage（任务详情 512×258）与 CollapsedImage（列表） */
    image?: PageImage;
    thumb?: PageImage;
    objectives: QuestObjective[];
    granted?: EntityRef[];
    rewards?: EntityRef[];
    after?: QuestLink[];
    next?: QuestLink[];
    tags?: string[];
    hidden?: boolean;
    startAt?: string;
    endAt?: string;
}

export interface QuestSection {
    key: "trader" | QuestGroup;
    owner?: string;
    ids: string[];
}

export interface QuestStrings {
    quests: string;
    objectives: string;
    granted: string;
    rewards: string;
    inOneRound: string;
    optional: string;
    nextQuest: string;
    goToTrader: string;
    daily: string;
    weekly: string;
    milestone: string;
}

/** 任务线的一幕（服务端 questSceneDescriptions）：groupId 1~3 为第一~三幕，4、5 为隐藏支线 */
export interface QuestAct {
    id: string;
    act: number;
    title: LocalizedText | null;
    description: LocalizedText | null;
    /** 游戏里的顺序 */
    ids: string[];
    hidden?: boolean;
    final?: boolean;
}

export interface QuestStoryline {
    kind: "onboarding" | "veteran";
    acts: QuestAct[];
}

export interface QuestMapStorylines {
    id: string;
    name: string;
    lines: QuestStoryline[];
}

export interface QuestPageData {
    quests: Record<string, QuestEntry>;
    sections: QuestSection[];
    storylines: QuestMapStorylines[];
    owners: Record<string, QuestOwner>;
    strings: QuestStrings;
}

export const loadQuestPage = cache(async (locale: UiLocale): Promise<QuestPageData> => {
    const file = path.join(process.cwd(), "data", await getDataVersion(), `quests.page.${locale}.json`);
    return JSON.parse(await readFile(file, "utf8")) as QuestPageData;
});

/* ── Skill tree ─────────────────────────────────────────────────────────── */

export interface SkillNode {
    id: string;
    skillId: string;
    /** 布局模板里的节点编号 */
    template: number;
    name: LocalizedText | null;
    description: LocalizedText | null;
    icon: PageImage | null;
    maxLevel: number;
    /** minTotalInvestment：该树需投入的点数 */
    requiredPoints: number;
    big: boolean;
    x: number;
    y: number;
    parents: string[];
    children: string[];
}

export interface SkillLink {
    from: string;
    to: string;
    p0: [number, number];
    t0: [number, number];
    p1: [number, number];
    t1: [number, number];
}

export interface SkillTree {
    category: "Conditioning" | "Mobility" | "Survival";
    name: string;
    color: string;
    rootSpline: { p: [number, number]; t: [number, number] }[];
    rootThickness: number;
    nodes: SkillNode[];
    links: SkillLink[];
}

export interface SkillPageData {
    trees: SkillTree[];
    strings: { title: string; level: string; lockedPoints: string; lockedBoth: string };
}

export const loadSkillPage = cache(async (locale: UiLocale): Promise<SkillPageData> => {
    const file = path.join(process.cwd(), "data", await getDataVersion(), `skills.page.${locale}.json`);
    return JSON.parse(await readFile(file, "utf8")) as SkillPageData;
});

/** All item ids a quest refers to (objective items, granted items, rewards). */
export function questRefIds(q: QuestEntry): Set<string> {
    const ids = new Set<string>();
    q.objectives.forEach((o) => o.item && ids.add(o.item.id));
    [...(q.granted ?? []), ...(q.rewards ?? [])].forEach((r) => ids.add(r.id));
    return ids;
}
