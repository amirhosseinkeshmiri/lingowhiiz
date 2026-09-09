"use client";

import { useState } from "react";
import {
  approvePlacementRequestAction,
  changeApprovedCourseAction,
} from "../application/actions";

type CourseOption = {
  id: string;
  title: string;
  priceRial: bigint | null;
  languageId: string | null;
  courseLanguage: { title: string } | null;
  category: { title: string };
};
const money = (value: bigint) =>
  `${new Intl.NumberFormat("fa-IR").format(value)} ریال`;

export function CourseDecisionForm({
  requestId,
  suggestedCourseId,
  approvedCourseId,
  courses,
  approved,
}: {
  requestId: string;
  suggestedCourseId: string;
  approvedCourseId: string | null;
  courses: CourseOption[];
  approved: boolean;
}) {
  const initial = approvedCourseId ?? suggestedCourseId;
  const [selectedId, setSelectedId] = useState(initial);
  const [query, setQuery] = useState("");
  const selected = courses.find((course) => course.id === selectedId);
  const suggestedLanguageId = courses.find(
    (course) => course.id === suggestedCourseId,
  )?.languageId;
  const normalizedQuery = query.trim().toLocaleLowerCase("fa");
  const visibleCourses = courses.filter(
    (course) =>
      course.id === selectedId ||
      !normalizedQuery ||
      `${course.title} ${course.courseLanguage?.title ?? ""} ${course.category.title}`
        .toLocaleLowerCase("fa")
        .includes(normalizedQuery),
  );
  const sameLanguage = visibleCourses.filter(
    (course) => course.languageId === suggestedLanguageId,
  );
  const otherLanguages = visibleCourses.filter(
    (course) => course.languageId !== suggestedLanguageId,
  );
  const override = selectedId !== suggestedCourseId;
  return (
    <form
      action={
        approved ? changeApprovedCourseAction : approvePlacementRequestAction
      }
      className="catalog-editor__section"
    >
      <input name="requestId" type="hidden" value={requestId} />
      <label className="ui-field">
        <span>جست‌وجوی دوره</span>
        <input
          onChange={(event) => setQuery(event.target.value)}
          placeholder="عنوان، زبان یا دسته‌بندی"
          type="search"
          value={query}
        />
      </label>
      <label className="ui-field">
        <span>دوره نهایی پس از مصاحبه</span>
        <select
          name="approvedCourseId"
          onChange={(event) => setSelectedId(event.target.value)}
          required
          value={selectedId}
        >
          <optgroup label="دوره‌های همین زبان">
            {sameLanguage.map((course) => (
              <option key={course.id} value={course.id}>
                {course.title} —{" "}
                {course.courseLanguage?.title ?? "زبان ثبت نشده"} —{" "}
                {course.category.title}
              </option>
            ))}
          </optgroup>
          {otherLanguages.length ? (
            <optgroup label="سایر دوره‌ها">
              {otherLanguages.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.title} —{" "}
                  {course.courseLanguage?.title ?? "زبان ثبت نشده"} —{" "}
                  {course.category.title}
                </option>
              ))}
            </optgroup>
          ) : null}
        </select>
      </label>
      <p>
        قیمت دوره:{" "}
        <strong>
          {selected?.priceRial ? money(selected.priceRial) : "قیمت ثبت نشده"}
        </strong>
      </p>
      {override ? (
        <div className="ui-alert ui-alert--warning">
          <p>این دوره با پیشنهاد خودکار آزمون متفاوت است.</p>
          <label className="ui-checkbox">
            <input name="confirmOverride" required type="checkbox" /> نتیجه
            مصاحبه و این تغییر را تأیید می‌کنم.
          </label>
        </div>
      ) : null}
      {!approved ? (
        <label className="ui-field">
          <span>کد تخفیف — اختیاری</span>
          <input dir="ltr" name="discountCode" />
        </label>
      ) : null}
      <button className="ui-button ui-button--primary" type="submit">
        {approved ? "تغییر دوره نهایی" : "تأیید نهایی و فعال‌سازی پرداخت"}
      </button>
    </form>
  );
}
