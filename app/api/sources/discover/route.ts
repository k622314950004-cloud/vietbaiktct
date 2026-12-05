import { NextResponse } from "next/server";
import { discoverSources } from "@/lib/ai/source-discovery";
import type { SourceDiscoveryRequest } from "@/lib/ai/types";
import { enforceRateLimit } from "@/lib/server/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 300;

function isRequest(value: unknown): value is SourceDiscoveryRequest {
  if (!value || typeof value !== "object") return false;
  const input = value as Record<string, unknown>;
  return (
    typeof input.query === "string" && input.query.trim().length >= 3 && input.query.length <= 800 &&
    (input.angle === undefined || typeof input.angle === "string") &&
    (input.audience === undefined || typeof input.audience === "string") &&
    typeof input.vietnamCount === "number" && input.vietnamCount >= 1 && input.vietnamCount <= 4 &&
    typeof input.internationalCount === "number" && input.internationalCount >= 1 && input.internationalCount <= 4 &&
    ["year", "three_years", "any"].includes(String(input.freshness)) &&
    Array.isArray(input.existingUrls) && input.existingUrls.length <= 8 && input.existingUrls.every((url) => typeof url === "string")
  );
}

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, "source-discovery", 15);
  if (limited) return limited;
  try {
    const body: unknown = await request.json();
    if (!isRequest(body)) return NextResponse.json({ error: "Yêu cầu tìm nguồn không hợp lệ." }, { status: 400 });
    if (JSON.stringify(body).length > 20_000) return NextResponse.json({ error: "Yêu cầu tìm nguồn quá dài." }, { status: 413 });
    return NextResponse.json(await discoverSources(body));
  } catch (error) {
    const code = error instanceof Error ? error.message : "SOURCE_DISCOVERY_FAILED";
    const status = code.includes("RATE_LIMITED") ? 429 : code.includes("NOT_CONFIGURED") || code.includes("DISABLED") || code.includes("UNSUPPORTED") ? 503 : code.includes("TIMEOUT") ? 504 : 500;
    const messages: Record<string, string> = {
      SOURCE_DISCOVERY_DISABLED: "Tính năng tìm nguồn đang tắt.",
      SOURCE_DISCOVERY_NOT_CONFIGURED: "Web search chưa được cấu hình.",
      SOURCE_DISCOVERY_UNSUPPORTED: "Gateway hiện không hỗ trợ web search.",
      SOURCE_DISCOVERY_RATE_LIMITED: "Tạm vượt giới hạn tìm kiếm. Hãy thử lại sau.",
      SOURCE_DISCOVERY_TIMEOUT: "Tìm nguồn mất quá nhiều thời gian. Hãy thử lại.",
      SOURCE_DISCOVERY_INVALID_RESPONSE: "Dịch vụ tìm kiếm trả dữ liệu không hợp lệ.",
      SOURCE_DISCOVERY_FAILED: "Không thể tìm nguồn lúc này.",
    };
    return NextResponse.json({ error: messages[code] || "Không thể tìm nguồn lúc này.", code }, { status });
  }
}
