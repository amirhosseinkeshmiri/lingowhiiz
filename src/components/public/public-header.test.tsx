import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));
vi.mock("next/image", () => ({
  default: ({ alt }: { alt: string }) => <span aria-label={alt || undefined} />,
}));
vi.mock("@/features/auth/application/session", () => ({
  getCurrentUser: vi.fn().mockResolvedValue(null),
}));
vi.mock("@/server/database/prisma", () => ({
  getPrisma: vi.fn(),
}));

import { PublicHeader } from "./public-header";

describe("PublicHeader", () => {
  it("always exposes the explicit solid mobile surface", async () => {
    render(await PublicHeader({}));
    expect(screen.getByRole("banner")).toHaveClass(
      "public-header",
      "public-header--solid-mobile",
    );
  });
});
