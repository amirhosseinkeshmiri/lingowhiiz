import "server-only";

import type { ValidatedImage } from "../domain/media-policy";
import type { MediaStorage, StoredMedia } from "../infrastructure/storage";

export async function uploadMediaWithCompensation<T>(input: {
  storage: MediaStorage;
  image: ValidatedImage;
  persist: (stored: StoredMedia) => Promise<T>;
}) {
  const stored = await input.storage.upload(input.image);
  try {
    return await input.persist(stored);
  } catch (error) {
    await input.storage.delete(stored.storageKey).catch(() => undefined);
    throw error;
  }
}
