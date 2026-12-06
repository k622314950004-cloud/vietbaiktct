import { NextResponse } from "next/server";
import { TREND_WINDOW_HOURS } from "@/lib/ai/types";
import { EDITORIAL_PROMPT_VERSION } from "@/lib/ai/editorial-style";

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
    reviewEnabled: live && (process.env.AI_EDITORIAL_REVIEW_ENABLED || "true").toLowerCase() !== "false",
    reviewReasoningEffort: live ? process.env.AI_REVIEW_REASONING_EFFORT || "low" : "n/a",
    reviewPromptVersion: EDITORIAL_PROMPT_VERSION,
    workflow: {
      mode: "senior_policy_advisory",
      synthesisEnabled: false,
      ipeRetrieval: true,
    },
    reasoningEffort: live ? process.env.AI_REASONING_EFFORT || "xhigh" : "n/a",
    responseStorage: false,
    requestTimeoutMs: Number(process.env.AI_TIMEOUT_MS || 270_000),
    reviewTimeoutMs: Number(process.env.AI_REVIEW_TIMEOUT_MS || process.env.AI_TIMEOUT_MS || 270_000),
    functionMaxDurationSeconds: 300,
    sourceDiscovery: {
      enabled: live && (process.env.AI_WEB_SEARCH_ENABLED || "true").toLowerCase() !== "false",
      model: live ? process.env.AI_DISCOVERY_MODEL || process.env.AI_MODEL_DEFAULT || "gpt-5.6-sol" : null,
    },
    originalResearch: {
      enabled: live && (process.env.AI_WEB_SEARCH_ENABLED || "true").toLowerCase() !== "false",
      model: live ? process.env.AI_DISCOVERY_MODEL || process.env.AI_MODEL_DEFAULT || "gpt-5.6-sol" : null,
      writerReasoningEffort: live ? process.env.AI_ORIGINAL_WRITER_REASONING_EFFORT || process.env.AI_REASONING_EFFORT || "xhigh" : "n/a",
      strategy: "adaptive",
      timeoutMs: Number(process.env.AI_ORIGINAL_RESEARCH_TIMEOUT_MS || process.env.AI_TIMEOUT_MS || 270_000),
      maxRounds: Number(process.env.AI_ORIGINAL_RESEARCH_MAX_ROUNDS || 6),
      safetyMax: Number(process.env.AI_ORIGINAL_RESEARCH_SAFETY_MAX || 80),
    },
    trendingTopics: {
      enabled: live && (process.env.AI_WEB_SEARCH_ENABLED || "true").toLowerCase() !== "false",
      model: live ? process.env.AI_DISCOVERY_MODEL || process.env.AI_MODEL_DEFAULT || "gpt-5.6-sol" : null,
      windowHours: 12,
      defaultWindowHours: 12,
      supportedWindowHours: TREND_WINDOW_HOURS,
    },
    htmlTemplate: {
      configured: true,
      source: process.env.ARTICLE_MASTER_TEMPLATE_PATH ? "custom" : "bundled",
      output: "html5",
    },
  });
}
