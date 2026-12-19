"use client";

import Image from "next/image";
import { useState, useTransition } from "react";
import { browseCampaignMedia } from "./actions";

export type HeroChoice = { id: string; fileName: string; preview: string };

export function HeroPicker({
  name,
  label,
  initial,
  editable,
}: {
  name: string;
  label: string;
  initial: HeroChoice | null;
  editable: boolean;
}) {
  const [selected, setSelected] = useState(initial);
  const [query, setQuery] = useState("");
  const [result, setResult] =
    useState<Awaited<ReturnType<typeof browseCampaignMedia>>>(null);
  const [failed, setFailed] = useState(false);
  const [pending, start] = useTransition();
  function load(page: number) {
    start(async () => {
      try {
        const next = await browseCampaignMedia(query, page);
        setResult(next);
        setFailed(!next);
      } catch {
        setFailed(true);
      }
    });
  }
  return (
    <fieldset className="campaign-hero">
      <legend>{label}</legend>
      <input type="hidden" name={name} value={selected?.id ?? ""} />
      {selected ? (
        <>
          {selected.preview ? (
            <Image
              unoptimized
              src={selected.preview}
              width={280}
              height={160}
              alt={label}
            />
          ) : null}
          <p>{selected.fileName}</p>
        </>
      ) : (
        <p>تصویری انتخاب نشده است.</p>
      )}
      {editable ? (
        <>
          {selected ? (
            <button
              className="ui-button ui-button--outline ui-button--small"
              type="button"
              onClick={() => setSelected(null)}
            >
              پاک کردن تصویر
            </button>
          ) : null}
          <label>
            جست‌وجو در رسانه‌ها
            <input
              className="ui-input"
              type="search"
              maxLength={120}
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setResult(null);
              }}
              disabled={pending}
            />
          </label>
          <button
            className="ui-button ui-button--outline ui-button--small"
            type="button"
            onClick={() => load(1)}
            disabled={pending}
          >
            نمایش رسانه‌ها
          </button>
          {pending ? <p role="status">در حال بارگیری…</p> : null}
          {failed ? <p role="alert">بارگیری رسانه‌ها انجام نشد.</p> : null}
          {result ? (
            <div className="campaign-media-results">
              {!result.items.length ? <p>رسانه آماده‌ای یافت نشد.</p> : null}
              {result.items.map((item) => (
                <button
                  key={item.id}
                  className="ui-button ui-button--outline ui-button--small"
                  type="button"
                  aria-pressed={selected?.id === item.id}
                  onClick={() => setSelected(item)}
                >
                  {item.fileName}
                </button>
              ))}
              <div className="campaign-actions">
                <button
                  type="button"
                  disabled={pending || result.page <= 1}
                  onClick={() => load(result.page - 1)}
                >
                  صفحه قبل
                </button>
                <button
                  type="button"
                  disabled={pending || result.page >= result.pageCount}
                  onClick={() => load(result.page + 1)}
                >
                  صفحه بعد
                </button>
              </div>
            </div>
          ) : null}
        </>
      ) : null}
    </fieldset>
  );
}
