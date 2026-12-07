import type { CitationStyle, EditorialMode, GenerateResponse } from "@/lib/ai/types";

export type ArticleHtmlExportInput = {
  article: GenerateResponse;
  category: string;
  author: string;
  publishedAt: string;
  keywords: string[];
  citationStyle: CitationStyle;
  allowCitationAuditWarning?: boolean;
};

const SECTION_IDS = ["hai-truc", "ba-kich-ban", "tin-hieu", "tac-dong-viet-nam", "kien-nghi"];

const escapeHtml = (value: string) => value
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;")
  .replaceAll("'", "&#039;");

function safeHttpUrl(value?: string) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

function inline(value: string) {
  return escapeHtml(value)
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>")
    .replace(/\[(\d+)\]/g, '<a href="#ref-$1" class="cite">[$1]</a>');
}

function firstSentence(value: string) {
  const clean = value
    .replace(/\\n/g, "\n")
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !/^\|.*\|$/.test(line) && !/^[-•]\s+/.test(line) && !/^#{1,6}\s+/.test(line))
    .join(" ")
    .replace(/[*_`>#]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  const match = clean.match(/^(.{35,260}?[.!?])(?:\s|$)/);
  return match?.[1] || clean.slice(0, 240).trim();
}

function renderMarkdownTable(lines: string[], start: number) {
  const header = lines[start].split("|").map((cell) => cell.trim()).filter(Boolean);
  const divider = lines[start + 1]?.split("|").map((cell) => cell.trim()).filter(Boolean) || [];
  if (!header.length || divider.length !== header.length || !divider.every((cell) => /^:?-{3,}:?$/.test(cell))) return null;
  const rows: string[][] = [];
  let index = start + 2;
  while (index < lines.length && lines[index].includes("|")) {
    const row = lines[index].split("|").map((cell) => cell.trim()).filter(Boolean);
    if (row.length !== header.length) break;
    rows.push(row);
    index += 1;
  }
  return {
    next: index,
    html: `
          <div class="table-wrap">
            <table class="comparison-table">
              <thead><tr>${header.map((cell) => `<th>${inline(cell)}</th>`).join("")}</tr></thead>
              <tbody>${rows.map((row) => `<tr>${row.map((cell) => `<td>${inline(cell)}</td>`).join("")}</tr>`).join("")}</tbody>
            </table>
          </div>`,
  };
}

function renderBody(value: string) {
  const lines = value.replace(/\\n/g, "\n").replace(/\r\n/g, "\n").split("\n");
  const parts: string[] = [];
  let index = 0;
  while (index < lines.length) {
    const line = lines[index].trim();
    if (!line) {
      index += 1;
      continue;
    }
    const table = line.includes("|") ? renderMarkdownTable(lines, index) : null;
    if (table) {
      parts.push(table.html);
      index = table.next;
      continue;
    }
    if (/^###\s+/.test(line)) {
      parts.push(`        <h3>${inline(line.replace(/^###\s+/, ""))}</h3>`);
      index += 1;
      continue;
    }
    if (/^>\s?/.test(line)) {
      const quotes: string[] = [];
      while (index < lines.length && /^>\s?/.test(lines[index].trim())) {
        quotes.push(lines[index].trim().replace(/^>\s?/, ""));
        index += 1;
      }
      parts.push(`        <div class="lead-question">${inline(quotes.join(" "))}</div>`);
      continue;
    }
    if (/^[-•]\s+/.test(line)) {
      const items: string[] = [];
      while (index < lines.length && /^[-•]\s+/.test(lines[index].trim())) {
        items.push(lines[index].trim().replace(/^[-•]\s+/, ""));
        index += 1;
      }
      parts.push(`        <ul>${items.map((item) => `<li>${inline(item)}</li>`).join("")}</ul>`);
      continue;
    }
    const paragraph: string[] = [line];
    index += 1;
    while (index < lines.length && lines[index].trim() && !/^(###\s+|>\s?|[-•]\s+)/.test(lines[index].trim()) && !lines[index].includes("|")) {
      paragraph.push(lines[index].trim());
      index += 1;
    }
    parts.push(`        <p>${inline(paragraph.join(" "))}</p>`);
  }
  return parts.join("\n\n");
}

function replaceRequired(source: string, pattern: RegExp, value: string, label: string) {
  if (!pattern.test(source)) throw new Error(`MASTER_TEMPLATE_MISMATCH: ${label}`);
  pattern.lastIndex = 0;
  return source.replace(pattern, () => value);
}

function formatDateVi(value: string) {
  return new Intl.DateTimeFormat("vi-VN", { dateStyle: "long", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(value));
}

function citationStyleLabel(style: CitationStyle) {
  const labels: Record<CitationStyle, string> = {
    vcci_numeric: "VCCI web — đánh số",
    ieee: "IEEE",
    apa7: "APA 7",
    chicago_author_date: "Chicago Author–Date",
    "chicago-author-date": "Chicago Author–Date",
    harvard: "Harvard",
    vancouver: "Vancouver",
    footnote: "Chicago chú thích",
  };
  return labels[style];
}

function renderSections(article: GenerateResponse) {
  const sections = article.sections.length ? article.sections : article.outline.map((heading) => ({ heading, body: "" }));
  const main = sections.slice(0, 5);
  const overflow = sections.slice(5);
  return main.map((section, index) => {
    const id = SECTION_IDS[index];
    const extra = index === 4 && overflow.length
      ? overflow.map((item) => `\n        <h3>${inline(item.heading)}</h3>\n${renderBody(item.body)}`).join("\n")
      : "";
    return `        <h2 id="${id}">${inline(section.heading)}</h2>\n\n${renderBody(section.body)}${extra}`;
  }).join("\n\n");
}

function renderReferences(article: GenerateResponse, style: CitationStyle) {
  if (!article.citations.length) return "          <li id=\"ref-1\"><span class=\"ieee-num\">[1]</span><span class=\"ieee-text\">Chưa có tài liệu tham khảo được xác minh trong bản thảo.</span></li>";
  return article.citations.map((citation, index) => {
    const number = index + 1;
    const text = citation.formatted || [citation.publisher, citation.label, citation.publishedAt, citation.note].filter(Boolean).join(", ");
    const safeUrl = safeHttpUrl(citation.url);
    const link = safeUrl
      ? ` [Online]. Available: <a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(safeUrl)}</a>`
      : "";
    return `          <li id="ref-${number}"><span class="ieee-num">[${number}]</span><span class="ieee-text">${inline(text)}${link}</span></li>`;
  }).join("\n");
}

function renderIpeFrameworks(article: GenerateResponse) {
  if (!article.analysisFramework?.theories.length) return "";
  const roleLabels = { primary: "khung chính", complementary: "khung bổ trợ", counter: "khung phản biện" } as const;
  let referenceIndex = 0;
  const items = article.analysisFramework.theories.map((theory) => {
    const references = (theory.canonicalReferences || [theory.canonicalAttribution]).map((reference) => `<li><span class="ieee-num">[T${++referenceIndex}]</span><span class="ieee-text">${escapeHtml(reference)}</span></li>`).join("");
    return `<li><strong>${escapeHtml(theory.name)}</strong> <span>(${roleLabels[theory.role]})</span><ol class="ieee-list">${references}</ol></li>`;
  }).join("\n");
  return `<section class="references-section" id="khung-ipe"><h2>Nguồn công trình lý thuyết được truy hồi</h2><p>Các khung dưới đây là công cụ giải thích cơ chế, không thay thế bằng chứng thực chứng.</p><ol>${items}</ol></section>`;
}

function renderCitationAuditWarning(input: ArticleHtmlExportInput) {
  const audit = input.article.citationAudit;
  if (!input.allowCitationAuditWarning || audit?.status !== "failed") return "";
  const claims = audit.severeUncitedClaims
    .map((claim) => `<li>${escapeHtml(claim)}</li>`)
    .join("");
  return `<aside class="legal-disclaimer"><strong>Cảnh báo kiểm chứng citation:</strong> File được xuất theo xác nhận của người dùng dù kiểm toán tự động còn đánh dấu ${audit.severeUncitedClaims.length} câu định lượng cần đối chiếu nguồn. Không sử dụng các câu dưới đây làm căn cứ quyết định trước khi kiểm tra thủ công.<ul>${claims}</ul></aside>`;
}

function renderRelated(article: GenerateResponse) {
  const linked = article.citations.filter((citation) => safeHttpUrl(citation.url)).slice(0, 3);
  if (!linked.length) return "          <li><span class=\"related-source\">Chưa có nguồn trực tuyến được đính kèm.</span></li>";
  return linked.map((citation) => `          <li><a href="${escapeHtml(safeHttpUrl(citation.url) || "#")}" target="_blank" rel="noopener noreferrer">${escapeHtml(citation.label)}</a><span class="related-source">${escapeHtml(citation.publisher || "Nguồn tham khảo")}</span></li>`).join("\n");
}

export function renderArticleHtml(master: string, input: ArticleHtmlExportInput) {
  const { article } = input;
  const category = input.category.trim() || "Báo cáo đánh giá tác động và định hướng chính sách";
  const author = input.author.trim() || "Tổ chuyên gia tham vấn chính sách";
  const keywords = [...new Set(input.keywords.map((item) => item.trim()).filter(Boolean))].slice(0, 8);
  const sectionEntries = article.sections.slice(0, 5).map((section, index) => ({ id: SECTION_IDS[index], title: section.heading }));
  const navLinks = [
    '<li><a href="#tong-quan">Nhận định điều hành</a></li>',
    ...sectionEntries.map((section, index) => `<li><a href="#${section.id}">${index + 1}. ${escapeHtml(section.title)}</a></li>`),
    '<li><a href="#tai-lieu-tham-khao">Nguồn sự kiện &amp; chính sách</a></li>',
  ].join("\n        ");
  const summaryItems = article.sections.slice(0, 3).map((section) => `<li><strong>${escapeHtml(section.heading)}:</strong> ${inline(firstSentence(section.body))}</li>`).join("\n          ");
  const date = formatDateVi(input.publishedAt);
  const topicBand = (keywords.length ? keywords.slice(0, 3) : [category]).map(escapeHtml).join(". ") + ".";
  const badges = [category, ...keywords.slice(0, 3)].map((item, index) => `<span class="badge${index === 0 ? " badge-alert" : ""}">${escapeHtml(item)}</span>`).join("\n        ");
  const tags = (keywords.length ? keywords : [category]).map((item) => `<span class="tag-pill">${escapeHtml(item)}</span>`).join("\n          ");
  const toc = [
    '<li><a href="#tong-quan">Nhận định điều hành</a></li>',
    ...sectionEntries.map((section, index) => `<li><a href="#${section.id}">${index + 1}. ${escapeHtml(section.title)}</a></li>`),
    '<li><a href="#tai-lieu-tham-khao">Nguồn sự kiện &amp; chính sách</a></li>',
  ].join("\n          ");

  let html = master;
  html = replaceRequired(html, /<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(article.title)}</title>`, "title");
  html = replaceRequired(html, /<div class="top-bar-brand">[\s\S]*?<\/div>/i, '<div class="top-bar-brand">Báo cáo đánh giá tác động và định hướng chính sách</div>', "top bar brand");
  html = replaceRequired(html, /<div class="top-bar-meta">[\s\S]*?<\/div>/i, `<div class="top-bar-meta"><span>Chuyên mục: ${escapeHtml(category)}</span><span class="utility-divider">|</span><span>Cập nhật: ${escapeHtml(date)}</span></div>`, "top bar meta");
  html = replaceRequired(html, /<div class="blog-identity">[\s\S]*?<\/div>\s*<div class="masthead-actions">/i, `<div class="blog-identity"><div class="blog-kicker">Báo cáo đánh giá tác động</div><div class="blog-name">Định hướng chính sách và ứng phó vĩ mô</div><p class="blog-tagline">Bằng chứng có truy vết, phân tích cơ chế, phương án và kiến nghị ưu tiên cho Việt Nam.</p></div>\n      <div class="masthead-actions">`, "masthead identity");
  html = replaceRequired(html, /<ul class="nav-links" id="articleNavLinks">[\s\S]*?<\/ul>/i, `<ul class="nav-links" id="articleNavLinks">\n        ${navLinks}\n      </ul>`, "navigation");
  html = replaceRequired(html, /<div class="topic-band" aria-label="Chuyên mục">[\s\S]*?<\/div>/i, `<div class="topic-band" aria-label="Chuyên mục">${topicBand}</div>`, "topic band");
  html = replaceRequired(html, /<div class="breadcrumb">[\s\S]*?<\/div>/i, `<div class="breadcrumb"><span>Trang chủ</span><span class="sep">/</span><span>${escapeHtml(category)}</span><span class="sep">/</span><span>${escapeHtml(article.title)}</span></div>`, "breadcrumb");
  html = replaceRequired(html, /<div class="category-badges">[\s\S]*?<\/div>/i, `<div class="category-badges">\n        ${badges}\n      </div>`, "badges");
  html = replaceRequired(html, /<h1 class="article-title">[\s\S]*?<\/h1>/i, `<h1 class="article-title">${escapeHtml(article.title)}</h1>`, "headline");
  html = replaceRequired(html, /<div class="post-meta">[\s\S]*?<\/div>\s*<div class="mobile-share"/i, `<div class="post-meta"><div class="meta-left"><span class="meta-author">${escapeHtml(author)}</span><span class="meta-dot">&bull;</span><span>Ngày cập nhật: ${escapeHtml(date)}</span></div><div>Chuẩn trích dẫn: ${citationStyleLabel(input.citationStyle)}</div></div>\n\n      <div class="mobile-share"`, "metadata");
  html = replaceRequired(html, /<aside class="share-rail"[\s\S]*?<\/aside>/i, "", "share rail");
  html = replaceRequired(html, /<div class="mobile-share"[\s\S]*?<\/div>/i, "", "mobile share");
  html = replaceRequired(html, /<aside class="key-takeaways" aria-label="Điểm nhấn chính">[\s\S]*?<\/aside>/i, `<aside class="key-takeaways" aria-label="Điểm nhấn chính"><div class="key-takeaways-title">Nhận định điều hành</div><ul>${summaryItems || `<li>${inline(article.dek)}</li>`}</ul></aside>`, "executive summary");
  const articleBody = `<article class="article-body">\n        <p><strong>${inline(article.dek)}</strong></p>\n\n${renderSections(article)}\n\n        <div class="closing-callout">${inline(article.warnings[0] || "Bản tham vấn cần được kiểm tra dữ kiện, thẩm quyền và nguồn trước khi sử dụng.")}</div>\n\n        ${renderCitationAuditWarning(input)}\n\n        ${renderIpeFrameworks(article)}\n\n        <section class="references-section" id="tai-lieu-tham-khao"><h2>Nguồn sự kiện và văn bản chính sách (Chuẩn ${citationStyleLabel(input.citationStyle)})</h2><ol class="ieee-list">\n${renderReferences(article, input.citationStyle)}\n        </ol></section>\n\n        <div class="article-tags"><span class="tags-label">Từ khóa phân tích:</span>${tags}</div>\n\n        <div class="legal-disclaimer"><strong>Lưu ý sử dụng:</strong> Đây là bản tham vấn hỗ trợ quyết định, không phải quyết định hành chính và không thay thế ý kiến pháp lý, đầu tư hoặc thương mại chuyên nghiệp. Dữ kiện, thẩm quyền cơ quan và điều kiện thực thi phải được đối chiếu với tài liệu gốc trước khi sử dụng.</div>\n      </article>`;
  html = replaceRequired(html, /<article class="article-body">[\s\S]*?<\/article>/i, articleBody, "article body");
  const sidebar = `<aside class="sidebar" aria-label="Thông tin bổ trợ"><div class="widget"><div class="widget-title">Mục lục bản tham vấn</div><ul class="toc-list" id="tocList">${toc}</ul></div><div class="widget"><div class="widget-title">Thông tin tham vấn</div><ul class="timeline-mini"><li><span class="timeline-date">Sản phẩm</span>${escapeHtml(category)}</li><li><span class="timeline-date">Đơn vị soạn</span>${escapeHtml(author)}</li><li><span class="timeline-date">Ngày cập nhật</span>${escapeHtml(date)}</li></ul></div><div class="widget"><div class="widget-title">Nguồn liên quan</div><ul class="related-list">${renderRelated(article)}</ul></div><div class="widget"><div class="widget-title">Nguyên tắc sử dụng</div><p>Phân biệt dữ kiện có nguồn, suy luận lý thuyết và kiến nghị. Kiểm tra lại thẩm quyền, chi phí và điều kiện thực thi trước khi sử dụng.</p></div></aside>`;
  html = replaceRequired(html, /<aside class="sidebar" aria-label="Thông tin bổ trợ">[\s\S]*?<\/aside>/i, sidebar, "sidebar");
  html = replaceRequired(html, /<div class="footer-inner">[\s\S]*?<\/div>\s*<\/footer>/i, `<div class="footer-inner"><div class="footer-brand">Báo cáo đánh giá tác động</div><div>&copy; ${new Date(input.publishedAt).getFullYear()} Định hướng chính sách và ứng phó vĩ mô</div></div>\n  </footer>`, "footer");
  return html.replace(/<!--[\s\S]*?-->/g, "");
}
