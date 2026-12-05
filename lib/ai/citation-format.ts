import type { ArticleSection, Citation, CitationStyle, SourceCandidateType, SourceInput } from "./types";

export type CitationRegistrySource = {
  id: string;
  title: string;
  publisher: string;
  url?: string;
  publishedAt?: string | null;
  sourceType: SourceCandidateType | "user_document";
  note: string;
};

export const CITATION_STYLE_LABELS: Record<CitationStyle, string> = {
  vcci_numeric: "VCCI web — đánh số",
  apa7: "APA 7",
  harvard: "Harvard",
  chicago_author_date: "Chicago Author–Date",
  "chicago-author-date": "Chicago Author–Date",
  ieee: "IEEE",
  vancouver: "Vancouver",
  footnote: "Chicago chú thích",
};

function publisherFromUrl(url?: string) {
  if (!url) return "Nguồn do biên tập viên cung cấp";
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return "Nguồn trực tuyến"; }
}

function yearOf(value?: string | null) {
  if (!value) return "n.d.";
  const year = new Date(value).getUTCFullYear();
  return Number.isFinite(year) ? String(year) : "n.d.";
}

function cleanUrl(value: string) {
  try {
    const url = new URL(value);
    url.searchParams.delete("utm_source");
    url.searchParams.delete("utm_medium");
    url.searchParams.delete("utm_campaign");
    url.hash = "";
    return url.toString();
  } catch { return undefined; }
}

export function registryFromSynthesisSources(sources: SourceInput[]): CitationRegistrySource[] {
  return sources
    .filter((source) => {
      const content = source.content.trim();
      return content && !(source.kind === "url" && /^https?:\/\/\S+$/i.test(content));
    })
    .map((source, index) => {
      const raw = source.content.trim();
      const url = /^https?:\/\/\S+$/i.test(raw) ? cleanUrl(raw) : undefined;
      return {
        id: `S${index + 1}`,
        title: source.label.trim() || `Nguồn ${index + 1}`,
        publisher: source.publisher || publisherFromUrl(url),
        url,
        publishedAt: null,
        sourceType: source.sourceType || (url ? "unknown" : "user_document"),
        note: source.snippet || (url ? "URL/metadata do biên tập viên duyệt; cần kiểm tra nội dung gốc." : "Nội dung do biên tập viên cung cấp."),
      };
    });
}

export function formatCitation(source: CitationRegistrySource, index: number, style: CitationStyle) {
  const year = yearOf(source.publishedAt);
  const yearWithPeriod = year.endsWith(".") ? year : `${year}.`;
  const url = source.url || "";
  const publisher = source.publisher || "Không rõ cơ quan";
  const title = source.title;
  switch (style) {
    case "vcci_numeric":
      return `[${index + 1}] ${publisher}, “${title},” ${yearWithPeriod}${url ? ` ${url}` : ""}`;
    case "apa7":
      return `${publisher}. (${year}). ${title}.${url ? ` ${url}` : ""}`;
    case "harvard":
      return `${publisher} (${year}) ‘${title}’.${url ? ` Available at: ${url}` : ""}`;
    case "chicago-author-date":
    case "chicago_author_date":
      return `${publisher}. ${yearWithPeriod} “${title}.”${url ? ` ${url}.` : ""}`;
    case "ieee":
      return `[${index + 1}] ${publisher}, “${title},” ${yearWithPeriod}${url ? ` [Online]. Available: ${url}` : ""}`;
    case "vancouver":
      return `${index + 1}. ${publisher}. ${title} [Internet]. ${yearWithPeriod}${url ? ` Available from: ${url}` : ""}`;
    case "footnote":
      return `${index + 1}. ${publisher}, “${title},” ${year}${url ? `, ${url}` : ""}.`;
  }
}

function inlineMarker(source: CitationRegistrySource, index: number, style: CitationStyle) {
  const year = yearOf(source.publishedAt);
  switch (style) {
    case "vcci_numeric": return `[${index + 1}]`;
    case "apa7": return `(${source.publisher}, ${year})`;
    case "harvard": return `(${source.publisher} ${year})`;
    case "chicago-author-date": return `(${source.publisher} ${year})`;
    case "chicago_author_date": return `(${source.publisher} ${year})`;
    case "ieee": return `[${index + 1}]`;
    case "vancouver": return `(${index + 1})`;
    case "footnote": return `[${index + 1}]`;
  }
}

export function applyCitationStyle(
  sections: ArticleSection[],
  registry: CitationRegistrySource[],
  style: CitationStyle,
  modelCitations: Citation[] = [],
) {
  const modelNotes = new Map(modelCitations.map((citation) => [citation.id.toUpperCase(), citation.note]));
  const indexById = new Map(registry.map((source, index) => [source.id.toUpperCase(), index]));
  const markerPattern = /\[((?:S|R)\d+)(?:\s*,\s*((?:S|R)\d+))*\]/gi;
  const referencedIds = new Set<string>();
  const unknownIds = new Set<string>();
  for (const section of sections) {
    for (const marker of section.body.matchAll(markerPattern)) {
      for (const idMatch of marker[0].matchAll(/(?:S|R)\d+/gi)) {
        const id = idMatch[0].toUpperCase();
        if (indexById.has(id)) referencedIds.add(id);
        else unknownIds.add(id);
      }
    }
  }
  const usedRegistry = registry.filter((source) => referencedIds.has(source.id.toUpperCase()));
  const usedIndexById = new Map(usedRegistry.map((source, index) => [source.id.toUpperCase(), index]));

  const styledSections = sections.map((section) => ({
    ...section,
    body: section.body.replace(markerPattern, (full) => {
      const ids = [...full.matchAll(/(?:S|R)\d+/gi)].map((match) => match[0].toUpperCase());
      const markers = ids
        .map((id) => {
          const index = usedIndexById.get(id);
          return index === undefined ? null : inlineMarker(usedRegistry[index], index, style);
        })
        .filter((value): value is string => Boolean(value));
      return markers.length ? [...new Set(markers)].join(style === "ieee" ? "" : "; ") : "";
    }),
  }));

  const citations: Citation[] = usedRegistry.map((source, index) => ({
    id: source.id,
    label: source.title,
    note: modelNotes.get(source.id.toUpperCase()) || source.note,
    url: source.url,
    publisher: source.publisher,
    publishedAt: source.publishedAt,
    sourceType: source.sourceType,
    formatted: formatCitation(source, index, style),
  }));

  const warnings = [
    ...(unknownIds.size ? [`Đã loại citation ID không tồn tại: ${[...unknownIds].join(", ")}.`] : []),
    ...(!citations.length && registry.length ? ["Bản thảo chưa gắn được citation inline vào nguồn đã khóa."] : []),
  ];
  return { sections: styledSections, citations, warnings };
}
