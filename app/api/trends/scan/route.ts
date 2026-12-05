import { NextResponse } from "next/server";
import { scanTrendingTopics } from "@/lib/ai/trend-discovery";
import { isTrendWindowHours } from "@/lib/ai/types";
import { enforceRateLimit } from "@/lib/server/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 300;

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, "trend-scan", 10);
  if (limited) return limited;
  try {
    const body = await request.json() as { limit?: unknown; windowHours?: unknown };
    const limit = typeof body.limit === "number" ? body.limit : 5;
    if (!Number.isInteger(limit) || limit < 1 || limit > 5) return NextResponse.json({ error: "Số chủ đề phải từ 1 đến 5." }, { status: 400 });
    const windowHours = body.windowHours === undefined ? 12 : body.windowHours;
    if (!isTrendWindowHours(windowHours)) return NextResponse.json({ error: "Cửa sổ xu hướng phải là 12 giờ, 7 ngày hoặc 21 ngày." }, { status: 400 });
    return NextResponse.json(await scanTrendingTopics(limit, windowHours));
  } catch (error) {
    const code = error instanceof Error ? error.message : "TREND_SCAN_FAILED";
    const status = code.includes("RATE_LIMITED") ? 429 : code.includes("NOT_CONFIGURED") || code.includes("DISABLED") || code.includes("UNSUPPORTED") ? 503 : code.includes("TIMEOUT") ? 504 : 500;
    const messages: Record<string, string> = {
      TREND_SCAN_DISABLED: "Radar chủ đề đang tắt.", TREND_SCAN_NOT_CONFIGURED: "Radar chủ đề chưa được cấu hình.",
      TREND_SCAN_UNSUPPORTED: "Gateway hiện không hỗ trợ web search.", TREND_SCAN_RATE_LIMITED: "Tạm vượt giới hạn quét tin. Hãy thử lại sau.",
      TREND_SCAN_TIMEOUT: "Quét xu hướng mất quá nhiều thời gian.", TREND_SCAN_INVALID_RESPONSE: "Dịch vụ radar trả dữ liệu không hợp lệ.", TREND_SCAN_FAILED: "Không thể quét xu hướng lúc này.",
    };
    return NextResponse.json({ error: messages[code] || "Không thể quét xu hướng lúc này.", code }, { status });
  }
}
