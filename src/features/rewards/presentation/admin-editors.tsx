import { Checkbox, Input, Select, Textarea } from "@/components/ui";

import {
  removeRewardSegmentAction,
  saveRewardPrizeAction,
  saveRewardSegmentAction,
  saveRewardWheelAction,
} from "../application/admin-actions";
import { rewardPrizeTypeLabels } from "../domain/presentation";
import { RewardAdminForm } from "./admin-form";

type PrizeRecord = {
  id: string;
  internalName: string;
  publicTitle: string;
  shortDescription: string | null;
  type: keyof typeof rewardPrizeTypeLabels;
  isActive: boolean;
  value: { toString(): string } | null;
  unit: string | null;
  stock: number | null;
  expiresAfterDays: number | null;
};

export function WheelEditor({
  wheel,
}: {
  wheel?: {
    id: string;
    internalName: string;
    title: string;
    slug: string;
    publicDescription: string;
    ctaLabel: string;
    resultHelpText: string | null;
    spinPolicy: "ONCE_PER_USER";
    startsAt: Date | null;
    endsAt: Date | null;
    isActive: boolean;
    status: string;
  };
}) {
  const dateValue = (value: Date | null | undefined) =>
    value?.toISOString().slice(0, 16) ?? "";
  return (
    <RewardAdminForm action={saveRewardWheelAction}>
      <input type="hidden" name="id" value={wheel?.id ?? ""} />
      <div className="reward-admin-grid">
        <Input
          label="نام داخلی"
          name="internalName"
          required
          defaultValue={wheel?.internalName}
        />
        <Input
          label="عنوان عمومی"
          name="title"
          required
          defaultValue={wheel?.title}
        />
        <Input
          label="نامک"
          name="slug"
          dir="ltr"
          required
          defaultValue={wheel?.slug ?? "reward-wheel"}
        />
        <Input
          label="متن دکمه"
          name="ctaLabel"
          required
          defaultValue={wheel?.ctaLabel ?? "گردونه را بچرخان"}
        />
        <Select
          label="سیاست شرکت"
          name="spinPolicy"
          required
          defaultValue={wheel?.spinPolicy ?? "ONCE_PER_USER"}
        >
          <option value="ONCE_PER_USER">
            یک بار برای هر کاربر در هر گردونه
          </option>
        </Select>
        <Input
          label="شروع کمپین (UTC)"
          name="startsAt"
          type="datetime-local"
          defaultValue={dateValue(wheel?.startsAt)}
        />
        <Input
          label="پایان کمپین (UTC)"
          name="endsAt"
          type="datetime-local"
          defaultValue={dateValue(wheel?.endsAt)}
        />
      </div>
      <Textarea
        label="توضیح عمومی"
        name="publicDescription"
        required
        defaultValue={wheel?.publicDescription ?? ""}
      />
      <Textarea
        label="راهنمای پس از نتیجه"
        name="resultHelpText"
        defaultValue={wheel?.resultHelpText ?? ""}
      />
      <Checkbox
        label="فعال در بازه کمپین"
        name="isActive"
        defaultChecked={wheel?.isActive}
      />
      <p>
        سیاست V1: یک بار برای هر کاربر در هر گردونه. احتمال‌ها از وزن‌ها محاسبه
        می‌شوند و اندازه ظاهری بخش‌ها برابر است.
      </p>
      <div className="reward-admin-actions">
        <button
          className="ui-button ui-button--primary"
          name="intent"
          value="save"
        >
          ذخیره پیش‌نویس
        </button>
        {wheel ? (
          <button
            className="ui-button ui-button--secondary"
            name="intent"
            value="publish"
          >
            انتشار
          </button>
        ) : null}
        {wheel?.status === "PUBLISHED" ? (
          <button
            className="ui-button ui-button--outline"
            name="intent"
            value="unpublish"
          >
            لغو انتشار
          </button>
        ) : null}
        {wheel ? (
          <button
            className="ui-button ui-button--ghost"
            name="intent"
            value="archive"
          >
            آرشیو
          </button>
        ) : null}
      </div>
    </RewardAdminForm>
  );
}

export function PrizeEditor({ prize }: { prize?: PrizeRecord }) {
  return (
    <RewardAdminForm
      action={saveRewardPrizeAction}
      className="reward-admin-form reward-admin-card"
    >
      <input type="hidden" name="id" value={prize?.id ?? ""} />
      <div className="reward-admin-grid">
        <Input
          label="نام داخلی"
          name="internalName"
          required
          defaultValue={prize?.internalName}
        />
        <Input
          label="عنوان عمومی"
          name="publicTitle"
          required
          defaultValue={prize?.publicTitle}
        />
        <Select
          label="نوع جایزه"
          name="type"
          required
          defaultValue={prize?.type ?? "CUSTOM"}
        >
          {Object.entries(rewardPrizeTypeLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
        <Input
          label="مقدار"
          name="value"
          type="number"
          min="0"
          step="0.01"
          defaultValue={prize?.value?.toString() ?? ""}
        />
        <Input label="واحد" name="unit" defaultValue={prize?.unit ?? ""} />
        <Input
          label="موجودی (خالی = نامحدود)"
          name="stock"
          type="number"
          min="0"
          defaultValue={prize?.stock ?? ""}
        />
        <Input
          label="اعتبار پس از دریافت (روز)"
          name="expiresAfterDays"
          type="number"
          min="1"
          defaultValue={prize?.expiresAfterDays ?? ""}
        />
      </div>
      <Textarea
        label="توضیح کوتاه"
        name="shortDescription"
        defaultValue={prize?.shortDescription ?? ""}
      />
      <Checkbox
        label="جایزه فعال است"
        name="isActive"
        defaultChecked={prize?.isActive ?? true}
      />
      <button className="ui-button ui-button--primary">ذخیره جایزه</button>
    </RewardAdminForm>
  );
}

export function SegmentEditor({
  wheelId,
  segment,
  prizes,
}: {
  wheelId: string;
  segment?: {
    id: string;
    prizeId: string;
    label: string;
    icon: string | null;
    weight: { toString(): string };
    sortOrder: number;
    isActive: boolean;
  };
  prizes: readonly { id: string; publicTitle: string; isActive: boolean }[];
}) {
  return (
    <div className="reward-admin-card">
      <RewardAdminForm action={saveRewardSegmentAction}>
        <input type="hidden" name="id" value={segment?.id ?? ""} />
        <input type="hidden" name="wheelId" value={wheelId} />
        <div className="reward-admin-grid">
          <Input
            label="برچسب کوتاه"
            name="label"
            maxLength={40}
            required
            defaultValue={segment?.label}
          />
          <Input
            label="نماد اختیاری"
            name="icon"
            maxLength={12}
            defaultValue={segment?.icon ?? ""}
          />
          <Select
            label="جایزه"
            name="prizeId"
            required
            defaultValue={segment?.prizeId}
          >
            <option value="">انتخاب کنید</option>
            {prizes.map((prize) => (
              <option
                key={prize.id}
                value={prize.id}
                disabled={!prize.isActive}
              >
                {prize.publicTitle}
                {prize.isActive ? "" : " — غیرفعال"}
              </option>
            ))}
          </Select>
          <Input
            label="وزن احتمال"
            description="لازم نیست مجموع وزن‌ها ۱۰۰ باشد."
            name="weight"
            type="number"
            min="0.0001"
            step="0.0001"
            required
            defaultValue={segment?.weight.toString() ?? "1"}
          />
          <Input
            label="ترتیب (۰ تا ۱۱)"
            name="sortOrder"
            type="number"
            min="0"
            max="11"
            required
            defaultValue={segment?.sortOrder ?? 0}
          />
        </div>
        <Checkbox
          label="بخش فعال است"
          name="isActive"
          defaultChecked={segment?.isActive ?? true}
        />
        <button className="ui-button ui-button--primary">ذخیره بخش</button>
      </RewardAdminForm>
      {segment ? (
        <form action={removeRewardSegmentAction}>
          <input type="hidden" name="id" value={segment.id} />
          <button className="ui-button ui-button--ghost">
            حذف امن / غیرفعال‌سازی
          </button>
        </form>
      ) : null}
    </div>
  );
}
