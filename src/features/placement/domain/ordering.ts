import { randomInt } from "node:crypto";

export function shuffled<T>(values: readonly T[]): T[] {
  const result = [...values];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swap = randomInt(index + 1);
    [result[index], result[swap]] = [result[swap]!, result[index]!];
  }
  return result;
}

export function deliveryOrder<T>(values: readonly T[], randomize: boolean) {
  return randomize ? shuffled(values) : [...values];
}
