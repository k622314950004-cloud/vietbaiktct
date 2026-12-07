import { readFile } from "node:fs/promises";
import { NextResponse } from "next/server";
import { renderArticleHtml, type ArticleHtmlExportInput } from "@/lib/article-template/render";
import { enforceRateLimit } from "@/lib/server/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 30;

function isInput(value: unknown): value is ArticleHtmlExportInput {
  if (!value || typeof value !== "object") return false;
  const input = value as Record<string, unknown>;
  const article = input.article as Record<string, unknown> | undefined;
  const validCitations = Array.isArray(article?.citations) && article.citations.every((citation) => {
    if (!citation || typeof citation !== "object") return false;
    const item = citation as Record<string, unknown>;
    if (typeof item.label !== "string" || typeof item.id !== "string") return false;
    if (item.url === undefined) return true;
    if (typeof item.url !== "string") return false;
    try { const url = new URL(item.url); return url.protocol === "https:" || url.protocol === "http:"; } catch { return false; }
  });
  const validSections = Array.isArray(article?.sections) && article.sections.length <= 20 && article.sections.every((section) => {
    if (!section || typeof section !== "object") return false;
    const item = section as Record<string, unknown>;
    return typeof item.heading === "string" && item.heading.length <= 500 && typeof item.body === "string" && item.body.length <= 100_000;
  });
  return Boolean(article && typeof article.title === "string" && article.title.length <= 1_000 && validSections && validCitations) &&
    typeof input.category === "string" && typeof input.author === "string" && typeof input.publishedAt === "string" &&
    (input.allowCitationAuditWarning === undefined || typeof input.allowCitationAuditWarning === "boolean") &&
    Array.isArray(input.keywords) && input.keywords.every((item) => typeof item === "string") &&
    ["vcci_numeric", "ieee", "apa7", "chicago_author_date", "chicago-author-date", "harvard", "vancouver", "footnote"].includes(String(input.citationStyle));
}

function slug(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80) || "bai-viet";
}

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, "html-export", 30);
  if (limited) return limited;
  try {
    const body: unknown = await request.json();
    if (!isInput(body)) return NextResponse.json({ error: "Dữ liệu xuất HTML không hợp lệ." }, { status: 400 });
    if (body.article.provider === "live" && body.article.review?.status !== "passed") {
      return NextResponse.json(
        { error: "Bản thảo live chưa vượt qua hậu kiểm văn phong. Hãy tạo lại bản thảo trước khi xuất HTML." },
        { status: 409 },
      );
    }
    if (body.article.provider === "live" && body.article.citations.length === 0) {
      return NextResponse.json(
        { error: "Bản thảo live chưa có citation hợp lệ nên chưa thể xuất HTML." },
        { status: 409 },
      );
    }
    if (body.article.provider === "live" && body.article.citationAudit?.status === "failed" && !body.allowCitationAuditWarning) {
      return NextResponse.json(
        { error: "Bản tham vấn còn câu định lượng cần kiểm tra. Bạn có thể xuất kèm cảnh báo citation sau khi xác nhận trên giao diện." },
        { status: 409 },
      );
    }
    if (body.article.provider === "live" && body.article.policyAudit?.status === "failed") {
      return NextResponse.json(
        { error: "Bản tham vấn chưa đạt cấu trúc bắt buộc hoặc còn thể thức/danh xưng bị cấm nên chưa thể xuất HTML." },
        { status: 409 },
      );
    }
    const customTemplatePath = process.env.ARTICLE_MASTER_TEMPLATE_PATH;
    const master = customTemplatePath
      ? await readFile(/* turbopackIgnore: true */ customTemplatePath, "utf8")
      : await readFile(new URL("../../../../lib/article-template/master-template.html", import.meta.url), "utf8");
    const html = renderArticleHtml(master, body);
    return new Response(html, {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Disposition": `attachment; filename="${slug(body.article.title)}.html"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    const message = error instanceof Error && error.message.startsWith("MASTER_TEMPLATE_MISMATCH")
      ? "Master template không đúng cấu trúc yêu cầu."
      : "Không thể tạo file HTML từ master template.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
