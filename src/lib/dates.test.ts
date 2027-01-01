import assert from "node:assert/strict";
import test from "node:test";
import { formatActivityDetails } from "./activity-format";
import { formatCalendarDate, formatDueDistance, formatEventDate, getTodayStart, getWarrantyRange } from "./dates";
import { getMaintenanceDueSoonRange, getMaintenanceAttentionState } from "./maintenance";

const deadline = "2026-12-28T18:36:27.585Z";
const beforeMidnight = new Date("2026-12-28T18:29:59.999Z");
const midnight = new Date("2026-12-28T18:30:00.000Z");

test("the PRL-001 due date stays the same in history, documents and the queue", () => {
    assert.equal(formatActivityDetails("MAINTENANCE_COMPLETED", { nextDueAt: deadline }), "(next due 28 Dec 2026)");
    assert.equal(formatActivityDetails("MAINTENANCE_STARTED", { dueAt: deadline }), "(due 28 Dec 2026)");
    assert.equal(formatCalendarDate(deadline), "28 Dec 2026");
    assert.equal(formatCalendarDate(new Date("2026-12-28")), "28 Dec 2026");
    assert.equal(formatEventDate(deadline), "29 Dec 2026");
});

test("jobs and warranties remain current through the entire Indian calendar day", () => {
    const job = { status: "OPEN", dueAt: new Date(deadline) };
    assert.equal(getMaintenanceAttentionState(job, beforeMidnight), "dueSoon");
    assert.equal(getMaintenanceAttentionState(job, midnight), "overdue");
    assert.equal(formatDueDistance(deadline, getTodayStart(beforeMidnight)), "Due today");
    assert.equal(formatDueDistance(deadline, getTodayStart(midnight)), "1 day overdue");
    assert.equal(getWarrantyRange(beforeMidnight).start.toISOString(), "2026-12-28T00:00:00.000Z");
    assert.equal(getWarrantyRange(midnight).start.toISOString(), "2026-12-29T00:00:00.000Z");
});

test("reminders include the entire last day across year boundaries", () => {
    const now = new Date("2026-12-31T18:30:00Z");
    assert.equal(getTodayStart(now).toISOString(), "2027-01-01T00:00:00.000Z");
    assert.equal(getMaintenanceDueSoonRange(now).end.toISOString(), "2027-01-08T23:59:59.999Z");
    assert.equal(getWarrantyRange(now).end.toISOString(), "2027-01-31T23:59:59.999Z");
});
