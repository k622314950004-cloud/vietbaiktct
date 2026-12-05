import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";

function errorStage(message: string) {
  if (/research|nghiên cứu nguồn/i.test(message)) return "research";
  if (/editorial_article/i.test(message)) return "writing";
  if (/editorial_review/i.test(message)) return "review";
  if (/editorial_strategy/i.test(message)) return "planning";
  return "request";
}

function stageLabel(stage: string) {
  if (stage === "research") return "nghiên cứu nguồn";
  if (stage === "writing") return "viết bài";
  if (stage === "review") return "hậu kiểm";
  if (stage === "planning") return "lập chiến lược";
  return "xử lý yêu cầu";
}

export function aiErrorResponse(error: unknown, fallbackMessage: string) {
  const message = error instanceof Error ? error.message : fallbackMessage;
  const requestId = randomUUID().slice(0, 12);
  const stage = errorStage(message);
  const details = { requestId, stage };
  const code = message.split(":", 1)[0] || "AI_REQUEST_FAILED";
  console.error("[ai.request.failed]", { requestId, stage, code });

  if (message.startsWith("MODEL_API_TIMEOUT")) {
    return NextResponse.json(
      {
        error: `Bước ${stageLabel(stage)} vượt quá thời gian chờ. Bạn có thể thử lại; hệ thống đã cấp ngân sách riêng cho từng bước dài.`,
        code: "MODEL_API_TIMEOUT",
        retryable: true,
        ...details,
      },
      { status: 504 },
    );
  }

  if (message.startsWith("MODEL_API_RATE_LIMITED")) {
    return NextResponse.json(
      { error: "API đang quá tải hoặc vượt giới hạn tạm thời. Hãy thử lại sau.", code: "MODEL_API_RATE_LIMITED", retryable: true, ...details },
      { status: 429 },
    );
  }

  if (message.startsWith("MODEL_API_AUTH_ERROR") || message.startsWith("AI_API_KEY")) {
    return NextResponse.json(
      { error: "API key phía máy chủ chưa hợp lệ hoặc chưa được cấu hình cho môi trường này.", code: "AI_NOT_CONFIGURED", retryable: false, ...details },
      { status: 503 },
    );
  }

  if (message.startsWith("AI_WEB_SEARCH_DISABLED")) {
    return NextResponse.json(
      { error: "Chế độ viết mới cần web search nhưng chức năng này đang tắt ở máy chủ.", code: "AI_WEB_SEARCH_DISABLED", retryable: false, ...details },
      { status: 503 },
    );
  }

  if (message.startsWith("MODEL_API_INPUT_TOO_LARGE")) {
    return NextResponse.json(
      { error: `Dữ liệu ở bước ${stageLabel(stage)} vượt giới hạn đầu vào của gateway. Hệ thống đã tự thu gọn research; hãy thử lại hoặc rút ngắn phần ghi chú bắt buộc.`, code: "MODEL_API_INPUT_TOO_LARGE", retryable: true, ...details },
      { status: 413 },
    );
  }

  if (message.startsWith("MODEL_API_UNAVAILABLE")) {
    return NextResponse.json(
      { error: `Dịch vụ AI tạm thời không khả dụng ở bước ${stageLabel(stage)}. Hãy thử lại sau.`, code: "MODEL_API_UNAVAILABLE", retryable: true, ...details },
      { status: 503 },
    );
  }

  if (message.startsWith("INVALID_MODEL_OUTPUT")) {
    return NextResponse.json(
      { error: `Mô hình trả về dữ liệu chưa đúng cấu trúc ở bước ${stageLabel(stage)}. Hãy thử lại.`, code: "INVALID_MODEL_OUTPUT", retryable: true, ...details },
      { status: 502 },
    );
  }

  if (message.startsWith("MODEL_API_ERROR")) {
    return NextResponse.json(
      { error: `Gateway AI từ chối yêu cầu ở bước ${stageLabel(stage)}. Hãy thử lại; nếu lỗi lặp lại, dùng mã yêu cầu ${requestId} để đối chiếu log.`, code: "MODEL_API_BAD_RESPONSE", retryable: true, ...details },
      { status: 502 },
    );
  }

  return NextResponse.json(
    { error: `${fallbackMessage} Mã yêu cầu: ${requestId}.`, code: "AI_REQUEST_FAILED", retryable: true, ...details },
    { status: 500 },
  );
}
