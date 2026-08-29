import { describe, expect, it } from "vitest";

import { rewardCampaignState, rewardEligibility } from "./eligibility";

const now = new Date("2026-08-29T12:00:00.000Z");
describe("reward eligibility", () => {
  it("derives authoritative campaign date states", () => {
    expect(
      rewardCampaignState(
        { status: "DRAFT", isActive: true, startsAt: null, endsAt: null },
        now,
      ),
    ).toBe("INACTIVE");
    expect(
      rewardCampaignState(
        {
          status: "PUBLISHED",
          isActive: true,
          startsAt: new Date("2026-08-30T00:00:00Z"),
          endsAt: null,
        },
        now,
      ),
    ).toBe("UPCOMING");
    expect(
      rewardCampaignState(
        { status: "PUBLISHED", isActive: true, startsAt: null, endsAt: now },
        now,
      ),
    ).toBe("ENDED");
    expect(
      rewardCampaignState(
        { status: "PUBLISHED", isActive: true, startsAt: null, endsAt: null },
        now,
      ),
    ).toBe("ACTIVE");
  });

  it("prioritizes login, spin limit, campaign state, and inventory", () => {
    expect(
      rewardEligibility({
        state: "ACTIVE",
        authenticated: false,
        alreadySpun: false,
        eligibleSegmentCount: 4,
      }).reason,
    ).toBe("LOGIN_REQUIRED");
    expect(
      rewardEligibility({
        state: "ACTIVE",
        authenticated: true,
        alreadySpun: true,
        eligibleSegmentCount: 4,
      }).reason,
    ).toBe("ALREADY_SPUN");
    expect(
      rewardEligibility({
        state: "ENDED",
        authenticated: true,
        alreadySpun: false,
        eligibleSegmentCount: 4,
      }).reason,
    ).toBe("ENDED");
    expect(
      rewardEligibility({
        state: "ACTIVE",
        authenticated: true,
        alreadySpun: false,
        eligibleSegmentCount: 0,
      }).reason,
    ).toBe("NO_REWARDS");
    expect(
      rewardEligibility({
        state: "ACTIVE",
        authenticated: true,
        alreadySpun: false,
        eligibleSegmentCount: 4,
      }),
    ).toEqual({ eligible: true, reason: null });
  });
});
