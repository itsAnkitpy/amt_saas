import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "@/lib/db";
import type { User, Tenant } from "@/generated/prisma";

export type TenantApiAccessResult =
    | { ok: true; user: User; tenant: Tenant }
    | { ok: false; error: string; status: number };

/**
 * Gets the current authenticated user from our database.
 * Returns null if not authenticated or user not found in DB.
 *
 * auth() reads the session and gives the Clerk user id without a network call.
 * currentUser() would fetch the whole Clerk profile, which this does not need.
 *
 * cache() deduplicates the query WITHIN A SINGLE REQUEST only. The layout and
 * the page both guard, so an uncached version runs it twice per page view.
 * Never replace this with unstable_cache: that persists across requests and
 * would serve one tenant's user row to another.
 */
export const getCurrentUser = cache(async (): Promise<User | null> => {
    const { userId } = await auth();

    if (!userId) {
        return null;
    }

    return db.user.findUnique({
        where: { id: userId },
    });
});

/**
 * Gets the current user with their tenant included.
 * Returns null if not authenticated.
 *
 * Per-request cache only — see the warning on getCurrentUser.
 */
export const getCurrentUserWithTenant = cache(async (): Promise<
    (User & { tenant: Tenant | null }) | null
> => {
    const { userId } = await auth();

    if (!userId) {
        return null;
    }

    return db.user.findUnique({
        where: { id: userId },
        include: { tenant: true },
    });
});

/**
 * Looks up a tenant by slug.
 *
 * Per-request cache only, keyed by slug — see the warning on getCurrentUser.
 * Both guard families below call this, so one page view resolves the slug once.
 */
const getTenantBySlug = cache(async (tenantSlug: string): Promise<Tenant | null> => {
    return db.tenant.findUnique({
        where: { slug: tenantSlug },
    });
});

/**
 * Requires the current user to be a superadmin.
 * Redirects to /dashboard if not a superadmin.
 * Redirects to /sign-in if not authenticated.
 *
 * @returns The superadmin user
 */
export async function requireSuperAdmin(): Promise<User> {
    const user = await getCurrentUser();

    if (!user) {
        redirect("/sign-in");
    }

    if (!user.isSuperAdmin) {
        redirect("/dashboard");
    }

    return user;
}

/**
 * Requires the current user to have access to a specific tenant.
 * Superadmins can access any tenant.
 * Regular users can only access their own tenant.
 *
 * @param tenantSlug - The tenant slug to check access for
 * @returns The user and tenant
 */
export async function requireTenantAccess(
    tenantSlug: string
): Promise<{ user: User; tenant: Tenant }> {
    const user = await getCurrentUserWithTenant();

    if (!user) {
        redirect("/sign-in");
    }

    // Find the tenant by slug
    const tenant = await getTenantBySlug(tenantSlug);

    if (!tenant) {
        // Tenant doesn't exist
        redirect("/dashboard");
    }

    // Superadmin can access any tenant
    if (user.isSuperAdmin) {
        return { user, tenant };
    }

    // Regular user must belong to this tenant
    if (user.tenantId !== tenant.id) {
        redirect("/dashboard");
    }

    return { user, tenant };
}

/**
 * Checks if the current user is a superadmin.
 * Does not redirect, just returns boolean.
 */
export async function isSuperAdmin(): Promise<boolean> {
    const user = await getCurrentUser();
    return user?.isSuperAdmin ?? false;
}

/**
 * API-friendly tenant access check.
 * Returns error object instead of redirecting (suitable for API routes).
 * Use this in API route handlers instead of requireTenantAccess.
 *
 * @param tenantSlug - The tenant slug to check access for
 * @returns Discriminated result: ok=true has user and tenant, ok=false has API error details
 */
export async function checkTenantAccessForApi(
    tenantSlug: string
): Promise<TenantApiAccessResult> {
    const user = await getCurrentUserWithTenant();

    if (!user) {
        return { ok: false, error: 'Unauthorized', status: 401 };
    }

    const tenant = await getTenantBySlug(tenantSlug);

    if (!tenant) {
        return { ok: false, error: 'Tenant not found', status: 404 };
    }

    // Superadmin can access any tenant
    if (user.isSuperAdmin) {
        return { ok: true, user, tenant };
    }

    // Regular user must belong to this tenant
    if (user.tenantId !== tenant.id) {
        return { ok: false, error: 'Access denied', status: 403 };
    }

    return { ok: true, user, tenant };
}

// ============================================
// ROLE-BASED ACCESS CONTROL (RBAC)
// ============================================

/**
 * Role hierarchy for permission checks.
 * Higher number = more permissions.
 */
export const ROLE_HIERARCHY = {
    SUPER_ADMIN: 4,
    ADMIN: 3,
    MANAGER: 2,
    USER: 1,
} as const;

export type RoleLevel = keyof typeof ROLE_HIERARCHY;

/**
 * Check if user has the required role level or higher.
 * SuperAdmins always pass.
 *
 * @param user - The user to check
 * @param requiredRole - Minimum role required
 * @returns true if user has sufficient permissions
 */
export function hasRole(
    user: { role: string; isSuperAdmin: boolean },
    requiredRole: RoleLevel
): boolean {
    // SuperAdmin bypasses all role checks
    if (user.isSuperAdmin) return true;

    const userLevel = ROLE_HIERARCHY[user.role as RoleLevel] || 0;
    const requiredLevel = ROLE_HIERARCHY[requiredRole];

    return userLevel >= requiredLevel;
}

/**
 * API guard - returns error response if user lacks required role.
 * Use in API routes after checkTenantAccessForApi.
 *
 * @param user - The user to check
 * @param requiredRole - Minimum role required
 * @returns null if allowed, error object if denied
 */
export function requireRole(
    user: { role: string; isSuperAdmin: boolean },
    requiredRole: RoleLevel
): { error: string; status: number } | null {
    if (!hasRole(user, requiredRole)) {
        return {
            error: `This action requires ${requiredRole} role or higher`,
            status: 403,
        };
    }
    return null;
}
