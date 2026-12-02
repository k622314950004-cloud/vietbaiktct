import { NextResponse } from "next/server";
import { getAiProvider } from "@/lib/ai/provider";
import { isGenerateRequest } from "@/lib/ai/validation";

export const runtime = "nodejs";
export const maxDuration = 180;

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();

    if (!isGenerateRequest(body)) {
      return NextResponse.json(
        { error: "Brief đầu ra không hợp lệ hoặc còn thiếu thông tin." },
        { status: 400 },
      );
    }

    const maxInputChars = Number(process.env.MAX_INPUT_CHARS || 100_000);
    if (JSON.stringify(body).length > maxInputChars) {
      return NextResponse.json(
        { error: "Nội dung vượt quá giới hạn đầu vào của hệ thống." },
        { status: 413 },
      );
    }

    const provider = getAiProvider();
    const result = await provider.plan(body);
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Không thể lập chiến lược biên tập.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
