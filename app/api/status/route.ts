import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export function GET() {
  const provider = process.env.AI_PROVIDER?.toLowerCase() || "mock";
  const live = provider !== "mock";
  return NextResponse.json({
    provider,
    live,
    configured: live ? Boolean(process.env.AI_API_KEY || process.env.OPENAI_API_KEY) : true,
    model: live ? process.env.AI_MODEL_DEFAULT || "gpt-5.6-sol" : "Mock provider",
    reviewModel: live ? process.env.AI_REVIEW_MODEL || process.env.AI_MODEL_DEFAULT || "gpt-5.6-sol" : "Mock provider",
    reasoningEffort: live ? process.env.AI_REASONING_EFFORT || "xhigh" : "n/a",
    responseStorage: false,
    requestTimeoutMs: Number(process.env.AI_TIMEOUT_MS || 270_000),
    functionMaxDurationSeconds: 300,
    sourceDiscovery: {
      enabled: live && (process.env.AI_WEB_SEARCH_ENABLED || "true").toLowerCase() !== "false",
      model: live ? process.env.AI_DISCOVERY_MODEL || process.env.AI_MODEL_DEFAULT || "gpt-5.6-sol" : null,
    },
    trendingTopics: {
      enabled: live && (process.env.AI_WEB_SEARCH_ENABLED || "true").toLowerCase() !== "false",
      model: live ? process.env.AI_DISCOVERY_MODEL || process.env.AI_MODEL_DEFAULT || "gpt-5.6-sol" : null,
      windowHours: 12,
    },
  });
}
