import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const { detectImageType, isAllowedMimeType } = require("./types.ts") as typeof import("./types");

/** Build a buffer that starts with the given bytes and is long enough to inspect. */
function header(bytes: number[] | string): Buffer {
    const signature = typeof bytes === "string" ? Buffer.from(bytes, "latin1") : Buffer.from(bytes);
    return Buffer.concat([signature, Buffer.alloc(32)]);
}

test("detectImageType recognises each allowed format from its signature", () => {
    assert.equal(detectImageType(header([0xff, 0xd8, 0xff, 0xe0])), "image/jpeg");
    assert.equal(
        detectImageType(header([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
        "image/png"
    );
    assert.equal(detectImageType(header("GIF87a")), "image/gif");
    assert.equal(detectImageType(header("GIF89a")), "image/gif");
    assert.equal(detectImageType(header("RIFF\0\0\0\0WEBP")), "image/webp");
});

test("detectImageType rejects a TIFF even though isAllowedMimeType accepts its claimed label", () => {
    // The exact bypass this guards: a TIFF uploaded as image/jpeg. The label
    // passes, the bytes must not — sharp decodes by bytes, not by label.
    assert.equal(isAllowedMimeType("image/jpeg"), true);
    assert.equal(detectImageType(header([0x49, 0x49, 0x2a, 0x00])), null); // little-endian TIFF
    assert.equal(detectImageType(header([0x4d, 0x4d, 0x00, 0x2a])), null); // big-endian TIFF
});

test("detectImageType rejects non-image content and truncated input", () => {
    assert.equal(detectImageType(header("<!DOCTYPE html>")), null);
    assert.equal(detectImageType(header([0x25, 0x50, 0x44, 0x46])), null); // %PDF
    assert.equal(detectImageType(Buffer.alloc(0)), null);
    assert.equal(detectImageType(Buffer.from([0xff, 0xd8, 0xff])), null); // right bytes, too short
});

test("detectImageType requires the WEBP tag, not just a RIFF container", () => {
    // RIFF also fronts WAV and AVI; only the tag at offset 8 makes it WebP.
    assert.equal(detectImageType(header("RIFF\0\0\0\0WAVE")), null);
});
