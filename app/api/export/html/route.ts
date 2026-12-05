import { readFile } from "node:fs/promises";
import { NextResponse } from "next/server";
import { renderArticleHtml, type ArticleHtmlExportInput } from "@/lib/article-template/render";

export const runtime = "nodejs";
export const maxDuration = 30;

function isInput(value: unknown): value is ArticleHtmlExportInput {
  if (!value || typeof value !== "object") return false;
  const input = value as Record<string, unknown>;
  const article = input.article as Record<string, unknown> | undefined;
  return Boolean(article && typeof article.title === "string" && Array.isArray(article.sections) && Array.isArray(article.citations)) &&
    typeof input.category === "string" && typeof input.author === "string" && typeof input.publishedAt === "string" &&
    Array.isArray(input.keywords) && input.keywords.every((item) => typeof item === "string") &&
    ["vcci_numeric", "ieee", "apa7", "chicago_author_date", "chicago-author-date", "harvard", "vancouver", "footnote"].includes(String(input.citationStyle));
}

function slug(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80) || "bai-viet";
}

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    if (!isInput(body)) return NextResponse.json({ error: "Dữ liệu xuất HTML không hợp lệ." }, { status: 400 });
    if (body.article.provider === "live" && body.article.review?.status !== "passed") {
      return NextResponse.json(
        { error: "Bản thảo live chưa vượt qua hậu kiểm văn phong. Hãy tạo lại bản thảo trước khi xuất HTML." },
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
