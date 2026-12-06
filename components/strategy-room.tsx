"use client";

import {
  ArrowLeft,
  ArrowRight,
  Bot,
  Check,
  CircleAlert,
  FileText,
  Gauge,
  Languages,
  Link2,
  LoaderCircle,
  Settings2,
  ShieldCheck,
  Sparkles,
  Target,
} from "lucide-react";
import type {
  EditorialFormatId,
  EditorialMode,
  EditorialPlan,
  SourceTreatment,
} from "@/lib/ai/types";

type StrategyRoomProps = {
  mode: EditorialMode;
  plan: EditorialPlan;
  onChange: (patch: Partial<EditorialPlan>) => void;
  onBack: () => void;
  onApprove: () => void;
  busy: boolean;
};

const SOURCE_TREATMENTS: Array<{
  id: SourceTreatment;
  name: string;
  description: string;
}> = [
  {
    id: "full_translation",
    name: "Biên dịch toàn văn",
    description: "Giữ đầy đủ cấu trúc nguồn, sau đó thêm mục liên hệ Việt Nam.",
  },
  {
    id: "selective_translation",
    name: "Lược dịch có chọn lọc",
    description: "Chỉ chuyển ngữ phần cần thiết và giữ các phát hiện quan trọng.",
  },
  {
    id: "evidence_extraction",
    name: "Trích xuất bằng chứng",
    description: "Tách dữ kiện, số liệu và trích dẫn để viết một bài độc lập.",
  },
];

const cx = (...values: Array<string | false | null | undefined>) =>
  values.filter(Boolean).join(" ");

const number = (value: number) => new Intl.NumberFormat("vi-VN").format(value);

const FORMAT_SPECIALISTS: Partial<Record<EditorialFormatId, {
  agent: string;
  title: string;
  deliverable: string;
}>> = {
  report_digest: { agent: "Report Parser", title: "Chắt lọc báo cáo", deliverable: "Bảng phát hiện và số liệu chính" },
  multi_source_synthesis: { agent: "Evidence Matrix Builder", title: "Lập ma trận đa nguồn", deliverable: "Ma trận nguồn – luận điểm" },
  debate_digest: { agent: "Evidence Adjudicator", title: "Đối chiếu bằng chứng", deliverable: "Bản đồ quan điểm – phản biện" },
  annotated_policy_update: { agent: "Policy Parser", title: "Giải nghĩa cơ chế chính sách", deliverable: "Bảng điều khoản – tác động" },
  policy_advisory: { agent: "Senior Policy Adviser", title: "Xây phương án & kiến nghị", deliverable: "Ma trận lựa chọn – đánh đổi – lộ trình" },
  policy_analysis: { agent: "Policy Analyst", title: "Phân tích cơ chế & đánh đổi", deliverable: "Khung lựa chọn chính sách" },
  issue_explainer: { agent: "Causal Analyst", title: "Giải thích nguyên nhân & truyền dẫn", deliverable: "Bản đồ nguyên nhân – hệ quả" },
  scenario_analysis: { agent: "Scenario Designer", title: "Xây kịch bản có điều kiện", deliverable: "Kịch bản và tín hiệu sớm" },
  analytical_oped: { agent: "Argument Architect", title: "Xây luận điểm & phản biện", deliverable: "Luận điểm – counterargument" },
};

function intensityLabel(mode: EditorialMode, value: number) {
  if (mode === "original") {
    if (value < 35) return "Chẩn đoán thận trọng";
    if (value < 55) return "So sánh lựa chọn";
    if (value < 75) return "Kiến nghị có ưu tiên";
    return "Định hướng hành động";
  }
  if (value <= 20) return "Bám nguồn & giải thích";
  if (value <= 35) return "Thêm ngữ cảnh";
  if (value <= 50) return "Phân tích cân bằng";
  return "Bình luận chuyên sâu";
}

export function StrategyRoom({ mode, plan, onChange, onBack, onApprove, busy }: StrategyRoomProps) {
  const selectedFormat = plan.formatOptions.find((format) => format.id === plan.selectedFormatId)
    ?? plan.formatOptions[0];
  const recommendedFormat = plan.formatOptions.find((format) => format.id === plan.recommendedFormatId)
    ?? selectedFormat;
  const alternativeFormat = plan.formatOptions.find((format) => format.id === plan.alternativeFormatId);

  const selectFormat = (formatId: EditorialFormatId) => {
    const format = plan.formatOptions.find((item) => item.id === formatId);
    if (!format) return;
    const withinRange = Math.round((format.wordRange[0] + format.wordRange[1]) / 2);
    const specialist = FORMAT_SPECIALISTS[formatId];
    const steps = specialist
      ? plan.steps.map((step) => {
          const replace = mode === "synthesis" ? step.id === "extract" : step.id === "options";
          return replace ? { ...step, ...specialist } : step;
        })
      : plan.steps;
    onChange({
      selectedFormatId: formatId,
      steps,
      estimatedTotalTokens: Math.max(plan.estimatedTotalTokens, withinRange * 5),
    });
  };

  const toggleAspect = (aspect: string) => {
    const next = plan.selectedAspects.includes(aspect)
      ? plan.selectedAspects.filter((item) => item !== aspect)
      : [...plan.selectedAspects, aspect];
    onChange({ selectedAspects: next });
  };

  return (
    <section className="strategy-room" aria-labelledby="strategy-title">
      <header className="strategy-hero">
        <div>
          <p className="eyebrow"><Sparkles size={12} /> {mode === "synthesis" ? "AI đề xuất chiến lược biên tập" : "AI đề xuất chiến lược tham vấn"}</p>
          <h2 id="strategy-title">Duyệt cách tiếp cận trước khi agent bắt đầu soạn</h2>
          <p>
            Hệ thống đã phân tích brief để xác định sản phẩm, mức định hướng quyết định và chuỗi agent.
            Bạn có thể đổi mọi lựa chọn trước khi duyệt.
          </p>
        </div>
        <div className="strategy-confidence">
          <span>Độ phù hợp</span>
          <strong>{recommendedFormat.fit}%</strong>
          <small>{plan.provider === "live" ? "Live planner" : "Mock estimate"}</small>
        </div>
      </header>

      <div className="strategy-layout">
        <div className="strategy-main">
          <section className="strategy-section">
            <div className="strategy-section-head">
              <div><span>01</span><div><h3>{mode === "synthesis" ? "Dạng bài đầu ra" : "Dạng sản phẩm tham vấn"}</h3><p>AI đánh giá theo vấn đề cần quyết định, nguồn, thẩm quyền và độ dài.</p></div></div>
              <span className="ai-recommendation"><Sparkles size={12} /> AI khuyến nghị</span>
            </div>
            <div className="format-grid">
              {plan.formatOptions.map((format) => {
                const recommended = format.id === plan.recommendedFormatId;
                const selected = format.id === plan.selectedFormatId;
                return (
                  <button
                    key={format.id}
                    type="button"
                    className={cx("format-card", selected && "selected", recommended && "recommended")}
                    onClick={() => selectFormat(format.id)}
                    aria-pressed={selected}
                  >
                    <div className="format-card-top">
                      <span className="format-radio">{selected && <Check size={12} />}</span>
                      <span className="fit-score">{format.fit}% fit</span>
                    </div>
                    <h4>{format.name}</h4>
                    <span className="format-english">{format.englishName}</span>
                    <p>{format.summary}</p>
                    <div className="format-meta">
                      <span>{number(format.wordRange[0])}–{number(format.wordRange[1])} từ</span>
                      <span>{format.requirements.length} điều kiện</span>
                    </div>
                    {recommended && <span className="recommended-ribbon">Đề xuất số 1</span>}
                  </button>
                );
              })}
            </div>
          </section>

          {mode === "synthesis" && (
            <section className="strategy-section">
              <div className="strategy-section-head">
                <div><span>02</span><div><h3>Phương thức xử lý nguồn</h3><p>Tách riêng cách dùng nguồn khỏi dạng bài đầu ra.</p></div></div>
              </div>
              <div className="treatment-grid">
                {SOURCE_TREATMENTS.map((treatment) => (
                  <button
                    type="button"
                    key={treatment.id}
                    className={cx("treatment-card", plan.sourceTreatment === treatment.id && "selected")}
                    onClick={() => onChange({ sourceTreatment: treatment.id })}
                    aria-pressed={plan.sourceTreatment === treatment.id}
                  >
                    <span>{treatment.id === "full_translation" ? <Languages size={17} /> : treatment.id === "selective_translation" ? <FileText size={17} /> : <Link2 size={17} />}</span>
                    <div><strong>{treatment.name}</strong><small>{treatment.description}</small></div>
                    <i>{plan.sourceTreatment === treatment.id && <Check size={11} />}</i>
                  </button>
                ))}
              </div>
            </section>
          )}

          <section className="strategy-section commentary-planner">
            <div className="strategy-section-head">
              <div><span>{mode === "synthesis" ? "03" : "02"}</span><div><h3>{mode === "synthesis" ? "Tỷ trọng phân tích độc lập" : "Mức độ định hướng quyết định"}</h3><p>{mode === "synthesis" ? "Giữ ranh giới rõ giữa nội dung nguồn và nhận định." : "Điều chỉnh độ sâu chẩn đoán, so sánh phương án và mức ưu tiên kiến nghị."}</p></div></div>
            </div>
            <div className="intensity-control">
              <div className="intensity-value">
                <strong>{plan.intensity}%</strong>
                <span>{intensityLabel(mode, plan.intensity)}</span>
              </div>
              <div className="strategy-range">
                <input
                  type="range"
                  min={mode === "synthesis" ? 10 : 20}
                  max={mode === "synthesis" ? 60 : 85}
                  step="5"
                  value={plan.intensity}
                  onChange={(event) => {
                    const intensity = Number(event.target.value);
                    onChange({ intensity, intensityLabel: intensityLabel(mode, intensity) });
                  }}
                  aria-label={mode === "synthesis" ? "Tỷ trọng phân tích độc lập" : "Độ sâu phân tích"}
                />
                <div><span>{mode === "synthesis" ? "Bám nguồn" : "Chẩn đoán"}</span><span>So sánh lựa chọn</span><span>{mode === "synthesis" ? "Chuyên sâu" : "Kiến nghị ưu tiên"}</span></div>
              </div>
            </div>

            <div className="aspect-planner">
              <div><strong>Khía cạnh sẽ phân tích</strong><small>Chọn những góc cần xuất hiện rõ trong đề cương và bản thảo.</small></div>
              <div className="strategy-chips">
                {plan.availableAspects.map((aspect) => (
                  <button type="button" key={aspect} className={plan.selectedAspects.includes(aspect) ? "active" : ""} onClick={() => toggleAspect(aspect)}>
                    {plan.selectedAspects.includes(aspect) && <Check size={12} />} {aspect}
                  </button>
                ))}
              </div>
            </div>
          </section>

          <section className="strategy-section">
            <div className="strategy-section-head">
              <div><span>{mode === "synthesis" ? "04" : "03"}</span><div><h3>{mode === "synthesis" ? "Tiêu đề làm việc" : "Tên bản tham vấn"}</h3><p>Chọn một phương án hoặc sửa trực tiếp trước khi tạo khung tham vấn.</p></div></div>
            </div>
            <div className="title-options">
              {plan.workingTitles.map((title, index) => (
                <button type="button" key={`${index}-${title}`} className={plan.selectedTitle === title ? "selected" : ""} onClick={() => onChange({ selectedTitle: title })}>
                  <span>{String(index + 1).padStart(2, "0")}</span><strong>{title}</strong><i>{plan.selectedTitle === title && <Check size={11} />}</i>
                </button>
              ))}
              <label><span>{mode === "synthesis" ? "Chỉnh tiêu đề" : "Chỉnh tên bản tham vấn"}</span><input value={plan.selectedTitle} onChange={(event) => onChange({ selectedTitle: event.target.value })} /></label>
            </div>
          </section>

          <section className="strategy-section execution-plan">
            <div className="strategy-section-head">
              <div><span>{mode === "synthesis" ? "05" : "04"}</span><div><h3>{mode === "synthesis" ? "Chuỗi agent đề xuất" : "Quy trình tham vấn đề xuất"}</h3><p>Mỗi bước có đầu ra và điểm duyệt rõ ràng.</p></div></div>
              <span className="token-estimate">≈ {number(plan.estimatedTotalTokens)} token</span>
            </div>
            <ol className="execution-timeline">
              {plan.steps.map((step, index) => (
                <li key={step.id}>
                  <span className="timeline-number">{String(index + 1).padStart(2, "0")}</span>
                  <div className="timeline-copy">
                    <div><strong>{step.title}</strong><span>{step.agent}</span></div>
                    <p>{step.description}</p>
                    <small>Đầu ra: {step.deliverable}</small>
                  </div>
                  <div className="timeline-meta">
                    <span>{step.approval ? "Cần duyệt" : "Tự động"}</span>
                    <small>{number(step.estimatedTokens)} tk</small>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="strategy-summary">
          <div className="strategy-summary-sticky">
            <p className="eyebrow"><Bot size={12} /> Kết luận của AI planner</p>
            <h3>{selectedFormat.name}</h3>
            <span className="summary-english">{selectedFormat.englishName}</span>

            <div className="summary-block">
              <strong>Vì sao phù hợp</strong>
              <ul>{plan.rationale.map((reason) => <li key={reason}>{reason}</li>)}</ul>
            </div>

            <div className="summary-stats">
              <div><span>Độ dài hợp lý</span><strong>{number(selectedFormat.wordRange[0])}–{number(selectedFormat.wordRange[1])}</strong><small>từ</small></div>
              <div><span>{mode === "synthesis" ? "Bình luận" : "Phân tích"}</span><strong>{plan.intensity}%</strong><small>{intensityLabel(mode, plan.intensity)}</small></div>
            </div>

            {alternativeFormat && alternativeFormat.id !== selectedFormat.id && (
              <button className="alternative-format" type="button" onClick={() => selectFormat(alternativeFormat.id)}>
                <span>Phương án thay thế</span><strong>{alternativeFormat.name}</strong><ArrowRight size={14} />
              </button>
            )}

            {plan.missingInputs.length > 0 && (
              <div className="missing-inputs">
                <strong><CircleAlert size={14} /> Còn cần kiểm tra</strong>
                {plan.missingInputs.map((item) => <p key={item}>{item}</p>)}
              </div>
            )}

            <div className="principles-box">
              <strong><ShieldCheck size={14} /> {mode === "synthesis" ? "Nguyên tắc biên tập" : "Nguyên tắc tham vấn"}</strong>
              {plan.editorialPrinciples.map((principle) => <span key={principle}><Check size={11} /> {principle}</span>)}
            </div>
          </div>
        </aside>
      </div>

      <footer className="strategy-footer">
        <button className="button button-outline" type="button" onClick={onBack} disabled={busy}><ArrowLeft size={15} /> Quay lại chỉnh brief</button>
        <div>
          <span><Settings2 size={14} /> Bạn vẫn có thể đổi chiến lược sau khi quay lại.</span>
          <button className="primary-cta compact" type="button" onClick={onApprove} disabled={busy || !plan.selectedTitle.trim()}>
            {busy ? <LoaderCircle className="spin" size={16} /> : <Target size={16} />}
            {busy ? "Agent đang soạn khung tham vấn…" : mode === "synthesis" ? "Duyệt chiến lược & tạo đề cương" : "Duyệt phương án & soạn bản tham vấn"}
            {!busy && <ArrowRight size={16} />}
          </button>
        </div>
      </footer>
    </section>
  );
}
