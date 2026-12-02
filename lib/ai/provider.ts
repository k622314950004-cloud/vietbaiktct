import { MockAiProvider } from "./mock-provider";
import type { AiProvider } from "./types";

export function getAiProvider(): AiProvider {
  const provider = process.env.AI_PROVIDER?.toLowerCase() || "mock";

  if (provider === "mock") {
    return new MockAiProvider();
  }

  throw new Error(
    `AI_PROVIDER=${provider} chưa được triển khai. Hãy thêm provider phía server trước khi sử dụng API thật.`,
  );
}
