export const ADMIN_RECOVERY_DRAFT_VERSION = 1;
export const ADMIN_RECOVERY_DRAFT_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1_000;

export type AdminRecoveryDraft = {
  version: typeof ADMIN_RECOVERY_DRAFT_VERSION;
  key: string;
  savedAt: string;
  serverUpdatedAt: string | null;
  fields: Record<string, string[]>;
  files: Record<string, string[]>;
};

export type AdminRecoveryDomain =
  | "course"
  | "instructor"
  | "placement-test"
  | "placement-question"
  | "media-upload";

const recoveryIgnoredFieldNames = new Set([
  "id",
  "testId",
  "updatedAt",
  "intent",
]);

export function adminRecoveryKey(domain: AdminRecoveryDomain, id: string) {
  return `lingowhiz:admin-draft:${domain}:${id}`;
}

function recordValue(
  record: Record<string, string[]>,
  name: string,
  value: string,
) {
  if (
    !name ||
    name.startsWith("$ACTION_") ||
    recoveryIgnoredFieldNames.has(name)
  )
    return;
  (record[name] ??= []).push(value);
}

export function serializeAdminRecoveryDraft(
  key: string,
  formData: FormData,
  options: { now?: Date; serverUpdatedAt?: string | null } = {},
): AdminRecoveryDraft {
  const fields: Record<string, string[]> = {};
  const files: Record<string, string[]> = {};
  for (const [name, value] of formData.entries()) {
    if (typeof value === "string") recordValue(fields, name, value);
    else if (value.name) recordValue(files, name, value.name);
  }
  return {
    version: ADMIN_RECOVERY_DRAFT_VERSION,
    key,
    savedAt: (options.now ?? new Date()).toISOString(),
    serverUpdatedAt: options.serverUpdatedAt ?? null,
    fields,
    files,
  };
}

export function parseAdminRecoveryDraft(
  raw: string | null,
  expectedKey: string,
  now = new Date(),
): AdminRecoveryDraft | null {
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object") return null;
    const candidate = value as Partial<AdminRecoveryDraft>;
    if (
      candidate.version !== ADMIN_RECOVERY_DRAFT_VERSION ||
      candidate.key !== expectedKey ||
      typeof candidate.savedAt !== "string" ||
      (candidate.serverUpdatedAt !== null &&
        typeof candidate.serverUpdatedAt !== "string") ||
      !candidate.fields ||
      typeof candidate.fields !== "object" ||
      !candidate.files ||
      typeof candidate.files !== "object"
    )
      return null;
    const savedAt = new Date(candidate.savedAt);
    if (
      Number.isNaN(savedAt.getTime()) ||
      now.getTime() - savedAt.getTime() > ADMIN_RECOVERY_DRAFT_MAX_AGE_MS ||
      savedAt.getTime() - now.getTime() > 60_000
    )
      return null;
    const validRecord = (record: Record<string, string[]>) =>
      Object.entries(record).every(
        ([name, values]) =>
          Boolean(name) &&
          !name.startsWith("$ACTION_") &&
          !recoveryIgnoredFieldNames.has(name) &&
          Array.isArray(values) &&
          values.every((item) => typeof item === "string"),
      );
    if (!validRecord(candidate.fields) || !validRecord(candidate.files))
      return null;
    return candidate as AdminRecoveryDraft;
  } catch {
    return null;
  }
}

export function shouldClearAdminRecoveryDraft(state: { ok: boolean }) {
  return state.ok;
}
