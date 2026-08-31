import { describe, expect, it } from "vitest";
import { isPaymentEligible } from "./workflow";

describe("placement approval payment eligibility", () => {
  it("permits payment only after explicit approval", () => {
    expect(isPaymentEligible("PENDING_CONFIRMATION")).toBe(false);
    expect(isPaymentEligible("APPROVED")).toBe(true);
  });
});
