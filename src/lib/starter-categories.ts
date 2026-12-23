// Starter categories every new workspace gets, so a fresh signup (or a pilot
// workspace set up for a client) can add its first asset straight away instead
// of hitting "create a category first". Pure data, no db or Next imports, so it
// can be unit-tested and reused by the sample-data loader.
//
// Admins can rename, edit or delete any of these afterwards; they are ordinary
// AssetCategory rows once created.

import type { FieldDefinition } from "./validations/category";

export interface StarterCategory {
    name: string;
    description: string;
    /** Shown as text in the UI, so this is an emoji, not a Lucide name. */
    icon: string;
    fieldSchema: FieldDefinition[];
    defaultMaintenanceIntervalValue: number | null;
    defaultMaintenanceIntervalUnit: "DAYS" | "WEEKS" | "MONTHS" | "YEARS" | null;
    defaultMaintenanceInstructions: string | null;
}

export const STARTER_CATEGORIES: readonly StarterCategory[] = [
    {
        name: "Laptops & Computers",
        description: "Laptops, desktops and monitors issued to staff.",
        icon: "💻",
        fieldSchema: [
            { key: "processor", label: "Processor", type: "text", required: false, placeholder: "Intel i5 / Apple M2" },
            { key: "ram", label: "RAM", type: "text", required: false, placeholder: "16 GB" },
            {
                key: "operating_system",
                label: "Operating system",
                type: "select",
                required: false,
                options: ["Windows", "macOS", "Linux", "ChromeOS"],
            },
        ],
        defaultMaintenanceIntervalValue: null,
        defaultMaintenanceIntervalUnit: null,
        defaultMaintenanceInstructions: null,
    },
    {
        name: "Lab Instruments",
        description: "Analysers, centrifuges, microscopes and other equipment that needs regular calibration.",
        icon: "🔬",
        fieldSchema: [
            { key: "make_model", label: "Make and model", type: "text", required: false },
            { key: "calibration_certificate", label: "Last calibration certificate no.", type: "text", required: false },
            { key: "calibration_agency", label: "Calibration agency", type: "text", required: false },
        ],
        defaultMaintenanceIntervalValue: 12,
        defaultMaintenanceIntervalUnit: "MONTHS",
        defaultMaintenanceInstructions:
            "Calibrate the instrument and record the certificate number on the asset.",
    },
    {
        name: "Machines & Appliances",
        description: "ACs, geysers, generators, printers and other equipment that needs servicing.",
        icon: "⚙️",
        fieldSchema: [
            { key: "make_model", label: "Make and model", type: "text", required: false },
            { key: "service_vendor", label: "Service vendor", type: "text", required: false },
        ],
        defaultMaintenanceIntervalValue: 6,
        defaultMaintenanceIntervalUnit: "MONTHS",
        defaultMaintenanceInstructions: "Routine service by the vendor. Note any parts replaced.",
    },
    {
        name: "Furniture",
        description: "Desks, chairs, cabinets and storage.",
        icon: "🪑",
        fieldSchema: [],
        defaultMaintenanceIntervalValue: null,
        defaultMaintenanceIntervalUnit: null,
        defaultMaintenanceInstructions: null,
    },
    {
        name: "Phones & Tablets",
        description: "Mobile phones and tablets issued to staff.",
        icon: "📱",
        fieldSchema: [
            { key: "imei", label: "IMEI", type: "text", required: false },
        ],
        defaultMaintenanceIntervalValue: null,
        defaultMaintenanceIntervalUnit: null,
        defaultMaintenanceInstructions: null,
    },
];

/** Rows ready for `assetCategory.createMany` for one tenant. */
export function starterCategoryRows(tenantId: string) {
    return STARTER_CATEGORIES.map((category) => ({
        tenantId,
        name: category.name,
        description: category.description,
        icon: category.icon,
        // Same shape category-service writes for a hand-made category.
        fieldSchema: category.fieldSchema.map((field) => ({ ...field })),
        defaultMaintenanceIntervalValue: category.defaultMaintenanceIntervalValue,
        defaultMaintenanceIntervalUnit: category.defaultMaintenanceIntervalUnit,
        defaultMaintenanceInstructions: category.defaultMaintenanceInstructions,
    }));
}
