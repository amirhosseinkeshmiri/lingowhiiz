"use client";

import Image from "next/image";
import { useState } from "react";

export function CourseLanguageImage({
  src,
  title,
  size = 56,
}: {
  src: string | null;
  title: string;
  size?: number;
}) {
  const [failed, setFailed] = useState(false);
  if (!src || failed)
    return (
      <span
        className="course-language-image-fallback"
        role="img"
        aria-label={`تصویر زبان ${title}`}
      >
        زبان
      </span>
    );
  return (
    <Image
      alt={`تصویر زبان ${title}`}
      height={size}
      width={size}
      src={src}
      onError={() => setFailed(true)}
    />
  );
}
