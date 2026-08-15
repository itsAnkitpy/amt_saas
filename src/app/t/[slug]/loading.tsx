import { Skeleton } from "@/components/ui/skeleton";

/**
 * Shown while any /t/[slug]/* page resolves its queries.
 *
 * The layout renders first, so the sidebar and header paint immediately and
 * only this content area waits. One generic shape covers every section — the
 * dashboard, the asset list and the maintenance list all open with a heading,
 * a row of cards and a table.
 */
export default function TenantSectionLoading() {
    return (
        <div className="space-y-6">
            {/* Page heading */}
            <div className="space-y-2">
                <Skeleton className="h-7 w-48" />
                <Skeleton className="h-4 w-72" />
            </div>

            {/* Stat cards */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {Array.from({ length: 4 }, (_, i) => (
                    <Skeleton key={i} className="h-28 rounded-xl" />
                ))}
            </div>

            {/* Table or chart body */}
            <Skeleton className="h-80 rounded-xl" />
        </div>
    );
}
