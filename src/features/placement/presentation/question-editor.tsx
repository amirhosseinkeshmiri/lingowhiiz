import type {
  PlacementDifficulty,
  PlacementQuestionOption,
} from "@prisma/client";

import { Input, Select, Textarea } from "@/components/ui";
import { ActionForm } from "@/features/catalog/presentation/action-form";

import { savePlacementQuestionAction } from "../application/actions";

const difficulties: readonly [PlacementDifficulty, string][] = [
  ["BEGINNER", "مقدماتی"],
  ["ELEMENTARY", "پایه"],
  ["PRE_INTERMEDIATE", "پیش‌متوسط"],
  ["INTERMEDIATE", "متوسط"],
  ["UPPER_INTERMEDIATE", "بالاتر از متوسط"],
  ["ADVANCED", "پیشرفته"],
];

export function PlacementQuestionEditor({
  testId,
  question,
  skills,
}: {
  testId: string;
  question: null | {
    id: string;
    prompt: string;
    supportingText: string | null;
    skillCategoryId: string;
    difficulty: PlacementDifficulty;
    scoreWeight: number;
    explanation: string | null;
    options: PlacementQuestionOption[];
  };
  skills: readonly { id: string; title: string }[];
}) {
  const options = question?.options ?? [];
  const correct = Math.max(
    0,
    options.findIndex((option) => option.isCorrect),
  );
  return (
    <ActionForm action={savePlacementQuestionAction}>
      <input type="hidden" name="testId" value={testId} />
      {question ? <input type="hidden" name="id" value={question.id} /> : null}
      <section className="catalog-editor__section">
        <h2>صورت سؤال</h2>
        <Textarea
          label="پرسش"
          name="prompt"
          required
          defaultValue={question?.prompt ?? ""}
        />
        <Textarea
          label="متن پشتیبان"
          name="supportingText"
          defaultValue={question?.supportingText ?? ""}
        />
        <div className="catalog-form-grid">
          <Select
            label="مهارت"
            name="skillCategoryId"
            required
            defaultValue={question?.skillCategoryId ?? ""}
          >
            <option value="">انتخاب کنید</option>
            {skills.map((skill) => (
              <option key={skill.id} value={skill.id}>
                {skill.title}
              </option>
            ))}
          </Select>
          <Select
            label="دشواری"
            name="difficulty"
            required
            defaultValue={question?.difficulty ?? "BEGINNER"}
          >
            {difficulties.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
          <Input
            label="امتیاز"
            name="scoreWeight"
            type="number"
            min={1}
            required
            defaultValue={question?.scoreWeight ?? 1}
          />
        </div>
        <Textarea
          label="توضیح پاسخ برای بررسی مدیر"
          name="explanation"
          defaultValue={question?.explanation ?? ""}
        />
      </section>
      <fieldset className="placement-option-editor">
        <legend>چهار گزینه و پاسخ درست</legend>
        <p>
          انتخاب «پاسخ درست» فقط در مدیریت ذخیره می‌شود و در پیش‌نمایش زبان‌آموز
          دیده نمی‌شود.
        </p>
        {[0, 1, 2, 3].map((index) => (
          <div className="placement-option-row" key={index}>
            <Input
              label={`گزینه ${String.fromCharCode(65 + index)}`}
              name={`option${index}`}
              required
              defaultValue={options[index]?.content ?? ""}
            />
            <label className="ui-choice">
              <input
                type="radio"
                name="correctIndex"
                value={index}
                required
                defaultChecked={correct === index}
              />
              <span>
                <strong>پاسخ درست</strong>
              </span>
            </label>
          </div>
        ))}
      </fieldset>
      <button className="ui-button ui-button--primary ui-button--medium">
        ذخیره سؤال
      </button>
    </ActionForm>
  );
}
