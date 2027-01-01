import { formatCalendarDate, formatDueDistance, formatEventDate, getTodayStart } from "@/lib/dates";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { hasRole, requireTenantAccess } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DynamicDisplay, FieldDefinition } from "@/components/dynamic-form";
import { AssetQRCode } from "@/components/asset-qr-code";
import { PrintLabelButton } from "@/components/print-label";
import {
    type LucideIcon,
    ArrowLeftIcon,
    PencilIcon,
    MapPinIcon,
    UserRoundIcon,
    ShieldCheckIcon,
    CalendarClockIcon,
    QrCodeIcon,
    ClipboardListIcon,
    UsersIcon,
} from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AssignmentModal } from "./assignment-modal";
import { AssetImagesSection } from "./asset-images-section";
import { AssetDocumentsSection } from "@/components/asset-documents";
import {
    ArchiveAssetButton,
    RestoreAssetButton,
    UnassignAssetButton,
} from "./asset-action-buttons";
import { ActivityTimeline } from "@/components/activity-timeline";
import { AssetMaintenanceCard } from "./asset-maintenance-card";
import { getMaintenanceAttentionState } from "@/lib/maintenance";

interface AssetDetailPageProps {
    params: Promise<{ slug: string; id: string }>;
}

const statusColors: Record<string, string> = {
    AVAILABLE: "bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-200",
    ASSIGNED: "bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-200",
    MAINTENANCE: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-200",
    RETIRED: "bg-zinc-100 text-zinc-800 dark:bg-zinc-900/50 dark:text-zinc-200",
};

const conditionColors: Record<string, string> = {
    EXCELLENT: "bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-200",
    GOOD: "text-foreground",
    FAIR: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-200",
    POOR: "bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-200",
};

function AssetFact({ icon: Icon, label, children }: {
    icon: LucideIcon;
    label: string;
    children: React.ReactNode;
}) {
    return (
        <div className="min-w-0 bg-card p-3 sm:px-6 sm:py-4">
            <dt className="flex items-center gap-2 text-xs text-muted-foreground">
                <Icon className="size-4 shrink-0" /> {label}
            </dt>
            <dd className="mt-1.5 font-medium">{children}</dd>
        </div>
    );
}

export default async function AssetDetailPage({ params }: AssetDetailPageProps) {
    const { slug, id } = await params;
    const { tenant, user } = await requireTenantAccess(slug);

    // Fetch asset with relations
    const asset = await db.asset.findUnique({
        where: { id },
        include: {
            category: true,
            assignedTo: true,
            maintenanceSchedule: true,
            maintenanceJobs: {
                orderBy: { createdAt: "desc" },
                take: 8,
            },
            assignments: {
                include: {
                    user: true,
                },
                orderBy: { assignedAt: "desc" },
                take: 10,
            },
        },
    });

    if (!asset || asset.tenantId !== tenant.id) {
        notFound();
    }

    const fieldSchema = asset.category.fieldSchema as unknown as FieldDefinition[];
    const customFields = (asset.customFields ?? {}) as Record<string, unknown>;
    const canManageAssets = hasRole(user, "MANAGER");
    const isArchived = Boolean(asset.archivedAt);
    const canManageCurrentAsset = canManageAssets && !isArchived;
    const canRestoreCurrentAsset = canManageAssets && isArchived;
    const users = canManageCurrentAsset && asset.status === "AVAILABLE"
        ? await db.user.findMany({
            where: { tenantId: tenant.id, isActive: true },
            select: { id: true, firstName: true, lastName: true, email: true },
            orderBy: { firstName: "asc" },
        })
        : [];
    const currentJob =
        asset.maintenanceJobs.find((job) => job.status === "OPEN" || job.status === "IN_PROGRESS") ?? null;
    const now = new Date();
    const today = getTodayStart(now);
    const maintenanceAttention = getMaintenanceAttentionState(currentJob, now);
    const owner = asset.assignedTo;
    const expired = asset.warrantyEnd && asset.warrantyEnd < today;
    const panel = "min-w-0 rounded-xl border bg-card shadow-xs";
    const heading = "flex items-center gap-2 text-base font-semibold tracking-tight";

    return (
        <div className="-mx-2 -mt-2 max-w-6xl space-y-4 [overflow-wrap:anywhere] sm:mx-auto sm:mt-0 sm:space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <Link href={`/t/${slug}/assets`} aria-label="Back to assets" className="inline-flex min-h-9 min-w-8 items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground">
                    <ArrowLeftIcon className="size-4" /> <span className="max-[360px]:hidden">Assets</span>
                </Link>
                <div className="flex flex-wrap items-center gap-2">
                    <Dialog>
                        <DialogTrigger asChild>
                            <Button size="sm" variant="outline" aria-label="View QR label">
                                <QrCodeIcon /><span className="hidden sm:inline">QR label</span>
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="max-h-[90dvh] overflow-y-auto text-center sm:max-w-sm">
                            <DialogTitle className="mt-3 [overflow-wrap:anywhere]">{asset.name}</DialogTitle>
                            <DialogDescription>Scan with AssetLane to open this record.</DialogDescription>
                            <div className="mx-auto"><AssetQRCode assetId={id} size={184} /></div>
                            <div className="space-y-1 font-mono [overflow-wrap:anywhere]">
                                {asset.assetTag && <p className="text-sm font-medium">{asset.assetTag}</p>}
                                <p className="text-xs text-muted-foreground">ID {id}</p>
                            </div>
                            <PrintLabelButton asset={{ id, name: asset.name, serialNumber: asset.serialNumber, assetTag: asset.assetTag }} tenantName={tenant.name} />
                        </DialogContent>
                    </Dialog>
                    {canManageCurrentAsset && asset.status === "AVAILABLE" && (
                        <AssignmentModal assetId={id} tenantSlug={slug} users={users} />
                    )}
                    {canManageCurrentAsset && asset.status === "ASSIGNED" && (
                        <UnassignAssetButton assetId={id} tenantSlug={slug} />
                    )}
                    {canRestoreCurrentAsset && <RestoreAssetButton assetId={id} tenantSlug={slug} />}
                    {canManageCurrentAsset && (
                        <Button asChild size="sm">
                            <Link href={`/t/${slug}/assets/${id}/edit`}><PencilIcon /> Edit</Link>
                        </Button>
                    )}
                </div>
            </div>

            {isArchived && (
                <p className="rounded-lg border bg-muted px-4 py-3 text-sm">
                    Archived on {formatEventDate(asset.archivedAt)}. This record is read-only.
                </p>
            )}

            <header className={panel}>
                <div className="flex items-center gap-3 p-4 sm:gap-6 sm:p-6">
                    <AssetImagesSection key={id} assetId={id} tenantSlug={slug} isAdmin={canManageCurrentAsset} />
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                            {asset.assetTag && (
                                <span className="font-mono font-semibold text-violet-700 dark:text-violet-300">
                                    <span className="sr-only">Asset tag </span>{asset.assetTag}
                                </span>
                            )}
                            <span>{asset.category.name}</span>
                        </div>
                        <h1 className="mt-1 text-xl font-semibold leading-tight tracking-tight sm:text-3xl">{asset.name}</h1>
                        <div className="mt-3 flex flex-wrap items-center gap-1.5 sm:gap-2">
                            <Badge className={statusColors[asset.status]}>
                                <span className="size-1.5 rounded-full bg-current" />
                                <span className="capitalize">{asset.status.toLowerCase()}</span>
                            </Badge>
                            <Badge variant="outline" className={conditionColors[asset.condition]}>
                                <span className="first-letter:uppercase">{asset.condition.toLowerCase()} condition</span>
                            </Badge>
                            {isArchived && <Badge variant="outline">Archived</Badge>}
                            {asset.serialNumber && (
                                <span className="text-xs text-muted-foreground sm:ml-2">S/N <span className="font-mono">{asset.serialNumber}</span></span>
                            )}
                        </div>
                    </div>
                </div>
                <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-b-xl border-t bg-border text-sm lg:grid-cols-4">
                    <AssetFact icon={MapPinIcon} label="Location">{asset.location || "Not recorded"}</AssetFact>
                    <AssetFact icon={UserRoundIcon} label="Assigned to">
                        {owner ? <>{owner.firstName} {owner.lastName}</> : "Unassigned"}
                    </AssetFact>
                    <AssetFact icon={ShieldCheckIcon} label="Warranty">
                        {asset.warrantyEnd ? `${expired ? "Expired" : "Until"} ${formatCalendarDate(asset.warrantyEnd)}` : "Not recorded"}
                    </AssetFact>
                    <AssetFact icon={CalendarClockIcon} label="Next maintenance">
                        <a href="#maintenance" className="underline-offset-4 hover:underline">
                            {currentJob ? formatCalendarDate(currentJob.dueAt) : "Not scheduled"}
                        </a>
                        {currentJob && (
                            <span className={`mt-0.5 block text-xs ${maintenanceAttention === "overdue" ? "text-red-700 dark:text-red-400" : "text-muted-foreground"}`}>
                                {currentJob.status === "IN_PROGRESS" ? "In progress" : formatDueDistance(currentJob.dueAt, today)}
                            </span>
                        )}
                    </AssetFact>
                </dl>
            </header>

            <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
                <div className="min-w-0 space-y-5">
                    <AssetMaintenanceCard
                        tenantSlug={slug}
                        assetId={asset.id}
                        canManageMaintenance={canManageAssets}
                        isArchived={isArchived}
                        schedule={
                            asset.maintenanceSchedule
                                ? {
                                    id: asset.maintenanceSchedule.id,
                                    isActive: asset.maintenanceSchedule.isActive,
                                    intervalValue:
                                        asset.maintenanceSchedule.intervalValue,
                                    intervalUnit:
                                        asset.maintenanceSchedule.intervalUnit,
                                    instructions:
                                        asset.maintenanceSchedule.instructions,
                                }
                                : null
                        }
                        jobs={asset.maintenanceJobs.map((job) => ({
                            id: job.id,
                            status: job.status,
                            dueAt: job.dueAt.toISOString(),
                            startedAt: job.startedAt?.toISOString() ?? null,
                            completedAt: job.completedAt?.toISOString() ?? null,
                            cancelledAt: job.cancelledAt?.toISOString() ?? null,
                            notes: job.notes,
                            cost: job.cost?.toString() ?? null,
                            completedByName: job.completedByName,
                        }))}
                        attentionState={maintenanceAttention}
                    />

                    <AssetDocumentsSection key={id} assetId={id} tenantSlug={slug} canManage={canManageCurrentAsset} />
                </div>

                <div className="min-w-0 space-y-5">
                    <section className={`${panel} space-y-4 p-4 sm:p-5`}>
                        <h2 className={heading}><ClipboardListIcon className="size-4 text-muted-foreground" /> Asset details</h2>
                        <dl className="grid grid-cols-2 gap-4 text-sm">
                            <div>
                                <dt className="text-muted-foreground">Purchase price</dt>
                                <dd className="mt-1 font-medium">
                                    {asset.purchasePrice != null ? `₹${Number(asset.purchasePrice).toLocaleString("en-IN")}` : "—"}
                                </dd>
                            </div>
                            <div>
                                <dt className="text-muted-foreground">Purchased</dt>
                                <dd className="mt-1 font-medium">{asset.purchaseDate ? formatCalendarDate(asset.purchaseDate) : "—"}</dd>
                            </div>
                        </dl>
                        {fieldSchema.length > 0 && (
                            <div className="border-t pt-4 text-sm">
                                <DynamicDisplay fields={fieldSchema} values={customFields} />
                            </div>
                        )}
                        {asset.notes && (
                            <div className="border-t pt-4 text-sm">
                                <h3 className="mb-1 font-medium">Notes</h3>
                                <p className="whitespace-pre-wrap">{asset.notes}</p>
                            </div>
                        )}
                    </section>

                    <section className={`${panel} p-4 sm:p-5`}>
                        <h2 className={heading}><UsersIcon className="size-4 text-muted-foreground" /> Assignment history</h2>
                        {owner && <a href={`mailto:${owner.email}`} className="mt-3 inline-block text-sm text-violet-700 hover:underline dark:text-violet-300">{owner.email}</a>}
                        {!asset.assignments.length && <p className="mt-3 text-sm text-muted-foreground">No assignments recorded.</p>}
                        <ol className="divide-y text-sm">
                            {asset.assignments.map(assignment => (
                                <li key={assignment.id} className="py-3 last:pb-0">
                                    <p className="font-medium">{assignment.user.firstName} {assignment.user.lastName}</p>
                                    <p className="mt-1 text-xs text-muted-foreground">
                                        {formatEventDate(assignment.assignedAt)} – {assignment.returnedAt ? formatEventDate(assignment.returnedAt) : "Present"}
                                    </p>
                                    {assignment.notes && <p className="mt-1 whitespace-pre-wrap">{assignment.notes}</p>}
                                </li>
                            ))}
                        </ol>
                    </section>
                    <div className={`${panel} p-4 sm:p-5`}>
                        <ActivityTimeline assetId={id} tenantSlug={slug} />
                    </div>
                    {canManageCurrentAsset && !asset.assignedToId && (
                        <ArchiveAssetButton assetId={id} tenantSlug={slug} />
                    )}
                </div>
            </div>
            <footer className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
                <span>Created {formatEventDate(asset.createdAt)}</span>
                <span>Updated {formatEventDate(asset.updatedAt)}</span>
            </footer>
        </div>
    );
}
