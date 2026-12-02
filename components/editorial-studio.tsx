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
  Save,
  Settings2,
  ShieldCheck,
  Sparkles,
  Target,
  Trash2,
  X,
} from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { useMemo, useState } from "react";
import type {
  EditorialPlan,
  EditorialMode,
  GenerateRequest,
  GenerateResponse,
  OriginalRequest,
  SourceInput,
  SynthesisRequest,
  SourceTreatment,
  WorkflowStage,
} from "@/lib/ai/types";
import { StrategyRoom } from "@/components/strategy-room";

type RunState = "idle" | "planning" | "running" | "done" | "error";
type OriginalView = "outline" | "draft";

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

const SYNTHESIS_STEPS = ["Yêu cầu", "Chiến lược", "Đề cương", "Bản thảo", "Kiểm định"];
const ORIGINAL_STEPS = ["Yêu cầu", "Chiến lược", "Đề cương", "Bản thảo", "Kiểm định"];

function classNames(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(" ");
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("vi-VN").format(value);
}

async function generateDraft(payload: GenerateRequest): Promise<GenerateResponse> {
  const response = await fetch("/api/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const data = (await response.json()) as GenerateResponse | { error?: string };

  if (!response.ok || !("title" in data)) {
    throw new Error("error" in data && data.error ? data.error : "Không thể tạo bản thảo.");
  }

  return data;
}

async function planStrategy(payload: GenerateRequest): Promise<EditorialPlan> {
  const response = await fetch("/api/plan", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const data = (await response.json()) as EditorialPlan | { error?: string };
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
  const [originalState, setOriginalState] = useState<RunState>("idle");
  const [originalResult, setOriginalResult] = useState<GenerateResponse | null>(null);
  const [originalView, setOriginalView] = useState<OriginalView>("outline");
  const [originalPlan, setOriginalPlan] = useState<EditorialPlan | null>(null);
  const [originalStage, setOriginalStage] = useState<WorkflowStage>("brief");

  const [usage, setUsage] = useState<SessionUsage>({ input: 0, output: 0, total: 0 });
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [apiModalOpen, setApiModalOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const activeState = mode === "synthesis" ? synthesisState : originalState;
  const activeResult = mode === "synthesis" ? synthesisResult : originalResult;
  const activeStage = mode === "synthesis" ? synthesisStage : originalStage;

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
    setSynthesisState("running");
    setError("");
    try {
      const result = await generateDraft(synthesisPayload(synthesisPlan));
      setSynthesisResult(result);
      setSynthesisState("done");
      setSynthesisStage("draft");
      addUsage(result);
      showNotice("Đã tạo bản tổng hợp mô phỏng");
    } catch (caught) {
      setSynthesisState("error");
      setError(caught instanceof Error ? caught.message : "Không thể tạo bản thảo.");
    }
  };

  const runOriginal = async () => {
    if (!originalPlan) return;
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
      synthesis: { sources, synthesisTitle, synthesisAngle, fidelity, commentaryRatio, commentaryAspects, sourceTreatment, synthesisLength, synthesisAudience, synthesisStage, synthesisPlan },
      original: { originalTitle, topic, thesis, audience, geography, period, articleType, lenses, evidenceNotes, originalLength, originalStage, originalPlan },
      savedAt: new Date().toISOString(),
    };
    localStorage.setItem("editorial-intelligence-draft", JSON.stringify(draft));
    showNotice("Đã lưu bản nháp trên trình duyệt này");
  };

  const copyResult = async () => {
    if (!activeResult) return;
    const text = articleToText(activeResult);
    await navigator.clipboard.writeText(text);
    showNotice("Đã sao chép bản thảo");
  };

  const downloadResult = () => {
    if (!activeResult) return;
    const blob = new Blob([articleToText(activeResult)], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${activeResult.mode === "synthesis" ? "tong-hop-binh-luan" : "bai-viet-moi"}.txt`;
    anchor.click();
    URL.revokeObjectURL(url);
    showNotice("Đã xuất bản thảo dạng văn bản");
  };

  return (
    <main className={classNames("app-shell", `mode-${mode}`)}>
      <div className="top-rule" />
      <header className="app-header">
        <div className="brand-lockup">
          <div className="brand-mark" aria-hidden="true">
            <span>EI</span>
          </div>
          <div>
            <p className="brand-kicker">Bản tin Kinh tế Quốc tế</p>
            <h1>Editorial Intelligence Desk</h1>
          </div>
        </div>

        <div className="header-actions">
          <div className="system-status">
            <span className="status-dot" />
            <span><strong>Chế độ mô phỏng</strong><small>API chưa kết nối</small></span>
          </div>
          <button className="button button-quiet" type="button" onClick={saveDraft}>
            <Save size={16} />
            Lưu nháp
          </button>
          <button className="button button-outline" type="button" onClick={() => setApiModalOpen(true)}>
            <Settings2 size={16} />
            Cấu hình API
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
          <span className="mode-copy">
            <strong>Tổng hợp / biên dịch</strong>
            <small>Chuyển ngữ, đối chiếu nguồn và thêm bình luận</small>
          </span>
          <ChevronRight className="mode-arrow" size={20} />
        </button>

        <button
          className={classNames("mode-tab", mode === "original" && "active")}
          type="button"
          onClick={() => setMode("original")}
          aria-pressed={mode === "original"}
        >
          <span className="mode-number">02</span>
          <span className="mode-icon"><PenLine size={22} /></span>
          <span className="mode-copy">
            <strong>Tự viết mới hoàn toàn</strong>
            <small>Từ brief biên tập đến đề cương và bản thảo</small>
          </span>
          <ChevronRight className="mode-arrow" size={20} />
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
                <Copy size={15} /> Sao chép
              </button>
              <button className="button button-outline" type="button" onClick={downloadResult} disabled={!activeResult}>
                <Download size={15} /> Xuất bản thảo
              </button>
            </div>
          </footer>
        </section>

        <TokenSidebar
          mode={mode}
          state={activeState}
          usage={usage}
          history={history}
        />
      </div>

      {apiModalOpen && <ApiModal onClose={() => setApiModalOpen(false)} />}

      {notice && (
        <div className="toast" role="status">
          <Check size={17} /> {notice}
        </div>
      )}
    </main>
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
              </div>
            ))}
          </div>
          <button className="text-button" type="button" onClick={addSource} disabled={sources.length >= 5}>
            <Plus size={15} /> Thêm nguồn đối chiếu
          </button>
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
            <span>Dữ kiện hoặc yêu cầu bắt buộc</span>
            <textarea rows={4} value={evidenceNotes} onChange={(event) => setEvidenceNotes(event.target.value)} placeholder="Số liệu cần dùng, tài liệu phải trích dẫn, quan điểm cần phản biện…" />
          </label>

          <label>
            <span>Độ dài mục tiêu</span>
            <select value={targetLength} onChange={(event) => setTargetLength(Number(event.target.value))}>
              <option value={1200}>1.200 từ — ngắn</option>
              <option value={1800}>1.800 từ — tiêu chuẩn</option>
              <option value={2500}>2.500 từ — chuyên sâu</option>
            </select>
            <small className="field-hint">≈ {Math.ceil(targetLength / 500)} trang A4 sau định dạng</small>
          </label>

          <div className="quality-note">
            <BookOpenCheck size={18} />
            <div><strong>Chuẩn đầu ra</strong><span>Có luận điểm, phản biện, hàm ý cho Việt Nam và checklist kiểm chứng.</span></div>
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
            <div className="view-switcher">
              <button type="button" className={view === "outline" ? "active" : ""} onClick={() => setView("outline")}>
                <LayoutList size={15} /> Đề cương
              </button>
              <button type="button" className={view === "draft" ? "active" : ""} onClick={() => setView("draft")}>
                <FileText size={15} /> Bản thảo
              </button>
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
        <p>{planning ? "Hệ thống chỉ đề xuất chiến lược; chưa bắt đầu viết nội dung." : "Số liệu hiển thị là mô phỏng. Hệ thống chưa gọi API AI trả phí."}</p>
      </section>
    );
  }

  if (result) {
    return (
      <section className="result-stage">
        <div className="result-toolbar">
          <div>
            <p className="eyebrow">Bản thảo mô phỏng</p>
            <h3>{mode === "synthesis" ? "Bản tổng hợp & bình luận" : "Bản thảo mới"}</h3>
          </div>
          <span className="simulation-pill"><Sparkles size={14} /> Mock AI</span>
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
          <span>Ban biên tập</span><span>•</span><span>Đọc khoảng {Math.max(4, Math.round(result.sections.reduce((sum, section) => sum + section.body.length, 0) / 850))} phút</span>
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
          <h4><Link2 size={15} /> Nguồn cần xác minh</h4>
          {result.citations.map((citation) => (
            <div key={citation.id}><span>[{citation.id}]</span><p><strong>{citation.label}</strong><small>{citation.note}</small></p></div>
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

function TokenSidebar({ mode, state, usage, history }: { mode: EditorialMode; state: RunState; usage: SessionUsage; history: HistoryItem[] }) {
  const budget = 1_000_000;
  const progress = Math.min(100, (usage.total / budget) * 100);
  const progressStyle = { "--progress": `${progress * 3.6}deg` } as CSSProperties;
  const agentNames = mode === "synthesis"
    ? ["Source Reader", "Translator", "Policy Analyst", "Editor", "Fact-checker"]
    : ["Researcher", "Angle Strategist", "Writer", "Editor", "Fact-checker"];
  const active = state === "running" || state === "planning";

  return (
    <aside className="token-sidebar">
      <div className="sidebar-heading">
        <div><p className="eyebrow">Usage monitor</p><h2>Token & agent</h2></div>
        <span className="live-indicator"><i /> DEMO</span>
      </div>

      <section className="token-overview">
        <div className="token-ring" style={progressStyle}>
          <div><strong>{formatNumber(usage.total)}</strong><span>token phiên này</span></div>
        </div>
        <div className="budget-copy">
          <span>Ngân sách mô phỏng</span>
          <strong>{progress.toFixed(progress > 0 ? 2 : 0)}%</strong>
          <small>{formatNumber(budget - usage.total)} token còn lại</small>
        </div>
      </section>

      <div className="token-metrics">
        <div><span>Đầu vào</span><strong>{formatNumber(usage.input)}</strong><small>estimated</small></div>
        <div><span>Đầu ra</span><strong>{formatNumber(usage.output)}</strong><small>estimated</small></div>
      </div>

      <section className="agent-section">
        <div className="section-label"><span>Đội agent</span><small>{state === "planning" ? "Đang lập kế hoạch" : state === "running" ? "Đang sản xuất" : state === "done" ? "Hoàn tất" : "Chờ lệnh"}</small></div>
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

      <section className="history-section">
        <div className="section-label"><span>Phiên gần đây</span><small>{history.length}/4</small></div>
        {history.length === 0 ? (
          <div className="history-empty"><FileText size={20} /><span>Chưa có lượt tạo nội dung</span></div>
        ) : (
          <ul className="history-list">
            {history.map((item) => (
              <li key={item.id}>
                <span className={classNames("history-mode", item.mode)}>{item.mode === "synthesis" ? "TH" : "VM"}</span>
                <div><strong>{item.title}</strong><small>{item.time} • {formatNumber(item.tokens)} token</small></div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="api-card">
        <LockKeyhole size={17} />
        <div><strong>API chưa được cấu hình</strong><span>Hiện dùng dữ liệu mẫu xác định, không phát sinh chi phí.</span></div>
      </div>
    </aside>
  );
}

function ApiModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="modal" role="dialog" aria-modal="true" aria-labelledby="api-modal-title">
        <button className="modal-close" type="button" onClick={onClose} aria-label="Đóng"><X size={18} /></button>
        <div className="modal-icon"><Settings2 size={24} /></div>
        <p className="eyebrow">Kết nối mô hình</p>
        <h2 id="api-modal-title">API sẽ được cấu hình an toàn ở máy chủ</h2>
        <p className="modal-lead">Bản hiện tại dùng mock provider. Khi bạn cung cấp API, chỉ cần thêm provider phía server và các biến môi trường trên Vercel.</p>
        <div className="env-preview">
          <div><span>AI_PROVIDER</span><code>mock</code></div>
          <div><span>AI_MODEL_DEFAULT</span><code>chưa cấu hình</code></div>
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
    ? `\n\nNGUỒN CẦN XÁC MINH\n${result.citations.map((item) => `[${item.id}] ${item.label} — ${item.note}`).join("\n")}`
    : "";
  const warnings = `\n\nLƯU Ý\n${result.warnings.map((warning) => `- ${warning}`).join("\n")}`;
  return `${result.title}\n\n${result.dek}\n\n${sections}${citations}${warnings}`;
}
