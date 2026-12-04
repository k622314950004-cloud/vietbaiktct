"use client";

import {
  AlertTriangle,
  CalendarDays,
  Check,
  ExternalLink,
  Globe2,
  Landmark,
  LoaderCircle,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import type { ReactNode } from "react";
import { useMemo, useState } from "react";
import type { DiscoveredSource, SourceDiscoveryResponse } from "@/lib/ai/types";
import { fetchJson } from "@/lib/client/fetch-json";

type Props = {
  initialQuery: string;
  angle: string;
  audience: string;
  existingUrls: string[];
  maxSelectable: number;
  onClose: () => void;
  onImport: (sources: DiscoveredSource[]) => void;
};

const SOURCE_TYPE_LABELS = {
  official: "Cơ quan chính thức",
  international_org: "Tổ chức quốc tế",
  research: "Nghiên cứu",
  law_firm: "Hãng luật / tư vấn",
  news: "Báo chí",
  unknown: "Nguồn khác",
};

function reliabilityLabel(score: number) {
  if (score >= 80) return "Cao";
  if (score >= 65) return "Khá";
  return "Cần xem xét";
}

export function SourceDiscoveryModal(props: Props) {
  const [query, setQuery] = useState(props.initialQuery || props.angle);
  const [freshness, setFreshness] = useState<"year" | "three_years" | "any">("three_years");
  const [state, setState] = useState<"idle" | "searching" | "done" | "error">("idle");
  const [result, setResult] = useState<SourceDiscoveryResponse | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [error, setError] = useState("");

  const grouped = useMemo(() => ({
    international: result?.sources.filter((source) => source.scope === "international") || [],
    vietnam: result?.sources.filter((source) => source.scope === "vietnam") || [],
  }), [result]);

  const runSearch = async () => {
    if (query.trim().length < 3) {
      setError("Hãy nhập chủ đề tìm kiếm rõ hơn.");
      return;
    }
    setState("searching");
    setError("");
    setResult(null);
    setSelected(new Set());
    try {
      const { response, data } = await fetchJson<SourceDiscoveryResponse>("/api/sources/discover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: query.trim(),
          angle: props.angle,
          audience: props.audience,
          vietnamCount: 3,
          internationalCount: 3,
          freshness,
          existingUrls: props.existingUrls,
        }),
      });
      if (!response.ok || !("sources" in data)) throw new Error("error" in data && data.error ? data.error : "Không thể tìm nguồn.");
      setResult(data);
      setState("done");
      setSelected(new Set(data.sources.slice(0, Math.max(0, props.maxSelectable)).map((source) => source.id)));
    } catch (caught) {
      setState("error");
      setError(caught instanceof Error ? caught.message : "Không thể tìm nguồn.");
    }
  };

  const toggle = (id: string) => {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else if (next.size < props.maxSelectable) next.add(id);
      return next;
    });
  };

  const selectedSources = result?.sources.filter((source) => selected.has(source.id)) || [];
  const selectedVietnam = selectedSources.filter((source) => source.scope === "vietnam").length;
  const selectedInternational = selectedSources.length - selectedVietnam;

  return (
    <div className="discovery-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && props.onClose()}>
      <section className="discovery-modal" role="dialog" aria-modal="true" aria-labelledby="discovery-title">
        <header className="discovery-header">
          <div className="discovery-heading">
            <span><Sparkles size={20} /></span>
            <div><p>AI source discovery</p><h2 id="discovery-title">Tự động tìm nguồn phù hợp</h2></div>
          </div>
          <button type="button" className="modal-close" onClick={props.onClose} aria-label="Đóng"><X size={18} /></button>
        </header>

        <div className="discovery-search-box">
          <label><span>Chủ đề tìm kiếm</span><textarea rows={2} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Nhập chủ đề, vấn đề hoặc câu hỏi nghiên cứu…" /></label>
          <div className="discovery-search-options">
            <label><span>Khoảng thời gian</span><select value={freshness} onChange={(event) => setFreshness(event.target.value as typeof freshness)}><option value="year">12 tháng gần nhất</option><option value="three_years">3 năm gần nhất</option><option value="any">Không giới hạn</option></select></label>
            <div className="discovery-balance"><span><Globe2 size={15} /> 3 nguồn quốc tế</span><span><Landmark size={15} /> 3 nguồn Việt Nam</span></div>
            <button type="button" className="primary-cta compact" onClick={runSearch} disabled={state === "searching" || query.trim().length < 3}>{state === "searching" ? <LoaderCircle className="spin" size={16} /> : <Search size={16} />}{state === "searching" ? "Đang tìm và sàng lọc…" : "Bắt đầu tìm nguồn"}</button>
          </div>
        </div>

        {state === "searching" && (
          <div className="discovery-loading" aria-live="polite">
            <div className="discovery-loading-icon"><Search size={24} /><span /></div>
            <h3>AI đang tìm và kiểm tra nguồn</h3>
            <ol><li className="done"><Check size={12} /> Mở rộng truy vấn tiếng Việt và tiếng Anh</li><li className="active"><LoaderCircle className="spin" size={12} /> Tìm nguồn quốc tế và trong nước</li><li>Loại trùng và kiểm tra citation</li><li>Chấm mức liên quan và độ tin cậy</li></ol>
          </div>
        )}

        {error && <div className="discovery-error" role="alert"><AlertTriangle size={17} /><div><strong>Chưa thể tìm nguồn</strong><span>{error}</span></div><button type="button" onClick={runSearch}>Thử lại</button></div>}

        {state === "idle" && !error && (
          <div className="discovery-empty"><div><Globe2 size={28} /><Landmark size={20} /></div><h3>Nguồn quốc tế và Việt Nam trong một lượt tìm</h3><p>AI ưu tiên cơ quan chính thức, tổ chức quốc tế và nghiên cứu có thể truy vết; bạn luôn duyệt trước khi thêm.</p></div>
        )}

        {state === "done" && result && (
          <div className="discovery-results">
            <div className="discovery-summary"><div><strong>{result.sources.length} nguồn có citation</strong><span>{result.usage.estimated ? "Token ước tính" : `${result.usage.totalTokens.toLocaleString("vi-VN")} token thực`}</span></div><p><ShieldCheck size={14} /> Chỉ hiển thị URL được công cụ web search trích dẫn.</p></div>
            <SourceGroup title="Nguồn quốc tế" icon={<Globe2 size={16} />} sources={grouped.international} selected={selected} maxReached={selected.size >= props.maxSelectable} onToggle={toggle} />
            <SourceGroup title="Nguồn Việt Nam" icon={<Landmark size={16} />} sources={grouped.vietnam} selected={selected} maxReached={selected.size >= props.maxSelectable} onToggle={toggle} />
            {result.sources.length === 0 && <div className="discovery-empty compact"><h3>Không có nguồn phù hợp</h3><p>Hãy thử mở rộng khoảng thời gian hoặc dùng chủ đề ít đặc thù hơn.</p></div>}
            <div className="discovery-warnings">{result.warnings.map((warning) => <p key={warning}><AlertTriangle size={12} /> {warning}</p>)}</div>
          </div>
        )}

        <footer className="discovery-footer">
          <div><strong>Đã chọn {selected.size} nguồn</strong><span>{selectedInternational} quốc tế · {selectedVietnam} Việt Nam</span></div>
          <button type="button" className="button button-quiet" onClick={props.onClose}>Hủy</button>
          <button type="button" className="primary-cta compact" disabled={!selected.size} onClick={() => props.onImport(selectedSources)}><Check size={16} /> Duyệt & thêm {selected.size} nguồn</button>
        </footer>
      </section>
    </div>
  );
}

function SourceGroup({ title, icon, sources, selected, maxReached, onToggle }: { title: string; icon: ReactNode; sources: DiscoveredSource[]; selected: Set<string>; maxReached: boolean; onToggle: (id: string) => void }) {
  if (!sources.length) return null;
  return (
    <section className="source-candidate-group">
      <div className="source-candidate-group-head"><h3>{icon} {title}</h3><span>{sources.length}</span></div>
      <div className="source-candidate-list">
        {sources.map((source) => {
          const checked = selected.has(source.id);
          return (
            <article key={source.id} className={`source-candidate-card${checked ? " selected" : ""}`}>
              <button type="button" className="source-select" onClick={() => onToggle(source.id)} disabled={!checked && maxReached} aria-pressed={checked} aria-label={`${checked ? "Bỏ chọn" : "Chọn"} ${source.title}`}>{checked && <Check size={13} />}</button>
              <div className="source-candidate-main">
                <div className="source-candidate-tags"><span className={`scope ${source.scope}`}>{source.scope === "vietnam" ? "Việt Nam" : "Quốc tế"}</span><span>{SOURCE_TYPE_LABELS[source.sourceType]}</span><span>{source.language.toUpperCase()}</span></div>
                <h4>{source.title}</h4>
                <p className="source-publisher">{source.publisher} · {source.domain}{source.publishedAt ? <> · <CalendarDays size={11} /> {source.publishedAt}</> : ""}</p>
                <p className="source-relevance">{source.relevance}</p>
                <div className="source-candidate-bottom"><span className={`reliability score-${Math.floor(source.reliabilityScore / 20)}`}><ShieldCheck size={12} /> Tin cậy {source.reliabilityScore}/100 · {reliabilityLabel(source.reliabilityScore)}</span><span className="source-role">{source.role}</span><a href={source.url} target="_blank" rel="noopener noreferrer">Mở nguồn <ExternalLink size={12} /></a></div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
