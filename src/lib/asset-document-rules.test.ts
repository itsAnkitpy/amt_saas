import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const {
    DOCUMENT_TYPES,
    DOCUMENT_TYPE_LABELS,
    buildAssetDocumentPath,
    cleanDocumentFileName,
    formatFileSize,
    isDocumentType,
    isPdfBuffer,
} = require("./asset-document-rules.ts") as typeof import("./asset-document-rules");

test("isPdfBuffer accepts the PDF signature and rejects everything else", () => {
    assert.equal(isPdfBuffer(Buffer.from("%PDF-1.7\n...")), true);
    assert.equal(isPdfBuffer(Buffer.from("%PDF")), false);
    assert.equal(isPdfBuffer(Buffer.from("<html><script>")), false);
    assert.equal(isPdfBuffer(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00])), false);
});

test("cleanDocumentFileName strips path and header tricks and keeps .pdf", () => {
    assert.equal(cleanDocumentFileName("Calibration Cert 2026.pdf"), "Calibration Cert 2026.pdf");
    assert.equal(cleanDocumentFileName("../../etc/passwd"), ".._.._etc_passwd.pdf");
    assert.equal(cleanDocumentFileName('a"b\r\nSet-Cookie: x.PDF'), "a_b_Set-Cookie_ x.pdf");
    assert.equal(cleanDocumentFileName("....pdf"), "....pdf");
    assert.equal(cleanDocumentFileName(""), "document.pdf");
    assert.ok(cleanDocumentFileName("x".repeat(500)).length <= 124);
});

test("cleanDocumentFileName keeps non-Latin letters", () => {
    assert.equal(cleanDocumentFileName("प्रमाणपत्र.pdf").endsWith(".pdf"), true);
    assert.equal(cleanDocumentFileName("प्रमाणपत्र.pdf"), "प्रमाणपत्र.pdf");
});

test("cleanDocumentFileName never leaves half an emoji (safe to URL-encode)", () => {
    const name = cleanDocumentFileName(`${"a".repeat(119)}📄📄.pdf`);
    assert.doesNotThrow(() => encodeURIComponent(name));
    assert.equal(name, `${"a".repeat(119)}📄.pdf`);
    assert.doesNotThrow(() => encodeURIComponent(cleanDocumentFileName("bad\ud800name.pdf")));
});

test("document types and labels line up", () => {
    for (const type of DOCUMENT_TYPES) {
        assert.ok(DOCUMENT_TYPE_LABELS[type]);
        assert.equal(isDocumentType(type), true);
    }
    assert.equal(isDocumentType("SOMETHING_ELSE"), false);
    assert.equal(isDocumentType(undefined), false);
});

test("buildAssetDocumentPath stays inside the tenant and asset folder", () => {
    const path = buildAssetDocumentPath("t1", "a1", "abc");
    assert.match(path, /^t1\/assets\/a1\/documents\/\d+-abc\.pdf$/);
});

test("formatFileSize", () => {
    assert.equal(formatFileSize(10), "1 KB");
    assert.equal(formatFileSize(512 * 1024), "512 KB");
    assert.equal(formatFileSize(1.5 * 1024 * 1024), "1.5 MB");
});
