import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const { SAMPLE_ASSETS, SAMPLE_TAG_PREFIX, sampleAssetDates, sampleAssetTag } =
    require("./sample-assets.ts") as typeof import("./sample-assets");
const { STARTER_CATEGORIES } =
    require("./starter-categories.ts") as typeof import("./starter-categories");
const { validateAndNormalizeCustomFields } =
    require("./asset-rules.ts") as typeof import("./asset-rules");

test("every sample asset points at a starter category", () => {
    const names = new Set(STARTER_CATEGORIES.map((c) => c.name));
    for (const sample of SAMPLE_ASSETS) {
        assert.ok(names.has(sample.categoryName), sample.name);
    }
});

test("sample custom fields pass the category's own field rules", () => {
    for (const sample of SAMPLE_ASSETS) {
        const category = STARTER_CATEGORIES.find((c) => c.name === sample.categoryName)!;
        const keys = new Set(category.fieldSchema.map((f) => f.key));
        for (const key of Object.keys(sample.customFields)) {
            assert.ok(keys.has(key), `${sample.name}: unknown field ${key}`);
        }
        assert.doesNotThrow(() =>
            validateAndNormalizeCustomFields(sample.customFields, category.fieldSchema)
        );
    }
});

test("sample asset tags are unique and carry the sample prefix", () => {
    const tags = SAMPLE_ASSETS.map((s) => sampleAssetTag(s.tagNumber));
    assert.equal(new Set(tags).size, tags.length);
    assert.ok(tags.every((tag) => tag.startsWith(SAMPLE_TAG_PREFIX)));
    assert.equal(sampleAssetTag(7), "SAMPLE-007");
});

test("the sample set lights up each dashboard alert", () => {
    const now = new Date("2026-12-23T10:00:00Z");
    const dates = SAMPLE_ASSETS.map((s) => ({ s, d: sampleAssetDates(s, now) }));
    const day = 24 * 60 * 60 * 1000;

    const overdue = dates.filter(({ d }) => d.firstMaintenanceDueAt && d.firstMaintenanceDueAt < now);
    const dueSoon = dates.filter(
        ({ d }) =>
            d.firstMaintenanceDueAt &&
            d.firstMaintenanceDueAt >= now &&
            d.firstMaintenanceDueAt.getTime() - now.getTime() <= 7 * day
    );
    const warrantyExpired = dates.filter(({ d }) => d.warrantyEnd && d.warrantyEnd < now);
    const warrantyExpiring = dates.filter(
        ({ d }) =>
            d.warrantyEnd &&
            d.warrantyEnd >= now &&
            d.warrantyEnd.getTime() - now.getTime() <= 30 * day
    );

    assert.ok(overdue.length >= 1, "maintenance overdue");
    assert.ok(dueSoon.length >= 1, "maintenance due soon");
    assert.ok(warrantyExpired.length >= 1, "warranty expired");
    assert.ok(warrantyExpiring.length >= 1, "warranty expiring");
    assert.ok(SAMPLE_ASSETS.some((s) => s.condition === "POOR"), "poor condition");
    assert.ok(SAMPLE_ASSETS.some((s) => s.assignToLoader), "an assigned asset");
});
