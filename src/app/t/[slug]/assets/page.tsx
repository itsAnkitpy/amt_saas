import Link from "next/link";
import { db } from "@/lib/db";
import { hasRole, requireTenantAccess } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { AssetsTable } from "@/components/assets-table";
import {
    Pagination,
    PaginationContent,
    PaginationItem,
    PaginationLink,
    PaginationNext,
    PaginationPrevious
} from "@/components/ui/pagination";
import { PlusIcon, SearchIcon } from "lucide-react";
import { getWarrantyRange } from "@/lib/dates";

interface AssetsPageProps {
    params: Promise<{ slug: string }>;
    searchParams: Promise<{
        search?: string;
        status?: string;
        condition?: string;
        category?: string;
        warranty?: string;
        archived?: string;
        page?: string;
        pageSize?: string;
    }>;
}

const PAGE_SIZE_OPTIONS = [10, 25, 50] as const;
const DEFAULT_PAGE_SIZE = 10;

/**
 * Asset List Page with Pagination
 */
export default async function AssetsPage({ params, searchParams }: AssetsPageProps) {
    const { slug } = await params;
    const {
        search,
        status,
        condition,
        category,
        warranty,
        archived,
        page,
        pageSize: pageSizeParam,
    } = await searchParams;
    const { tenant, user } = await requireTenantAccess(slug);
    const canManageAssets = hasRole(user, "MANAGER");
    const showArchived = archived === "true";

    // Parse and validate page size
    const requestedPageSize = parseInt(pageSizeParam || String(DEFAULT_PAGE_SIZE), 10);
    const pageSize = PAGE_SIZE_OPTIONS.includes(requestedPageSize as typeof PAGE_SIZE_OPTIONS[number])
        ? requestedPageSize
        : DEFAULT_PAGE_SIZE;

    const currentPage = Math.max(1, parseInt(page || "1", 10));
    const skip = (currentPage - 1) * pageSize;
    const now = new Date();
    const { start: today, end: warrantyEnd } = getWarrantyRange(now);
    const hasFilters = Boolean(
        search || status || condition || category || warranty
    );

    // Build where clause
    const where: Record<string, unknown> = {
        tenantId: tenant.id,
        archivedAt: showArchived ? { not: null } : null,
    };

    if (search) {
        where.OR = [
            { name: { contains: search, mode: "insensitive" } },
            { serialNumber: { contains: search, mode: "insensitive" } },
            { assetTag: { contains: search, mode: "insensitive" } },
        ];
    }
    if (status) {
        where.status = status;
    }
    if (condition) {
        where.condition = condition;
    }
    if (category) {
        where.categoryId = category;
    }
    if (warranty === "expired") {
        where.warrantyEnd = { lt: today };
    }
    if (warranty === "expiring") {
        where.warrantyEnd = {
            gte: today,
            lte: warrantyEnd,
        };
    }

    // Count total assets for pagination
    const totalAssets = await db.asset.count({ where });
    const totalPages = Math.ceil(totalAssets / pageSize);

    // Fetch assets with pagination
    const assetsRaw = await db.asset.findMany({
        where,
        include: {
            category: true,
            assignedTo: true,
            images: {
                where: { isPrimary: true },
                take: 1,
            },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: pageSize,
    });

    // Serialize for client component (convert Decimal to number)
    const assets = assetsRaw.map(asset => ({
        ...asset,
        purchasePrice: asset.purchasePrice ? Number(asset.purchasePrice) : null,
    }));

    // Fetch categories for filter
    const categories = await db.assetCategory.findMany({
        where: { tenantId: tenant.id, isActive: true },
        orderBy: { name: "asc" },
    });

    // Fetch users for assignment
    const users = canManageAssets
        ? await db.user.findMany({
            where: { tenantId: tenant.id },
            orderBy: { firstName: "asc" },
            select: {
                id: true,
                firstName: true,
                lastName: true,
            },
        })
        : [];

    // Stats
    const stats = await db.asset.groupBy({
        by: ["status"],
        where,
        _count: true,
    });

    const allAssetsCount = stats.reduce((sum, s) => sum + s._count, 0);
    const availableCount = stats.find((s) => s.status === "AVAILABLE")?._count || 0;
    const assignedCount = stats.find((s) => s.status === "ASSIGNED")?._count || 0;

    // Build URL for pagination (preserve filters and page size)
    const buildPageUrl = (pageNum: number, newPageSize?: number) => {
        const params = new URLSearchParams();
        if (search) params.set("search", search);
        if (status) params.set("status", status);
        if (condition) params.set("condition", condition);
        if (category) params.set("category", category);
        if (warranty) params.set("warranty", warranty);
        if (showArchived) params.set("archived", "true");
        params.set("page", pageNum.toString());
        params.set("pageSize", (newPageSize || pageSize).toString());
        return `/t/${slug}/assets?${params.toString()}`;
    };

    // Calculate visible page numbers (show 5 pages max)
    const getVisiblePages = () => {
        const pages: number[] = [];
        const start = Math.max(1, currentPage - 2);
        const end = Math.min(totalPages, currentPage + 2);

        for (let i = start; i <= end; i++) {
            pages.push(i);
        }
        return pages;
    };

    return (
        <div>
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold">
                        {showArchived ? "Archived Assets" : "Assets"}
                    </h2>
                    <p className="text-muted-foreground">
                        {showArchived
                            ? hasFilters
                                ? `${totalAssets} matching archived asset${totalAssets === 1 ? "" : "s"}`
                                : `${allAssetsCount} archived asset${allAssetsCount === 1 ? "" : "s"}`
                            : hasFilters
                                ? `${totalAssets} matching asset${totalAssets === 1 ? "" : "s"}`
                                : `${allAssetsCount} total • ${availableCount} available • ${assignedCount} assigned`}
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <Link
                        href={
                            showArchived
                                ? `/t/${slug}/assets`
                                : `/t/${slug}/assets?archived=true`
                        }
                    >
                        <Button variant="outline">
                            {showArchived ? "View Active Assets" : "View Archived"}
                        </Button>
                    </Link>
                    {canManageAssets && !showArchived && (
                        <Link href={`/t/${slug}/assets/new`}>
                            <Button>
                                <PlusIcon className="mr-2 h-4 w-4" />
                                Add Asset
                            </Button>
                        </Link>
                    )}
                </div>
            </div>

            {/* Filters */}
            <form className="mt-6 flex flex-wrap gap-4">
                {showArchived && <input type="hidden" name="archived" value="true" />}
                <div className="flex-1">
                    <div className="relative">
                        <SearchIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <input
                            name="search"
                            type="text"
                            placeholder="Search by name, serial, or tag..."
                            defaultValue={search}
                            className="w-full rounded-lg border bg-background py-2 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                        />
                    </div>
                </div>
                <select
                    name="status"
                    defaultValue={status}
                    className="rounded-lg border bg-background px-3 py-2 text-sm"
                >
                    <option value="">All Status</option>
                    <option value="AVAILABLE">Available</option>
                    <option value="ASSIGNED">Assigned</option>
                    <option value="MAINTENANCE">Maintenance</option>
                    <option value="RETIRED">Retired</option>
                </select>
                <select
                    name="category"
                    defaultValue={category}
                    className="rounded-lg border bg-background px-3 py-2 text-sm"
                >
                    <option value="">All Categories</option>
                    {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                            {cat.name}
                        </option>
                    ))}
                </select>
                <select
                    name="condition"
                    defaultValue={condition}
                    className="rounded-lg border bg-background px-3 py-2 text-sm"
                >
                    <option value="">All Condition</option>
                    <option value="EXCELLENT">Excellent</option>
                    <option value="GOOD">Good</option>
                    <option value="FAIR">Fair</option>
                    <option value="POOR">Poor</option>
                </select>
                <select
                    name="warranty"
                    defaultValue={warranty}
                    className="rounded-lg border bg-background px-3 py-2 text-sm"
                >
                    <option value="">All Warranty</option>
                    <option value="expired">Expired</option>
                    <option value="expiring">Expiring in 30 days</option>
                </select>
                <Button type="submit" variant="secondary">
                    Filter
                </Button>
            </form>

            {/* Assets Table with Multi-Select */}
            <div className="mt-6">
                <AssetsTable
                    assets={assets}
                    tenantSlug={slug}
                    categories={categories}
                    users={users}
                    canManageAssets={canManageAssets}
                    showArchived={showArchived}
                />
            </div>

            {/* Pagination */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <p className="text-sm text-muted-foreground">
                        Showing {skip + 1}-{Math.min(skip + pageSize, totalAssets)} of {totalAssets} assets
                    </p>
                    <div className="flex items-center gap-2">
                        <span className="text-sm text-muted-foreground">Show:</span>
                        <div className="flex rounded-md border">
                            {PAGE_SIZE_OPTIONS.map((size) => (
                                <Link
                                    key={size}
                                    href={buildPageUrl(1, size)}
                                    className={`px-3 py-1 text-sm transition-colors ${size === pageSize
                                        ? 'bg-primary text-primary-foreground'
                                        : 'hover:bg-muted'
                                        } ${size !== PAGE_SIZE_OPTIONS[0] ? 'border-l' : ''}`}
                                >
                                    {size}
                                </Link>
                            ))}
                        </div>
                    </div>
                </div>
                {totalPages > 1 && (
                    <Pagination>
                        <PaginationContent>
                            {currentPage > 1 && (
                                <PaginationItem>
                                    <PaginationPrevious href={buildPageUrl(currentPage - 1)} />
                                </PaginationItem>
                            )}

                            {getVisiblePages().map((pageNum) => (
                                <PaginationItem key={pageNum}>
                                    <PaginationLink
                                        href={buildPageUrl(pageNum)}
                                        isActive={pageNum === currentPage}
                                    >
                                        {pageNum}
                                    </PaginationLink>
                                </PaginationItem>
                            ))}

                            {currentPage < totalPages && (
                                <PaginationItem>
                                    <PaginationNext href={buildPageUrl(currentPage + 1)} />
                                </PaginationItem>
                            )}
                        </PaginationContent>
                    </Pagination>
                )}
            </div>
        </div>
    );
}
