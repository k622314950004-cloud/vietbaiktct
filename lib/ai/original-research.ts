import type { OriginalRequest } from "./types";
import type { CitationRegistrySource } from "./citation-format";
import { canonicalizeUrl, domainOf, usageFrom } from "./source-discovery";

type RecordValue = Record<string, unknown>;

export type OriginalResearchResult = {
  sources: CitationRegistrySource[];
  notes: string;
  stopReason: "coverage_satisfied" | "saturation" | "budget_guardrail";
  usage: { inputTokens: number; outputTokens: number; totalTokens: number; estimated: boolean };
};

const isRecord = (value: unknown): value is RecordValue => Boolean(value) && typeof value === "object" && !Array.isArray(value);

const isAbortError = (value: unknown) => value instanceof Error && value.name === "AbortError";

function publisher(domain: string) {
  const known: Record<string, string> = {
    "wto.org": "WTO", "worldbank.org": "World Bank", "imf.org": "IMF", "oecd.org": "OECD",
    "unctad.org": "UNCTAD", "reuters.com": "Reuters", "apnews.com": "Associated Press",
    "vcci.com.vn": "VCCI", "moit.gov.vn": "Bộ Công Thương", "chinhphu.vn": "Chính phủ Việt Nam",
    "gso.gov.vn": "Cục Thống kê",
  };
  return Object.entries(known).find(([key]) => domain === key || domain.endsWith(`.${key}`))?.[1] || domain;
}

function inferSourceType(domain: string): CitationRegistrySource["sourceType"] {
  if (/wto\.org$|worldbank\.org$|imf\.org$|oecd\.org$|unctad\.org$/.test(domain)) return "international_org";
  if (/\.gov\.|\.gov$|chinhphu\.vn$|vcci\.com\.vn$/.test(domain)) return "official";
  if (/\.edu\.|\.edu$|\.ac\./.test(domain)) return "research";
  if (/reuters\.com$|apnews\.com$|bloomberg\.com$|ft\.com$/.test(domain)) return "news";
  return "unknown";
}

function extractText(payload: RecordValue) {
  return (Array.isArray(payload.output) ? payload.output : [])
    .flatMap((item) => isRecord(item) && Array.isArray(item.content) ? item.content : [])
    .filter(isRecord)
    .map((item) => typeof item.text === "string" ? item.text : "")
    .filter(Boolean)
    .join("\n")
    .replace(/cite[^]*/gu, "")
    .slice(0, 30_000);
}

function extractSources(payload: RecordValue) {
  const output = Array.isArray(payload.output) ? payload.output : [];
  const map = new Map<string, { title: string; line: string }>();
  for (const item of output) {
    if (!isRecord(item) || !Array.isArray(item.content)) continue;
    for (const content of item.content) {
      if (!isRecord(content) || typeof content.text !== "string" || !Array.isArray(content.annotations)) continue;
      for (const annotation of content.annotations) {
        if (!isRecord(annotation) || annotation.type !== "url_citation" || typeof annotation.url !== "string") continue;
        const url = canonicalizeUrl(annotation.url);
        if (!url || map.has(url)) continue;
        const start = typeof annotation.start_index === "number" ? annotation.start_index : 0;
        const lineStart = content.text.lastIndexOf("\n", start - 1) + 1;
        const lineEndRaw = content.text.indexOf("\n", start);
        const lineEnd = lineEndRaw >= 0 ? lineEndRaw : content.text.length;
        map.set(url, {
          title: typeof annotation.title === "string" && annotation.title.trim() ? annotation.title.trim().slice(0, 220) : domainOf(url),
          line: content.text.slice(lineStart, lineEnd).replace(/cite[^]*/gu, "").trim().slice(0, 500),
        });
      }
    }
  }
  return [...map.entries()].map(([url, value], index): CitationRegistrySource => {
    const domain = domainOf(url);
    return {
      id: `R${index + 1}`,
      title: value.title,
      publisher: publisher(domain),
      url,
      publishedAt: null,
      sourceType: inferSourceType(domain),
      note: value.line || "Nguồn được tìm thấy và trích dẫn bởi công cụ web search.",
    };
  });
}

export async function researchOriginalArticle(request: OriginalRequest): Promise<OriginalResearchResult> {
  const apiKey = process.env.AI_API_KEY || process.env.OPENAI_API_KEY || "";
  if (!apiKey) throw new Error("AI_API_KEY chưa được cấu hình ở máy chủ.");
  const baseUrl = (process.env.AI_BASE_URL || "https://api.openai.com/v1").replace(/\/+$/, "");
  const model = process.env.AI_DISCOVERY_MODEL || process.env.AI_MODEL_DEFAULT || "gpt-5.6-sol";
  const brief = [
    "Bạn là research agent cho một bài phân tích kinh tế–chính trị quốc tế tiếng Việt.",
    `Chủ đề: ${request.topic}`,
    `Luận điểm dự kiến: ${request.thesis || "Chưa xác định; cần tìm bằng chứng hai chiều"}`,
    `Phạm vi: ${request.geography}; thời kỳ: ${request.period}; độc giả: ${request.audience}.`,
    `Ghi chú bằng chứng: ${request.evidenceNotes || "Không có"}`,
    "Không có hạn mức nguồn biên tập cố định. Ưu tiên nguồn sơ cấp/chính thức, tổ chức quốc tế, nghiên cứu học thuật và nguồn tin uy tín; tránh bản sao cùng một hãng tin.",
    "Viết research memo theo từng luận điểm. Mọi dữ kiện phải có citation web search. Không bịa tác giả, số liệu hoặc URL.",
  ].join("\n");
  const roundFocuses = [
    "Nguồn quốc tế sơ cấp và dữ liệu nền: WTO, World Bank, IMF, OECD, UNCTAD, cơ quan chính phủ và nghiên cứu học thuật. Tìm bằng chứng hỗ trợ và cơ chế tác động.",
    "Nguồn Việt Nam và ASEAN: cơ quan nhà nước, VCCI, Cục Thống kê, Bộ Công Thương, nghiên cứu và dữ liệu trong nước. Tập trung vào hàm ý doanh nghiệp Việt Nam.",
    "Nguồn phản biện và rủi ro: tìm bằng chứng trái chiều, giới hạn dữ liệu, đánh đổi chính sách và kịch bản thay thế.",
    "Lấp khoảng trống bằng chứng còn lại; ưu tiên nguồn sơ cấp và không lặp lại domain/luận điểm đã có.",
    "Mở rộng kiểm chứng các luận điểm hệ trọng còn yếu bằng nguồn độc lập mới.",
    "Rà soát cuối cùng: chỉ thêm nguồn nếu cung cấp bằng chứng mới có ý nghĩa.",
  ];
  const maxRounds = Math.max(2, Math.min(8, Number(process.env.AI_ORIGINAL_RESEARCH_MAX_ROUNDS || 6)));
  const safetyMax = Math.max(10, Math.min(160, Number(process.env.AI_ORIGINAL_RESEARCH_SAFETY_MAX || 80)));
  const controller = new AbortController();
  const researchTimeoutMs = Number(process.env.AI_ORIGINAL_RESEARCH_TIMEOUT_MS || process.env.AI_TIMEOUT_MS || 270_000);
  const timeout = setTimeout(() => controller.abort(), researchTimeoutMs);
  try {
    const sourceMap = new Map<string, CitationRegistrySource>();
    const notes: string[] = [];
    let inputTokens = 0;
    let outputTokens = 0;
    let totalTokens = 0;
    let estimated = false;
    let noNewRounds = 0;
    let stopReason: OriginalResearchResult["stopReason"] = "coverage_satisfied";

    const executeRound = async (roundInput: string, contextSize: "low" | "medium") => {
      const response = await fetch(`${baseUrl}/responses`, {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          store: false,
          reasoning: { effort: process.env.AI_DISCOVERY_REASONING_EFFORT || "low" },
          max_output_tokens: Math.min(1800, Number(process.env.AI_MAX_OUTPUT_TOKENS || 12_000)),
          tools: [{ type: "web_search", search_context_size: contextSize }],
          tool_choice: "required",
          input: [{ role: "user", content: [{ type: "input_text", text: roundInput }] }],
        }),
        signal: controller.signal,
      });
      const raw = await response.text();
      if (response.status === 408 || response.status === 504 || response.status === 524) throw new Error("ROUND_TIMEOUT");
      if (response.status === 429) throw new Error("MODEL_API_RATE_LIMITED");
      if (!response.ok) throw new Error("MODEL_API_UNAVAILABLE");
      let payload: RecordValue = {};
      try { const parsed = JSON.parse(raw) as unknown; if (isRecord(parsed)) payload = parsed; } catch { throw new Error("MODEL_API_UNAVAILABLE"); }
      return payload;
    };

    for (let round = 0; round < maxRounds; round += 1) {
      const knownDomains = [...sourceMap.values()].map((source) => source.url ? domainOf(source.url) : "").filter(Boolean);
      const roundInput = [
        brief,
        `Vòng nghiên cứu ${round + 1}: ${roundFocuses[round] || "Tiếp tục lấp khoảng trống bằng chứng bằng nguồn độc lập mới; không lặp lại các luận điểm đã đủ độ phủ."}`,
        knownDomains.length ? `Các domain đã có, chỉ dùng lại khi bổ sung claim mới: ${knownDomains.join(", ")}.` : "Chưa có nguồn ở vòng trước.",
        "Trả research memo ngắn theo luận điểm; mỗi dòng dữ kiện phải kết thúc bằng citation web search.",
      ].join("\n");
      let payload: RecordValue;
      try {
        payload = await executeRound(roundInput, "medium");
      } catch (error) {
        if (isAbortError(error)) {
          if (sourceMap.size) {
            stopReason = "budget_guardrail";
            break;
          }
          throw error;
        }
        if (error instanceof Error && error.message === "ROUND_TIMEOUT") {
          try {
            payload = await executeRound(`${roundInput}\nGiảm phạm vi: chỉ giữ nguồn quan trọng nhất và trả lời thật ngắn.`, "low");
          } catch (retryError) {
            if (sourceMap.size) { stopReason = "budget_guardrail"; break; }
            throw retryError instanceof Error && retryError.message === "ROUND_TIMEOUT"
              ? new Error("MODEL_API_TIMEOUT: Nghiên cứu nguồn vượt quá thời gian chờ gateway.")
              : retryError;
          }
        } else {
          throw error;
        }
      }
      const roundNotes = extractText(payload);
      const roundSources = extractSources(payload);
      const before = sourceMap.size;
      for (const source of roundSources) {
        if (source.url && !sourceMap.has(source.url) && sourceMap.size < safetyMax) sourceMap.set(source.url, source);
      }
      const roundUsage = usageFrom(payload, roundInput, roundNotes);
      inputTokens += roundUsage.inputTokens;
      outputTokens += roundUsage.outputTokens;
      totalTokens += roundUsage.totalTokens;
      estimated ||= roundUsage.estimated;
      if (roundNotes) notes.push(`Vòng ${round + 1}:\n${roundNotes}`);
      if (sourceMap.size === before) noNewRounds += 1;
      else noNewRounds = 0;
      if (sourceMap.size >= safetyMax) { stopReason = "budget_guardrail"; break; }
      if (noNewRounds >= 2) { stopReason = "saturation"; break; }
    }

    const sources = [...sourceMap.values()].map((source, index) => ({ ...source, id: `R${index + 1}` }));
    if (!sources.length) throw new Error("INVALID_MODEL_OUTPUT: Không tìm được nguồn có citation hợp lệ.");
    return {
      sources,
      notes: notes.join("\n\n").slice(0, 60_000),
      stopReason,
      usage: { inputTokens, outputTokens, totalTokens, estimated },
    };
  } catch (error) {
    if (error instanceof Error && (error.name === "AbortError" || error.message === "ROUND_TIMEOUT")) throw new Error("MODEL_API_TIMEOUT: Nghiên cứu nguồn vượt quá thời gian chờ.");
    throw error;
  } finally { clearTimeout(timeout); }
}
