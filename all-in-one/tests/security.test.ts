import assert from "node:assert/strict";
import test from "node:test";
import { hashPassword, verifyPassword } from "../src/lib/security/password";
import {
  generateOpaqueToken,
  hashIp,
  safeEqualStrings,
  sha256Hex,
} from "../src/lib/security/tokens";
import { verifyCsrfOrigin } from "../src/lib/security/csrf";
import {
  base32Decode,
  base32Encode,
  buildOtpAuthUri,
  computeTotpCode,
  generateTotpSecret,
  verifyTotpCode,
} from "../src/lib/security/totp";
import { checkRateLimit, clearRateLimit } from "../src/lib/rate-limit/rateLimit";

test("Argon2id hashes and verifies strong passwords safely", async () => {
  const password = "Strong-Test-Password-2026!";
  const digest = await hashPassword(password);
  assert.ok(digest.startsWith("$argon2id$"), "Expected Argon2id hash format");
  assert.equal(await verifyPassword(digest, password), true);
  assert.equal(await verifyPassword(digest, "wrong-password"), false);
  assert.equal(await verifyPassword("", password), false);
});

test("Opaque tokens are high-entropy and SHA-256 hashes deterministically", () => {
  const t1 = generateOpaqueToken(32);
  const t2 = generateOpaqueToken(32);
  assert.notEqual(t1, t2);
  assert.ok(t1.length >= 40);
  assert.equal(sha256Hex(t1).length, 64);
  assert.equal(sha256Hex(t1), sha256Hex(t1));
  assert.equal(safeEqualStrings("abc", "abc"), true);
  assert.equal(safeEqualStrings("abc", "abd"), false);
  assert.notEqual(hashIp("127.0.0.1"), "127.0.0.1");
});

test("CSRF verifier rejects cross-origin state-changing requests", () => {
  const goodReq = new Request("https://example.com/api/admin/settings", {
    method: "PUT",
    headers: { host: "example.com", origin: "https://example.com" },
  });
  assert.equal(verifyCsrfOrigin(goodReq), true);

  const evilReq = new Request("https://example.com/api/admin/settings", {
    method: "PUT",
    headers: { host: "example.com", origin: "https://evil.example" },
  });
  assert.equal(verifyCsrfOrigin(evilReq), false);

  const getReq = new Request("https://example.com/api/admin/tools", {
    method: "GET",
    headers: { host: "example.com", origin: "https://evil.example" },
  });
  assert.equal(verifyCsrfOrigin(getReq), true);
});

test("TOTP Base32 round-trip and RFC 6238 code verification work", () => {
  const raw = Buffer.from("all-in-one-totp-key!");
  const encoded = base32Encode(raw);
  assert.deepEqual(base32Decode(encoded), raw);

  const secret = generateTotpSecret();
  const uri = buildOtpAuthUri("admin@example.com", secret);
  assert.ok(uri.startsWith("otpauth://totp/"));

  const now = 1_700_000_000_000;
  const code = computeTotpCode(secret, now);
  assert.match(code, /^\d{6}$/);
  assert.equal(verifyTotpCode(secret, code, 1, now), true);
  assert.equal(verifyTotpCode(secret, code, 1, now + 29_000), true);
  assert.equal(verifyTotpCode(secret, "000000", 0, now + 60_000), false);
});

test("Rate limiter blocks excessive login attempts and clears cleanly", async () => {
  const key = `test-limit-${Date.now()}`;
  await clearRateLimit(key);
  assert.equal((await checkRateLimit(key, 3, 60)).allowed, true);
  assert.equal((await checkRateLimit(key, 3, 60)).allowed, true);
  assert.equal((await checkRateLimit(key, 3, 60)).allowed, true);
  assert.equal((await checkRateLimit(key, 3, 60)).allowed, false);
  await clearRateLimit(key);
  assert.equal((await checkRateLimit(key, 3, 60)).allowed, true);
});
