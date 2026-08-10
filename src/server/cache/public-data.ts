import "server-only";

import { unstable_cache } from "next/cache";

type EncodedValue =
  | { type: "null" }
  | { type: "undefined" }
  | { type: "scalar"; value: string | number | boolean }
  | { type: "bigint"; value: string }
  | { type: "date"; value: string }
  | { type: "array"; value: EncodedValue[] }
  | { type: "object"; value: Record<string, EncodedValue> };

function encode(value: unknown): EncodedValue {
  if (value === null) return { type: "null" };
  if (value === undefined) return { type: "undefined" };
  if (
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  )
    return { type: "scalar", value };
  if (typeof value === "bigint")
    return { type: "bigint", value: value.toString() };
  if (value instanceof Date)
    return { type: "date", value: value.toISOString() };
  if (Array.isArray(value))
    return { type: "array", value: value.map((item) => encode(item)) };
  if (typeof value === "object")
    return {
      type: "object",
      value: Object.fromEntries(
        Object.entries(value).map(([key, item]) => [key, encode(item)]),
      ),
    };
  throw new TypeError("Unsupported public cache value.");
}

function decode(value: EncodedValue): unknown {
  switch (value.type) {
    case "null":
      return null;
    case "undefined":
      return undefined;
    case "scalar":
      return value.value;
    case "bigint":
      return BigInt(value.value);
    case "date":
      return new Date(value.value);
    case "array":
      return value.value.map((item) => decode(item));
    case "object":
      return Object.fromEntries(
        Object.entries(value.value).map(([key, item]) => [key, decode(item)]),
      );
  }
}

export function cachePublicData<Arguments extends unknown[], Result>(
  callback: (...arguments_: Arguments) => Promise<Result>,
  key: string,
  revalidate = 300,
): (...arguments_: Arguments) => Promise<Result> {
  const cached = unstable_cache(
    async (...arguments_: Arguments) => encode(await callback(...arguments_)),
    [key],
    { revalidate },
  );
  return async (...arguments_: Arguments) =>
    decode(await cached(...arguments_)) as Result;
}
