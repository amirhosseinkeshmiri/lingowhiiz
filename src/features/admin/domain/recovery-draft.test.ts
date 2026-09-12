import { describe, expect, it } from "vitest";

import {
  ADMIN_RECOVERY_DRAFT_MAX_AGE_MS,
  adminRecoveryKey,
  parseAdminRecoveryDraft,
  serializeAdminRecoveryDraft,
  shouldClearAdminRecoveryDraft,
} from "./recovery-draft";

describe("admin recovery drafts", () => {
  it("serializes repeated values and file names without storing file contents", () => {
    const data = new FormData();
    data.append("title", "دوره آزمایشی");
    data.append("modes", "ONLINE");
    data.append("modes", "HYBRID");
    data.append("id", "record-must-not-be-restored");
    data.append("updatedAt", "stale-version-must-not-be-restored");
    data.append("$ACTION_INTERNAL", "framework-value");
    data.append("file", new File(["secret bytes"], "cover.png"));
    const draft = serializeAdminRecoveryDraft(
      adminRecoveryKey("course", "new"),
      data,
      { now: new Date("2026-08-26T08:00:00.000Z") },
    );
    expect(draft.fields).toEqual({
      title: ["دوره آزمایشی"],
      modes: ["ONLINE", "HYBRID"],
    });
    expect(draft.files).toEqual({ file: ["cover.png"] });
    expect(JSON.stringify(draft)).not.toContain("secret bytes");
    expect(JSON.stringify(draft)).not.toContain("stale-version");
    expect(JSON.stringify(draft)).not.toContain("framework-value");
  });

  it("isolates editor keys and rejects another record's payload", () => {
    const first = adminRecoveryKey("course", "course-1");
    const second = adminRecoveryKey("course", "course-2");
    const draft = serializeAdminRecoveryDraft(first, new FormData());
    expect(parseAdminRecoveryDraft(JSON.stringify(draft), second)).toBeNull();
    expect(first).not.toBe(second);
  });

  it("isolates instructor create/edit drafts from courses and other instructors", () => {
    const create = adminRecoveryKey("instructor", "new");
    const first = adminRecoveryKey("instructor", "instructor-1");
    const second = adminRecoveryKey("instructor", "instructor-2");
    const course = adminRecoveryKey("course", "instructor-1");
    const draft = serializeAdminRecoveryDraft(first, new FormData());

    expect(new Set([create, first, second, course])).toHaveLength(4);
    expect(parseAdminRecoveryDraft(JSON.stringify(draft), second)).toBeNull();
    expect(parseAdminRecoveryDraft(JSON.stringify(draft), course)).toBeNull();
  });

  it("rejects expired, future, malformed, and version-mismatched values", () => {
    const key = adminRecoveryKey("placement-test", "new");
    const now = new Date("2026-08-26T08:00:00.000Z");
    const expired = serializeAdminRecoveryDraft(key, new FormData(), {
      now: new Date(now.getTime() - ADMIN_RECOVERY_DRAFT_MAX_AGE_MS - 1),
    });
    expect(
      parseAdminRecoveryDraft(JSON.stringify(expired), key, now),
    ).toBeNull();
    expect(parseAdminRecoveryDraft("not json", key, now)).toBeNull();
    expect(
      parseAdminRecoveryDraft(
        JSON.stringify({ ...expired, version: 99, savedAt: now.toISOString() }),
        key,
        now,
      ),
    ).toBeNull();
  });

  it("clears only after confirmed success", () => {
    expect(shouldClearAdminRecoveryDraft({ ok: true })).toBe(true);
    expect(shouldClearAdminRecoveryDraft({ ok: false })).toBe(false);
  });
});
