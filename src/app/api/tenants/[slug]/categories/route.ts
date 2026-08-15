import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { checkTenantAccessForApi } from "@/lib/auth";
import { handleApiError } from "@/lib/api-error";

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ slug: string }> }
) {
    try {
        const { slug } = await params;
        const authResult = await checkTenantAccessForApi(slug);

        if (!authResult.ok) {
            return NextResponse.json(
                { error: authResult.error },
                { status: authResult.status }
            );
        }

        const { tenant } = authResult;

        const categories = await db.assetCategory.findMany({
            where: { tenantId: tenant.id, isActive: true },
            orderBy: { name: "asc" },
        });

        return NextResponse.json(categories);
    } catch (error) {
        return handleApiError(error);
    }
}
