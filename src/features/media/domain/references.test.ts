import { describe, expect, it } from "vitest";

import {
  hasPublicMediaReference,
  type PublicMediaReferenceCounts,
} from "./references";

const emptyCounts = {
  courseCovers: 0,
  instructorProfiles: 0,
  branchCovers: 0,
  galleryItems: 0,
  placementQuestions: 0,
  placementVersionQuestions: 0,
  courseLanguageImages: 0,
} satisfies PublicMediaReferenceCounts;

describe("public media references", () => {
  it.each(["placementQuestions", "placementVersionQuestions"] as const)(
    "serves media used by %s",
    (relation) => {
      expect(hasPublicMediaReference({ ...emptyCounts, [relation]: 1 })).toBe(
        true,
      );
    },
  );

  it("does not expose an unreferenced asset", () => {
    expect(hasPublicMediaReference(emptyCounts)).toBe(false);
  });

  it("does not expose Branch-only media while public Branches are disabled", () => {
    const branchOnly = { ...emptyCounts, branchCovers: 1 };
    expect(hasPublicMediaReference(branchOnly)).toBe(false);
    expect(hasPublicMediaReference(branchOnly, true)).toBe(true);
  });
});
