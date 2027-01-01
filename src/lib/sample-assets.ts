// The sample inventory an admin can load into an empty workspace from the
// dashboard, so a demo or a pilot shows charts, alerts and history from the
// first minute. Pure data plus date maths: no db or Next imports, so it can be
// unit-tested. The writes live in ./sample-data.ts.
//
// Every sample asset carries BOTH markers below. "Remove sample data" deletes
// only assets that still carry both, so a real asset is never removed by it.

import { addCalendarDays, addCalendarMonths, getTodayStart } from "./dates";

export const SAMPLE_TAG_PREFIX = "SAMPLE-";
export const SAMPLE_NOTE =
    "Sample data. Remove it from the dashboard when you're ready to add your own assets.";

export interface SampleMaintenance {
    intervalValue: number;
    intervalUnit: "DAYS" | "WEEKS" | "MONTHS" | "YEARS";
    /** Days from today until the first job is due. Negative = already overdue. */
    firstDueInDays: number;
    instructions: string;
}

export interface SampleAsset {
    tagNumber: number;
    name: string;
    /** Must match a name in STARTER_CATEGORIES. */
    categoryName: string;
    status: "AVAILABLE" | "MAINTENANCE";
    condition: "EXCELLENT" | "GOOD" | "FAIR" | "POOR";
    location: string;
    purchasePrice: number;
    purchasedMonthsAgo: number;
    /** Days from today until warranty ends. Negative = already expired. */
    warrantyEndsInDays: number | null;
    customFields: Record<string, string>;
    /** Assign this one to the admin who loads the sample data. */
    assignToLoader?: boolean;
    maintenance?: SampleMaintenance;
}

export const SAMPLE_ASSETS: readonly SampleAsset[] = [
    {
        tagNumber: 1,
        name: "Dell Latitude 5440",
        categoryName: "Laptops & Computers",
        status: "AVAILABLE",
        condition: "GOOD",
        location: "Front office",
        purchasePrice: 72000,
        purchasedMonthsAgo: 14,
        // Shows up under "Expiring Soon" and in the warranty alert.
        warrantyEndsInDays: 20,
        customFields: { processor: "Intel i5-1345U", ram: "16 GB", operating_system: "Windows" },
        assignToLoader: true,
    },
    {
        tagNumber: 2,
        name: "MacBook Air M2",
        categoryName: "Laptops & Computers",
        status: "AVAILABLE",
        condition: "EXCELLENT",
        location: "IT store room",
        purchasePrice: 99900,
        purchasedMonthsAgo: 4,
        warrantyEndsInDays: 240,
        customFields: { processor: "Apple M2", ram: "8 GB", operating_system: "macOS" },
    },
    {
        tagNumber: 3,
        name: "Biochemistry analyser",
        categoryName: "Lab Instruments",
        status: "AVAILABLE",
        condition: "GOOD",
        location: "Main lab",
        purchasePrice: 1850000,
        purchasedMonthsAgo: 26,
        warrantyEndsInDays: 400,
        customFields: {
            make_model: "Fully automated, 400 tests/hour",
            calibration_certificate: "CAL-0142",
            calibration_agency: "Sample Calibration Services",
        },
        // Shows up under "Maintenance Due Soon".
        maintenance: {
            intervalValue: 12,
            intervalUnit: "MONTHS",
            firstDueInDays: 5,
            instructions: "Annual calibration. Record the new certificate number on the asset.",
        },
    },
    {
        tagNumber: 4,
        name: "Refrigerated centrifuge",
        categoryName: "Lab Instruments",
        status: "AVAILABLE",
        condition: "GOOD",
        location: "Main lab",
        purchasePrice: 340000,
        purchasedMonthsAgo: 18,
        warrantyEndsInDays: 180,
        customFields: { make_model: "Benchtop, 4 x 250 ml rotor" },
        // Shows up under "Maintenance Overdue".
        maintenance: {
            intervalValue: 6,
            intervalUnit: "MONTHS",
            firstDueInDays: -3,
            instructions: "Check the rotor, seals and temperature accuracy.",
        },
    },
    {
        tagNumber: 5,
        name: "Binocular microscope",
        categoryName: "Lab Instruments",
        status: "AVAILABLE",
        condition: "FAIR",
        location: "Pathology room",
        purchasePrice: 65000,
        purchasedMonthsAgo: 40,
        // Shows up under "Expired Warranties".
        warrantyEndsInDays: -60,
        customFields: { make_model: "LED, 4x to 100x objectives" },
    },
    {
        tagNumber: 6,
        name: "Split AC 1.5 ton (Reception)",
        categoryName: "Machines & Appliances",
        status: "AVAILABLE",
        condition: "GOOD",
        location: "Reception",
        purchasePrice: 42000,
        purchasedMonthsAgo: 10,
        warrantyEndsInDays: 365,
        customFields: { make_model: "Inverter split AC", service_vendor: "Sample Cooling Services" },
        maintenance: {
            intervalValue: 6,
            intervalUnit: "MONTHS",
            firstDueInDays: 45,
            instructions: "Filter clean and gas pressure check.",
        },
    },
    {
        tagNumber: 7,
        name: "Laser printer",
        categoryName: "Machines & Appliances",
        // Shows up as "Maintenance" status and under "Poor Condition".
        status: "MAINTENANCE",
        condition: "POOR",
        location: "Front office",
        purchasePrice: 18500,
        purchasedMonthsAgo: 30,
        warrantyEndsInDays: null,
        customFields: { make_model: "Mono laser, A4" },
    },
    {
        tagNumber: 8,
        name: "Ergonomic office chair",
        categoryName: "Furniture",
        status: "AVAILABLE",
        condition: "GOOD",
        location: "Front office",
        purchasePrice: 12500,
        purchasedMonthsAgo: 8,
        warrantyEndsInDays: null,
        customFields: {},
    },
    {
        tagNumber: 9,
        name: "Galaxy Tab A9",
        categoryName: "Phones & Tablets",
        status: "AVAILABLE",
        condition: "EXCELLENT",
        location: "Sample collection desk",
        purchasePrice: 16000,
        purchasedMonthsAgo: 3,
        warrantyEndsInDays: 270,
        customFields: {},
    },
];

export function sampleAssetTag(tagNumber: number) {
    return `${SAMPLE_TAG_PREFIX}${String(tagNumber).padStart(3, "0")}`;
}

/** Resolve a sample's relative dates against `now`. */
export function sampleAssetDates(sample: SampleAsset, now: Date) {
    const today = getTodayStart(now);
    return {
        purchaseDate: addCalendarMonths(today, -sample.purchasedMonthsAgo),
        warrantyEnd:
            sample.warrantyEndsInDays === null
                ? null
                : addCalendarDays(today, sample.warrantyEndsInDays),
        firstMaintenanceDueAt: sample.maintenance
            ? addCalendarDays(today, sample.maintenance.firstDueInDays)
            : null,
    };
}
