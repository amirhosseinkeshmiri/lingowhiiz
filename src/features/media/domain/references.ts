export type PublicMediaReferenceCounts = {
  courseCovers: number;
  instructorProfiles: number;
  branchCovers: number;
  galleryItems: number;
  placementQuestions: number;
  placementVersionQuestions: number;
  courseLanguageImages: number;
};

export function hasPublicMediaReference(
  counts: PublicMediaReferenceCounts,
  publicBranchesEnabled = false,
) {
  return Object.entries(counts).some(
    ([relation, count]) =>
      count > 0 && (publicBranchesEnabled || relation !== "branchCovers"),
  );
}
