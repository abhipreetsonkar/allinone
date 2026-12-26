import assert from "node:assert/strict";
import test from "node:test";
import {
  extractSafeExtension,
  generateStorageKey,
  isAllowedExtension,
  sanitizeFilename,
  verifyMagicBytes,
} from "../src/lib/validation/files";

test("Dangerous and executable extensions are strictly blocked", () => {
  for (const dangerous of [
    "malware.exe",
    "script.sh",
    "shell.php",
    "page.html",
    "xss.svg",
    "dropper.bat",
    "photo.jpg.exe",
    "app.js",
  ]) {
    const ext = extractSafeExtension(dangerous);
    assert.equal(isAllowedExtension(ext), false, `Should reject ${dangerous}`);
  }

  for (const safe of ["doc.pdf", "photo.JPG", "sheet.xlsx", "notes.txt", "bundle.zip"]) {
    const ext = extractSafeExtension(safe);
    assert.equal(isAllowedExtension(ext), true, `Should allow ${safe}`);
  }
});

test("sanitizeFilename strips traversal paths and unsafe characters", () => {
  assert.equal(sanitizeFilename("../../etc/passwd"), "passwd");
  assert.equal(sanitizeFilename("C:\\Users\\demo\\report<>:.pdf"), "report.pdf");
  assert.equal(sanitizeFilename("...hidden"), "hidden");
});

test("generateStorageKey produces non-predictable partitioned keys", () => {
  const k1 = generateStorageKey("uploads", "pdf");
  const k2 = generateStorageKey("uploads", "pdf");
  assert.match(k1, /^uploads\/\d{4}\/\d{2}\/[0-9a-f-]{36}\.pdf$/);
  assert.notEqual(k1, k2);
});

test("verifyMagicBytes accepts genuine signatures and rejects spoofed files", () => {
  assert.equal(verifyMagicBytes("pdf", Buffer.from("%PDF-1.7\n...")), true);
  assert.equal(verifyMagicBytes("jpg", Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00])), true);
  assert.equal(
    verifyMagicBytes("png", Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
    true,
  );
  assert.equal(
    verifyMagicBytes("zip", Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00])),
    true,
  );

  // Spoofed HTML/SVG/PE disguised with safe extensions must be rejected
  assert.equal(verifyMagicBytes("pdf", Buffer.from("<html><script>alert(1)</script>")), false);
  assert.equal(verifyMagicBytes("jpg", Buffer.from("<svg onload=alert(1)>")), false);
  assert.equal(verifyMagicBytes("pdf", Buffer.from([0x4d, 0x5a, 0x90, 0x00])), false);
  assert.equal(verifyMagicBytes("txt", Buffer.from("hello\x00binary")), false);
});
