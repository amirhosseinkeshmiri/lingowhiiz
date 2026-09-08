"use client";

import Image from "next/image";
import { useMemo, useState } from "react";

import { courseLanguageImages } from "../domain/course-language";

type MediaChoice = {
  id: string;
  publicUrl: string;
  fileName: string;
  altText: string | null;
};

export function CourseLanguageImagePicker({
  initial,
  media,
}: {
  initial?: {
    source: "SYSTEM" | "MEDIA";
    path: string;
    mediaId: string;
    url: string | null;
  };
  media: MediaChoice[];
}) {
  const defaultFlag = courseLanguageImages[0]!;
  const [source, setSource] = useState(initial?.source ?? "SYSTEM");
  const [path, setPath] = useState(initial?.path || defaultFlag.path);
  const [mediaId, setMediaId] = useState(initial?.mediaId ?? "");
  const [url, setUrl] = useState(initial?.url ?? defaultFlag.path);
  const [query, setQuery] = useState("");
  const flags = useMemo(
    () =>
      courseLanguageImages.filter((flag) =>
        `${flag.label} ${flag.id} ${flag.aliases.join(" ")}`
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
      ),
    [query],
  );
  const selectSystem = (nextPath: string) => {
    setSource("SYSTEM");
    setPath(nextPath);
    setMediaId("");
    setUrl(nextPath);
  };
  const selectMedia = (item: MediaChoice) => {
    setSource("MEDIA");
    setPath("");
    setMediaId(item.id);
    setUrl(item.publicUrl);
  };
  return (
    <fieldset className="language-image-picker">
      <legend>تصویر / پرچم زبان</legend>
      <input type="hidden" name="imageSource" value={source} />
      <input type="hidden" name="imagePath" value={path} />
      <input type="hidden" name="imageMediaAssetId" value={mediaId} />
      <div className="language-image-picker__selected">
        <span>
          تصویر انتخاب‌شده ·{" "}
          {source === "SYSTEM" ? "پرچم آماده" : "رسانه آپلودشده"}
        </span>
        {url ? (
          <Image
            src={url}
            alt="پیش‌نمایش تصویر انتخاب‌شده"
            width={64}
            height={64}
          />
        ) : (
          <strong>تصویر در دسترس نیست</strong>
        )}
      </div>
      <input
        className="ui-input"
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="جست‌وجوی پرچم آماده"
        aria-label="جست‌وجوی پرچم آماده"
      />
      <div className="language-image-picker__grid">
        {flags.map((flag) => (
          <button
            aria-pressed={source === "SYSTEM" && path === flag.path}
            key={flag.path}
            type="button"
            onClick={() => selectSystem(flag.path)}
          >
            <Image src={flag.path} alt="" width={44} height={44} />
            <span>{flag.label}</span>
            <small>{flag.id.toUpperCase()}</small>
          </button>
        ))}
      </div>
      {media.length ? (
        <>
          <p className="language-image-picker__label">
            رسانه‌های آپلودشده این صفحه
          </p>
          <div className="language-image-picker__grid">
            {media.map((item) => (
              <button
                aria-pressed={source === "MEDIA" && mediaId === item.id}
                key={item.id}
                type="button"
                onClick={() => selectMedia(item)}
              >
                <Image src={item.publicUrl} alt="" width={44} height={44} />
                <span>{item.fileName}</span>
              </button>
            ))}
          </div>
        </>
      ) : (
        <p>رسانه آماده‌ای در این صفحه نیست.</p>
      )}
    </fieldset>
  );
}
