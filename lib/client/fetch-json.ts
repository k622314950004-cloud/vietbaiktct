export type ApiErrorBody = {
  error?: string;
  code?: string;
  retryable?: boolean;
  requestId?: string;
  stage?: "research" | "writing" | "review" | "planning" | "request";
};

export async function fetchJson<T>(input: RequestInfo | URL, init?: RequestInit) {
  const response = await fetch(input, init);
  const raw = await response.text();
  let data: T | ApiErrorBody;

  try {
    data = raw ? JSON.parse(raw) as T | ApiErrorBody : {};
  } catch {
    const platformTimeout = response.status === 504 || raw.includes("FUNCTION_INVOCATION_TIMEOUT");
    data = {
      error: platformTimeout
        ? "Vercel đã ngắt lượt xử lý sau giới hạn tối đa 5 phút. Hãy thử lại với brief ngắn hơn hoặc mức reasoning thấp hơn."
        : "Máy chủ trả về dữ liệu không hợp lệ. Hãy thử lại.",
      code: platformTimeout ? "VERCEL_FUNCTION_TIMEOUT" : "INVALID_SERVER_RESPONSE",
      retryable: true,
    };
  }

  return { response, data };
}
