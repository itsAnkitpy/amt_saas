"use server";

import { revalidatePath } from "next/cache";
import {
    clearSampleDataForTenant,
    getSampleDataErrorMessage,
    loadSampleDataForTenant,
} from "@/lib/sample-data";

function revalidateWorkspace(tenantSlug: string) {
    // Layout-level so the dashboard, asset list, maintenance queue and
    // notification bell all pick up the change.
    revalidatePath(`/t/${tenantSlug}`, "layout");
}

export async function loadSampleData(tenantSlug: string) {
    try {
        const { created } = await loadSampleDataForTenant(tenantSlug);
        revalidateWorkspace(tenantSlug);
        return { created };
    } catch (error) {
        return { error: getSampleDataErrorMessage(error, "Failed to load sample data") };
    }
}

export async function clearSampleData(tenantSlug: string) {
    try {
        const { removed } = await clearSampleDataForTenant(tenantSlug);
        revalidateWorkspace(tenantSlug);
        return { removed };
    } catch (error) {
        return { error: getSampleDataErrorMessage(error, "Failed to remove sample data") };
    }
}
