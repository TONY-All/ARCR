import assert from "node:assert/strict";
import test from "node:test";
import { beijingTime, tradeGroups, tradeSchedule } from "../src/app/traders/schedule.ts";

const next = "2026-12-21 05:00";
const newYear = "2027-01-04 05:00";
const now = beijingTime("2026-12-15 12:00");
const offers = [
    { offerId: "last", start: newYear, end: "2027-01-25 04:59" },
    { offerId: "old", start: "2026-12-07 05:00", end: "2026-12-14 04:59" },
    { offerId: "new", start: next, end: "2026-12-28 04:59" },
    { offerId: "current", start: "2026-12-14 05:00", end: "2026-12-21 04:59", serverOrder: 1, weeklyTimer: false },
    { offerId: "kept", start: "2026-12-14 05:00", end: "2027-01-04 04:59", serverOrder: 0, weeklyTimer: true },
    { offerId: "another", start: next, end: "2027-01-11 04:59" },
];
const ids = ({ shelf }) => shelf.map((offer) => offer.offerId);

test("only undated offers render before the browser clock is available", () => {
    const initial = tradeSchedule([...offers, { offerId: "always", start: null, end: null }], null, null);
    assert.deepEqual(ids(initial), ["always"]);
    assert.deepEqual(initial.futureStarts, []);
    assert.equal(initial.weeklyEnd, null);
});

test("uses UTC+8, not local time; sorts distinct starts and keeps the original shelf order", () => {
    assert.equal(beijingTime(next), Date.UTC(2026, 11, 20, 21));
    const current = tradeSchedule(offers, now, null);
    assert.deepEqual(ids(current), ["current", "kept"]);
    assert.equal(current.weeklyEnd, beijingTime("2027-01-04 05:00"));
    assert.deepEqual(current.futureStarts, [next, newYear]);
    const preview = tradeSchedule(offers, now, next);
    assert.deepEqual(ids(preview), ["new", "kept", "another"]);
    assert.equal(preview.newCount, 2);
    assert.equal(preview.weeklyEnd, null);
});

test("preserves the entire closing minute and converts the chosen rotation to live at opening", () => {
    const opening = beijingTime(next);
    assert.deepEqual(ids(tradeSchedule(offers, opening - 1, null)), ["current", "kept"]);
    assert.equal(tradeSchedule(offers, opening - 1, next).previewStart, next);
    const live = tradeSchedule(offers, opening, next);
    assert.equal(live.previewStart, null);
    assert.deepEqual(ids(live), ["new", "kept", "another"]);
    assert.deepEqual(live.futureStarts, [newYear]);
    const later = tradeSchedule(offers, opening, newYear);
    assert.equal(later.previewStart, newYear);
    assert.deepEqual(ids(later), ["last", "another"]);
});

test("does not extrapolate after the last rotation or show dated offers early", () => {
    const after = tradeSchedule(offers, beijingTime("2027-01-25 05:00"), newYear);
    assert.deepEqual(after.shelf, []);
    assert.deepEqual(after.futureStarts, []);
    assert.equal(after.previewStart, null);
    const before = tradeSchedule(offers, beijingTime("2026-11-01 00:00"), null);
    assert.equal(before.shelf.length, 0);
    assert.equal(before.futureStarts.length, 4);
});

test("keeps undated offers and respects open-ended windows without inventing a weekly timer", () => {
    const mixed = [
        { offerId: "always", start: null, end: null },
        { offerId: "before", start: null, end: "2026-12-21 04:59" },
        { offerId: "after", start: next, end: null },
    ];
    assert.deepEqual(ids(tradeSchedule(mixed, now, null)), ["always", "before"]);
    assert.deepEqual(ids(tradeSchedule(mixed, now, next)), ["always", "after"]);
    const regular = tradeSchedule(mixed.slice(0, 1), now, next);
    assert.deepEqual(ids(regular), ["always"]);
    assert.deepEqual(regular.futureStarts, []);
    assert.equal(regular.weeklyEnd, null);
});

test("weekly timer follows UNPCTradeViewModel: last live >= 7-day window in server order", () => {
    const shelf = [
        { offerId: "a", start: "2026-12-07 05:00", end: "2026-12-28 04:59", serverOrder: 67, weeklyTimer: true },
        { offerId: "w", start: "2026-12-14 05:00", end: "2026-12-21 04:59", serverOrder: 1197, weeklyTimer: false },
        { offerId: "b", start: "2026-12-14 05:00", end: "2027-01-04 04:59", serverOrder: 560, weeklyTimer: true },
        { offerId: "c", start: "2026-12-07 05:00", end: "2026-12-28 04:59", serverOrder: 1109, weeklyTimer: true },
    ];
    assert.equal(tradeSchedule(shelf, now, null).weeklyEnd, beijingTime("2026-12-28 05:00"));
});

test("dated shelf groups offers by sale window: live first (closing soonest), then upcoming, no expired", () => {
    const groups = tradeGroups(offers, now);
    assert.deepEqual(groups.map((g) => [g.live, g.start, g.end, g.offers.map((o) => o.offerId)]), [
        [true, "2026-12-14 05:00", "2026-12-21 04:59", ["current"]],
        [true, "2026-12-14 05:00", "2027-01-04 04:59", ["kept"]],
        [false, next, "2026-12-28 04:59", ["new"]],
        [false, next, "2027-01-11 04:59", ["another"]],
        [false, newYear, "2027-01-25 04:59", ["last"]],
    ]);
    assert.equal(groups[0].to, beijingTime("2026-12-21 05:00"));
    assert.deepEqual(tradeGroups(offers, null), []);
});
