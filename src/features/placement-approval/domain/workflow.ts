import type { PlacementApprovalStatus } from "@prisma/client";

export function isPaymentEligible(status: PlacementApprovalStatus) {
  return status === "APPROVED";
}
