"use client";

import { formatCalendarDate, formatEventDate } from "@/lib/dates";
import { useState, useTransition } from "react";
import {
    ChevronDownIcon,
    HistoryIcon,
    CalendarClockIcon,
    Loader2Icon,
    Settings2Icon,
} from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    disableMaintenanceSchedule,
    upsertMaintenanceSchedule,
} from "@/app/t/[slug]/maintenance/actions";
import { MaintenanceJobActions } from "@/components/maintenance-job-actions";

type MaintenanceIntervalUnit = "DAYS" | "WEEKS" | "MONTHS" | "YEARS";

interface MaintenanceSchedule {
    id: string;
    isActive: boolean;
    intervalValue: number;
    intervalUnit: MaintenanceIntervalUnit;
    instructions: string | null;
}

interface MaintenanceJob {
    id: string;
    status: "OPEN" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
    dueAt: string;
    startedAt: string | null;
    completedAt: string | null;
    cancelledAt: string | null;
    notes: string | null;
    cost: string | null;
    completedByName: string | null;
}

interface AssetMaintenanceCardProps {
    tenantSlug: string;
    assetId: string;
    schedule: MaintenanceSchedule | null;
    jobs: MaintenanceJob[];
    canManageMaintenance: boolean;
    isArchived: boolean;
    attentionState: "overdue" | "dueSoon" | "none";
}

function formatInterval(value: number, unit: MaintenanceIntervalUnit) {
    const labels: Record<MaintenanceIntervalUnit, string> = {
        DAYS: "day",
        WEEKS: "week",
        MONTHS: "month",
        YEARS: "year",
    };

    return `Every ${value} ${labels[unit]}${value === 1 ? "" : "s"}`;
}

export function AssetMaintenanceCard({
    tenantSlug,
    assetId,
    schedule,
    jobs,
    canManageMaintenance,
    isArchived,
    attentionState,
}: AssetMaintenanceCardProps) {
    const [isPending, startTransition] = useTransition();
    const [editing, setEditing] = useState(false);
    const currentJob = jobs.find(job => job.status === "IN_PROGRESS" || job.status === "OPEN");
    const historyJobs = jobs.filter(job => job.status === "COMPLETED" || job.status === "CANCELLED");
    const editorLabel = !schedule ? "Set up schedule" : schedule.isActive ? "Edit schedule" : "Reactivate schedule";
    const [intervalValue, setIntervalValue] = useState(
        schedule ? String(schedule.intervalValue) : ""
    );
    const [intervalUnit, setIntervalUnit] = useState<
        MaintenanceIntervalUnit | ""
    >(schedule?.intervalUnit ?? "");
    const [firstDueAt, setFirstDueAt] = useState(
        currentJob?.dueAt ? currentJob.dueAt.slice(0, 10) : ""
    );
    const [instructions, setInstructions] = useState(
        schedule?.instructions ?? ""
    );

    const openEditor = (open: boolean) => {
        if (isPending) return;
        if (open) {
            setIntervalValue(schedule ? String(schedule.intervalValue) : "");
            setIntervalUnit(schedule?.intervalUnit ?? "");
            setFirstDueAt(currentJob?.dueAt.slice(0, 10) ?? "");
            setInstructions(schedule?.instructions ?? "");
        }
        setEditing(open);
    };

    const handleSave = () => {
        startTransition(async () => {
            const result = await upsertMaintenanceSchedule(tenantSlug, assetId, {
                intervalValue,
                intervalUnit,
                firstDueAt,
                instructions,
            });

            if (result?.error) {
                toast.error(result.error);
                return;
            }

            setEditing(false);
            toast.success(
                schedule ? "Maintenance schedule updated" : "Maintenance scheduled"
            );
        });
    };

    const handleDisable = () => {
        startTransition(async () => {
            const result = await disableMaintenanceSchedule(tenantSlug, assetId);

            if (result?.error) {
                toast.error(result.error);
                return;
            }

            setEditing(false);
            toast.success("Maintenance schedule disabled");
        });
    };

    return (
        <section id="maintenance" className="scroll-mt-4 rounded-xl border bg-card shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-4 sm:px-5">
                <h2 className="flex items-center gap-2 font-semibold tracking-tight">
                    <CalendarClockIcon className="size-4 text-muted-foreground" /> Maintenance
                </h2>
                {canManageMaintenance && !isArchived && (
                    <Dialog open={editing} onOpenChange={openEditor}>
                        <DialogTrigger asChild>
                            <Button variant="outline" size="sm"><Settings2Icon /> {editorLabel}</Button>
                        </DialogTrigger>
                        <DialogContent className="max-h-[90dvh] overflow-y-auto">
                            <DialogTitle>{editorLabel}</DialogTitle>
                            <DialogDescription>
                                {schedule?.isActive
                                    ? "Saving replaces the current job with a new open job."
                                    : "Set the maintenance interval and first due date to create an open job."}
                            </DialogDescription>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-1">
                                    <Label htmlFor="maintenance-interval-value">
                                        Interval
                                    </Label>
                                    <Input
                                        id="maintenance-interval-value"
                                        type="number"
                                        min="1"
                                        value={intervalValue}
                                        onChange={(event) =>
                                            setIntervalValue(event.target.value)
                                        }
                                        placeholder="e.g., 6"
                                    />
                                </div>

                                <div className="space-y-1">
                                    <Label htmlFor="maintenance-interval-unit">
                                        Unit
                                    </Label>
                                    <select
                                        id="maintenance-interval-unit"
                                        value={intervalUnit}
                                        onChange={(event) =>
                                            setIntervalUnit(
                                                event.target
                                                    .value as MaintenanceIntervalUnit | ""
                                            )
                                        }
                                        className="flex h-9 w-full rounded-md border bg-background px-3 py-1 text-sm shadow-xs"
                                    >
                                        <option value="">Select interval unit</option>
                                        <option value="DAYS">Days</option>
                                        <option value="WEEKS">Weeks</option>
                                        <option value="MONTHS">Months</option>
                                        <option value="YEARS">Years</option>
                                    </select>
                                </div>

                                <div className="space-y-1">
                                    <Label htmlFor="maintenance-first-due-at">
                                        {schedule ? "Next due date" : "First due date"}
                                    </Label>
                                    <Input
                                        id="maintenance-first-due-at"
                                        type="date"
                                        value={firstDueAt}
                                        onChange={(event) =>
                                            setFirstDueAt(event.target.value)
                                        }
                                    />
                                </div>

                                <div className="space-y-1 sm:col-span-2">
                                    <Label htmlFor="maintenance-instructions">
                                        Instructions
                                    </Label>
                                    <textarea
                                        id="maintenance-instructions"
                                        rows={3}
                                        value={instructions}
                                        onChange={(event) =>
                                            setInstructions(event.target.value)
                                        }
                                        className="w-full rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                                        placeholder="Optional instructions for this recurring work"
                                    />
                                </div>
                            </div>

                            <div className="flex flex-wrap gap-2">
                                <Button
                                    type="button"
                                    onClick={handleSave}
                                    disabled={isPending}
                                >
                                    {isPending ? (
                                        <Loader2Icon className="h-4 w-4 animate-spin" />
                                    ) : (
                                        <CalendarClockIcon className="h-4 w-4" />
                                    )}
                                    {schedule ? "Save schedule" : "Create schedule"}
                                </Button>

                                {schedule?.isActive && (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={handleDisable}
                                        disabled={isPending}
                                    >
                                        Disable schedule
                                    </Button>
                                )}
                            </div>
                        </DialogContent>
                    </Dialog>
                )}
            </div>
            <div className="px-4 pb-4 sm:px-5 sm:pb-5">
                {isArchived ? (
                    <p className="text-sm text-muted-foreground">Maintenance is read-only for archived assets.</p>
                ) : currentJob ? (
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="min-w-0 flex-1 basis-60 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2 text-sm font-medium">
                                {currentJob.status === "IN_PROGRESS" ? (
                                    <span className="text-blue-700 dark:text-blue-300">In progress</span>
                                ) : attentionState === "overdue" ? (
                                    <span className="text-red-700 dark:text-red-400">Overdue</span>
                                ) : attentionState === "dueSoon" ? (
                                    <span className="text-amber-700 dark:text-amber-300">Due soon</span>
                                ) : <span>Scheduled</span>}
                                <span>·</span> {formatCalendarDate(currentJob.dueAt)}
                            </div>
                            <p className="text-sm text-muted-foreground">
                                {schedule && formatInterval(schedule.intervalValue, schedule.intervalUnit)}
                                {currentJob.startedAt && ` · Started ${formatEventDate(currentJob.startedAt)}`}
                            </p>
                        </div>
                        <MaintenanceJobActions tenantSlug={tenantSlug} assetId={assetId} job={currentJob} canManage={canManageMaintenance} />
                    </div>
                ) : (
                    <p className="text-sm text-muted-foreground">
                        {!schedule ? "No recurring maintenance scheduled." : schedule.isActive ? "No open jobs." : "This schedule is disabled."}
                    </p>
                )}
                {schedule?.instructions && (
                    <p className="mt-4 whitespace-pre-wrap border-l-2 border-violet-300 pl-3 text-sm text-muted-foreground">{schedule.instructions}</p>
                )}
            </div>
            {historyJobs.length > 0 && (
                <details className="group border-t text-sm">
                    <summary className="flex cursor-pointer list-none items-center gap-2 rounded-b-xl px-4 py-3 font-medium hover:bg-muted/50 sm:px-5 [&::-webkit-details-marker]:hidden">
                        <HistoryIcon className="size-4 text-muted-foreground" /> Recent maintenance history
                        <ChevronDownIcon className="ml-auto size-4 shrink-0 transition-transform group-open:rotate-180" />
                    </summary>
                    <ol className="divide-y px-4 sm:px-5">
                        {historyJobs.map(job => (
                            <li key={job.id} className="py-3">
                                <div className="flex flex-wrap justify-between gap-2 font-medium">
                                    <span>{job.status === "COMPLETED" ? "Completed" : "Cancelled"} {formatEventDate(job.completedAt ?? job.cancelledAt)}</span>
                                    {job.cost && <span>₹{Number(job.cost).toLocaleString("en-IN")}</span>}
                                </div>
                                <p className="mt-1 text-xs text-muted-foreground">
                                    Due {formatCalendarDate(job.dueAt)}
                                    {job.completedByName && ` · Completed by ${job.completedByName}`}
                                </p>
                                {job.notes && <p className="mt-2 whitespace-pre-wrap">{job.notes}</p>}
                            </li>
                        ))}
                    </ol>
                </details>
            )}
        </section>
    );
}
