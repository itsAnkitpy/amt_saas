import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const { STARTER_CATEGORIES, starterCategoryRows } =
    require("./starter-categories.ts") as typeof import("./starter-categories");
const { CreateCategorySchema } =
    require("./validations/category.ts") as typeof import("./validations/category");

test("every starter category passes the same validation as a hand-made one", () => {
    for (const category of STARTER_CATEGORIES) {
        const parsed = CreateCategorySchema.safeParse({
            name: category.name,
            description: category.description,
            icon: category.icon,
            fieldSchema: category.fieldSchema,
            defaultMaintenanceIntervalValue:
                category.defaultMaintenanceIntervalValue ?? undefined,
            defaultMaintenanceIntervalUnit:
                category.defaultMaintenanceIntervalUnit ?? undefined,
            defaultMaintenanceInstructions: category.defaultMaintenanceInstructions,
        });
        assert.ok(parsed.success, `${category.name}: ${JSON.stringify(parsed.error?.issues)}`);
    }
});

test("starter category names are unique (tenantId + name is a unique key)", () => {
    const names = STARTER_CATEGORIES.map((c) => c.name);
    assert.equal(new Set(names).size, names.length);
});

test("starter field keys are unique within each category", () => {
    for (const category of STARTER_CATEGORIES) {
        const keys = category.fieldSchema.map((f) => f.key);
        assert.equal(new Set(keys).size, keys.length, category.name);
    }
});

test("starterCategoryRows stamps the tenant on every row", () => {
    const rows = starterCategoryRows("tenant_123");
    assert.equal(rows.length, STARTER_CATEGORIES.length);
    assert.ok(rows.every((row) => row.tenantId === "tenant_123"));
});
