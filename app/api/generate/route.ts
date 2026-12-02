import { NextResponse } from "next/server";
import { getAiProvider } from "@/lib/ai/provider";
import type { GenerateRequest } from "@/lib/ai/types";

export const runtime = "nodejs";

const isString = (value: unknown): value is string => typeof value === "string";

function isGenerateRequest(value: unknown): value is GenerateRequest {
  if (!value || typeof value !== "object") return false;
  const input = value as Record<string, unknown>;

  if (input.mode === "synthesis") {
    return (
      Array.isArray(input.sources) &&
      isString(input.audience) &&
      isString(input.angle) &&
      ["strict", "balanced", "adaptive"].includes(String(input.fidelity)) &&
      typeof input.commentaryRatio === "number" &&
      typeof input.targetLength === "number"
    );
  }

  if (input.mode === "original") {
    return (
      isString(input.topic) &&
      isString(input.thesis) &&
      isString(input.audience) &&
      isString(input.geography) &&
      isString(input.period) &&
      isString(input.articleType) &&
      Array.isArray(input.lenses) &&
      isString(input.evidenceNotes) &&
      typeof input.targetLength === "number"
    );
  }

  return false;
}

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();

    if (!isGenerateRequest(body)) {
      return NextResponse.json(
        { error: "Dữ liệu yêu cầu không hợp lệ." },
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
    const result = await provider.generate(body);
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Không thể tạo bản thảo.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
