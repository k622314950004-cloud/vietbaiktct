import type { GenerateRequest, SourceInput } from "./types";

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

function isSource(value: unknown): value is SourceInput {
  if (!isObject(value)) return false;
  return (
    isString(value.id, 100) &&
    isString(value.label, 300) &&
    (value.kind === "url" || value.kind === "text") &&
    isString(value.content, 50_000)
  );
}

export function isGenerateRequest(value: unknown): value is GenerateRequest {
  if (!isObject(value)) return false;

  if (value.mode === "synthesis") {
    return (
      Array.isArray(value.sources) &&
      value.sources.length >= 1 &&
      value.sources.length <= 8 &&
      value.sources.every(isSource) &&
      isString(value.workingTitle, 500) &&
      isString(value.audience, 2_000) &&
      isString(value.angle, 2_000) &&
      ["strict", "balanced", "adaptive"].includes(String(value.fidelity)) &&
      isNumberInRange(value.commentaryRatio, 0, 60) &&
      isStringArray(value.commentaryAspects) &&
      ["full_translation", "selective_translation", "evidence_extraction"].includes(String(value.sourceTreatment)) &&
      ["vcci_numeric", "apa7", "harvard", "chicago_author_date", "chicago-author-date", "ieee", "vancouver", "footnote"].includes(String(value.citationStyle)) &&
      isNumberInRange(value.targetLength, 500, 5_000)
    );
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
