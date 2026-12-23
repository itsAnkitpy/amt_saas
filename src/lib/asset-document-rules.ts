// Pure rules for asset documents (PDF uploads). No db, storage or Next
// imports, so the client upload form, the API routes and tests share them.

export const DOCUMENT_CONFIG = {
    // Vercel caps a serverless request body at 4.5 MB, so anything larger
    // would fail before reaching the route. Calibration certificates and
    // service reports are almost always well under this.
    maxFileSize: 4 * 1024 * 1024,
    maxDocumentsPerAsset: 50,
    mimeType: "application/pdf",
} as const;

export const DOCUMENT_TYPES = [
    "CALIBRATION_CERTIFICATE",
    "SERVICE_REPORT",
    "INVOICE",
    "WARRANTY",
    "MANUAL",
    "OTHER",
] as const;

export type DocumentType = (typeof DOCUMENT_TYPES)[number];

export const DOCUMENT_TYPE_LABELS: Record<DocumentType, string> = {
    CALIBRATION_CERTIFICATE: "Calibration certificate",
    SERVICE_REPORT: "Service report",
    INVOICE: "Invoice",
    WARRANTY: "Warranty card",
    MANUAL: "Manual",
    OTHER: "Other",
};

export function isDocumentType(value: unknown): value is DocumentType {
    return typeof value === "string" && (DOCUMENT_TYPES as readonly string[]).includes(value);
}

/**
 * True if the bytes are a PDF. Every PDF starts with "%PDF-"; the browser's
 * declared type is a client label and is not trusted on its own.
 */
export function isPdfBuffer(buffer: Uint8Array): boolean {
    if (buffer.length < 5) {
        return false;
    }
    return (
        buffer[0] === 0x25 && // %
        buffer[1] === 0x50 && // P
        buffer[2] === 0x44 && // D
        buffer[3] === 0x46 && // F
        buffer[4] === 0x2d // -
    );
}

/**
 * Clean an uploaded file name for display and for the download header:
 * replace control characters, quotes, slashes and other characters that are
 * unsafe in a path or header, cap the length, and always end in .pdf.
 */
export function cleanDocumentFileName(rawName: string): string {
    const cleaned = rawName
        .replace(/\.pdf$/i, "")
        // eslint-disable-next-line no-control-regex
        .replace(/[\u0000-\u001f\u007f"'`\\/:;<>*?|%]+/g, "_")
        .replace(/\s+/g, " ")
        .trim();
    // Work by code point, not UTF-16 unit: an emoji is never cut in half, and a
    // lone surrogate (which would make encodeURIComponent throw) becomes "_".
    const base = Array.from(cleaned)
        .map((char) => {
            const code = char.charCodeAt(0);
            return char.length === 1 && code >= 0xd800 && code <= 0xdfff ? "_" : char;
        })
        .slice(0, 120)
        .join("")
        .trim();
    return `${base || "document"}.pdf`;
}

/** Storage path for an asset document. The file name is random, never the upload's. */
export function buildAssetDocumentPath(tenantId: string, assetId: string, randomId: string) {
    return `${tenantId}/assets/${assetId}/documents/${Date.now()}-${randomId}.pdf`;
}

/** "512 KB" / "1.4 MB" */
export function formatFileSize(bytes: number): string {
    if (bytes >= 1024 * 1024) {
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    }
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/** Client-side event so other parts of the asset page can refresh the list. */
export const ASSET_DOCUMENTS_CHANGED_EVENT = "assetlane:asset-documents-changed";
