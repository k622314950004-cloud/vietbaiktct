"use client";

import {
  ArrowRight,
  BookOpenCheck,
  Bot,
  Check,
  ChevronRight,
  CircleAlert,
  Copy,
  Download,
  FileCheck2,
  FileText,
  Gauge,
  Globe2,
  Languages,
  LayoutList,
  Link2,
  LoaderCircle,
  LockKeyhole,
  Newspaper,
  PenLine,
  Plus,
  Radar,
  Save,
  Settings2,
  ShieldCheck,
  Sparkles,
  Target,
  Trash2,
  X,
} from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";
import type {
  EditorialPlan,
  EditorialMode,
  CitationStyle,
  GenerateRequest,
  GenerateResponse,
  OriginalRequest,
  SourceInput,
  DiscoveredSource,
  TrendingTopic,
  TrendScanResponse,
  SynthesisRequest,
  SourceTreatment,
  WorkflowStage,
} from "@/lib/ai/types";
import { StrategyRoom } from "@/components/strategy-room";
import { SourceDiscoveryModal } from "@/components/source-discovery-modal";
import { TrendingTopicsModal } from "@/components/trending-topics-modal";
import { fetchJson } from "@/lib/client/fetch-json";

type RunState = "idle" | "planning" | "running" | "done" | "error";
type OriginalView = "outline" | "draft";
type ProviderStatus = {
  provider: string;
  live: boolean;
  configured: boolean;
  model: string;
  reviewModel: string;
  reviewEnabled?: boolean;
  reviewReasoningEffort?: string;
  reviewPromptVersion?: string;
  reasoningEffort: string;
  responseStorage: boolean;
  requestTimeoutMs?: number;
  functionMaxDurationSeconds?: number;
  sourceDiscovery?: { enabled: boolean; model: string | null };
  originalResearch?: { enabled: boolean; model: string | null };
};

type SessionUsage = {
  input: number;
  output: number;
  total: number;
};

type HistoryItem = {
  id: string;
  mode: EditorialMode;
  title: string;
  tokens: number;
  time: string;
};

const DEFAULT_SOURCES: SourceInput[] = [
  {
    id: "source-1",
    label: "Nguồn quốc tế số 1",
    kind: "url",
    content: "",
  },
  {
    id: "source-2",
    label: "Nguồn đối chiếu số 2",
    kind: "text",
    content: "",
  },
];

const LENSES = ["Kinh tế", "Thương mại", "Chính trị", "Doanh nghiệp", "Việt Nam"];
const CITATION_STYLES: Array<{ value: CitationStyle; label: string }> = [
  { value: "apa7", label: "APA 7" },
  { value: "harvard", label: "Harvard" },
  { value: "chicago-author-date", label: "Chicago Author–Date" },
  { value: "ieee", label: "IEEE" },
  { value: "vancouver", label: "Vancouver" },
  { value: "footnote", label: "Chicago chú thích" },
];

const SYNTHESIS_STEPS = ["Yêu cầu", "Chiến lược", "Đề cương", "Bản thảo", "Kiểm định"];
const ORIGINAL_STEPS = ["Yêu cầu", "Chiến lược", "Đề cương", "Bản thảo", "Kiểm định"];
const TREND_PERIODS: Record<TrendScanResponse["window"]["hours"], string> = {
  12: "Diễn biến 12 giờ qua và triển vọng ngắn hạn",
  168: "Diễn biến 7 ngày qua và triển vọng ngắn hạn",
  504: "Diễn biến 21 ngày qua và triển vọng ngắn–trung hạn",
};
const STAGE_LABELS: Record<WorkflowStage, string> = {
  brief: "Yêu cầu đầu ra",
  strategy: "Chiến lược biên tập",
  outline: "Đề cương bài viết",
  draft: "Bản thảo",
  review: "Kiểm định",
};

function classNames(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(" ");
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("vi-VN").format(value);
}

function hasReadableSource(sources: SourceInput[]) {
  return sources.some((source) => {
    const content = source.content.trim();
    return content && !/^https?:\/\/\S+$/i.test(content);
  });
}

async function generateDraft(payload: GenerateRequest): Promise<GenerateResponse> {
  const { response, data } = await fetchJson<GenerateResponse>("/api/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok || !("title" in data)) {
    const message = "error" in data && data.error ? data.error : "Không thể tạo bản thảo.";
    const requestId = "requestId" in data ? data.requestId : undefined;
    throw new Error(requestId && !message.includes(requestId) ? `${message} Mã yêu cầu: ${requestId}.` : message);
  }

  return data;
}

async function planStrategy(payload: GenerateRequest): Promise<EditorialPlan> {
  const { response, data } = await fetchJson<EditorialPlan>("/api/plan", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok || !("formatOptions" in data)) {
    throw new Error("error" in data && data.error ? data.error : "Không thể đề xuất chiến lược.");
  }
  return data;
}

export function EditorialStudio() {
  const [mode, setMode] = useState<EditorialMode>("synthesis");
  const [sources, setSources] = useState<SourceInput[]>(DEFAULT_SOURCES);
  const [synthesisTitle, setSynthesisTitle] = useState("");
  const [synthesisAngle, setSynthesisAngle] = useState("Tác động và hàm ý đối với Việt Nam");
  const [fidelity, setFidelity] = useState<SynthesisRequest["fidelity"]>("balanced");
  const [commentaryRatio, setCommentaryRatio] = useState(35);
  const [commentaryAspects, setCommentaryAspects] = useState<string[]>(["Hàm ý cho Việt Nam & ASEAN", "Thương mại, đầu tư & chuỗi cung ứng"]);
  const [sourceTreatment, setSourceTreatment] = useState<SourceTreatment>("selective_translation");
  const [synthesisCitationStyle, setSynthesisCitationStyle] = useState<CitationStyle>("apa7");
  const [synthesisLength, setSynthesisLength] = useState(1400);
  const [synthesisAudience, setSynthesisAudience] = useState("Lãnh đạo doanh nghiệp và độc giả quan tâm kinh tế quốc tế");
  const [synthesisState, setSynthesisState] = useState<RunState>("idle");
  const [synthesisResult, setSynthesisResult] = useState<GenerateResponse | null>(null);
  const [synthesisPlan, setSynthesisPlan] = useState<EditorialPlan | null>(null);
  const [synthesisStage, setSynthesisStage] = useState<WorkflowStage>("brief");

  const [originalTitle, setOriginalTitle] = useState("");
  const [topic, setTopic] = useState("Tái cấu trúc thương mại toàn cầu và vị thế của Việt Nam");
  const [thesis, setThesis] = useState("");
  const [audience, setAudience] = useState("Doanh nghiệp, nhà hoạch định chính sách và độc giả chuyên ngành");
  const [geography, setGeography] = useState("Việt Nam, ASEAN và các nền kinh tế lớn");
  const [period, setPeriod] = useState("Hiện tại và triển vọng 12 tháng tới");
  const [articleType, setArticleType] = useState("Để AI đề xuất");
  const [lenses, setLenses] = useState<string[]>(["Kinh tế", "Thương mại", "Việt Nam"]);
  const [evidenceNotes, setEvidenceNotes] = useState("");
  const [originalLength, setOriginalLength] = useState(1800);
  const [originalCitationStyle, setOriginalCitationStyle] = useState<CitationStyle>("apa7");
  const [originalState, setOriginalState] = useState<RunState>("idle");
  const [originalResult, setOriginalResult] = useState<GenerateResponse | null>(null);
  const [originalView, setOriginalView] = useState<OriginalView>("outline");
  const [originalPlan, setOriginalPlan] = useState<EditorialPlan | null>(null);
  const [originalStage, setOriginalStage] = useState<WorkflowStage>("brief");

  const [usage, setUsage] = useState<SessionUsage>({ input: 0, output: 0, total: 0 });
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [apiModalOpen, setApiModalOpen] = useState(false);
  const [discoveryOpen, setDiscoveryOpen] = useState(false);
  const [trendingOpen, setTrendingOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [providerStatus, setProviderStatus] = useState<ProviderStatus>({
    provider: "mock",
    live: false,
    configured: true,
    model: "Mock provider",
    reviewModel: "Mock provider",
    reviewEnabled: false,
    reviewReasoningEffort: "n/a",
    reasoningEffort: "n/a",
    responseStorage: false,
    requestTimeoutMs: 270_000,
    functionMaxDurationSeconds: 300,
    sourceDiscovery: { enabled: false, model: null },
  });

  useEffect(() => {
    let cancelled = false;
    fetch("/api/status", { cache: "no-store" })
      .then((response) => response.json())
      .then((status: ProviderStatus) => { if (!cancelled) setProviderStatus(status); })
      .catch(() => undefined);
    return () => { cancelled = true; };
  }, []);

  const activeState = mode === "synthesis" ? synthesisState : originalState;
  const activeResult = mode === "synthesis" ? synthesisResult : originalResult;
  const activePlan = mode === "synthesis" ? synthesisPlan : originalPlan;
  const activeStage = mode === "synthesis" ? synthesisStage : originalStage;
  const currentTitle = mode === "synthesis"
    ? synthesisPlan?.selectedTitle || synthesisTitle || "Bài tổng hợp mới"
    : originalPlan?.selectedTitle || originalTitle || topic || "Bài viết mới";

  const activeStep = useMemo(() => {
    const stageIndex: Record<WorkflowStage, number> = {
      brief: 0,
      strategy: 1,
      outline: 2,
      draft: 3,
      review: 4,
    };
    return stageIndex[activeStage];
  }, [activeStage]);

  const showNotice = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 2600);
  };

  const addTokenUsage = (usageItem: GenerateResponse["usage"]) => {
    setUsage((current) => ({
      input: current.input + usageItem.inputTokens,
      output: current.output + usageItem.outputTokens,
      total: current.total + usageItem.totalTokens,
    }));
  };

  const addUsage = (result: GenerateResponse) => {
    addTokenUsage(result.usage);
    setHistory((current) => [
      {
        id: result.id,
        mode: result.mode,
        title: result.title,
        tokens: result.usage.totalTokens,
        time: new Intl.DateTimeFormat("vi-VN", {
          hour: "2-digit",
          minute: "2-digit",
        }).format(new Date()),
      },
      ...current,
    ].slice(0, 4));
  };

  const synthesisPayload = (approvedPlan?: EditorialPlan): SynthesisRequest => ({
    mode: "synthesis",
    sources,
    workingTitle: synthesisTitle,
    audience: synthesisAudience,
    angle: synthesisAngle,
    fidelity,
    commentaryRatio: approvedPlan?.intensity ?? commentaryRatio,
    commentaryAspects: approvedPlan?.selectedAspects ?? commentaryAspects,
    sourceTreatment: approvedPlan?.sourceTreatment ?? sourceTreatment,
    citationStyle: synthesisCitationStyle,
    targetLength: synthesisLength,
    approvedPlan,
  });

  const originalPayload = (approvedPlan?: EditorialPlan): OriginalRequest => ({
    mode: "original",
    workingTitle: originalTitle,
    topic,
    thesis,
    audience,
    geography,
    period,
    articleType,
    lenses,
    evidenceNotes,
    citationStyle: originalCitationStyle,
    autoResearch: true,
    targetLength: originalLength,
    approvedPlan,
  });

  const requestSynthesisPlan = async () => {
    if (!sources.some((source) => source.content.trim())) {
      setError("Hãy dán nội dung hoặc mô tả ít nhất một nguồn trước khi lập chiến lược.");
      return;
    }
    setSynthesisState("planning");
    setError("");
    try {
      const plan = await planStrategy(synthesisPayload());
      setSynthesisPlan(plan);
      setSynthesisStage("strategy");
      setSynthesisState("idle");
      addTokenUsage(plan.usage);
      showNotice("AI planner đã đề xuất chiến lược biên tập");
    } catch (caught) {
      setSynthesisState("error");
      setError(caught instanceof Error ? caught.message : "Không thể đề xuất chiến lược.");
    }
  };

  const requestOriginalPlan = async () => {
    setOriginalState("planning");
    setError("");
    try {
      const plan = await planStrategy(originalPayload());
      setOriginalPlan(plan);
      setOriginalStage("strategy");
      setOriginalState("idle");
      addTokenUsage(plan.usage);
      showNotice("AI planner đã đề xuất chiến lược biên tập");
    } catch (caught) {
      setOriginalState("error");
      setError(caught instanceof Error ? caught.message : "Không thể đề xuất chiến lược.");
    }
  };

  const runSynthesis = async () => {
    if (!synthesisPlan) return;
    if (!hasReadableSource(sources)) {
      setError("Các nguồn AI tìm thấy mới chỉ có metadata/URL. Hãy dán ít nhất một trích đoạn hoặc nội dung nguồn trước khi tạo bản thảo.");
      setSynthesisStage("brief");
      return;
    }
    setSynthesisState("running");
    setError("");
    try {
      const result = await generateDraft(synthesisPayload(synthesisPlan));
      setSynthesisResult(result);
      setSynthesisState("done");
      setSynthesisStage("draft");
      addUsage(result);
      showNotice("Đã tạo bản tổng hợp");
    } catch (caught) {
      setSynthesisState("error");
      setError(caught instanceof Error ? caught.message : "Không thể tạo bản thảo.");
    }
  };

  const runOriginal = async () => {
    if (!originalPlan) return;
    if (!providerStatus.configured) {
      setOriginalState("error");
      setError("Live API chưa được cấu hình trên máy chủ nên chưa thể tự nghiên cứu và viết bài mới.");
      return;
    }
    if (providerStatus.originalResearch?.enabled === false) {
      setOriginalState("error");
      setError("Web search đang tắt trên máy chủ. Hãy bật AI_WEB_SEARCH_ENABLED để dùng chế độ viết mới.");
      return;
    }
    setOriginalState("running");
    setOriginalView("outline");
    setError("");
    try {
      const result = await generateDraft(originalPayload(originalPlan));
      setOriginalResult(result);
      setOriginalState("done");
      setOriginalStage("outline");
      addUsage(result);
      showNotice("Đề cương mô phỏng đã sẵn sàng");
    } catch (caught) {
      setOriginalState("error");
      setError(caught instanceof Error ? caught.message : "Không thể tạo đề cương.");
    }
  };

  const updateSource = (id: string, patch: Partial<SourceInput>) => {
    setSources((current) => current.map((source) => (source.id === id ? { ...source, ...patch } : source)));
  };

  const addSource = () => {
    setSources((current) => [
      ...current,
      {
        id: `source-${Date.now()}`,
        label: `Nguồn tham khảo số ${current.length + 1}`,
        kind: "url",
        content: "",
      },
    ]);
  };

  const importDiscoveredSources = (discovered: DiscoveredSource[]) => {
    setSources((current) => {
      const existing = new Set(current.map((source) => source.content.trim()).filter(Boolean));
      const retained = current.filter((source) => source.content.trim() || !/^Nguồn (quốc tế|đối chiếu)/.test(source.label));
      const additions: SourceInput[] = discovered
        .filter((source) => !existing.has(source.url))
        .slice(0, Math.max(0, 8 - retained.length))
        .map((source) => ({
          id: `discovered-${source.id}`,
          label: source.title,
          kind: "url",
          content: source.url,
          origin: "discovery",
          scope: source.scope,
          publisher: source.publisher,
          sourceType: source.sourceType,
          snippet: source.snippet,
          reliabilityScore: source.reliabilityScore,
        }));
      return [...retained, ...additions];
    });
    setDiscoveryOpen(false);
    showNotice(`Đã thêm ${discovered.length} nguồn AI đề xuất vào brief`);
  };

  const applyTrendingTopic = (trend: TrendingTopic, targetMode: EditorialMode, trendWindow: TrendScanResponse["window"]) => {
    setMode(targetMode);
    if (targetMode === "synthesis") {
      setSynthesisTitle(trend.title);
      setSynthesisAngle(trend.vietnamAngle || trend.whyItMatters);
      setSynthesisStage("brief");
      setSynthesisPlan(null);
      setSynthesisResult(null);
      setSources((current) => {
        const retained = current.filter((source) => source.content.trim() && !/^https?:\/\/\S+$/i.test(source.content.trim()));
        const existing = new Set(retained.map((source) => source.content));
        const additions: SourceInput[] = trend.citations
          .filter((citation) => !existing.has(citation.url))
          .slice(0, Math.max(0, 8 - retained.length))
          .map((citation) => ({
            id: `trend-${citation.id}`,
            label: citation.title,
            kind: "url",
            content: citation.url,
            origin: "discovery",
            scope: citation.domain.endsWith(".vn") ? "vietnam" : "international",
            publisher: citation.publisher,
            sourceType: "news",
            snippet: trend.summary,
            reliabilityScore: trend.confidence === "high" ? 84 : 76,
          }));
        return [...retained, ...additions];
      });
    } else {
      setOriginalTitle(trend.title);
      setTopic(trend.title);
      setThesis(trend.vietnamAngle || trend.whyItMatters);
      setGeography(trend.regions.join(", ") || "Quốc tế và Việt Nam");
      setPeriod(TREND_PERIODS[trendWindow.hours]);
      setArticleType("Giải mã sự kiện");
      setEvidenceNotes([
        "NGUỒN GỢI Ý BAN ĐẦU TỪ RADAR — KHÔNG GIỚI HẠN PHẠM VI NGHIÊN CỨU",
        ...trend.citations.map((citation) => `${citation.publisher}: ${citation.title} — ${citation.url}`),
        "Yêu cầu agent tiếp tục tìm nguồn quốc tế, nguồn Việt Nam và bằng chứng phản biện độc lập ngoài danh sách trên.",
      ].join("\n"));
      setOriginalStage("brief");
      setOriginalPlan(null);
      setOriginalResult(null);
    }
    setTrendingOpen(false);
    setError("");
    showNotice(targetMode === "synthesis"
      ? "Đã thêm URL gợi ý; hãy dán nội dung hoặc trích đoạn trước khi tổng hợp"
      : "Đã điền chủ đề và nguồn hạt giống; AI sẽ tiếp tục tự tìm nguồn độc lập");
  };

  const removeSource = (id: string) => {
    setSources((current) => current.filter((source) => source.id !== id));
  };

  const toggleLens = (lens: string) => {
    setLenses((current) => current.includes(lens) ? current.filter((item) => item !== lens) : [...current, lens]);
  };

  const saveDraft = () => {
    const draft = {
      mode,
      schemaVersion: 2,
      synthesis: { sources, synthesisTitle, synthesisAngle, fidelity, commentaryRatio, commentaryAspects, sourceTreatment, synthesisCitationStyle, synthesisLength, synthesisAudience, synthesisStage, synthesisPlan },
      original: { originalTitle, topic, thesis, audience, geography, period, articleType, lenses, evidenceNotes, originalCitationStyle, originalLength, originalStage, originalPlan },
      savedAt: new Date().toISOString(),
    };
    localStorage.setItem("editorial-intelligence-draft", JSON.stringify(draft));
    showNotice("Đã lưu bản nháp trên trình duyệt này");
  };

  const requestMasterHtml = async () => {
    if (!activeResult) throw new Error("Chưa có bản thảo để xuất HTML.");
    const formatLabels: Record<string, string> = {
      report_digest: "Lược giải báo cáo chuyên sâu",
      multi_source_synthesis: "Tổng hợp phân tích đa nguồn",
      debate_digest: "Đối chiếu tranh luận quốc tế",
      annotated_policy_update: "Giải nghĩa cập nhật chính sách",
      policy_analysis: "Phân tích chính sách quốc tế",
      issue_explainer: "Giải mã sự kiện kinh tế–chính trị",
      scenario_analysis: "Phân tích kịch bản quốc tế",
      analytical_oped: "Bình luận kinh tế–chính trị quốc tế",
    };
    const response = await fetch("/api/export/html", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        article: activeResult,
        category: activePlan ? formatLabels[activePlan.selectedFormatId] || "Phân tích Kinh tế–Chính trị Quốc tế" : "Phân tích Kinh tế–Chính trị Quốc tế",
        author: "Ban Biên tập Kinh tế Quốc tế",
        publishedAt: new Date().toISOString(),
        keywords: activePlan?.selectedAspects?.length ? activePlan.selectedAspects : mode === "original" ? lenses : commentaryAspects,
        citationStyle: activeResult.citationStyle,
      }),
    });
    const raw = await response.text();
    if (!response.ok) {
      let errorMessage = "Không thể tạo HTML.";
      try {
        const body = JSON.parse(raw) as { error?: string };
        errorMessage = body.error || errorMessage;
      } catch { /* The route may return a non-JSON platform error. */ }
      throw new Error(errorMessage);
    }
    const disposition = response.headers.get("Content-Disposition") || "";
    const filename = disposition.match(/filename="([^"]+)"/)?.[1] || "bai-viet.html";
    return { html: raw, filename };
  };

  const copyResult = async () => {
    try {
      const { html } = await requestMasterHtml();
      await navigator.clipboard.writeText(html);
      showNotice("Đã sao chép mã HTML hoàn chỉnh");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Không thể sao chép HTML.");
    }
  };

  const downloadResult = async () => {
    try {
      const { html, filename } = await requestMasterHtml();
      const blob = new Blob([html], { type: "text/html;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = filename;
      anchor.click();
      URL.revokeObjectURL(url);
      showNotice("Đã xuất bài theo master template HTML");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Không thể xuất HTML.");
    }
  };

  return (
    <main className={classNames("app-shell", `mode-${mode}`)}>
      <AppSidebar
        mode={mode}
        setMode={setMode}
        history={history}
        onApi={() => setApiModalOpen(true)}
        onTrending={() => setTrendingOpen(true)}
        apiLive={providerStatus.live && providerStatus.configured}
      />

      <div className="app-main">
        <header className="app-header">
          <div className="document-heading">
            <span className="document-mode-icon" aria-hidden="true">
              {mode === "synthesis" ? <Languages size={17} /> : <PenLine size={17} />}
            </span>
            <div>
              <p><span>Bản nháp</span><ChevronRight size={12} />{STAGE_LABELS[activeStage]}</p>
              <h1>{currentTitle}</h1>
            </div>
          </div>

          <div className="header-actions">
            <button className="button mobile-trending-button" type="button" onClick={() => setTrendingOpen(true)} aria-label="Quét chủ đề theo 12 giờ, 7 ngày hoặc 21 ngày"><Radar size={16} /><span>Xu hướng</span></button>
            <div className="system-status">
              <span className="status-dot" />
              <span>
                <strong>{providerStatus.live && providerStatus.configured ? "Live API" : providerStatus.live ? "Thiếu API key" : "Mô phỏng"}</strong>
                <small>{providerStatus.live ? providerStatus.model : "API chưa kết nối"}</small>
              </span>
            </div>
            <button className="button button-quiet" type="button" onClick={saveDraft}>
              <Save size={16} />
              <span>Lưu nháp</span>
            </button>
            <button className="button button-outline" type="button" onClick={() => setApiModalOpen(true)}>
              <Settings2 size={16} />
              <span>API</span>
            </button>
          </div>
        </header>

        <section className="mode-selector" aria-label="Chọn quy trình biên tập">
          <button
            className={classNames("mode-tab", mode === "synthesis" && "active")}
            type="button"
            onClick={() => setMode("synthesis")}
            aria-pressed={mode === "synthesis"}
          >
            <span className="mode-number">01</span>
            <span className="mode-icon"><Languages size={22} /></span>
            <span className="mode-copy"><strong>Tổng hợp / biên dịch</strong><small>Nguồn → phân tích → bình luận</small></span>
          </button>

          <button
            className={classNames("mode-tab", mode === "original" && "active")}
            type="button"
            onClick={() => setMode("original")}
            aria-pressed={mode === "original"}
          >
            <span className="mode-number">02</span>
            <span className="mode-icon"><PenLine size={22} /></span>
            <span className="mode-copy"><strong>Viết mới hoàn toàn</strong><small>Brief → luận điểm → bản thảo</small></span>
          </button>
        </section>

        <div className="studio-grid">
        <section className="workspace">
          <WorkspaceIntro mode={mode} />
          <WorkflowSteps
            labels={mode === "synthesis" ? SYNTHESIS_STEPS : ORIGINAL_STEPS}
            activeStep={activeStep}
          />

          {mode === "synthesis" && synthesisStage === "strategy" && synthesisPlan ? (
            <StrategyRoom
              mode="synthesis"
              plan={synthesisPlan}
              onChange={(patch) => setSynthesisPlan((current) => current ? { ...current, ...patch } : current)}
              onBack={() => { setSynthesisStage("brief"); setSynthesisState("idle"); }}
              onApprove={runSynthesis}
              busy={synthesisState === "running"}
            />
          ) : mode === "synthesis" ? (
            <SynthesisWorkspace
              stage={synthesisStage}
              sources={sources}
              updateSource={updateSource}
              addSource={addSource}
              onDiscover={() => setDiscoveryOpen(true)}
              removeSource={removeSource}
              workingTitle={synthesisTitle}
              setWorkingTitle={setSynthesisTitle}
              angle={synthesisAngle}
              setAngle={setSynthesisAngle}
              fidelity={fidelity}
              setFidelity={setFidelity}
              commentaryRatio={commentaryRatio}
              setCommentaryRatio={setCommentaryRatio}
              targetLength={synthesisLength}
              setTargetLength={setSynthesisLength}
              audience={synthesisAudience}
              setAudience={setSynthesisAudience}
              citationStyle={synthesisCitationStyle}
              setCitationStyle={setSynthesisCitationStyle}
              state={synthesisState}
              result={synthesisResult}
              onPlan={requestSynthesisPlan}
            />
          ) : originalStage === "strategy" && originalPlan ? (
            <StrategyRoom
              mode="original"
              plan={originalPlan}
              onChange={(patch) => setOriginalPlan((current) => current ? { ...current, ...patch } : current)}
              onBack={() => { setOriginalStage("brief"); setOriginalState("idle"); }}
              onApprove={runOriginal}
              busy={originalState === "running"}
            />
          ) : (
            <OriginalWorkspace
              stage={originalStage}
              workingTitle={originalTitle}
              setWorkingTitle={setOriginalTitle}
              topic={topic}
              setTopic={setTopic}
              thesis={thesis}
              setThesis={setThesis}
              audience={audience}
              setAudience={setAudience}
              geography={geography}
              setGeography={setGeography}
              period={period}
              setPeriod={setPeriod}
              articleType={articleType}
              setArticleType={setArticleType}
              lenses={lenses}
              toggleLens={toggleLens}
              evidenceNotes={evidenceNotes}
              setEvidenceNotes={setEvidenceNotes}
              citationStyle={originalCitationStyle}
              setCitationStyle={setOriginalCitationStyle}
              targetLength={originalLength}
              setTargetLength={setOriginalLength}
              state={originalState}
              result={originalResult}
              view={originalView}
              setView={(view) => { setOriginalView(view); setOriginalStage(view === "draft" ? "draft" : "outline"); }}
              onPlan={requestOriginalPlan}
            />
          )}

          {error && (
            <div className="error-banner" role="alert">
              <CircleAlert size={18} />
              <span>{error}</span>
            </div>
          )}

          <footer className="workspace-footer">
            <div className="autosave-note">
              <ShieldCheck size={16} />
              API key sẽ chỉ được lưu phía máy chủ, không nằm trong trình duyệt.
            </div>
            <div className="footer-actions">
              <button className="button button-quiet" type="button" onClick={copyResult} disabled={!activeResult}>
                <Copy size={15} /> Sao chép HTML
              </button>
              <button className="button button-outline" type="button" onClick={downloadResult} disabled={!activeResult}>
                <Download size={15} /> Xuất HTML
              </button>
            </div>
          </footer>
        </section>

        <TokenSidebar
          mode={mode}
          stage={activeStage}
          state={activeState}
          usage={usage}
          providerStatus={providerStatus}
        />
        </div>
      </div>

      {apiModalOpen && <ApiModal status={providerStatus} onClose={() => setApiModalOpen(false)} />}
      {discoveryOpen && (
        <SourceDiscoveryModal
          initialQuery={synthesisTitle}
          angle={synthesisAngle}
          audience={synthesisAudience}
          existingUrls={sources.filter((source) => source.kind === "url").map((source) => source.content)}
          maxSelectable={Math.max(0, 8 - sources.filter((source) => source.content.trim()).length)}
          onClose={() => setDiscoveryOpen(false)}
          onImport={importDiscoveredSources}
        />
      )}
      {trendingOpen && <TrendingTopicsModal initialMode={mode} onClose={() => setTrendingOpen(false)} onApply={applyTrendingTopic} />}

      {notice && (
        <div className="toast" role="status">
          <Check size={17} /> {notice}
        </div>
      )}
    </main>
  );
}

function AppSidebar({
  mode,
  setMode,
  history,
  onApi,
  onTrending,
  apiLive,
}: {
  mode: EditorialMode;
  setMode: (mode: EditorialMode) => void;
  history: HistoryItem[];
  onApi: () => void;
  onTrending: () => void;
  apiLive: boolean;
}) {
  return (
    <aside className="app-sidebar">
      <div className="sidebar-brand">
        <span className="sidebar-logo" aria-hidden="true">EI</span>
        <div><strong>Editorial AI</strong><small>VCCI workspace</small></div>
      </div>

      <button className="sidebar-trending" type="button" onClick={onTrending} title="Quét chủ đề theo 12 giờ, 7 ngày hoặc 21 ngày"><span><Radar size={18} /></span><div><strong>Radar xu hướng</strong><small>12h · 7 ngày · 21 ngày</small></div><b>LIVE</b></button>

      <nav className="workflow-nav" aria-label="Không gian viết bài">
        <p className="sidebar-label">Quy trình viết</p>
        <button
          type="button"
          className={mode === "synthesis" ? "active" : ""}
          onClick={() => setMode("synthesis")}
          aria-pressed={mode === "synthesis"}
          title="Tổng hợp / biên dịch"
        >
          <span><Languages size={18} /></span>
          <div><strong>Tổng hợp / biên dịch</strong><small>Dựa trên nguồn</small></div>
          <kbd>01</kbd>
        </button>
        <button
          type="button"
          className={mode === "original" ? "active" : ""}
          onClick={() => setMode("original")}
          aria-pressed={mode === "original"}
          title="Viết mới hoàn toàn"
        >
          <span><PenLine size={18} /></span>
          <div><strong>Viết mới hoàn toàn</strong><small>Từ editorial brief</small></div>
          <kbd>02</kbd>
        </button>
      </nav>

      <section className="sidebar-library">
        <div className="sidebar-library-head"><p className="sidebar-label">Gần đây</p><span>{history.length}</span></div>
        {history.length ? (
          <ul>
            {history.slice(0, 4).map((item) => (
              <li key={item.id}>
                <span>{item.mode === "synthesis" ? "TH" : "VM"}</span>
                <div><strong>{item.title}</strong><small>{item.time} · {formatNumber(item.tokens)} token</small></div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="sidebar-empty"><FileText size={17} /><span>Bản thảo sẽ xuất hiện tại đây</span></div>
        )}
      </section>

      <button className="sidebar-api" type="button" onClick={onApi}>
        <span><Settings2 size={17} /></span>
        <div><strong>Cấu hình API</strong><small>{apiLive ? "Live provider đã kết nối" : "Đang dùng mock provider"}</small></div>
        <ChevronRight size={14} />
      </button>
    </aside>
  );
}

function WorkspaceIntro({ mode }: { mode: EditorialMode }) {
  const synthesis = mode === "synthesis";
  return (
    <div className="workspace-intro">
      <div>
        <p className="eyebrow">Phòng biên tập {synthesis ? "01" : "02"}</p>
        <h2>{synthesis ? "Biên dịch có quan điểm, tổng hợp có truy vết" : "Xây luận điểm trước, viết bản thảo sau"}</h2>
        <p>
          {synthesis
            ? "Đưa nhiều nguồn quốc tế vào một bài tiếng Việt mạch lạc, phân tách rõ nội dung gốc và bình luận biên tập."
            : "Biến một brief biên tập thành góc tiếp cận, đề cương và bài phân tích mới dành cho độc giả Việt Nam."}
        </p>
      </div>
      <div className="workspace-badge">
        {synthesis ? <Globe2 size={18} /> : <Sparkles size={18} />}
        <span>{synthesis ? "Source-led" : "Brief-led"}</span>
      </div>
    </div>
  );
}

function WorkflowSteps({ labels, activeStep }: { labels: string[]; activeStep: number }) {
  return (
    <ol className="workflow-steps" aria-label="Tiến trình">
      {labels.map((label, index) => (
        <li key={label} className={classNames(index < activeStep && "done", index === activeStep && "active")}>
          <span>{index < activeStep ? <Check size={12} /> : index + 1}</span>
          <small>{label}</small>
        </li>
      ))}
    </ol>
  );
}

type SynthesisWorkspaceProps = {
  stage: WorkflowStage;
  sources: SourceInput[];
  updateSource: (id: string, patch: Partial<SourceInput>) => void;
  addSource: () => void;
  onDiscover: () => void;
  removeSource: (id: string) => void;
  workingTitle: string;
  setWorkingTitle: (value: string) => void;
  angle: string;
  setAngle: (value: string) => void;
  fidelity: SynthesisRequest["fidelity"];
  setFidelity: (value: SynthesisRequest["fidelity"]) => void;
  commentaryRatio: number;
  setCommentaryRatio: (value: number) => void;
  targetLength: number;
  setTargetLength: (value: number) => void;
  audience: string;
  setAudience: (value: string) => void;
  citationStyle: CitationStyle;
  setCitationStyle: (value: CitationStyle) => void;
  state: RunState;
  result: GenerateResponse | null;
  onPlan: () => void;
};

function SynthesisWorkspace(props: SynthesisWorkspaceProps) {
  const {
    stage,
    sources,
    updateSource,
    addSource,
    onDiscover,
    removeSource,
    workingTitle,
    setWorkingTitle,
    angle,
    setAngle,
    fidelity,
    setFidelity,
    commentaryRatio,
    setCommentaryRatio,
    targetLength,
    setTargetLength,
    audience,
    setAudience,
    citationStyle,
    setCitationStyle,
    state,
    result,
    onPlan,
  } = props;

  return (
    <>
      {stage === "brief" && <div className="input-grid synthesis-grid">
        <Panel
          icon={<Link2 size={18} />}
          title="Nguồn đầu vào"
          description="Dán URL hoặc trích đoạn. Hệ thống không tự truy cập URL trong bản mô phỏng."
          badge={`${sources.length} nguồn`}
        >
          <label>
            <span>Chủ đề / tiêu đề làm việc</span>
            <textarea
              className="topic-input"
              rows={2}
              value={workingTitle}
              onChange={(event) => setWorkingTitle(event.target.value)}
              placeholder="Có thể để trống để AI đề xuất 3 phương án tiêu đề"
            />
          </label>

          <div className="source-list">
            {sources.map((source, index) => (
              <div className="source-card" key={source.id}>
                <div className="source-card-head">
                  <span className="source-index">S{index + 1}</span>
                  {source.origin === "discovery" && <span className="source-origin-badge"><Sparkles size={11} /> AI tìm thấy</span>}
                  <div className="source-kind" role="group" aria-label={`Loại nguồn ${index + 1}`}>
                    <button
                      type="button"
                      className={source.kind === "url" ? "active" : ""}
                      onClick={() => updateSource(source.id, { kind: "url" })}
                    >URL</button>
                    <button
                      type="button"
                      className={source.kind === "text" ? "active" : ""}
                      onClick={() => updateSource(source.id, { kind: "text" })}
                    >Văn bản</button>
                  </div>
                  {sources.length > 1 && (
                    <button className="icon-button danger" type="button" onClick={() => removeSource(source.id)} aria-label="Xóa nguồn">
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
                <label>
                  <span>Tên nguồn</span>
                  <input value={source.label} onChange={(event) => updateSource(source.id, { label: event.target.value })} />
                </label>
                <label>
                  <span>{source.kind === "url" ? "Đường dẫn hoặc mô tả nguồn" : "Trích đoạn cần biên dịch"}</span>
                  <textarea
                    rows={3}
                    value={source.content}
                    onChange={(event) => updateSource(source.id, { content: event.target.value })}
                    placeholder={source.kind === "url" ? "https://… hoặc mô tả tài liệu" : "Dán nội dung nguồn tại đây…"}
                  />
                </label>
                {source.origin === "discovery" && (
                  <div className="source-metadata-warning">
                    <Globe2 size={14} />
                    <div><strong>{source.scope === "vietnam" ? "Nguồn Việt Nam" : "Nguồn quốc tế"}{source.publisher ? ` · ${source.publisher}` : ""}</strong><span>URL có citation từ web search nhưng hệ thống chưa đọc toàn văn. Hãy bổ sung trích đoạn để dùng làm bằng chứng.</span></div>
                    {typeof source.reliabilityScore === "number" && <b>{source.reliabilityScore}/100</b>}
                  </div>
                )}
              </div>
            ))}
          </div>
          <div className="source-actions">
            <button className="text-button" type="button" onClick={addSource} disabled={sources.length >= 8}><Plus size={15} /> Thêm nguồn thủ công</button>
            <button className="source-discovery-trigger" type="button" onClick={onDiscover} disabled={sources.filter((source) => source.content.trim()).length >= 8}><Sparkles size={15} /> AI tự tìm nguồn phù hợp</button>
          </div>
        </Panel>

        <Panel
          icon={<Gauge size={18} />}
          title="Thiết lập biên tập"
          description="Điều chỉnh mức độ bám nguồn và phần bình luận riêng của tòa soạn."
        >
          <fieldset className="field-group">
            <legend>Mức độ bám sát nguyên bản</legend>
            <div className="segmented-control">
              {([
                ["strict", "Chặt"],
                ["balanced", "Cân bằng"],
                ["adaptive", "Linh hoạt"],
              ] as const).map(([value, label]) => (
                <button key={value} type="button" className={fidelity === value ? "active" : ""} onClick={() => setFidelity(value)}>
                  {label}
                </button>
              ))}
            </div>
          </fieldset>

          <label className="range-field">
            <span><strong>Tỷ lệ bình luận biên tập</strong><output>{commentaryRatio}%</output></span>
            <input type="range" min="10" max="60" step="5" value={commentaryRatio} onChange={(event) => setCommentaryRatio(Number(event.target.value))} />
            <small>Phần còn lại ưu tiên tổng hợp và biên dịch nội dung nguồn.</small>
          </label>

          <label>
            <span>Góc bình luận</span>
            <input value={angle} onChange={(event) => setAngle(event.target.value)} />
          </label>

          <label>
            <span>Độc giả mục tiêu</span>
            <textarea rows={2} value={audience} onChange={(event) => setAudience(event.target.value)} />
          </label>

          <div className="two-fields">
            <label>
              <span>Độ dài mục tiêu</span>
              <select value={targetLength} onChange={(event) => setTargetLength(Number(event.target.value))}>
                <option value={900}>900 từ</option>
                <option value={1400}>1.400 từ</option>
                <option value={2000}>2.000 từ</option>
              </select>
              <small className="field-hint">≈ {Math.ceil(targetLength / 500)} trang A4 sau định dạng</small>
            </label>
            <label>
              <span>Ngôn ngữ đầu ra</span>
              <select defaultValue="vi">
                <option value="vi">Tiếng Việt</option>
              </select>
            </label>
          </div>

          <label>
            <span>Kiểu trích dẫn</span>
            <select value={citationStyle} onChange={(event) => setCitationStyle(event.target.value as CitationStyle)}>
              {CITATION_STYLES.map((style) => <option key={style.value} value={style.value}>{style.label}</option>)}
            </select>
            <small className="field-hint">Áp dụng cho trích dẫn trong bài và danh mục tài liệu tham khảo.</small>
          </label>

          <button className="primary-cta" type="button" onClick={onPlan} disabled={state === "planning"}>
            {state === "planning" ? <LoaderCircle className="spin" size={18} /> : <Sparkles size={18} />}
            {state === "planning" ? "AI đang phân tích brief…" : "Phân tích yêu cầu & đề xuất chiến lược"}
            {state !== "planning" && <ArrowRight size={17} />}
          </button>
        </Panel>
      </div>}

      <ResultStage
        state={state}
        result={result}
        mode="synthesis"
        emptyTitle="Nội dung nguồn và bình luận sẽ xuất hiện tại đây"
        emptyDescription="Bản mô phỏng luôn phân tách nội dung tổng hợp, bình luận biên tập và danh mục nguồn cần kiểm chứng."
      />
    </>
  );
}

type OriginalWorkspaceProps = {
  stage: WorkflowStage;
  workingTitle: string;
  setWorkingTitle: (value: string) => void;
  topic: string;
  setTopic: (value: string) => void;
  thesis: string;
  setThesis: (value: string) => void;
  audience: string;
  setAudience: (value: string) => void;
  geography: string;
  setGeography: (value: string) => void;
  period: string;
  setPeriod: (value: string) => void;
  articleType: string;
  setArticleType: (value: string) => void;
  lenses: string[];
  toggleLens: (value: string) => void;
  evidenceNotes: string;
  setEvidenceNotes: (value: string) => void;
  citationStyle: CitationStyle;
  setCitationStyle: (value: CitationStyle) => void;
  targetLength: number;
  setTargetLength: (value: number) => void;
  state: RunState;
  result: GenerateResponse | null;
  view: OriginalView;
  setView: (view: OriginalView) => void;
  onPlan: () => void;
};

function OriginalWorkspace(props: OriginalWorkspaceProps) {
  const {
    stage,
    workingTitle,
    setWorkingTitle,
    topic,
    setTopic,
    thesis,
    setThesis,
    audience,
    setAudience,
    geography,
    setGeography,
    period,
    setPeriod,
    articleType,
    setArticleType,
    lenses,
    toggleLens,
    evidenceNotes,
    setEvidenceNotes,
    citationStyle,
    setCitationStyle,
    targetLength,
    setTargetLength,
    state,
    result,
    view,
    setView,
    onPlan,
  } = props;

  return (
    <>
      {stage === "brief" && <div className="input-grid original-grid">
        <Panel
          icon={<Target size={18} />}
          title="Editorial brief"
          description="Xác định câu hỏi và luận điểm trước khi hệ thống đề xuất cấu trúc bài."
          badge="Bắt buộc"
        >
          <label>
            <span>Tiêu đề làm việc</span>
            <input value={workingTitle} onChange={(event) => setWorkingTitle(event.target.value)} placeholder="Có thể để trống để AI đề xuất" />
          </label>
          <label>
            <span>Chủ đề trung tâm</span>
            <textarea className="topic-input" rows={3} value={topic} onChange={(event) => setTopic(event.target.value)} />
          </label>
          <label>
            <span>Luận điểm dự kiến</span>
            <textarea rows={3} value={thesis} onChange={(event) => setThesis(event.target.value)} placeholder="Bài viết cần chứng minh hoặc phản biện điều gì?" />
          </label>
          <label>
            <span>Độc giả mục tiêu</span>
            <textarea rows={2} value={audience} onChange={(event) => setAudience(event.target.value)} />
          </label>
          <div className="two-fields">
            <label>
              <span>Phạm vi địa lý</span>
              <input value={geography} onChange={(event) => setGeography(event.target.value)} />
            </label>
            <label>
              <span>Khung thời gian</span>
              <input value={period} onChange={(event) => setPeriod(event.target.value)} />
            </label>
          </div>
        </Panel>

        <Panel
          icon={<LayoutList size={18} />}
          title="Thiết kế bài viết"
          description="Chọn lăng kính phân tích và yêu cầu bằng chứng cho bản thảo mới."
        >
          <label>
            <span>Định hướng ban đầu</span>
            <select value={articleType} onChange={(event) => setArticleType(event.target.value)}>
              <option>Để AI đề xuất</option>
              <option>Phân tích chính sách</option>
              <option>Giải mã sự kiện</option>
              <option>Triển vọng thị trường</option>
              <option>Bình luận kinh tế quốc tế</option>
            </select>
          </label>

          <fieldset className="field-group">
            <legend>Lăng kính phân tích</legend>
            <div className="chip-group">
              {LENSES.map((lens) => (
                <button key={lens} type="button" className={lenses.includes(lens) ? "active" : ""} onClick={() => toggleLens(lens)}>
                  {lenses.includes(lens) && <Check size={13} />} {lens}
                </button>
              ))}
            </div>
          </fieldset>

          <label>
            <span>Nguồn hạt giống, dữ kiện hoặc yêu cầu bắt buộc</span>
            <textarea rows={4} value={evidenceNotes} onChange={(event) => setEvidenceNotes(event.target.value)} placeholder="Nguồn nên tham khảo, số liệu cần dùng, tài liệu phải trích dẫn, quan điểm cần phản biện…" />
            <small className="field-hint">Các nguồn này là điểm xuất phát, không phải danh sách đóng. Agent vẫn tự tìm thêm nguồn quốc tế, nguồn trong nước và bằng chứng phản biện.</small>
          </label>

          <div className="two-fields">
            <label>
              <span>Độ dài mục tiêu</span>
              <select value={targetLength} onChange={(event) => setTargetLength(Number(event.target.value))}>
                <option value={1200}>1.200 từ — ngắn</option>
                <option value={1800}>1.800 từ — tiêu chuẩn</option>
                <option value={2500}>2.500 từ — chuyên sâu</option>
              </select>
              <small className="field-hint">≈ {Math.ceil(targetLength / 500)} trang A4 sau định dạng</small>
            </label>
            <label>
              <span>Kiểu trích dẫn</span>
              <select value={citationStyle} onChange={(event) => setCitationStyle(event.target.value as CitationStyle)}>
                {CITATION_STYLES.map((style) => <option key={style.value} value={style.value}>{style.label}</option>)}
              </select>
              <small className="field-hint">Có thể chọn APA, Harvard, Chicago hoặc kiểu đánh số.</small>
            </label>
          </div>

          <div className="quality-note">
            <BookOpenCheck size={18} />
            <div><strong>AI tự nghiên cứu mở rộng — không bị khóa vào nguồn đầu vào</strong><span>Agent dùng nguồn bạn cung cấp làm hạt giống, sau đó tự tra thêm nguồn quốc tế, Việt Nam và quan điểm trái chiều theo từng luận điểm; chỉ dừng khi đủ độ phủ hoặc nguồn mới không còn bổ sung đáng kể.</span></div>
          </div>

          <button className="primary-cta" type="button" onClick={onPlan} disabled={state === "planning" || !topic.trim()}>
            {state === "planning" ? <LoaderCircle className="spin" size={18} /> : <Sparkles size={18} />}
            {state === "planning" ? "AI đang phân tích brief…" : "Phân tích yêu cầu & đề xuất chiến lược"}
            {state !== "planning" && <ArrowRight size={17} />}
          </button>
        </Panel>
      </div>}

      {result && state === "done" ? (
        <section className="result-stage original-result">
          <div className="result-toolbar">
            <div>
              <p className="eyebrow">Bản làm việc</p>
              <h3>{view === "outline" ? "Đề cương có thể biên tập" : "Bản thảo tạp chí"}</h3>
            </div>
            <div className="result-toolbar-actions">
              <ReviewStatusBadge result={result} />
              <div className="view-switcher">
                <button type="button" className={view === "outline" ? "active" : ""} onClick={() => setView("outline")}>
                  <LayoutList size={15} /> Đề cương
                </button>
                <button type="button" className={view === "draft" ? "active" : ""} onClick={() => setView("draft")}>
                  <FileText size={15} /> Bản thảo
                </button>
              </div>
            </div>
          </div>
          {view === "outline" ? (
            <OutlineBoard result={result} onContinue={() => setView("draft")} />
          ) : (
            <ArticlePreview result={result} />
          )}
        </section>
      ) : (
        <ResultStage
          state={state}
          result={null}
          mode="original"
          emptyTitle="Đề cương sẽ được xây từ brief của bạn"
          emptyDescription="Hệ thống đề xuất góc tiếp cận, chuỗi luận điểm và các dữ kiện cần kiểm chứng trước khi viết toàn văn."
        />
      )}
    </>
  );
}

function Panel({ icon, title, description, badge, children }: { icon: ReactNode; title: string; description: string; badge?: string; children: ReactNode }) {
  return (
    <section className="panel">
      <div className="panel-header">
        <div className="panel-title-row">
          <span className="panel-icon">{icon}</span>
          <div><h3>{title}</h3><p>{description}</p></div>
        </div>
        {badge && <span className="panel-badge">{badge}</span>}
      </div>
      <div className="panel-body">{children}</div>
    </section>
  );
}

function ReviewStatusBadge({ result }: { result: GenerateResponse }) {
  const label = result.review.status === "passed"
    ? "Đã hậu kiểm văn phong"
    : result.review.status === "failed"
      ? "Hậu kiểm chưa hoàn tất"
      : "Hậu kiểm bị bỏ qua";
  return (
    <span className={`review-status ${result.review.status}`} title={result.review.note || label}>
      {result.review.status === "passed" ? <ShieldCheck size={13} /> : <CircleAlert size={13} />}
      {label}
    </span>
  );
}

function ResultStage({ state, result, mode, emptyTitle, emptyDescription }: { state: RunState; result: GenerateResponse | null; mode: EditorialMode; emptyTitle: string; emptyDescription: string }) {
  if (state === "running" || state === "planning") {
    const planning = state === "planning";
    return (
      <section className="result-stage processing-state" aria-live="polite">
        <div className="processing-orbit"><Bot size={30} /><span /><span /></div>
        <p className="eyebrow">{planning ? "AI planner đang phân tích" : "Agent đang phối hợp"}</p>
        <h3>{planning
          ? "Đang xếp hạng dạng bài và thiết kế chuỗi agent…"
          : mode === "synthesis" ? "Đọc nguồn, đối chiếu và dựng bình luận…" : "Xây góc tiếp cận và chuỗi luận điểm…"}</h3>
        <p>{planning ? "Hệ thống chỉ đề xuất chiến lược; chưa bắt đầu viết nội dung." : "Quá trình đọc nguồn, viết và hậu kiểm có thể mất vài phút."}</p>
      </section>
    );
  }

  if (result) {
    return (
      <section className="result-stage">
        <div className="result-toolbar">
          <div>
            <p className="eyebrow">{result.provider === "live" ? "Bản thảo từ Live AI" : "Bản thảo mô phỏng"}</p>
            <h3>{mode === "synthesis" ? "Bản tổng hợp & bình luận" : "Bản thảo mới"}</h3>
          </div>
          <div className="result-toolbar-actions">
            <ReviewStatusBadge result={result} />
            <span className="simulation-pill"><Sparkles size={14} /> {result.provider === "live" ? "Live AI" : "Mock AI"}</span>
          </div>
        </div>
        <ArticlePreview result={result} />
      </section>
    );
  }

  return (
    <section className="result-stage empty-state">
      <div className="empty-illustration" aria-hidden="true">
        {mode === "synthesis" ? <Languages size={30} /> : <Newspaper size={30} />}
        <span>AI</span>
      </div>
      <p className="eyebrow">Không gian bản thảo</p>
      <h3>{emptyTitle}</h3>
      <p>{emptyDescription}</p>
      <div className="empty-checks">
        <span><Check size={13} /> Không trộn lẫn nguồn và bình luận</span>
        <span><Check size={13} /> Luôn có cảnh báo kiểm chứng</span>
        <span><Check size={13} /> Sẵn sàng cắm API sau</span>
      </div>
    </section>
  );
}

function OutlineBoard({ result, onContinue }: { result: GenerateResponse; onContinue: () => void }) {
  return (
    <div className="outline-board">
      <div className="outline-heading">
        <div>
          <span className="document-label">Đề xuất tiêu đề</span>
          <h4>{result.title}</h4>
          <p>{result.dek}</p>
        </div>
        <span className="outline-count">{result.outline.length} phần</span>
      </div>
      <ol className="outline-list">
        {result.outline.map((item, index) => (
          <li key={item}>
            <span>{String(index + 1).padStart(2, "0")}</span>
            <div><strong>{item}</strong><small>Luận điểm cần bổ sung dữ kiện và dẫn chứng trước khi xuất bản.</small></div>
            <FileCheck2 size={16} />
          </li>
        ))}
      </ol>
      <div className="outline-footer">
        <div><CircleAlert size={16} /><span>Đề cương đang ở chế độ mô phỏng, chưa được kiểm chứng.</span></div>
        <button type="button" className="primary-cta compact" onClick={onContinue}>
          Viết bản thảo mô phỏng <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}

function ArticlePreview({ result }: { result: GenerateResponse }) {
  return (
    <article className="article-preview">
      <header>
        <span className="article-section">Kinh tế quốc tế • Bản nháp</span>
        <h2>{result.title}</h2>
        <p className="article-dek">{result.dek}</p>
        <div className="article-meta">
          <span>Ban biên tập</span><span>•</span><span>Đọc khoảng {Math.max(4, Math.round(result.sections.reduce((sum, section) => sum + section.body.length, 0) / 850))} phút</span><span>•</span><span>{result.review.model}</span>
        </div>
      </header>
      <div className="article-body">
        {result.sections.map((section, index) => (
          <section key={section.heading}>
            <span className="section-number">{String(index + 1).padStart(2, "0")}</span>
            <div><h3>{section.heading}</h3><p>{section.body}</p></div>
          </section>
        ))}
      </div>
      {result.citations.length > 0 && (
        <aside className="citation-box">
          <h4><Link2 size={15} /> Tài liệu tham khảo · {CITATION_STYLES.find((style) => style.value === result.citationStyle)?.label || result.citationStyle}</h4>
          {result.citations.map((citation, index) => (
            <div key={citation.id} id={`citation-${citation.id}`}>
              <span>[{index + 1}]</span>
              <p>
                {citation.url
                  ? <a href={citation.url} target="_blank" rel="noopener noreferrer"><strong>{citation.formatted || citation.label}</strong></a>
                  : <strong>{citation.formatted || citation.label}</strong>}
                <small>{citation.note}</small>
              </p>
            </div>
          ))}
        </aside>
      )}
      <div className="warning-box">
        <CircleAlert size={17} />
        <div><strong>Kiểm định trước khi xuất bản</strong>{result.warnings.map((warning) => <p key={warning}>{warning}</p>)}</div>
      </div>
    </article>
  );
}

function TokenSidebar({ mode, stage, state, usage, providerStatus }: { mode: EditorialMode; stage: WorkflowStage; state: RunState; usage: SessionUsage; providerStatus: ProviderStatus }) {
  const [panel, setPanel] = useState<"assistant" | "usage">("assistant");
  const budget = 1_000_000;
  const progress = Math.min(100, (usage.total / budget) * 100);
  const progressStyle = { "--usage-progress": `${progress}%` } as CSSProperties;
  const agentNames = mode === "synthesis"
    ? ["Source Reader", "Translator", "Policy Analyst", "Editor", "Fact-checker"]
    : ["Researcher", "Angle Strategist", "Writer", "Editor", "Fact-checker"];
  const active = state === "running" || state === "planning";
  const stageGuidance: Record<WorkflowStage, string> = {
    brief: mode === "synthesis"
      ? "Thêm ít nhất một nguồn có nội dung để AI đánh giá độ phủ và đề xuất dạng bài."
      : "Hoàn thiện chủ đề, luận điểm và độc giả để AI thiết kế chiến lược viết.",
    strategy: "So sánh dạng bài, tỷ trọng phân tích và chuỗi agent trước khi duyệt chiến lược.",
    outline: "Kiểm tra thứ tự luận điểm, bằng chứng còn thiếu và duyệt đề cương trước khi viết toàn văn.",
    draft: "Đọc lại lập luận, nguồn và phần hàm ý Việt Nam; dùng bước kiểm định trước khi xuất.",
    review: "Xử lý các cảnh báo về dữ kiện, trích dẫn, giọng văn và ranh giới nguồn – bình luận.",
  };
  const assistantCopy = state === "planning"
    ? "Đang đọc brief và xếp hạng chiến lược phù hợp nhất."
    : state === "running"
      ? "Các agent đang tạo nội dung theo kế hoạch bạn đã duyệt."
      : state === "done"
        ? "Bản làm việc đã sẵn sàng. Hãy kiểm tra luận điểm, nguồn và cảnh báo trước khi xuất."
        : stageGuidance[stage];

  return (
    <aside className="token-sidebar">
      <div className="sidebar-heading">
        <div className="assistant-title"><span><Bot size={18} /></span><div><p>AI workspace</p><h2>Trợ lý biên tập</h2></div></div>
        <span className={classNames("live-indicator", providerStatus.live && providerStatus.configured && "connected")}><i /> {providerStatus.live && providerStatus.configured ? "LIVE" : "MOCK"}</span>
      </div>

      <div className="context-tabs" role="tablist" aria-label="Trợ lý và mức sử dụng">
        <button type="button" role="tab" aria-selected={panel === "assistant"} className={panel === "assistant" ? "active" : ""} onClick={() => setPanel("assistant")}>Trợ lý</button>
        <button type="button" role="tab" aria-selected={panel === "usage"} className={panel === "usage" ? "active" : ""} onClick={() => setPanel("usage")}>Usage</button>
      </div>

      {panel === "assistant" ? (
        <div className="assistant-panel" role="tabpanel">
          <section className="next-action-card">
            <span><Sparkles size={16} /></span>
            <div><small>Việc tiếp theo</small><strong>{assistantCopy}</strong></div>
          </section>

          <section className="agent-section">
            <div className="section-label"><span>Hoạt động agent</span><small>{state === "planning" ? "Đang lập kế hoạch" : state === "running" ? "Đang sản xuất" : state === "done" ? "Hoàn tất" : "Sẵn sàng"}</small></div>
            <ul className="agent-list">
              {agentNames.map((agent, index) => {
                const status = state === "done" ? "done" : active && index < (state === "planning" ? 2 : 3) ? "running" : "idle";
                return (
                  <li key={agent}>
                    <span className={classNames("agent-dot", status)}>{status === "done" ? <Check size={10} /> : index + 1}</span>
                    <div><strong>{agent}</strong><small>{status === "done" ? "Đã hoàn thành" : status === "running" ? "Đang xử lý" : "Sẵn sàng"}</small></div>
                    {status === "running" && <LoaderCircle className="spin" size={14} />}
                  </li>
                );
              })}
            </ul>
          </section>

          <label className="assistant-composer">
            <span>Hỏi trợ lý</span>
            <textarea disabled rows={3} placeholder={providerStatus.live ? "Chat trực tiếp sẽ được bổ sung ở phiên bản tiếp theo…" : "Khả dụng sau khi kết nối API…"} />
            <small>{providerStatus.live ? `Đang dùng ${providerStatus.model}` : "Dùng @ để nhắc nguồn hoặc / để chọn tác vụ."}</small>
          </label>
        </div>
      ) : (
        <div className="usage-panel" role="tabpanel">
          <section className="usage-summary" style={progressStyle}>
            <div><span>Token phiên này</span><strong>{formatNumber(usage.total)}</strong><small>estimated</small></div>
            <div className="usage-progress"><i /></div>
            <p><span>{progress.toFixed(progress > 0 ? 2 : 0)}% hạn mức</span><span>{formatNumber(budget - usage.total)} còn lại</span></p>
          </section>
          <div className="token-metrics">
            <div><span>Đầu vào</span><strong>{formatNumber(usage.input)}</strong><small>estimated</small></div>
            <div><span>Đầu ra</span><strong>{formatNumber(usage.output)}</strong><small>estimated</small></div>
          </div>
          <div className="api-card">
            <LockKeyhole size={17} />
            <div><strong>{providerStatus.live ? "Usage từ live API" : "Không phát sinh chi phí"}</strong><span>{providerStatus.live ? `${providerStatus.model} · ${providerStatus.reasoningEffort}` : "Mock provider chưa gọi API trả phí."}</span></div>
          </div>
        </div>
      )}
    </aside>
  );
}

function ApiModal({ status, onClose }: { status: ProviderStatus; onClose: () => void }) {
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="modal" role="dialog" aria-modal="true" aria-labelledby="api-modal-title">
        <button className="modal-close" type="button" onClick={onClose} aria-label="Đóng"><X size={18} /></button>
        <div className="modal-icon"><Settings2 size={24} /></div>
        <p className="eyebrow">Kết nối mô hình</p>
        <h2 id="api-modal-title">{status.live && status.configured ? "Live AI đã được kết nối" : "API được cấu hình an toàn ở máy chủ"}</h2>
        <p className="modal-lead">Khóa API chỉ tồn tại trong Vercel Environment Variables và không được gửi xuống trình duyệt.</p>
        <div className="env-preview">
          <div><span>AI_PROVIDER</span><code>{status.provider}</code></div>
          <div><span>AI_MODEL_DEFAULT</span><code>{status.model}</code></div>
          <div><span>REVIEW_MODEL</span><code>{status.reviewModel}</code></div>
          <div><span>HẬU KIỂM</span><code>{status.reviewEnabled ? `Bật · ${status.reviewReasoningEffort || "low"}` : "Tắt"}</code></div>
          <div><span>REASONING</span><code>{status.reasoningEffort}</code></div>
          <div><span>THỜI GIAN CHỜ</span><code>{Math.round((status.requestTimeoutMs || 270_000) / 1000)} giây</code></div>
          <div><span>AI_API_KEY</span><code>••••••••••••</code></div>
        </div>
        <div className="security-callout"><ShieldCheck size={20} /><div><strong>Nguyên tắc bảo mật</strong><span>Khóa API không bao giờ dùng tiền tố NEXT_PUBLIC và không được lưu trong localStorage.</span></div></div>
        <button type="button" className="primary-cta" onClick={onClose}>Đã hiểu <Check size={17} /></button>
      </section>
    </div>
  );
}

function articleToText(result: GenerateResponse) {
  const sections = result.sections.map((section) => `${section.heading}\n${section.body}`).join("\n\n");
  const citations = result.citations.length
    ? `\n\nTÀI LIỆU THAM KHẢO (${CITATION_STYLES.find((style) => style.value === result.citationStyle)?.label || result.citationStyle})\n${result.citations.map((item) => `${item.formatted || `[${item.id}] ${item.label}`}${item.url ? ` — ${item.url}` : ""}`).join("\n")}`
    : "";
  const warnings = `\n\nLƯU Ý\n${result.warnings.map((warning) => `- ${warning}`).join("\n")}`;
  return `${result.title}\n\n${result.dek}\n\n${sections}${citations}${warnings}`;
}
