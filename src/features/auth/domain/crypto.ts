import {
  createHmac,
  randomBytes,
  randomInt,
  timingSafeEqual,
} from "node:crypto";

export function generateOtp(length: number): string {
  let value = "";
  for (let index = 0; index < length; index += 1) value += randomInt(0, 10);
  return value;
}

export function deriveOtpHash(input: {
  challengeId: string;
  code: string;
  secret: string;
}): string {
  return createHmac("sha256", input.secret)
    .update(`otp:v1:${input.challengeId}:${input.code}`)
    .digest("hex");
}

export function verifyOtpHash(input: {
  challengeId: string;
  code: string;
  secret: string;
  expectedHash: string;
}): boolean {
  const actual = Buffer.from(deriveOtpHash(input), "hex");
  const expected = Buffer.from(input.expectedHash, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function generateSessionToken(): string {
  return randomBytes(32).toString("base64url");
}
export function hashSessionToken(token: string): string {
  return createHmac("sha256", "lingowhiiz-session-token-v1")
    .update(token)
    .digest("hex");
}
export function derivePrivateIdentifier(
  value: string,
  secret: string,
  context: string,
): string {
  return createHmac("sha256", secret)
    .update(`${context}:v1:${value}`)
    .digest("hex");
}
