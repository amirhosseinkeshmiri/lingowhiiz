import { describe, expect, it } from "vitest";

import {
  formatPhoneForAuthorizedAdmin,
  formatPhoneForOwner,
  formatPhoneForPublic,
} from "./phone-display";

describe("phone display policy", () => {
  it("shows a full local number only to its owner or authorized admin", () => {
    expect(formatPhoneForOwner("+989121234567")).toBe("09121234567");
    expect(formatPhoneForAuthorizedAdmin("+989121234567")).toBe("09121234567");
  });

  it("keeps public presentation masked", () => {
    expect(formatPhoneForPublic("+989121234567")).toBe("09••• ••• ••67");
  });
});
