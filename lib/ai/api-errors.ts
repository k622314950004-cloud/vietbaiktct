import { NextResponse } from "next/server";

export function aiErrorResponse(error: unknown, fallbackMessage: string) {
  const message = error instanceof Error ? error.message : fallbackMessage;

  if (message.startsWith("MODEL_API_TIMEOUT")) {
    return NextResponse.json(
      {
        error: "Yêu cầu AI vượt quá thời gian chờ của bước hiện tại. Bạn có thể thử lại; các bước dài được cấp ngân sách riêng để tận dụng tối đa thời gian xử lý.",
        code: "MODEL_API_TIMEOUT",
        retryable: true,
      },
      { status: 504 },
    );
  }

  if (message.startsWith("MODEL_API_RATE_LIMITED")) {
    return NextResponse.json(
      { error: "API đang quá tải hoặc vượt giới hạn tạm thời. Hãy thử lại sau.", code: "MODEL_API_RATE_LIMITED", retryable: true },
      { status: 429 },
    );
  }

  if (message.startsWith("MODEL_API_UNAVAILABLE")) {
    return NextResponse.json(
      { error: "Dịch vụ AI tạm thời không khả dụng. Hãy thử lại sau.", code: "MODEL_API_UNAVAILABLE", retryable: true },
      { status: 503 },
    );
  }

  if (message.startsWith("INVALID_MODEL_OUTPUT")) {
    return NextResponse.json(
      { error: "Mô hình trả về dữ liệu chưa đúng cấu trúc. Hãy thử lại.", code: "INVALID_MODEL_OUTPUT", retryable: true },
      { status: 502 },
    );
  }

  return NextResponse.json(
    { error: fallbackMessage, code: "AI_REQUEST_FAILED", retryable: true },
    { status: 500 },
  );
}
