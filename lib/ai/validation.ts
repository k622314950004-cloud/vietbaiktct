import type { GenerateRequest } from "./types";

const isObject = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);

const isString = (value: unknown, max = 20_000): value is string =>
  typeof value === "string" && value.length <= max;

const isStringArray = (value: unknown, maxItems = 12): value is string[] =>
  Array.isArray(value) &&
  value.length <= maxItems &&
  value.every((item) => isString(item, 500));

const isNumberInRange = (value: unknown, min: number, max: number): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;

export function isGenerateRequest(value: unknown): value is GenerateRequest {
  if (!isObject(value)) return false;

  if (value.mode === "synthesis") {
    return false;
  }

  if (value.mode === "original") {
    return (
      isString(value.workingTitle, 500) &&
      isString(value.topic, 4_000) &&
      isString(value.thesis, 4_000) &&
      isString(value.audience, 2_000) &&
      isString(value.geography, 1_000) &&
      isString(value.period, 1_000) &&
      isString(value.articleType, 300) &&
      isStringArray(value.lenses) &&
      isString(value.evidenceNotes, 20_000) &&
      ["vcci_numeric", "apa7", "harvard", "chicago_author_date", "chicago-author-date", "ieee", "vancouver", "footnote"].includes(String(value.citationStyle)) &&
      value.autoResearch === true &&
      isNumberInRange(value.targetLength, 500, 5_000)
    );
  }

  return false;
}
