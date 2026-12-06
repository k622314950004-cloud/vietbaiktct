import type { ArticleSection } from "./types";

export type CitationAudit = {
  status: "passed" | "warning" | "failed";
  checkedSentences: number;
  severeUncitedClaims: string[];
  possibleUncitedClaims: string[];
};

const SOURCE_MARKER = /\[R\d+(?:\s*,\s*R\d+)*\]/i;
const RECOMMENDATION_LANGUAGE = /(?:kiến nghị|đề xuất|cần|nên|ưu tiên|xem xét|khuyến nghị|giao nhiệm vụ|trong vòng|lộ trình|mục tiêu)/iu;
const CONDITIONAL_LANGUAGE = /(?:nếu|có thể|có khả năng|theo kịch bản|trong trường hợp|giả định|nên được hiểu là)/iu;
const EMPIRICAL_LANGUAGE = /(?:đã|đang|hiện nay|vừa|công bố|ban hành|áp dụng|thực thi|tăng|giảm|đạt|chiếm|ghi nhận|xuất khẩu|nhập khẩu|đầu tư|trừng phạt|thuế quan|kiểm soát xuất khẩu|ký kết|có hiệu lực)/iu;
const QUANTIFIED_CLAIM = /(?:\b\d[\d.,:/-]*\b|%|USD|EUR|VND|đồng|tỷ|triệu|nghìn|năm\s+20\d{2})/iu;
const EMPIRICAL_QUANTIFIER = /(?:%|USD|EUR|VND|đồng|tỷ|triệu|nghìn|năm\s+20\d{2}|ngày\s+\d{1,2}|tháng\s+\d{1,2}|quý\s+[ivx\d]+)/iu;

function sentences(value: string) {
  return value
    .replace(/\r/g, "")
    .split(/(?<=[.!?])\s+|\n+/u)
    .map((item) => item.replace(/^[-•>]\s*/, "").trim())
    .filter((item) => item.length >= 25);
}

function excerpt(value: string) {
  return value.length <= 220 ? value : `${value.slice(0, 217).trim()}…`;
}

export function auditCitationCoverage(sections: ArticleSection[]): CitationAudit {
  const checked = sections.flatMap((section) => sentences(section.body));
  const severeUncitedClaims: string[] = [];
  const possibleUncitedClaims: string[] = [];
  for (const sentence of checked) {
    if (SOURCE_MARKER.test(sentence)) continue;
    const withoutPlanningHorizons = sentence
      .replace(/\b\d+\s*[–-]\s*\d+\s*tháng\b/giu, "")
      .replace(/\btrong vòng\s+\d+\s*(?:ngày|tuần|tháng|năm)\b/giu, "")
      .replace(/\b(?:ngắn hạn|trung hạn|dài hạn)\s*\(?(?:\d+\s*[–-]\s*\d+\s*(?:ngày|tuần|tháng|năm))?\)?/giu, "")
      .replace(/^\s*(?:#{1,6}\s*)?\d+[.)]\s*/u, "");
    if (QUANTIFIED_CLAIM.test(withoutPlanningHorizons) && (EMPIRICAL_LANGUAGE.test(sentence) || EMPIRICAL_QUANTIFIER.test(withoutPlanningHorizons))) {
      severeUncitedClaims.push(excerpt(sentence));
      continue;
    }
    if (RECOMMENDATION_LANGUAGE.test(sentence) || CONDITIONAL_LANGUAGE.test(sentence)) continue;
    if (EMPIRICAL_LANGUAGE.test(sentence)) possibleUncitedClaims.push(excerpt(sentence));
  }
  return {
    status: severeUncitedClaims.length ? "failed" : possibleUncitedClaims.length ? "warning" : "passed",
    checkedSentences: checked.length,
    severeUncitedClaims: severeUncitedClaims.slice(0, 8),
    possibleUncitedClaims: possibleUncitedClaims.slice(0, 8),
  };
}
