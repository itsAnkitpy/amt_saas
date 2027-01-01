import assert from "node:assert/strict";
import test from "node:test";
import { PrismaClient, NotificationType } from "@/generated/prisma";
import { getMaintenanceAttentionState } from "@/lib/maintenance";
import { isPdfBuffer } from "@/lib/asset-document-rules";
import { CuidSchema } from "@/lib/validations/common";
import { seedDemo, slug, tenantId } from "./seed";
import { assertStaging } from "./target";

test("refuse production, an unknown database or a non-staging branch", () => {
    const preview = {
        NEXT_PUBLIC_APP_URL: "https://staging.assetlanehq.com",
        VERCEL_ENV: "preview", DATABASE_URL: "postgresql://example.neon.tech/demo_test",
        BLOB_STORE_ID: "demo-store",
    };
    assert.throws(() => assertStaging("staging", preview), /does not match/);
    assert.throws(() => assertStaging("main", preview), /branch/);
    assert.throws(() => assertStaging("staging", { ...preview, VERCEL_GIT_COMMIT_REF: "main" }), /branch/);
    assert.throws(() => assertStaging("staging", { ...preview, VERCEL_ENV: "production" }), /preview/);
    assert.throws(() => assertStaging("staging", { ...preview, BLOB_STORE_ID: "" }), /preview/);
});

// Only use a disposable local database. Never clean up a pre-existing workspace.
test("populate a lab, preserve other clients, retry safely and roll back upload errors", async () => {
    const url = new URL(process.env.DEMO_TEST_DATABASE_URL!);
    assert.equal(url.hostname, "127.0.0.1");
    assert.equal(url.pathname, "/demo_test");
    const db = new PrismaClient({ datasourceUrl: url.href });
    const files = new Map<string, Buffer>();
    const storage = {
        async upload(data: Buffer, path: string) { files.set(path, data); return path; },
        async getBuffer(path: string) { return files.get(path) ?? null; },
        async delete(path: string) { files.delete(path); },
    };
    const now = new Date("2026-12-31T18:36:27Z");
    try {
        assert.equal(await db.tenant.count(), 0, "Start with an empty test DB");
        const other = await db.tenant.create({ data: { slug, name: "Existing client" } });
        await assert.rejects(seedDemo(db, storage, now), /occupied/);
        assert.equal(files.size, 0);
        await db.tenant.update({ where: { id: other.id }, data: { slug: "existing" } });
        const before = await db.tenant.findUnique({ where: { id: other.id } });
        await assert.rejects(seedDemo(db, { ...storage, async getBuffer() { return null; } }, now), /verify/);
        assert.equal(files.size, 0);
        assert.equal(await db.tenant.count(), 1);
        assert.equal(await seedDemo(db, storage, now), "created");
        const assets = await db.asset.findMany({ where: { tenantId }, include: {
            assignments: true, documents: true, maintenanceJobs: true, activities: true,
        } });
        assert.equal(assets.length, 25);
        const centrifuge = assets.find(a => a.assetTag === "PRL-001")!;
        const due = centrifuge.maintenanceJobs.find(j => j.status === "OPEN")!.dueAt;
        assert.equal(due.toISOString(), "2026-12-29T00:00:00.000Z");
        const users = await db.user.findMany({ where: { tenantId } });
        assert.equal(users.length, 5);
        assert.ok(users.every(u => u.email.endsWith(".invalid") && !u.isSuperAdmin));
        assert.equal(await db.notificationPreference.count({ where: { tenantId, email: false } }),
            5 * Object.keys(NotificationType).length);
        assert.equal(await db.notification.count({ where: { tenantId, emailEligible: true } }), 0);
        assert.equal(await db.invitation.count(), 0);
        assert.equal(new Set(assets.flatMap(a => a.assignedToId ? [a.assignedToId] : [])).size, 5);
        const jobs = assets.flatMap(a => a.maintenanceJobs);
        assert.equal(jobs.filter(j => getMaintenanceAttentionState(j, now) === "overdue").length, 3);
        assert.equal(jobs.filter(j => getMaintenanceAttentionState(j, now) === "dueSoon").length, 5);
        assert.equal(jobs.filter(j => j.status === "COMPLETED").length, 4);
        assert.equal(assets.filter(a => a.warrantyEnd && a.warrantyEnd > now &&
            +a.warrantyEnd < +now + 30 * 86400000).length, 2);
        for (const a of assets) {
            CuidSchema.parse(a.id);
            assert.ok(a.activities.some(row => row.action === "CREATED"));
            assert.deepEqual(a.assignments.filter(row => !row.returnedAt).map(row => row.userId),
                a.assignedToId ? [a.assignedToId] : []);
            for (const job of a.maintenanceJobs) {
                CuidSchema.parse(job.id);
                if (job.completedAt) assert.ok(a.documents.some(d => d.maintenanceJobId === job.id));
            }
            for (const d of a.documents) {
                assert.ok(isPdfBuffer(files.get(d.filePath)!));
                assert.equal(d.tenantId, tenantId);
                assert.ok(d.filePath.startsWith(tenantId + "/assets/" + a.id + "/"));
            }
        }
        assert.equal(files.size, 10);
        assert.equal(await seedDemo(db, storage, now), "unchanged");
        assert.equal(files.size, 10);
        assert.equal(await db.asset.count(), 25);
        assert.deepEqual(await db.tenant.findUnique({ where: { id: other.id } }), before);
    } finally {
        await db.$disconnect();
    }
});
