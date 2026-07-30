/**
 * Storage Provider Interface
 * 
 * Abstract interface for file storage operations.
 * Allows easy switching between local and cloud storage (S3).
 */

export interface StorageProvider {
    /**
     * Upload a file to storage
     * @param buffer - File content as Buffer
     * @param path - Relative storage path (e.g., "tenant-id/assets/asset-id/image.jpg")
     * @returns The storage path
     */
    upload(buffer: Buffer, path: string): Promise<string>;

    /**
     * Delete a file from storage
     * @param path - Relative storage path
     */
    delete(path: string): Promise<void>;

    /**
     * Get file as Buffer for serving via API
     * @param path - Relative storage path
     * @returns File content as Buffer, or null if not found
     */
    getBuffer(path: string): Promise<Buffer | null>;

    /**
     * Check if a file exists
     * @param path - Relative storage path
     */
    exists(path: string): Promise<boolean>;
}

/**
 * Image upload configuration
 */
export const IMAGE_CONFIG = {
    maxFileSize: 5 * 1024 * 1024, // 5MB per file
    maxImagesPerAsset: 10,
    allowedMimeTypes: [
        'image/jpeg',
        'image/png',
        'image/webp',
        'image/gif'
    ] as const,
    thumbnail: {
        width: 300,
        height: 300,
        quality: 80
    }
} as const;

export type AllowedMimeType = typeof IMAGE_CONFIG.allowedMimeTypes[number];

/**
 * Validate if a mime type is allowed
 */
export function isAllowedMimeType(mimeType: string): mimeType is AllowedMimeType {
    return IMAGE_CONFIG.allowedMimeTypes.includes(mimeType as AllowedMimeType);
}

/**
 * Detect an image's real type from its leading bytes.
 *
 * An upload's declared mime type is a client-supplied label, not evidence: a
 * TIFF sent as `image/jpeg` passes isAllowedMimeType() and sharp then decodes
 * it as TIFF, because sharp reads the bytes rather than the label. Every format
 * we accept starts with a fixed signature that renaming cannot fake, so match
 * on that instead and treat the result as the source of truth — both for
 * accepting the upload and for the mimeType we store and later serve back.
 *
 * @param buffer - File content
 * @returns The detected mime type, or null if the bytes are not an allowed image
 */
export function detectImageType(buffer: Buffer): AllowedMimeType | null {
    // Shortest signature check below reads 12 bytes (WebP)
    if (buffer.length < 12) {
        return null;
    }

    // JPEG: FF D8 FF
    if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
        return 'image/jpeg';
    }

    // PNG: 89 'P' 'N' 'G' CR LF SUB LF
    const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    if (buffer.subarray(0, 8).equals(PNG_SIGNATURE)) {
        return 'image/png';
    }

    // GIF: "GIF87a" or "GIF89a"
    const gifHeader = buffer.subarray(0, 6).toString('latin1');
    if (gifHeader === 'GIF87a' || gifHeader === 'GIF89a') {
        return 'image/gif';
    }

    // WebP: "RIFF", a 4-byte length, then "WEBP"
    if (
        buffer.subarray(0, 4).toString('latin1') === 'RIFF' &&
        buffer.subarray(8, 12).toString('latin1') === 'WEBP'
    ) {
        return 'image/webp';
    }

    return null;
}

/**
 * Generate a unique filename with original extension.
 *
 * Uses crypto.randomUUID() rather than Math.random(): filenames form part of the
 * storage path, so they must not be predictable from a previously seen filename.
 */
export function generateFileName(originalName: string, prefix: string = ''): string {
    const ext = originalName.split('.').pop()?.toLowerCase() || 'jpg';
    const timestamp = Date.now();
    const random = crypto.randomUUID().replace(/-/g, '').substring(0, 12);
    return `${prefix}${timestamp}-${random}.${ext}`;
}

/**
 * Build storage path for an asset image
 */
export function buildAssetImagePath(
    tenantId: string,
    assetId: string,
    fileName: string
): string {
    return `${tenantId}/assets/${assetId}/${fileName}`;
}
