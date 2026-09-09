import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { getLearnerResult } from "../infrastructure/learner-queries";
import { PlacementResultCard } from "./result-card";

type Result = Awaited<ReturnType<typeof getLearnerResult>>;

function resultFixture(status: "PENDING_CONFIRMATION" | "APPROVED") {
  return {
    attemptId: "attempt-1",
    testTitle: "آزمون تعیین سطح زبان انگلیسی",
    testSlug: "english-placement",
    status: "COMPLETED",
    reviewStatus: "NOT_REQUIRED",
    completedAt: new Date("2026-09-01T10:00:00.000Z"),
    score: 24,
    maximumScore: 30,
    correctCount: 8,
    totalQuestions: 10,
    levelKey: "lecture-3",
    levelTitle: "Lecture 3",
    description: null,
    recommendationText: null,
    approvalRequest: {
      id: "approval-1",
      status,
      suggestedCourse: {
        title: "Lecture 3",
        slug: "lecture-3",
        priceRial: 10_000_000,
      },
    },
    skills: [],
    recommendations: [],
  } as unknown as Result;
}

describe("PlacementResultCard", () => {
  it("presents the score, suggested course, and pending approval clearly", () => {
    render(
      <PlacementResultCard result={resultFixture("PENDING_CONFIRMATION")} />,
    );

    expect(
      screen.getByRole("heading", {
        name: "آزمون تعیین سطح زبان انگلیسی",
        level: 1,
      }),
    ).toBeVisible();
    expect(screen.getByLabelText("امتیاز نهایی")).toHaveTextContent("۲۴");
    expect(screen.getByLabelText("امتیاز نهایی")).toHaveTextContent("از ۳۰");
    expect(
      screen.getByRole("heading", { name: "سطح پیشنهادی شما", level: 2 }),
    ).toBeVisible();
    expect(screen.getAllByText("Lecture 3").length).toBeGreaterThan(0);
    expect(screen.getByText("در انتظار تأیید")).toBeVisible();
    expect(
      screen.queryByRole("link", { name: "ادامه به مرحله پرداخت" }),
    ).not.toBeInTheDocument();
  });

  it("shows the existing payment action only after approval", () => {
    render(<PlacementResultCard result={resultFixture("APPROVED")} />);

    expect(screen.getByText("تأیید شده")).toBeVisible();
    expect(
      screen.getByRole("link", { name: "پرداخت و ثبت‌نام Lecture 3" }),
    ).toHaveAttribute("href", "/account/course-payment/approval-1");
  });

  it("uses the human-approved course for enrollment without replacing the test suggestion", () => {
    const result = resultFixture("APPROVED");
    result.approvalRequest!.approvedCourse = {
      title: "Evolve 1",
      slug: "evolve-1",
      priceRial: 25_000_000n,
    };
    render(<PlacementResultCard result={result} />);
    expect(screen.getByText("Evolve 1", { selector: "h2" })).toBeVisible();
    expect(screen.getByText(/دوره نهایی شما Evolve 1 است/)).toBeVisible();
    expect(
      screen.getByRole("link", { name: "پرداخت و ثبت‌نام Evolve 1" }),
    ).toHaveAttribute("href", "/account/course-payment/approval-1");
  });
});
