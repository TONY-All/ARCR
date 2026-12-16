import type { TraderPageOffer } from "@/lib/data/traders";

const MINUTE = 60_000;

/** The offer export uses Beijing time, independent of the viewer's time zone. */
export function beijingTime(value: string): number {
    return Date.parse(`${value.replace(" ", "T")}:00+08:00`);
}

/** A rotation is the full shelf at its opening, not just offers added that day. */
export function tradeSchedule(offers: readonly TraderPageOffer[], now: number | null, requestedStart: string | null) {
    // Cached HTML and the first client render must not expose expired or upcoming offers as live.
    if (now === null) {
        return { shelf: offers.filter((o) => !o.start && !o.end), futureStarts: [], previewStart: null, newCount: 0, weeklyEnd: null };
    }
    const windows = offers.map((offer) => ({
        offer,
        start: offer.start ? beijingTime(offer.start) : -Infinity,
        // The export truncates seconds: 04:59 is the last minute before the 05:00 rotation.
        end: offer.end ? beijingTime(offer.end) + MINUTE : Infinity,
    }));
    const starts = new Set<string>();
    for (const { offer, start, end } of windows) {
        if (offer.start && start > now && start < end) starts.add(offer.start);
    }
    // Keep the selected date stable as earlier rotations open. Once it opens, show the live shelf.
    const previewStart = requestedStart && starts.has(requestedStart) ? requestedStart : null;
    const at = previewStart ? beijingTime(previewStart) : now;
    const shelf: TraderPageOffer[] = [];
    let newCount = 0;
    let weeklyEnd: number | null = null;
    let weeklyOrder = -1;
    for (const { offer, start, end } of windows) {
        if (!(start <= at && at < end)) continue;
        shelf.push(offer); // Preserve the server's shelf order, including carry-overs.
        if (previewStart && offer.start === previewStart) newCount++;
        // UNPCTradeViewModel::RecreateViewData: in server order, the last live offer whose window is at
        // least 7 days (EndDate − StartDate ≥ 604800 s) sets WeeklyOffersRefreshTimestampUnix. One-week
        // windows end at 04:59:59 (604799 s) and so never count.
        if (!previewStart && offer.weeklyTimer && (offer.serverOrder ?? -1) >= weeklyOrder) {
            weeklyOrder = offer.serverOrder ?? -1;
            weeklyEnd = end;
        }
    }
    return { shelf, futureStarts: [...starts].sort(), previewStart, newCount, weeklyEnd };
}

export interface TradeGroup {
    key: string;
    start: string | null;
    end: string | null;
    /** Beijing time in ms: opening (null = always) and the first minute after the window (null = open-ended). */
    from: number | null;
    to: number | null;
    live: boolean;
    offers: TraderPageOffer[];
}

/** Offers grouped by their own sale window (start – end): live windows first, then upcoming;
 *  expired windows are left out. Server order is kept inside a group. */
export function tradeGroups(offers: readonly TraderPageOffer[], now: number | null): TradeGroup[] {
    const groups = new Map<string, TradeGroup>();
    for (const offer of offers) {
        const from = offer.start ? beijingTime(offer.start) : null;
        const to = offer.end ? beijingTime(offer.end) + MINUTE : null;
        if (now === null ? from !== null || to !== null : to !== null && to <= now) continue;
        const key = `${offer.start ?? ""}|${offer.end ?? ""}`;
        let group = groups.get(key);
        if (!group) {
            group = { key, start: offer.start ?? null, end: offer.end ?? null, from, to, live: now !== null && (from === null || from <= now), offers: [] };
            groups.set(key, group);
        }
        group.offers.push(offer);
    }
    const order = (v: number | null, none: number) => (v === null ? none : v);
    // Live: the window that closes first comes first. Upcoming: by opening, then closing.
    return [...groups.values()].sort((a, b) => a.live !== b.live ? Number(b.live) - Number(a.live)
        : a.live ? order(a.to, Infinity) - order(b.to, Infinity) || order(a.from, -Infinity) - order(b.from, -Infinity)
        : order(a.from, -Infinity) - order(b.from, -Infinity) || order(a.to, Infinity) - order(b.to, Infinity));
}
