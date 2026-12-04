import { createHash } from "node:crypto";
import type {
  DiscoveredSource,
  SourceCandidateType,
  SourceDiscoveryRequest,
  SourceDiscoveryResponse,
} from "./types";

type RecordValue = Record<string, unknown>;

const TRACKING_PARAMS = new Set([
  "utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content",
  "gclid", "fbclid", "mc_cid", "mc_eid", "ref", "source",
]);

const PRIMARY_DOMAINS = [
  "wto.org", "worldbank.org", "imf.org", "oecd.org", "unctad.org", "un.org",
  "chinhphu.vn", "moit.gov.vn", "mof.gov.vn", "mpi.gov.vn", "gso.gov.vn",
  "vcci.com.vn", "customs.gov.vn", "sbv.gov.vn", "vbpl.vn",
];

const isRecord = (value: unknown): value is RecordValue =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);

export function canonicalizeUrl(raw: string) {
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" || url.username || url.password) return null;
    if (url.hostname === "localhost" || /^127\.|^10\.|^192\.168\.|^169\.254\./.test(url.hostname)) return null;
    for (const key of [...url.searchParams.keys()]) {
      if (TRACKING_PARAMS.has(key.toLowerCase()) || key.toLowerCase().startsWith("utm_")) {
        url.searchParams.delete(key);
      }
    }
    url.hash = "";
    return url.toString().replace(/\/$/, "");
  } catch {
    return null;
  }
}

export function domainOf(url: string) {
  return new URL(url).hostname.replace(/^www\./, "");
}

function inferType(domain: string, rawType: string): SourceCandidateType {
  const normalized = rawType.trim().toLowerCase();
  const allowed: SourceCandidateType[] = ["official", "international_org", "research", "law_firm", "news", "unknown"];
  if (allowed.includes(normalized as SourceCandidateType)) return normalized as SourceCandidateType;
  if (PRIMARY_DOMAINS.some((item) => domain === item || domain.endsWith(`.${item}`))) {
    return ["wto.org", "worldbank.org", "imf.org", "oecd.org", "unctad.org", "un.org"].some((item) => domain.endsWith(item))
      ? "international_org"
      : "official";
  }
  if (/\.gov\.|\.gov$|\.edu\.|\.edu$|\.ac\./.test(domain)) return "official";
  return "unknown";
}

function scoreSource(domain: string, type: SourceCandidateType, publishedAt: string | null) {
  let score = 62;
  const reasons = ["URL được trả về trực tiếp từ công cụ web search"];
  if (PRIMARY_DOMAINS.some((item) => domain === item || domain.endsWith(`.${item}`))) {
    score += 25;
    reasons.push("Thuộc cơ quan chính thức hoặc tổ chức quốc tế ưu tiên");
  } else if (type === "official" || type === "international_org") {
    score += 20;
    reasons.push("Được phân loại là nguồn sơ cấp/chính thức");
  } else if (type === "research") {
    score += 14;
    reasons.push("Nguồn nghiên cứu có khả năng truy vết");
  } else if (type === "law_firm") {
    score += 9;
    reasons.push("Nguồn chuyên môn hữu ích để diễn giải chính sách");
  } else if (type === "news") {
    score += 4;
    reasons.push("Nguồn báo chí dùng để bổ sung bối cảnh");
  }
  if (publishedAt) {
    score += 5;
    reasons.push("Có ngày xuất bản rõ ràng");
  }
  return { score: Math.min(98, score), reasons };
}

export function usageFrom(payload: RecordValue, input: string, output: string) {
  const usage = isRecord(payload.usage) ? payload.usage : {};
  const inputTokens = typeof usage.input_tokens === "number" ? usage.input_tokens : Math.ceil(input.length / 3.5);
  const outputTokens = typeof usage.output_tokens === "number" ? usage.output_tokens : Math.ceil(output.length / 3.5);
  return {
    inputTokens,
    outputTokens,
    totalTokens: typeof usage.total_tokens === "number" ? usage.total_tokens : inputTokens + outputTokens,
    estimated: !(typeof usage.input_tokens === "number" && typeof usage.output_tokens === "number"),
  };
}

function extractCandidates(payload: RecordValue, existingUrls: Set<string>) {
  const candidates: DiscoveredSource[] = [];
  const seen = new Set<string>();
  const output = Array.isArray(payload.output) ? payload.output : [];
  for (const item of output) {
    if (!isRecord(item) || !Array.isArray(item.content)) continue;
    for (const content of item.content) {
      if (!isRecord(content) || typeof content.text !== "string" || !Array.isArray(content.annotations)) continue;
      const fullText = content.text;
      for (const annotation of content.annotations) {
        if (!isRecord(annotation) || annotation.type !== "url_citation" || typeof annotation.url !== "string") continue;
        const url = canonicalizeUrl(annotation.url);
        if (!url || seen.has(url) || existingUrls.has(url)) continue;
        const domain = domainOf(url);
        const start = typeof annotation.start_index === "number" ? annotation.start_index : 0;
        const lineStart = fullText.lastIndexOf("\n", start - 1) + 1;
        const nextBreak = fullText.indexOf("\n", start);
        const lineEnd = nextBreak >= 0 ? nextBreak : fullText.length;
        const line = fullText.slice(lineStart, lineEnd).trim();
        const fields = line.split("|").map((part) => part.trim());
        const scope = /^\[?VIETNAM\]?/i.test(fields[0] || "") || domain.endsWith(".vn")
          ? "vietnam"
          : "international";
        const publisher = fields[1] || domain;
        const sourceType = inferType(domain, fields[2] || "unknown");
        const language = /(^|\b)vi(\b|$)/i.test(fields[3] || "") ? "vi" : /(^|\b)en(\b|$)/i.test(fields[3] || "") ? "en" : "other";
        const dateValue = /^\d{4}-\d{2}-\d{2}$/.test(fields[4] || "") ? fields[4] : null;
        const role = fields[5] || (scope === "vietnam" ? "Bối cảnh Việt Nam" : "Nguồn đối chiếu quốc tế");
        const relevance = fields.slice(6).join(" | ") || line || "Nguồn liên quan do AI tìm thấy";
        const reliability = scoreSource(domain, sourceType, dateValue);
        const title = typeof annotation.title === "string" && annotation.title.trim()
          ? annotation.title.trim()
          : domain;
        candidates.push({
          id: createHash("sha256").update(url).digest("hex").slice(0, 16),
          scope,
          title,
          publisher,
          url,
          domain,
          publishedAt: dateValue,
          language,
          snippet: relevance,
          relevance,
          role,
          sourceType,
          reliabilityScore: reliability.score,
          reliabilityReasons: reliability.reasons,
        });
        seen.add(url);
      }
    }
  }
  return candidates;
}

export async function discoverSources(request: SourceDiscoveryRequest): Promise<SourceDiscoveryResponse> {
  if ((process.env.AI_WEB_SEARCH_ENABLED || "true").toLowerCase() === "false") {
    throw new Error("SOURCE_DISCOVERY_DISABLED");
  }
  const apiKey = process.env.AI_API_KEY || process.env.OPENAI_API_KEY || "";
  if (!apiKey) throw new Error("SOURCE_DISCOVERY_NOT_CONFIGURED");
  const baseUrl = (process.env.AI_BASE_URL || "https://api.openai.com/v1").replace(/\/+$/, "");
  const model = process.env.AI_DISCOVERY_MODEL || process.env.AI_MODEL_DEFAULT || "gpt-5.6-sol";
  const totalRequested = request.vietnamCount + request.internationalCount;
  const freshness = request.freshness === "year"
    ? "Ưu tiên tài liệu trong 12 tháng gần nhất."
    : request.freshness === "three_years" ? "Ưu tiên tài liệu trong 3 năm gần nhất." : "Không giới hạn thời gian nếu tài liệu nền tảng vẫn cần thiết.";
  const input = [
    "Bạn là chuyên gia nghiên cứu nguồn cho tạp chí kinh tế quốc tế tiếng Việt.",
    `Chủ đề: ${request.query}`,
    `Góc phân tích: ${request.angle || "Hàm ý kinh tế, thương mại và chính sách"}`,
    `Độc giả: ${request.audience || "Doanh nghiệp và nhà hoạch định chính sách Việt Nam"}`,
    freshness,
    `Tìm đúng ${request.vietnamCount} nguồn Việt Nam và ${request.internationalCount} nguồn quốc tế.`,
    "Ưu tiên nguồn sơ cấp: chính phủ, bộ/ngành, VCCI, WTO, World Bank, IMF, OECD, UNCTAD; sau đó mới tới nghiên cứu, hãng luật và báo chí uy tín.",
    "Mỗi nguồn phải xuất hiện trên đúng một dòng, kết thúc bằng citation của web search, theo mẫu:",
    "[VIETNAM hoặc INTERNATIONAL] | Publisher | official/international_org/research/law_firm/news/unknown | vi/en | YYYY-MM-DD hoặc unknown | Vai trò nguồn | Một câu giải thích mức liên quan [citation]",
    "Không viết mở đầu hay kết luận. Không đưa URL nào không có citation của web search.",
  ].join("\n");

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), Number(process.env.AI_TIMEOUT_MS || 120_000));
  try {
    const response = await fetch(`${baseUrl}/responses`, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        store: false,
        reasoning: { effort: process.env.AI_DISCOVERY_REASONING_EFFORT || "low" },
        max_output_tokens: Math.min(3500, Number(process.env.AI_MAX_OUTPUT_TOKENS || 12_000)),
        tools: [{ type: "web_search", search_context_size: process.env.AI_DISCOVERY_CONTEXT_SIZE || "medium" }],
        tool_choice: "required",
        input: [{ role: "user", content: [{ type: "input_text", text: input }] }],
      }),
      signal: controller.signal,
    });
    const raw = await response.text();
    let payload: RecordValue = {};
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (isRecord(parsed)) payload = parsed;
    } catch {
      throw new Error("SOURCE_DISCOVERY_INVALID_RESPONSE");
    }
    if (!response.ok) {
      if (response.status === 429) throw new Error("SOURCE_DISCOVERY_RATE_LIMITED");
      if (response.status === 400 || response.status === 422) throw new Error("SOURCE_DISCOVERY_UNSUPPORTED");
      throw new Error("SOURCE_DISCOVERY_FAILED");
    }
    const existingUrls = new Set(request.existingUrls.map(canonicalizeUrl).filter((value): value is string => Boolean(value)));
    const sources = extractCandidates(payload, existingUrls).slice(0, totalRequested);
    const outputText = Array.isArray(payload.output)
      ? payload.output.flatMap((item) => isRecord(item) && Array.isArray(item.content) ? item.content : [])
        .filter(isRecord).map((item) => typeof item.text === "string" ? item.text : "").join("\n")
      : "";
    const warnings = [
      "Kết quả tìm kiếm là metadata có citation; hệ thống chưa đọc toàn văn nguồn.",
      "Điểm tin cậy hỗ trợ sàng lọc, không xác nhận mọi thông tin trong nguồn là đúng.",
    ];
    if (sources.length < totalRequested) warnings.push(`Chỉ tìm thấy ${sources.length}/${totalRequested} nguồn có citation hợp lệ.`);
    return {
      provider: "live",
      sources,
      queries: [
        `${request.query} Việt Nam chính sách dữ liệu`,
        `${request.query} VCCI Bộ Công Thương`,
        `${request.query} WTO World Bank OECD`,
        `${request.query} international policy trade analysis`,
      ],
      warnings,
      usage: usageFrom(payload, input, outputText),
    };
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") throw new Error("SOURCE_DISCOVERY_TIMEOUT");
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}
