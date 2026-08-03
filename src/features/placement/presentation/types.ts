import type { getPlacementTestEditor } from "../infrastructure/queries";

export type AwaitedPlacementTestEditor = NonNullable<
  Awaited<ReturnType<typeof getPlacementTestEditor>>
>;
