import { execFileSync } from "node:child_process";
import { PrismaClient } from "@/generated/prisma";
import { getStorage } from "@/lib/storage";
import { getTenantMaintenanceAttentionSummary } from "@/lib/maintenance";
import { seedDemo, slug, tenantId } from "./seed";
import { assertStaging } from "./target";

async function main() {
    // Vercel builds have deployment metadata but no .git directory.
    const branch = process.env.VERCEL_GIT_COMMIT_REF || process.env.DEMO_SOURCE_BRANCH ||
        execFileSync("git", ["branch", "--show-current"], { encoding: "utf8" }).trim();
    assertStaging(branch, process.env);
    const url = new URL(process.env.DATABASE_URL!);
    url.searchParams.set("connect_timeout", "45");
    url.searchParams.set("pool_timeout", "55");
    url.searchParams.set("connection_limit", "1");
    const db = new PrismaClient({ datasourceUrl: url.href });
    try {
        const storage = getStorage();
        await db.assetDocument.count({ where: { tenantId } }); // Check the PDF migration before uploading.
        const result = await seedDemo(db, storage);
        const demo = await db.tenant.findUniqueOrThrow({ where: { id: tenantId },
            select: { name: true, _count: { select: { users: true, assets: true } } },
        });
        const attention = await getTenantMaintenanceAttentionSummary(tenantId, new Date(), db);
        const documents = await db.assetDocument.count({ where: { tenantId } });
        console.log(demo.name, result, { ...demo._count, ...attention, documents });
        console.log("https://staging.assetlanehq.com/t/" + slug + "/dashboard");
    } finally {
        await db.$disconnect();
    }
}

main().catch(error => {
    console.error("Demo seed failed:", error.code ?? error.errorCode ?? error.name,
        error.name === "Error" ? error.message : "");
    process.exitCode = 1;
});
