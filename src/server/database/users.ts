import "server-only";

import { normalizeDatabaseError } from "./errors";
import { getPrisma } from "./prisma";

export async function findUserByPhoneNumber(phoneNumber: string) {
  try {
    return await getPrisma().user.findUnique({ where: { phoneNumber } });
  } catch (error) {
    throw normalizeDatabaseError(error);
  }
}
