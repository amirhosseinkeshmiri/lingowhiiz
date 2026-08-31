import { formatPhoneForPublic } from "@/features/auth/domain/phone-display";

export function maskContactPhone(value: string) {
  return formatPhoneForPublic(value);
}

export function contactActorLabel(phoneNumber: string) {
  return maskContactPhone(phoneNumber);
}
