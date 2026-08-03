import { describe, expect, it } from "vitest";
import {
  deriveOtpHash,
  generateOtp,
  generateSessionToken,
  hashSessionToken,
  verifyOtpHash,
} from "./crypto";
describe("authentication cryptography", () => {
  it("generates fixed-width numeric OTPs", () => {
    expect(generateOtp(6)).toMatch(/^\d{6}$/);
  });
  it("derives challenge-bound hashes and verifies safely", () => {
    const secret = "a-secure-test-secret-that-is-long-enough";
    const hash = deriveOtpHash({ challengeId: "a", code: "012345", secret });
    expect(hash).not.toContain("012345");
    expect(
      verifyOtpHash({
        challengeId: "a",
        code: "012345",
        secret,
        expectedHash: hash,
      }),
    ).toBe(true);
    expect(
      verifyOtpHash({
        challengeId: "b",
        code: "012345",
        secret,
        expectedHash: hash,
      }),
    ).toBe(false);
  });
  it("creates high-entropy session tokens and deterministic lookup hashes", () => {
    const token = generateSessionToken();
    expect(token.length).toBeGreaterThanOrEqual(43);
    expect(hashSessionToken(token)).toHaveLength(64);
    expect(hashSessionToken(token)).not.toContain(token);
  });
});
