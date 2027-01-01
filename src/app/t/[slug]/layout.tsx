import { requireTenantAccess } from "@/lib/auth";
import { ClientUserButton } from "@/components/client-user-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { AppSidebar } from "@/components/app-sidebar";
import {
    NotificationBell,
    type BellPreview,
} from "@/components/notifications/notification-bell";
import { Toaster } from "@/components/ui/sonner";
import {
    SidebarProvider,
    SidebarTrigger,
    SidebarInset,
} from "@/components/ui/sidebar";
import { getTenantMaintenanceAttentionSummary } from "@/lib/maintenance";
import {
    getUnreadCount,
    listNotificationsForUser,
} from "@/lib/notification-service";

interface TenantLayoutProps {
    children: React.ReactNode;
    params: Promise<{ slug: string }>;
}

/**
 * Tenant Layout
 * 
 * This layout wraps all /t/[slug]/* routes.
 * It requires the user to have access to the tenant.
 */
export default async function TenantLayout({
    children,
    params,
}: TenantLayoutProps) {
    const { slug } = await params;

    // This will redirect to /dashboard if user doesn't have access
    const { user, tenant } = await requireTenantAccess(slug);

    const isAdmin = user.role === "ADMIN" || user.isSuperAdmin;
    const [maintenanceAttention, unreadCount, bellPage] = await Promise.all([
        getTenantMaintenanceAttentionSummary(tenant.id),
        getUnreadCount(user.id, tenant.id),
        listNotificationsForUser(user.id, tenant.id, {
            unreadOnly: true,
            limit: 5,
        }),
    ]);
    const bellPreviews: BellPreview[] = bellPage.items.map((n) => ({
        id: n.id,
        type: n.type,
        title: n.title,
        body: n.body,
        createdAt: n.createdAt,
    }));

    return (
        <SidebarProvider>
            {/* Sidebar */}
            <AppSidebar
                slug={slug}
                tenantName={tenant.name}
                tenantPlan={tenant.plan}
                isAdmin={isAdmin}
                isSuperAdmin={user.isSuperAdmin}
                maintenanceAttention={maintenanceAttention}
            />

            {/* Main Content Area */}
            <SidebarInset>
                {/* Header */}
                <header className="flex h-14 items-center justify-between border-b bg-background px-4">
                    <div className="flex min-w-0 items-center gap-2">
                        <SidebarTrigger />
                        <span className="truncate text-sm text-muted-foreground">
                            {tenant.name}
                        </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-2 pl-2 sm:gap-4">
                        <span className="hidden text-sm text-muted-foreground sm:inline">
                            {user.firstName} ({user.role})
                        </span>
                        <NotificationBell
                            slug={slug}
                            unreadCount={unreadCount}
                            previews={bellPreviews}
                        />
                        <ThemeToggle />
                        <ClientUserButton />
                    </div>
                </header>

                {/* Page Content with scroll */}
                <main className="flex-1 overflow-auto bg-muted/40 p-6">
                    {children}
                </main>
            </SidebarInset>
            <Toaster position="top-right" richColors />
        </SidebarProvider>
    );
}
