export type CampaignState = "UPCOMING" | "ACTIVE" | "ENDED" | "INACTIVE";

export function rewardCampaignState(
  wheel: {
    status: string;
    isActive: boolean;
    startsAt: Date | null;
    endsAt: Date | null;
  },
  now = new Date(),
): CampaignState {
  if (wheel.status !== "PUBLISHED" || !wheel.isActive) return "INACTIVE";
  if (wheel.startsAt && wheel.startsAt > now) return "UPCOMING";
  if (wheel.endsAt && wheel.endsAt <= now) return "ENDED";
  return "ACTIVE";
}

export function rewardEligibility(input: {
  state: CampaignState;
  authenticated: boolean;
  alreadySpun: boolean;
  eligibleSegmentCount: number;
}) {
  if (!input.authenticated)
    return { eligible: false, reason: "LOGIN_REQUIRED" as const };
  if (input.alreadySpun)
    return { eligible: false, reason: "ALREADY_SPUN" as const };
  if (input.state !== "ACTIVE")
    return { eligible: false, reason: input.state } as const;
  if (input.eligibleSegmentCount === 0)
    return { eligible: false, reason: "NO_REWARDS" as const };
  return { eligible: true, reason: null } as const;
}
