"use client";

import { Check, Clock3, ExternalLink, Flame, Globe2, LoaderCircle, Radar, ShieldCheck, Sparkles, X } from "lucide-react";
import { useState } from "react";
import type { EditorialMode, TrendingTopic, TrendScanResponse, TrendWindowHours } from "@/lib/ai/types";
import { fetchJson } from "@/lib/client/fetch-json";

type Props = {
  initialMode: EditorialMode;
  onClose: () => void;
  onApply: (topic: TrendingTopic, mode: EditorialMode, window: TrendScanResponse["window"]) => void;
};

const WINDOW_OPTIONS: Array<{ hours: TrendWindowHours; short: string; long: string }> = [
  { hours: 12, short: "12h", long: "12 giờ" },
  { hours: 168, short: "7 ngày", long: "7 ngày" },
  { hours: 504, short: "21 ngày", long: "21 ngày" },
];

function windowLabel(hours: TrendWindowHours, form: "short" | "long" = "long") {
  return WINDOW_OPTIONS.find((option) => option.hours === hours)?.[form] || `${hours} giờ`;
}

function localTime(value: string) {
  return new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(value));
}

function ageLabel(value: string) {
  const hours = Math.max(0, Math.round((Date.now() - new Date(value).getTime()) / 3_600_000));
  if (hours < 1) return "Vừa cập nhật";
  if (hours < 48) return `${hours} giờ trước`;
  return `${Math.max(2, Math.round(hours / 24))} ngày trước`;
}

export function TrendingTopicsModal({ initialMode, onClose, onApply }: Props) {
  const [limit, setLimit] = useState(5);
  const [windowHours, setWindowHours] = useState<TrendWindowHours>(12);
  const [mode, setMode] = useState<EditorialMode>(initialMode);
  const [state, setState] = useState<"idle" | "scanning" | "done" | "error">("idle");
  const [result, setResult] = useState<TrendScanResponse | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const changeWindow = (value: TrendWindowHours) => {
    setWindowHours(value);
    setState("idle");
    setResult(null);
    setSelectedId(null);
    setError("");
  };

  const changeLimit = (value: number) => {
    setLimit(value);
    setState("idle");
    setResult(null);
    setSelectedId(null);
    setError("");
  };

  const scan = async () => {
    setState("scanning");
    setError("");
    setResult(null);
    setSelectedId(null);
    try {
      const { response, data } = await fetchJson<TrendScanResponse>("/api/trends/scan", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ limit, windowHours }) });
      if (!response.ok || !("topics" in data)) throw new Error("error" in data && data.error ? data.error : "Không thể quét chủ đề.");
      setResult(data);
      setSelectedId(data.topics[0]?.id || null);
      setState("done");
    } catch (caught) {
      setState("error");
      setError(caught instanceof Error ? caught.message : "Không thể quét chủ đề.");
    }
  };

  const selected = result?.topics.find((topic) => topic.id === selectedId) || null;

  return (
    <div className="trend-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="trend-modal" role="dialog" aria-modal="true" aria-labelledby="trend-title">
        <header className="trend-header">
          <div className="trend-heading"><span><Radar size={21} /></span><div><p>Live intelligence radar</p><h2 id="trend-title">Chủ đề kinh tế–chính trị quốc tế · {windowLabel(windowHours, "short")}</h2></div></div>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Đóng"><X size={18} /></button>
        </header>

        <div className="trend-controls">
          <div className="trend-control-group"><span>Khoảng thời gian</span><div className="trend-window-options" role="group" aria-label="Khoảng thời gian quét">{WINDOW_OPTIONS.map((option) => <button key={option.hours} type="button" className={windowHours === option.hours ? "active" : ""} aria-pressed={windowHours === option.hours} disabled={state === "scanning"} onClick={() => changeWindow(option.hours)}>{option.short}</button>)}</div></div>
          <div className="trend-control-group"><span>Số chủ đề đề xuất</span><div className="trend-limit" role="group" aria-label="Số chủ đề đề xuất">{[1,2,3,4,5].map((value) => <button key={value} type="button" className={limit === value ? "active" : ""} aria-pressed={limit === value} disabled={state === "scanning"} onClick={() => changeLimit(value)}>{value}</button>)}</div></div>
          <div className="trend-focus"><span>Kinh tế vĩ mô</span><span>Thương mại</span><span>Thuế quan</span><span>Địa chính trị</span><span>Chuỗi cung ứng</span></div>
          <button className="primary-cta compact" type="button" onClick={scan} disabled={state === "scanning"}>{state === "scanning" ? <LoaderCircle className="spin" size={16} /> : <Radar size={16} />}{state === "scanning" ? "Đang quét tin toàn cầu…" : `Quét xu hướng ${windowLabel(windowHours, "short")}`}</button>
        </div>

        {state === "idle" && <div className="trend-empty"><div><Globe2 size={30} /><Flame size={20} /></div><h3>Tìm tín hiệu mới nhất trước khi chọn đề tài</h3><p>Agent tìm các chủ đề được báo cáo trong {windowLabel(windowHours)} gần nhất và chỉ giữ kết quả có ít nhất hai citation độc lập. Hãy mở nguồn để kiểm tra thời điểm xuất bản trước khi dùng.</p></div>}
        {state === "scanning" && <div className="trend-loading"><div className="trend-radar"><Radar size={28} /><i /><i /></div><h3>Đang quét và xếp hạng tín hiệu</h3><ol><li className="done"><Check size={12} /> Quét kinh tế và thương mại quốc tế</li><li className="active"><LoaderCircle className="spin" size={12} /> Gom nguồn cùng một sự kiện</li><li>Kiểm tra cửa sổ {windowLabel(windowHours)}</li><li>Xếp hạng mức đáng viết cho VCCI</li></ol></div>}
        {error && <div className="trend-error"><Flame size={18} /><div><strong>Radar chưa hoàn tất</strong><span>{error}</span></div><button type="button" onClick={scan}>Quét lại</button></div>}

        {state === "done" && result && (
          <div className="trend-results">
            <div className="trend-window"><Clock3 size={14} /><strong>{windowLabel(result.window.hours)}</strong><span>{localTime(result.window.cutoffAt)} – {localTime(result.window.asOf)} (giờ Việt Nam)</span><b>{result.scannedCitationCount} citation đã quét</b></div>
            {result.topics.length ? <div className="trend-topic-list">{result.topics.map((topic) => <TrendCard key={topic.id} topic={topic} selected={selectedId === topic.id} onSelect={() => setSelectedId(topic.id)} />)}</div> : <div className="trend-empty compact"><h3>Chưa có chủ đề đủ mạnh</h3><p>Không có sự kiện nào đồng thời đáp ứng cửa sổ {windowLabel(result.window.hours)} và tối thiểu hai nguồn độc lập. Hãy quét lại sau.</p></div>}
            <div className="trend-warnings">{result.warnings.map((warning) => <p key={warning}><ShieldCheck size={12} /> {warning}</p>)}</div>
          </div>
        )}

        <footer className="trend-footer">
          <div className="trend-mode"><span>Điền chủ đề vào:</span><button type="button" className={mode === "synthesis" ? "active" : ""} onClick={() => setMode("synthesis")}>Tổng hợp / biên dịch</button><button type="button" className={mode === "original" ? "active" : ""} onClick={() => setMode("original")}>Viết mới hoàn toàn</button></div>
          <button type="button" className="button button-quiet" onClick={onClose}>Hủy</button>
          <button type="button" className="primary-cta compact" disabled={!selected || !result} onClick={() => selected && result && onApply(selected, mode, result.window)}><Sparkles size={16} /> Chọn chủ đề này</button>
        </footer>
      </section>
    </div>
  );
}

function TrendCard({ topic, selected, onSelect }: { topic: TrendingTopic; selected: boolean; onSelect: () => void }) {
  return (
    <article className={`trend-topic-card${selected ? " selected" : ""}`}>
      <button type="button" className="trend-topic-select" onClick={onSelect} aria-pressed={selected}><span>#{topic.rank}</span><i>{selected && <Check size={12} />}</i></button>
      <div className="trend-topic-main">
        <div className="trend-topic-meta"><span>{topic.category}</span>{topic.regions.map((region) => <span key={region}>{region}</span>)}<b><Clock3 size={11} /> {ageLabel(topic.latestPublishedAt)}</b></div>
        <h3>{topic.title}</h3><p>{topic.summary}</p>
        <div className="trend-insight"><strong>Vì sao đáng viết</strong><span>{topic.whyItMatters}</span></div>
        <div className="trend-vietnam"><strong>Góc Việt Nam</strong><span>{topic.vietnamAngle || "Cần phát triển thêm góc liên hệ Việt Nam."}</span></div>
        <div className="trend-card-bottom"><span className="trend-heat"><Flame size={12} /> Hot score {topic.heatScore}/100</span><span>{topic.citations.length} nguồn độc lập</span><span>{topic.confidence === "high" ? "Độ phủ cao" : "Độ phủ vừa"}</span></div>
        <details><summary>Nguồn xác nhận</summary><div className="trend-citations">{topic.citations.map((citation) => <a key={citation.id} href={citation.url} target="_blank" rel="noopener noreferrer"><span>{citation.publisher}</span><strong>{citation.title}</strong><ExternalLink size={12} /></a>)}</div></details>
      </div>
    </article>
  );
}
