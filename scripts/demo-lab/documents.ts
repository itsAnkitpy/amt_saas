import { execFileSync } from "node:child_process";
import { addCalendarMonths, formatCalendarDate } from "@/lib/dates";
import { DOCUMENT_TYPE_LABELS, isPdfBuffer } from "@/lib/asset-document-rules";
import type { inventoryAt } from "./data";

type Equipment = ReturnType<typeof inventoryAt>[number];

export function renderDocuments(assets: Equipment[]) {
    const records = [];
    for (const { name, tag, model, serial, location, purchaseDate, invoice, price, due, interval, previous } of assets) {
        const base = { name, tag, model, serial, location };
        if (invoice) records.push({
            ...base, type: "INVOICE" as const, reference: "INV-" + tag, issued: purchaseDate,
            provider: "Cedar Scientific Supplies", extra: [["Total", "INR " + price.toLocaleString("en-IN")]],
            note: "One unit delivered to the Chandigarh facility. Fictional purchase record. No payment due.",
        });
        if (!due) continue;
        const issued = addCalendarMonths(due, -interval);
        if (previous) records.push({
            ...base, type: "SERVICE_REPORT" as const, reference: "SR-" + tag, issued,
            provider: "Shivalik Instrument Care", note: previous.note,
            extra: [["Service cost", "INR " + previous.cost.toLocaleString("en-IN")], ["Next visit", formatCalendarDate(due)]],
        });
        if (["PRL-001", "PRL-004", "PRL-005"].includes(tag)) records.push({
            ...base, type: "CALIBRATION_CERTIFICATE" as const, reference: "CAL-" + tag, issued,
            provider: "Shivalik Instrument Care", extra: [["Next review", formatCalendarDate(due)], ["Result", "Pass (simulated)"]],
            note: "Example entry in the equipment register. The dates and outcome are illustrative only.",
        });
    }
    const input = records.map(r => ({ ...r, title: DOCUMENT_TYPE_LABELS[r.type], date: formatCalendarDate(r.issued) }));
    const output = execFileSync("python3", ["scripts/demo-lab/documents.py"], {
        input: JSON.stringify(input), encoding: "utf8",
    });
    const pdfs: string[] = JSON.parse(output);
    return records.map((record, i) => {
        const buffer = Buffer.from(pdfs[i], "base64");
        if (!isPdfBuffer(buffer)) throw new Error("Invalid demo PDF");
        return { ...record, buffer };
    });
}
