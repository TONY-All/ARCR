import type { TraderPageOffer } from "@/lib/data/traders";

const MINUTE = 60_000;
const WEEK = 7 * 24 * 60 * MINUTE;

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
    for (const { offer, start, end } of windows) {
        if (!(start <= at && at < end)) continue;
        shelf.push(offer); // Preserve the server's shelf order, including carry-overs.
        if (previewStart && offer.start === previewStart) newCount++;
        if (!previewStart && end - start <= WEEK) weeklyEnd = Math.max(weeklyEnd ?? 0, end);
    }
    return { shelf, futureStarts: [...starts].sort(), previewStart, newCount, weeklyEnd };
}
