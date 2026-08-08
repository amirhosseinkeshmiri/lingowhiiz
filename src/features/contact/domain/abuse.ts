import { derivePrivateIdentifier } from "@/features/auth/domain/crypto";

function normalizedForDigest(value: string) {
  return value.trim().replace(/\s+/gu, " ").toLocaleLowerCase("fa-IR");
}

export function contactDeduplicationHash(input: {
  phoneNumber: string;
  subject: string;
  message: string;
  secret: string;
}) {
  return derivePrivateIdentifier(
    [
      input.phoneNumber,
      normalizedForDigest(input.subject),
      normalizedForDigest(input.message),
    ].join("\u001f"),
    input.secret,
    "contact-deduplication",
  );
}

export function contactRateLimitKeys(input: {
  phoneNumber: string;
  networkIdentity: string;
  userId?: string | null;
  secret: string;
}) {
  return {
    phone: derivePrivateIdentifier(
      input.phoneNumber,
      input.secret,
      "contact-rate-phone",
    ),
    network: derivePrivateIdentifier(
      input.networkIdentity,
      input.secret,
      "contact-rate-network",
    ),
    ...(input.userId
      ? {
          user: derivePrivateIdentifier(
            input.userId,
            input.secret,
            "contact-rate-user",
          ),
        }
      : {}),
  };
}
