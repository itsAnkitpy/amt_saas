"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { FlaskConicalIcon, Loader2Icon, PackagePlusIcon, Trash2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { clearSampleData, loadSampleData } from "@/app/t/[slug]/dashboard/actions";

interface GettingStartedCardProps {
    tenantSlug: string;
    canManageAssets: boolean;
    canLoadSampleData: boolean;
}

/** Shown on the dashboard while the workspace has no assets at all. */
export function GettingStartedCard({
    tenantSlug,
    canManageAssets,
    canLoadSampleData,
}: GettingStartedCardProps) {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();

    const handleLoad = () => {
        startTransition(async () => {
            const result = await loadSampleData(tenantSlug);
            if ("error" in result) {
                toast.error(result.error);
                return;
            }
            toast.success(`Added ${result.created} sample assets`);
            router.refresh();
        });
    };

    return (
        <div className="mt-8 rounded-xl border border-violet-200 bg-violet-50 p-6 dark:border-violet-900 dark:bg-violet-950/40">
            <h3 className="text-lg font-semibold text-zinc-900 dark:text-white">
                Your workspace is ready
            </h3>
            <p className="mt-1 max-w-2xl text-sm text-zinc-600 dark:text-zinc-400">
                Categories for laptops, lab instruments, machines, furniture and phones are
                already set up. Add your first asset, import a spreadsheet from the asset
                list, or load sample data to see how alerts, servicing and history look.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
                {canManageAssets && (
                    <Button asChild>
                        <Link href={`/t/${tenantSlug}/assets/new`}>
                            <PackagePlusIcon className="mr-2 h-4 w-4" />
                            Add your first asset
                        </Link>
                    </Button>
                )}
                {canLoadSampleData && (
                    <Button variant="outline" onClick={handleLoad} disabled={isPending}>
                        {isPending ? (
                            <Loader2Icon className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                            <FlaskConicalIcon className="mr-2 h-4 w-4" />
                        )}
                        Load sample data
                    </Button>
                )}
            </div>
        </div>
    );
}

interface SampleDataBannerProps {
    tenantSlug: string;
    sampleCount: number;
    canRemove: boolean;
}

/** Shown while sample assets are still in the workspace. */
export function SampleDataBanner({ tenantSlug, sampleCount, canRemove }: SampleDataBannerProps) {
    const router = useRouter();
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [isPending, startTransition] = useTransition();

    const handleRemove = () => {
        startTransition(async () => {
            const result = await clearSampleData(tenantSlug);
            setConfirmOpen(false);
            if ("error" in result) {
                toast.error(result.error);
                return;
            }
            toast.success(`Removed ${result.removed} sample assets`);
            router.refresh();
        });
    };

    return (
        <>
            <div className="mt-6 flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-amber-900 dark:bg-amber-950/40">
                <p className="text-sm text-amber-900 dark:text-amber-200">
                    This workspace has {sampleCount} sample {sampleCount === 1 ? "asset" : "assets"}.
                    {canRemove
                        ? " Remove them when you're ready to add your own."
                        : " An admin can remove them from this dashboard."}
                </p>
                {canRemove && (
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setConfirmOpen(true)}
                        disabled={isPending}
                    >
                        <Trash2Icon className="mr-2 h-4 w-4" />
                        Remove sample data
                    </Button>
                )}
            </div>

            <AlertDialog open={confirmOpen} onOpenChange={(open) => !isPending && setConfirmOpen(open)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Remove sample data?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This permanently deletes the {sampleCount} sample assets with their
                            history, servicing and alerts. Assets you added yourself and your
                            categories stay as they are.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={(event) => {
                                event.preventDefault();
                                handleRemove();
                            }}
                            disabled={isPending}
                        >
                            {isPending ? (
                                <>
                                    <Loader2Icon className="mr-2 h-4 w-4 animate-spin" />
                                    Removing...
                                </>
                            ) : (
                                "Remove"
                            )}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}
