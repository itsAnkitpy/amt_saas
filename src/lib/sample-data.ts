import { hasRole, requireTenantAccess } from "@/lib/auth";
import { db } from "@/lib/db";
import { getUserDisplayName, logAssetActivity } from "@/lib/activity-log";
import { createMaintenanceScheduleWithFirstJob } from "@/lib/maintenance";
import { Prisma } from "@/generated/prisma";
import { starterCategoryRows } from "@/lib/starter-categories";
import {
    SAMPLE_ASSETS,
    SAMPLE_NOTE,
    SAMPLE_TAG_PREFIX,
    sampleAssetDates,
    sampleAssetTag,
} from "@/lib/sample-assets";

// ~9 assets with a few writes each; the default 5s interactive-transaction
// timeout is too tight on a cold serverless database.
const SAMPLE_TX_OPTIONS = { timeout: 20_000, maxWait: 10_000 };

async function requireSampleDataAdminContext(tenantSlug: string) {
    const context = await requireTenantAccess(tenantSlug);

    if (!hasRole(context.user, "ADMIN")) {
        throw new Error("You need ADMIN role to manage sample data");
    }

    return context;
}

/** Filter that matches only assets the sample loader created and nobody re-noted. */
function sampleAssetWhere(tenantId: string): Prisma.AssetWhereInput {
    return {
        tenantId,
        assetTag: { startsWith: SAMPLE_TAG_PREFIX },
        notes: SAMPLE_NOTE,
    };
}

export async function countSampleAssets(tenantId: string) {
    return db.asset.count({ where: sampleAssetWhere(tenantId) });
}

/**
 * Fill an EMPTY workspace with a small, realistic inventory: a laptop assigned
 * to the admin, lab instruments with calibration due soon and overdue, an
 * expiring and an expired warranty, a printer in poor condition. Refuses if the
 * workspace already has any asset (archived included), so it can never mix
 * into a client's real data.
 */
export async function loadSampleDataForTenant(tenantSlug: string) {
    const { tenant, user } = await requireSampleDataAdminContext(tenantSlug);
    const userName = getUserDisplayName(user);
    const now = new Date();
    // A superadmin browsing a client workspace isn't a member of it, so there
    // is nobody sensible to assign the sample laptop to.
    const canAssignToLoader = user.tenantId === tenant.id;

    return db.$transaction(async (tx) => {
        const existingAssets = await tx.asset.count({
            where: { tenantId: tenant.id },
        });
        if (existingAssets > 0) {
            throw new Error(
                "Sample data can only be added to a workspace with no assets yet"
            );
        }

        // Workspaces made before starter categories existed (or whose admin
        // deleted some) get the missing ones back. Existing names are kept.
        await tx.assetCategory.createMany({
            data: starterCategoryRows(tenant.id),
            skipDuplicates: true,
        });
        const categories = await tx.assetCategory.findMany({
            where: { tenantId: tenant.id },
            select: { id: true, name: true },
        });
        const categoryIdByName = new Map(categories.map((c) => [c.name, c.id]));

        let created = 0;
        for (const sample of SAMPLE_ASSETS) {
            const categoryId = categoryIdByName.get(sample.categoryName);
            if (!categoryId) {
                throw new Error(`Missing category for sample data: ${sample.categoryName}`);
            }

            const dates = sampleAssetDates(sample, now);
            const asset = await tx.asset.create({
                data: {
                    tenantId: tenant.id,
                    categoryId,
                    name: sample.name,
                    assetTag: sampleAssetTag(sample.tagNumber),
                    status: sample.status,
                    condition: sample.condition,
                    location: sample.location,
                    purchasePrice: sample.purchasePrice,
                    purchaseDate: dates.purchaseDate,
                    warrantyEnd: dates.warrantyEnd,
                    notes: SAMPLE_NOTE,
                    customFields: sample.customFields as Prisma.InputJsonValue,
                },
            });

            await logAssetActivity(
                {
                    action: "CREATED",
                    assetId: asset.id,
                    userId: user.id,
                    userName,
                    tenantId: tenant.id,
                    details: { category: sample.categoryName, source: "sample-data" },
                },
                tx
            );

            if (sample.assignToLoader && canAssignToLoader) {
                await tx.assetAssignment.create({
                    data: { assetId: asset.id, userId: user.id },
                });
                await tx.asset.update({
                    where: { id: asset.id },
                    data: { assignedToId: user.id, status: "ASSIGNED" },
                });
                await logAssetActivity(
                    {
                        action: "ASSIGNED",
                        assetId: asset.id,
                        userId: user.id,
                        userName,
                        tenantId: tenant.id,
                        details: { assignedTo: userName },
                    },
                    tx
                );
            }

            if (sample.maintenance && dates.firstMaintenanceDueAt) {
                await createMaintenanceScheduleWithFirstJob(
                    {
                        assetId: asset.id,
                        intervalValue: sample.maintenance.intervalValue,
                        intervalUnit: sample.maintenance.intervalUnit,
                        firstDueAt: dates.firstMaintenanceDueAt,
                        instructions: sample.maintenance.instructions,
                        userId: user.id,
                        userName,
                        tenantId: tenant.id,
                    },
                    tx
                );
            }

            created++;
        }

        return { created };
    }, SAMPLE_TX_OPTIONS);
}

/**
 * Delete the sample assets (and everything hanging off them: history,
 * assignments, maintenance, notifications). Only touches assets that still
 * carry both sample markers; anything the admin added or re-noted stays.
 * Categories stay too, since real assets may already use them.
 */
export async function clearSampleDataForTenant(tenantSlug: string) {
    const { tenant } = await requireSampleDataAdminContext(tenantSlug);

    return db.$transaction(async (tx) => {
        const assets = await tx.asset.findMany({
            where: sampleAssetWhere(tenant.id),
            select: {
                id: true,
                maintenanceJobs: { select: { id: true } },
                assignments: { select: { id: true } },
            },
        });
        if (assets.length === 0) {
            return { removed: 0 };
        }

        const assetIds = assets.map((a) => a.id);
        const sourceIds = [
            ...assetIds,
            ...assets.flatMap((a) => a.maintenanceJobs.map((j) => j.id)),
            ...assets.flatMap((a) => a.assignments.map((s) => s.id)),
        ];

        // Notifications have no FK to their source, so clear them explicitly
        // or the bell would keep links to assets that no longer exist.
        await tx.notification.deleteMany({
            where: { tenantId: tenant.id, sourceId: { in: sourceIds } },
        });

        // Activities, assignments, schedules, jobs and image rows cascade.
        // (An image file someone uploaded to a sample asset stays in storage;
        // it is private and unreachable once its row is gone.)
        const { count } = await tx.asset.deleteMany({
            where: { tenantId: tenant.id, id: { in: assetIds } },
        });

        return { removed: count };
    }, SAMPLE_TX_OPTIONS);
}

export function getSampleDataErrorMessage(error: unknown, fallback: string) {
    if (error instanceof Error && error.message) {
        return error.message;
    }
    return fallback;
}
