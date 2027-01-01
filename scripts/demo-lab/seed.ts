import { randomUUID } from "node:crypto";
import { addHours } from "date-fns";
import { addCalendarDays, addCalendarMonths, formatCalendarDate, getWarrantyRange } from "@/lib/dates";
import { getMaintenanceDueSoonRange } from "@/lib/maintenance";
import { NotificationType, type Prisma, type PrismaClient } from "@/generated/prisma";
import { buildAssetDocumentPath, DOCUMENT_TYPE_LABELS } from "@/lib/asset-document-rules";
import { buildDedupeKey } from "@/lib/notification-service";
import type { StorageProvider } from "@/lib/storage";
import { inventoryAt, staff } from "./data";
import { renderDocuments } from "./documents";

export const slug = "precision-research-labs";
export const tenantId = "demo-precision-lab";
const name = "Precision Research Laboratories";
type Storage = Pick<StorageProvider, "upload" | "getBuffer" | "delete">;

export async function seedDemo(db: PrismaClient, storage: Storage, now = new Date()) {
    const existing = await db.tenant.findFirst({ where: { OR: [{ slug }, { id: tenantId }] } });
    if (existing) {
        if (existing.id === tenantId && existing.slug === slug && existing.name === name) return "unchanged";
        throw new Error("Demo slug or ID is occupied. No changes made.");
    }

    const { start: today, end: warrantyHorizon } = getWarrantyRange(now);
    const { end: dueSoon } = getMaintenanceDueSoonRange(now);
    const items = inventoryAt(now);
    const docs = renderDocuments(items);
    const users = staff.map(([firstName, lastName, department, role], i) => ({
        id: tenantId + "-staff-" + i, firstName, lastName, role, department,
        email: firstName.toLowerCase() + "@precision.example.invalid",
    }));
    const uploaded: string[] = [];
    try {
        await db.$transaction(async tx => {
            const createdAt = addCalendarMonths(today, -55);
            await tx.tenant.create({ data: { id: tenantId, slug, name, createdAt } });
            const departments = await tx.department.createManyAndReturn({
                data: users.map(u => ({ name: u.department, tenantId, createdAt })),
            });
            await tx.user.createMany({
                data: users.map(({ department, ...user }) => ({
                    ...user, tenantId, createdAt, departmentId: departments.find(d => d.name === department)!.id,
                })),
            });
            await tx.notificationPreference.createMany({
                data: users.flatMap(user => Object.values(NotificationType).map(type => ({
                    tenantId, userId: user.id, type, email: false,
                }))),
            });
            const categories = await tx.assetCategory.createManyAndReturn({
                data: [...new Set(items.map(a => a.category))].map(name => ({
                    name, tenantId, createdAt,
                    fieldSchema: [
                        { key: "model", label: "Model", type: "text", required: false },
                        { key: "vendor", label: "Service provider", type: "text", required: false },
                    ],
                })),
            });
            const assets = await tx.asset.createManyAndReturn({
                data: items.map(a => ({
                    tenantId, name: a.name, assetTag: a.tag, serialNumber: a.serial,
                    categoryId: categories.find(c => c.name === a.category)!.id,
                    location: a.location, purchasePrice: a.price, purchaseDate: a.purchaseDate,
                    warrantyEnd: a.warrantyEnd, condition: a.condition, createdAt: a.purchaseDate,
                    status: a.inService ? "MAINTENANCE" : a.owner === null ? "AVAILABLE" : "ASSIGNED",
                    assignedToId: a.owner === null ? null : users[a.owner].id,
                    customFields: { model: a.model, vendor: a.category === "IT and power" ? "Cedar Systems" : "Shivalik Instrument Care" },
                })),
            });
            const schedules = await tx.assetMaintenanceSchedule.createManyAndReturn({
                data: items.filter(a => a.due).map(a => ({
                    assetId: assets.find(row => row.assetTag === a.tag)!.id,
                    intervalValue: a.interval, intervalUnit: "MONTHS", createdAt: a.purchaseDate,
                    instructions: a.calibration ? "Book calibration and file the certificate." : "Arrange preventive service and attach the report.",
                })),
            });
            const activities: Prisma.AssetActivityCreateManyInput[] = [];
            const assignments: Prisma.AssetAssignmentCreateManyInput[] = [];
            const jobs: Prisma.MaintenanceJobCreateManyInput[] = [];
            const notices: Prisma.NotificationCreateManyInput[] = [];
            const fullName = (i: number) => users[i].firstName + " " + users[i].lastName;
            const log = (assetId: string, action: Prisma.AssetActivityCreateManyInput["action"],
                createdAt: Date, details: Prisma.InputJsonObject, actor = 0) => {
                activities.push({ tenantId, assetId, action, createdAt, userId: users[actor].id,
                    details: { ...details, performedBy: fullName(actor) } });
            };
            for (const a of items) {
                const assetId = assets.find(row => row.assetTag === a.tag)!.id;
                log(assetId, "CREATED", a.purchaseDate, { category: a.category });
                if (a.owner !== null) {
                    const assignedAt = addCalendarDays(a.purchaseDate, 2);
                    assignments.push({ assetId, userId: users[a.owner].id, assignedAt });
                    log(assetId, "ASSIGNED", assignedAt, { assignedTo: fullName(a.owner) });
                }
                if (a.warrantyEnd >= today && a.warrantyEnd <= warrantyHorizon) {
                    notices.push({
                        tenantId, userId: users[0].id, emailEligible: false, type: "WARRANTY_EXPIRING",
                        sourceType: "ASSET", sourceId: assetId, title: "Warranty expiring",
                        body: a.name + " warranty ends on " + formatCalendarDate(a.warrantyEnd) + ".",
                        dedupeKey: buildDedupeKey("WARRANTY_EXPIRING", assetId, a.warrantyEnd.toISOString().slice(0, 10)),
                    });
                }
                if (!a.due) continue;
                const scheduleId = schedules.find(s => s.assetId === assetId)!.id;
                const last = addCalendarMonths(a.due, -a.interval);
                const scheduledAt = addCalendarDays(a.purchaseDate, 1);
                log(assetId, "MAINTENANCE_SCHEDULED", scheduledAt, {
                    intervalLabel: "Every " + a.interval + " months", dueAt: (a.previous ? last : a.due).toISOString(),
                });
                if (a.previous) {
                    jobs.push({
                        assetId, scheduleId, status: "COMPLETED", createdAt: scheduledAt,
                        dueAt: last, startedAt: addHours(last, -2), completedAt: last,
                        cost: a.previous.cost, notes: a.previous.note, completedById: users[1].id, completedByName: fullName(1),
                    });
                    log(assetId, "MAINTENANCE_STARTED", addHours(last, -2), { dueAt: last.toISOString() }, 1);
                    log(assetId, "MAINTENANCE_COMPLETED", last, { cost: a.previous.cost, nextDueAt: a.due.toISOString() }, 1);
                }
                jobs.push({
                    assetId, scheduleId, dueAt: a.due, createdAt: a.previous ? last : scheduledAt,
                    status: a.inService ? "IN_PROGRESS" : "OPEN", startedAt: a.inService ? addCalendarDays(now, -1) : null,
                });
                if (a.inService) {
                    log(assetId, "STATUS_CHANGED", addCalendarDays(now, -1), { from: "AVAILABLE", to: "MAINTENANCE" }, 1);
                    log(assetId, "MAINTENANCE_STARTED", addCalendarDays(now, -1), { dueAt: a.due.toISOString() }, 1);
                }
            }
            const savedJobs = await tx.maintenanceJob.createManyAndReturn({ data: jobs });
            for (const job of savedJobs) {
                if (job.status !== "OPEN" || job.dueAt > dueSoon) continue;
                const overdue = job.dueAt < today;
                const type = overdue ? "MAINTENANCE_OVERDUE" : "MAINTENANCE_DUE_SOON";
                notices.push({
                    tenantId, userId: users[0].id, emailEligible: false, type, sourceType: "MAINTENANCE_JOB",
                    sourceId: job.id, dedupeKey: buildDedupeKey(type, job.id),
                    title: overdue ? "Maintenance overdue" : "Calibration due soon",
                    body: assets.find(a => a.id === job.assetId)!.name + " • " + formatCalendarDate(job.dueAt),
                });
            }
            // The presenter sees these only inside this demo. No mail or Clerk accounts.
            const presenters = await tx.user.findMany({ where: { isSuperAdmin: true, isActive: true }, select: { id: true } });
            await tx.notification.createMany({ data: [
                ...notices, ...presenters.flatMap(p => notices.map(n => ({ ...n, userId: p.id }))),
            ] });
            await tx.assetAssignment.createMany({ data: assignments });
            const documents: Prisma.AssetDocumentCreateManyInput[] = [];
            for (const doc of docs) {
                const assetId = assets.find(a => a.assetTag === doc.tag)!.id;
                const filePath = buildAssetDocumentPath(tenantId, assetId, randomUUID());
                await storage.upload(doc.buffer, filePath);
                uploaded.push(filePath);
                if (!(await storage.getBuffer(filePath))?.equals(doc.buffer)) throw new Error("Could not verify " + doc.reference);
                const fileName = "DEMO-" + doc.reference + ".pdf";
                const job = savedJobs.find(j => j.assetId === assetId && j.status === "COMPLETED");
                documents.push({
                    assetId, tenantId, fileName, filePath, documentType: doc.type, size: doc.buffer.length,
                    mimeType: "application/pdf", uploadedById: users[0].id, uploadedByName: fullName(0),
                    createdAt: doc.issued, maintenanceJobId: doc.type === "INVOICE" ? null : job?.id,
                });
                log(assetId, "DOCUMENT_ADDED", doc.issued, { fileName, documentType: DOCUMENT_TYPE_LABELS[doc.type] });
            }
            await tx.assetDocument.createMany({ data: documents });
            await tx.assetActivity.createMany({ data: activities });
        }, { timeout: 120_000 });
        return "created";
    } catch (error) {
        // Only remove files uploaded by this run, and only after confirming rollback.
        if (uploaded.length && !await db.assetDocument.count({ where: { tenantId, filePath: { in: uploaded } } })) {
            await Promise.all(uploaded.map(path => storage.delete(path)));
        }
        throw error;
    }
}
