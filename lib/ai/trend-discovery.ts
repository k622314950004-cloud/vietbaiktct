import { createHash } from "node:crypto";
import type { TrendCitation, TrendingTopic, TrendScanResponse, TrendWindowHours } from "./types";
import { canonicalizeUrl, domainOf, usageFrom } from "./source-discovery";

type RecordValue = Record<string, unknown>;

const trendCache = new Map<string, { expiresAt: number; value: TrendScanResponse }>();

const isRecord = (value: unknown): value is RecordValue => Boolean(value) && typeof value === "object" && !Array.isArray(value);

function publisherFromDomain(domain: string) {
  const known: Record<string, string> = {
    "reuters.com": "Reuters", "apnews.com": "Associated Press", "bloomberg.com": "Bloomberg",
    "ft.com": "Financial Times", "wto.org": "WTO", "worldbank.org": "World Bank",
    "imf.org": "IMF", "oecd.org": "OECD", "unctad.org": "UNCTAD",
    "vcci.com.vn": "VCCI", "moit.gov.vn": "Bộ Công Thương", "chinhphu.vn": "Chính phủ Việt Nam",
  };
  return Object.entries(known).find(([key]) => domain === key || domain.endsWith(`.${key}`))?.[1] || domain;
}

function parseDate(value: string, cutoff: Date, asOf: Date) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime()) || date < cutoff || date > new Date(asOf.getTime() + 10 * 60_000)) return null;
  return date.toISOString();
}

function cleanText(value: string) {
  return value
    .replace(/\[\[[^\]]+\]\(https?:\/\/[^)]+\)\]\]/gi, "")
    .replace(/\[[^\]]+\]\(https?:\/\/[^)]+\)/gi, "")
    .replace(/cite[^]*/gu, "")
    .replace(/https?:\/\/\S+/gi, "")
    .replace(/\[\(\s*\)\]/g, "")
    .replace(/\[\s*\]/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function heatScore(latest: string, sourceCount: number, vietnamAngle: string, asOf: Date, windowHours: TrendWindowHours) {
  const ageHours = Math.max(0, (asOf.getTime() - new Date(latest).getTime()) / 3_600_000);
  const freshness = Math.max(0, Math.min(1, 1 - ageHours / windowHours));
  const recency = Math.round(35 * freshness);
  const coverage = Math.min(25, 10 + sourceCount * 5);
  const authority = Math.min(20, 8 + sourceCount * 4);
  const relevance = /việt nam|vietnam|doanh nghiệp|asean/i.test(vietnamAngle) ? 20 : 12;
  return Math.min(100, recency + coverage + authority + relevance);
}

function extractTopics(payload: RecordValue, cutoff: Date, asOf: Date, limit: number, windowHours: TrendWindowHours) {
  const output = Array.isArray(payload.output) ? payload.output : [];
  const topics: TrendingTopic[] = [];
  let scannedCitationCount = 0;
  for (const item of output) {
    if (!isRecord(item) || !Array.isArray(item.content)) continue;
    for (const content of item.content) {
      if (!isRecord(content) || typeof content.text !== "string" || !Array.isArray(content.annotations)) continue;
      const fullText = content.text;
      const lines = fullText.split("\n");
      let offset = 0;
      for (const line of lines) {
        const lineStart = offset;
        const lineEnd = offset + line.length;
        offset = lineEnd + 1;
        if (!/^\[TOPIC\]\s*\|/i.test(line.trim())) continue;
        const citations: TrendCitation[] = [];
        const domains = new Set<string>();
        for (const annotation of content.annotations) {
          if (!isRecord(annotation) || annotation.type !== "url_citation" || typeof annotation.url !== "string") continue;
          const start = typeof annotation.start_index === "number" ? annotation.start_index : -1;
          if (start < lineStart || start > lineEnd) continue;
          const url = canonicalizeUrl(annotation.url);
          if (!url) continue;
          const domain = domainOf(url);
          if (domains.has(domain)) continue;
          domains.add(domain);
          scannedCitationCount += 1;
          const rawTitle = typeof annotation.title === "string" && annotation.title.trim() ? cleanText(annotation.title.trim()) : domain;
          const citationTitle = rawTitle.length > 180 ? `${rawTitle.slice(0, 177).trim()}…` : rawTitle;
          citations.push({
            id: createHash("sha256").update(url).digest("hex").slice(0, 12),
            title: citationTitle || domain,
            publisher: publisherFromDomain(domain),
            url,
            domain,
          });
        }
        if (citations.length < 2) continue;
        const fields = line.split("|").map((field) => field.trim());
        if (fields.length < 8) continue;
        const latestPublishedAt = parseDate(fields[3], cutoff, asOf);
        if (!latestPublishedAt) continue;
        const title = cleanText(fields[1]);
        const category = cleanText(fields[2]) || "Kinh tế–chính trị quốc tế";
        const regions = (fields[4] || "Toàn cầu").split(",").map((region) => region.trim()).filter(Boolean);
        const summary = cleanText(fields[5]);
        const whyItMatters = cleanText(fields[6]);
        const vietnamAngle = cleanText(fields.slice(7).join(" | "));
        if (!title || !summary || !whyItMatters) continue;
        topics.push({
          id: createHash("sha256").update(`${title}|${latestPublishedAt}`).digest("hex").slice(0, 16),
          rank: 0,
          title,
          category,
          regions,
          summary,
          whyItMatters,
          vietnamAngle,
          latestPublishedAt,
          heatScore: heatScore(latestPublishedAt, citations.length, vietnamAngle, asOf, windowHours),
          confidence: citations.length >= 3 ? "high" : "medium",
          citations,
        });
      }
    }
  }
  const unique = new Map<string, TrendingTopic>();
  for (const topic of topics.sort((a, b) => b.heatScore - a.heatScore)) {
    const key = topic.title.toLowerCase().replace(/[^a-z0-9à-ỹ]+/gi, " ").trim();
    if (!unique.has(key)) unique.set(key, topic);
  }
  return {
    topics: [...unique.values()].slice(0, limit).map((topic, index) => ({ ...topic, rank: index + 1 })),
    scannedCitationCount,
  };
}

function windowLabel(windowHours: TrendWindowHours) {
  if (windowHours === 12) return "12 giờ";
  if (windowHours === 168) return "7 ngày";
  return "21 ngày";
}

function windowFocus(windowHours: TrendWindowHours) {
  if (windowHours === 12) return "Ưu tiên sự kiện mới, tin vừa công bố và cập nhật quan trọng có khả năng tạo tác động tức thời.";
  if (windowHours === 168) return "Ưu tiên diễn biến đáng chú ý, chuỗi sự kiện đang nổi lên và thay đổi chính sách trong tuần qua.";
  return "Ưu tiên xu hướng duy trì, bước ngoặt chính sách và câu chuyện đã tích lũy đủ bằng chứng để phân tích trong 21 ngày qua.";
}

export async function scanTrendingTopics(limit: number, windowHours: TrendWindowHours = 12): Promise<TrendScanResponse> {
  const cacheKey = `${windowHours}:${limit}`;
  const cached = trendCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) return cached.value;
  if ((process.env.AI_WEB_SEARCH_ENABLED || "true").toLowerCase() === "false") throw new Error("TREND_SCAN_DISABLED");
  const apiKey = process.env.AI_API_KEY || process.env.OPENAI_API_KEY || "";
  if (!apiKey) throw new Error("TREND_SCAN_NOT_CONFIGURED");
  const baseUrl = (process.env.AI_BASE_URL || "https://api.openai.com/v1").replace(/\/+$/, "");
  const model = process.env.AI_DISCOVERY_MODEL || process.env.AI_MODEL_DEFAULT || "gpt-5.6-sol";
  const asOf = new Date();
  const cutoff = new Date(asOf.getTime() - windowHours * 3_600_000);
  const selectedWindowLabel = windowLabel(windowHours);
  const input = [
    "Bạn là radar tin tức cho tạp chí kinh tế–chính trị quốc tế tại Việt Nam.",
    `Thời điểm quét UTC: ${asOf.toISOString()}. Chỉ chọn sự kiện được đăng hoặc có cập nhật quan trọng từ ${cutoff.toISOString()} trở đi.`,
    `Đề xuất tối đa ${limit} chủ đề đáng viết nhất; nếu không đủ bằng chứng thì trả ít hơn, không bịa đủ số lượng.`,
    windowFocus(windowHours),
    "Quét các nhóm: kinh tế vĩ mô, thương mại/thuế quan, trừng phạt, chuỗi cung ứng, năng lượng, công nghệ chiến lược và địa chính trị có tác động kinh tế.",
    "Mỗi chủ đề phải có ít nhất 2 citation từ 2 domain độc lập. Ưu tiên nguồn sơ cấp, Reuters/AP/Bloomberg/FT và tổ chức quốc tế.",
    "Mỗi chủ đề viết đúng một dòng, không mở đầu/kết luận, theo mẫu:",
    "[TOPIC] | Tiêu đề sự kiện | Nhóm chủ đề | latestPublishedAt ISO-8601 | Khu vực, Khu vực | Tóm tắt 1 câu | Vì sao đáng viết 1 câu | Góc Việt Nam/doanh nghiệp 1 câu [citation 1] [citation 2]",
    `Không dùng nguồn ngoài cửa sổ ${selectedWindowLabel} làm citation xác nhận. Không đưa URL không có citation web search.`,
  ].join("\n");
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), Number(process.env.AI_TIMEOUT_MS || 270_000));
  try {
    const response = await fetch(`${baseUrl}/responses`, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        store: false,
        reasoning: { effort: process.env.AI_DISCOVERY_REASONING_EFFORT || "low" },
        max_output_tokens: 3500,
        tools: [{ type: "web_search", search_context_size: "high" }],
        tool_choice: "required",
        input: [{ role: "user", content: [{ type: "input_text", text: input }] }],
      }),
      signal: controller.signal,
    });
    const raw = await response.text();
    let payload: RecordValue = {};
    try { const parsed = JSON.parse(raw) as unknown; if (isRecord(parsed)) payload = parsed; } catch { throw new Error("TREND_SCAN_INVALID_RESPONSE"); }
    if (!response.ok) {
      if (response.status === 429) throw new Error("TREND_SCAN_RATE_LIMITED");
      if (response.status === 400 || response.status === 422) throw new Error("TREND_SCAN_UNSUPPORTED");
      throw new Error("TREND_SCAN_FAILED");
    }
    const extracted = extractTopics(payload, cutoff, asOf, limit, windowHours);
    const outputText = Array.isArray(payload.output)
      ? payload.output.flatMap((item) => isRecord(item) && Array.isArray(item.content) ? item.content : [])
        .filter(isRecord).map((item) => typeof item.text === "string" ? item.text : "").join("\n") : "";
    const warnings = [
      "Hot score phản ánh độ mới, độ phủ nguồn và mức liên quan xuyên biên giới; không phải số lượt đọc mạng xã hội.",
      "Thời điểm xuất bản do công cụ tìm kiếm tổng hợp; hãy mở citation để kiểm tra trước khi xuất bản.",
    ];
    if (!extracted.topics.length) warnings.push(`Không có chủ đề nào đủ 2 nguồn độc lập và mốc thời gian hợp lệ trong cửa sổ ${selectedWindowLabel}.`);
    const result: TrendScanResponse = {
      provider: "live",
      window: { asOf: asOf.toISOString(), cutoffAt: cutoff.toISOString(), hours: windowHours },
      topics: extracted.topics,
      scannedCitationCount: extracted.scannedCitationCount,
      warnings,
      usage: usageFrom(payload, input, outputText),
    };
    const cacheSeconds = Math.max(60, Math.min(1800, Number(process.env.TRENDING_CACHE_SECONDS || 600)));
    trendCache.set(cacheKey, { expiresAt: Date.now() + cacheSeconds * 1000, value: result });
    return result;
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") throw new Error("TREND_SCAN_TIMEOUT");
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}
