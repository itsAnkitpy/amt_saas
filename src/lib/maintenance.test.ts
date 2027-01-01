import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const {
    addMaintenanceInterval,
    formatMaintenanceBanner,
    formatMaintenanceInterval,
    getMaintenanceAttentionState,
    getTenantMaintenanceAttentionSummary,
    getMaintenanceDueSoonRange,
} = require("./maintenance.ts") as typeof import("./maintenance");

test("the maintenance banner reports work in progress separately", () => {
    assert.equal(formatMaintenanceBanner(8, 1), "8 jobs need attention · 1 in progress");
    assert.equal(formatMaintenanceBanner(1, 0), "1 job needs attention");
    assert.equal(formatMaintenanceBanner(0, 2), "No jobs need attention · 2 in progress");
    assert.equal(formatMaintenanceBanner(0, 0), "No jobs need attention");
});

test("addMaintenanceInterval advances from the actual completion date", () => {
    const completedAt = new Date("2026-04-23T10:00:00.000Z");

    assert.equal(
        addMaintenanceInterval(completedAt, 3, "MONTHS").toISOString(),
        "2026-07-23T00:00:00.000Z"
    );
    assert.equal(
        addMaintenanceInterval(completedAt, 14, "DAYS").toISOString(),
        "2026-05-07T00:00:00.000Z"
    );
});

test("getMaintenanceDueSoonRange covers today through the next 7 calendar days", () => {
    const { start, end } = getMaintenanceDueSoonRange(
        new Date("2026-04-23T10:00:00.000Z")
    );

    assert.equal(start.toISOString(), "2026-04-23T00:00:00.000Z");
    assert.equal(end.toISOString(), "2026-04-30T23:59:59.999Z");
});

test("recurrence uses the completion day in India and clamps at month end", () => {
    const completed = new Date("2028-01-30T18:36:00Z");
    assert.equal(addMaintenanceInterval(completed, 1, "MONTHS").toISOString(), "2028-02-29T00:00:00.000Z");
    assert.equal(addMaintenanceInterval(completed, 1, "WEEKS").toISOString(), "2028-02-07T00:00:00.000Z");
    assert.equal(addMaintenanceInterval(new Date("2028-02-29"), 1, "YEARS").toISOString(), "2029-02-28T00:00:00.000Z");
});

test("formatMaintenanceInterval returns a readable label", () => {
    assert.equal(formatMaintenanceInterval(1, "YEARS"), "Every 1 year");
    assert.equal(formatMaintenanceInterval(6, "MONTHS"), "Every 6 months");
});

test("getMaintenanceAttentionState marks open jobs before today as overdue", () => {
    const baseDate = new Date("2026-04-23T10:00:00.000Z");
    const { start } = getMaintenanceDueSoonRange(baseDate);
    const attention = getMaintenanceAttentionState(
        {
            status: "OPEN",
            dueAt: new Date(start.getTime() - 1),
        },
        baseDate
    );

    assert.equal(attention, "overdue");
});

test("getMaintenanceAttentionState marks open jobs due today or within 7 days as dueSoon", () => {
    const baseDate = new Date("2026-04-23T10:00:00.000Z");
    const { start, end } = getMaintenanceDueSoonRange(baseDate);

    assert.equal(
        getMaintenanceAttentionState(
            {
                status: "OPEN",
                dueAt: start,
            },
            baseDate
        ),
        "dueSoon"
    );

    assert.equal(
        getMaintenanceAttentionState(
            {
                status: "OPEN",
                dueAt: end,
            },
            baseDate
        ),
        "dueSoon"
    );
});

test("getMaintenanceAttentionState ignores later open jobs", () => {
    const baseDate = new Date("2026-04-23T10:00:00.000Z");
    const { end } = getMaintenanceDueSoonRange(baseDate);
    const attention = getMaintenanceAttentionState(
        {
            status: "OPEN",
            dueAt: new Date(end.getTime() + 1),
        },
        baseDate
    );

    assert.equal(attention, "none");
});

test("getMaintenanceAttentionState ignores non-open jobs", () => {
    const baseDate = new Date("2026-04-23T10:00:00.000Z");
    const { start } = getMaintenanceDueSoonRange(baseDate);

    assert.equal(
        getMaintenanceAttentionState(
            {
                status: "IN_PROGRESS",
                dueAt: new Date(start.getTime() - 1),
            },
            baseDate
        ),
        "none"
    );
    assert.equal(
        getMaintenanceAttentionState(
            {
                status: "COMPLETED",
                dueAt: start,
            },
            baseDate
        ),
        "none"
    );
    assert.equal(
        getMaintenanceAttentionState(
            {
                status: "CANCELLED",
                dueAt: start,
            },
            baseDate
        ),
        "none"
    );
});

test("getTenantMaintenanceAttentionSummary counts only open tenant jobs on active assets", async () => {
    const receivedWhere: unknown[] = [];
    const baseDate = new Date("2026-04-23T10:00:00.000Z");
    const { start, end } = getMaintenanceDueSoonRange(baseDate);

    const fakeClient = {
        maintenanceJob: {
            count: async (args: { where: unknown }) => {
                receivedWhere.push(args.where);
                return receivedWhere.length === 1 ? 2 : 3;
            },
        },
    };

    const summary = await getTenantMaintenanceAttentionSummary(
        "tenant_123",
        baseDate,
        fakeClient as unknown as Parameters<
            typeof getTenantMaintenanceAttentionSummary
        >[2]
    );

    assert.deepEqual(summary, {
        overdueCount: 2,
        dueSoonCount: 3,
        attentionCount: 5,
    });

    assert.deepEqual(receivedWhere[0], {
        asset: {
            tenantId: "tenant_123",
            archivedAt: null,
        },
        status: "OPEN",
        dueAt: {
            lt: start,
        },
    });

    assert.deepEqual(receivedWhere[1], {
        asset: {
            tenantId: "tenant_123",
            archivedAt: null,
        },
        status: "OPEN",
        dueAt: {
            gte: start,
            lte: end,
        },
    });
});
