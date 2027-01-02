import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

// Define which routes are public (no login needed)
const isPublicRoute = createRouteMatcher([
    "/",                    // Home page
    "/solutions/(.*)",      // Public industry landing pages
    "/privacy",             // Public legal + contact pages
    "/terms",
    "/contact",
    "/sign-in(.*)",         // Sign in pages
    "/sign-up(.*)",         // Sign up pages
    "/api/webhooks(.*)",    // Webhooks (for Clerk sync)
    "/api/cron(.*)",        // Cron jobs — guarded by CRON_SECRET bearer in route
]);

// API routes serve machine clients (the mobile app), which send no Accept
// header. auth.protect() only redirects signed-out callers to sign-in when the
// request looks like a browser page load; otherwise it returns notFound(), so
// these were answering 404 — indistinguishable from "no such endpoint", and not
// JSON. Answer 401 with the same body shape as checkTenantAccessForApi().
const isApiRoute = createRouteMatcher(["/api(.*)"]);

export default clerkMiddleware(async (auth, req) => {
    if (isPublicRoute(req)) {
        return;
    }

    if (isApiRoute(req)) {
        const { userId } = await auth();
        if (!userId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }
        return;
    }

    // Page routes are left to Clerk: a browser already gets redirected to
    // /sign-in with redirect_url set, which is the behaviour we want.
    await auth.protect();
});

export const config = {
    matcher: [
        // Skip Next.js internals and all static files, unless found in search params
        "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
        // Always run for API routes
        "/(api|trpc)(.*)",
    ],
};
