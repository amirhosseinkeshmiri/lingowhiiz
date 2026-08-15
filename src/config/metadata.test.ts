import { describe, expect, it } from "vitest";

import { createPublicMetadata } from "./metadata";

describe("createPublicMetadata", () => {
  it("keeps canonical and social metadata aligned to the public route", () => {
    const metadata = createPublicMetadata({
      title: "عنوان عمومی",
      description: "توضیح عمومی",
      path: "/about",
    });

    expect(metadata.alternates?.canonical).toEqual(
      new URL("http://localhost:3000/about"),
    );
    expect(metadata.openGraph).toEqual(
      expect.objectContaining({
        title: "عنوان عمومی",
        description: "توضیح عمومی",
        url: new URL("http://localhost:3000/about"),
        siteName: "Lingowhiiz",
      }),
    );
    expect(metadata.twitter).toEqual(
      expect.objectContaining({
        title: "عنوان عمومی",
        description: "توضیح عمومی",
      }),
    );
  });

  it("applies a conservative indexing policy when requested", () => {
    const metadata = createPublicMetadata({
      title: "فهرست فیلترشده",
      description: "توضیح",
      path: "/courses",
      robots: { index: false, follow: true },
    });

    expect(metadata.robots).toEqual({ index: false, follow: true });
  });
});
