import type {
  AiProvider,
  EditorialFormatId,
  EditorialFormatOption,
  EditorialPlan,
  EditorialPlanStep,
  GenerateRequest,
  GenerateResponse,
  OriginalRequest,
  SynthesisRequest,
} from "./types";

const estimateTokens = (value: string) => Math.max(1, Math.ceil(value.length / 3.5));

const clean = (value: string, fallback: string) => value.trim() || fallback;

const SYNTHESIS_ASPECTS = [
  "Cơ chế kinh tế & logic chính sách",
  "Chất lượng bằng chứng & hạn chế dữ liệu",
  "Thương mại, đầu tư & chuỗi cung ứng",
  "Tác động theo ngành/doanh nghiệp",
  "Hàm ý cho Việt Nam & ASEAN",
  "Rủi ro, cơ hội & kịch bản",
  "Khả năng thực thi & tuân thủ",
];

const ORIGINAL_ASPECTS = [
  "Kinh tế vĩ mô",
  "Thương mại quốc tế",
  "Địa kinh tế & chính trị",
  "Tác động doanh nghiệp",
  "Hàm ý chính sách Việt Nam",
  "Kịch bản tương lai",
  "Phản biện & giới hạn lập luận",
];

const SYNTHESIS_FORMATS: EditorialFormatOption[] = [
  {
    id: "report_digest",
    name: "Lược giải báo cáo chuyên sâu",
    englishName: "Report Digest",
    summary: "Chắt lọc phát hiện, phương pháp và số liệu quan trọng từ một báo cáo trụ cột.",
    bestFor: "Một báo cáo dài, đáng tin cậy từ WTO, World Bank, IMF, OECD hoặc cơ quan nhà nước.",
    wordRange: [1000, 1500],
    fit: 91,
    requirements: ["Một nguồn trụ cột", "Nguồn trong nước để đối chiếu"],
  },
  {
    id: "multi_source_synthesis",
    name: "Tổng hợp phân tích đa nguồn",
    englishName: "Multi-source Analytical Synthesis",
    summary: "Tạo bài độc lập theo luận điểm, chỉ ra điểm hội tụ, khác biệt và khoảng trống bằng chứng.",
    bestFor: "Ba đến năm nguồn cùng chủ đề có dữ liệu hoặc nhận định bổ sung cho nhau.",
    wordRange: [1500, 2200],
    fit: 84,
    requirements: ["Tối thiểu 3 nguồn", "Ma trận nguồn – luận điểm"],
  },
  {
    id: "debate_digest",
    name: "Đối chiếu tranh luận",
    englishName: "Debate & Evidence Digest",
    summary: "Lập bản đồ các luồng quan điểm và đánh giá trọng lượng bằng chứng của từng phía.",
    bestFor: "Chủ đề có ít nhất hai nhóm quan điểm đối lập và đủ dữ liệu phản biện.",
    wordRange: [1600, 2300],
    fit: 76,
    requirements: ["Nguồn đại diện cho các phía", "Không tạo cân bằng giả"],
  },
  {
    id: "annotated_policy_update",
    name: "Giải nghĩa cập nhật chính sách",
    englishName: "Annotated Policy Update",
    summary: "Giải thích cơ chế áp dụng, nhóm chịu tác động và hàm ý thực tiễn của chính sách mới.",
    bestFor: "Văn bản chính sách, thuế quan, hiệp định hoặc quy định vừa ban hành.",
    wordRange: [1000, 1600],
    fit: 72,
    requirements: ["Văn bản gốc", "Kiểm tra hiệu lực và ngày áp dụng"],
  },
];

const ORIGINAL_FORMATS: EditorialFormatOption[] = [
  {
    id: "policy_analysis",
    name: "Phân tích chính sách",
    englishName: "Policy Analysis",
    summary: "Giải thích mục tiêu, cơ chế tác động, đánh đổi và hàm ý thực thi của một lựa chọn chính sách.",
    bestFor: "Chủ đề có câu hỏi chính sách rõ và cần gắn với lựa chọn của Việt Nam.",
    wordRange: [1500, 2200],
    fit: 92,
    requirements: ["Câu hỏi chính sách", "Bằng chứng định lượng hoặc văn bản gốc"],
  },
  {
    id: "issue_explainer",
    name: "Giải mã sự kiện",
    englishName: "Issue Explainer",
    summary: "Trả lời vì sao sự kiện xảy ra, cơ chế truyền dẫn và điều gì cần theo dõi tiếp theo.",
    bestFor: "Một diễn biến thời sự phức tạp cần diễn giải cho độc giả chuyên ngành.",
    wordRange: [1200, 1800],
    fit: 86,
    requirements: ["Mốc thời gian", "Phân biệt nguyên nhân và tương quan"],
  },
  {
    id: "scenario_analysis",
    name: "Phân tích kịch bản",
    englishName: "Scenario Outlook",
    summary: "Xây các kịch bản có điều kiện, tín hiệu sớm và hàm ý hành động thay vì dự báo một chiều.",
    bestFor: "Chủ đề có bất định cao và cần hỗ trợ quyết định trong 6–24 tháng.",
    wordRange: [1800, 2500],
    fit: 79,
    requirements: ["Biến số dẫn dắt", "Tín hiệu sớm cho từng kịch bản"],
  },
  {
    id: "analytical_oped",
    name: "Bình luận phân tích",
    englishName: "Analytical Op-ed",
    summary: "Bảo vệ một luận điểm rõ, có phản biện và giới hạn kết luận bằng bằng chứng.",
    bestFor: "Tác giả có luận điểm riêng và muốn tạo ảnh hưởng trong tranh luận chính sách.",
    wordRange: [1200, 1800],
    fit: 73,
    requirements: ["Luận điểm có thể phản biện", "Counterargument mạnh nhất"],
  },
];

const PRINCIPLES = [
  "Bằng chứng đi trước đánh giá",
  "Tách rõ dữ kiện, suy luận và quan điểm",
  "Có phản biện và không tạo cân bằng giả",
  "Không suy diễn ý thức hệ khi thiếu nguồn",
  "Ưu tiên hàm ý thực tiễn có thể kiểm chứng",
];

function reorderFormats(formats: EditorialFormatOption[], recommended: EditorialFormatId) {
  return formats
    .map((format) => ({ ...format, fit: format.id === recommended ? Math.max(format.fit, 92) : format.fit }))
    .sort((a, b) => (a.id === recommended ? -1 : b.id === recommended ? 1 : b.fit - a.fit));
}

function synthesisRecommendation(request: SynthesisRequest): EditorialFormatId {
  const available = request.sources.filter((source) => source.content.trim());
  const combined = available.map((source) => `${source.label} ${source.content}`).join(" ").toLowerCase();
  if (/chính sách|policy|regulation|quy định|thuế|tariff|hiệp định|nghị định|luật/.test(combined)) {
    return "annotated_policy_update";
  }
  if (/tranh luận|debate|đối lập|phản biện|versus| vs /.test(combined)) return "debate_digest";
  if (available.length >= 3) return "multi_source_synthesis";
  return "report_digest";
}

function originalRecommendation(request: OriginalRequest): EditorialFormatId {
  const preferred = request.articleType.toLowerCase();
  if (preferred.includes("sự kiện")) return "issue_explainer";
  if (preferred.includes("triển vọng") || preferred.includes("kịch bản")) return "scenario_analysis";
  if (preferred.includes("bình luận")) return "analytical_oped";
  return "policy_analysis";
}

function buildSteps(mode: GenerateRequest["mode"], format: EditorialFormatId): EditorialPlanStep[] {
  if (mode === "synthesis") {
    const specialist = format === "debate_digest"
      ? ["Evidence Adjudicator", "Đối chiếu bằng chứng", "Bản đồ luận điểm và phản biện"]
      : format === "annotated_policy_update"
        ? ["Policy Parser", "Giải nghĩa cơ chế chính sách", "Bảng điều khoản – tác động"]
        : format === "multi_source_synthesis"
          ? ["Evidence Matrix Builder", "Lập ma trận đa nguồn", "Ma trận nguồn – luận điểm"]
          : ["Report Parser", "Chắt lọc báo cáo", "Bảng phát hiện và số liệu chính"];
    return [
      { id: "verify", agent: "Source Validator", title: "Kiểm tra nguồn & metadata", description: "Xác minh tác giả, ngày, loại tài liệu và phạm vi có thể sử dụng.", deliverable: "Phiếu độ tin cậy nguồn", required: true, approval: false, estimatedTokens: 650 },
      { id: "extract", agent: specialist[0], title: specialist[1], description: "Trích xuất luận điểm, bằng chứng và điểm còn mâu thuẫn.", deliverable: specialist[2], required: true, approval: true, estimatedTokens: 1600 },
      { id: "translate", agent: "Translator / Contextualizer", title: "Biên dịch & đặt ngữ cảnh", description: "Chuyển ngữ có kiểm soát, giữ thuật ngữ và phân biệt trích dẫn với diễn giải.", deliverable: "Bản dịch/lược dịch có truy vết", required: true, approval: false, estimatedTokens: 2100 },
      { id: "analyse", agent: "Vietnam Impact Analyst", title: "Phân tích hàm ý Việt Nam", description: "Bổ sung cơ chế tác động, ngành chịu ảnh hưởng, rủi ro và cơ hội.", deliverable: "Khối bình luận biên tập", required: true, approval: true, estimatedTokens: 1700 },
      { id: "edit", agent: "Editor", title: "Dựng cấu trúc & giọng văn", description: "Biên tập thành bài độc lập, nhất quán với độc giả và độ dài đã duyệt.", deliverable: "Bản thảo hoàn chỉnh", required: true, approval: false, estimatedTokens: 2300 },
      { id: "check", agent: "Fact & Citation Checker", title: "Kiểm định trước xuất bản", description: "Kiểm tra dữ kiện, ngày tháng, trích dẫn và ranh giới nguồn/bình luận.", deliverable: "Checklist xuất bản", required: true, approval: true, estimatedTokens: 900 },
    ];
  }

  return [
    { id: "question", agent: "Brief Strategist", title: "Chuẩn hóa câu hỏi trung tâm", description: "Chuyển brief thành câu hỏi dẫn dắt, phạm vi và tiêu chí kết luận.", deliverable: "Câu hỏi biên tập", required: true, approval: false, estimatedTokens: 500 },
    { id: "evidence", agent: "Research Planner", title: "Lập kế hoạch bằng chứng", description: "Xác định loại nguồn, dữ liệu và văn bản cần có cho từng luận điểm.", deliverable: "Bản đồ bằng chứng", required: true, approval: true, estimatedTokens: 1000 },
    { id: "argument", agent: "Argument Architect", title: "Xây luận điểm & phản biện", description: "Tạo chuỗi lập luận, counterargument và giới hạn kết luận.", deliverable: "Luận điểm – phản biện", required: true, approval: true, estimatedTokens: 1400 },
    { id: "outline", agent: "Outline Editor", title: "Đề xuất tiêu đề & dàn ý", description: "Sắp xếp logic bài, điểm chứng minh và sản phẩm từng phần.", deliverable: "3 tiêu đề và đề cương", required: true, approval: true, estimatedTokens: 1100 },
    { id: "write", agent: "Policy Writer", title: "Viết bản thảo", description: "Viết theo đề cương đã duyệt và giữ giọng tạp chí chuyên ngành.", deliverable: "Bản thảo hoàn chỉnh", required: true, approval: false, estimatedTokens: 2600 },
    { id: "check", agent: "Fact-checker & Editor", title: "Kiểm định & hoàn thiện", description: "Kiểm tra bằng chứng, tính cân bằng, giọng văn và độ dài.", deliverable: "Checklist xuất bản", required: true, approval: true, estimatedTokens: 1000 },
  ];
}

function createPlan(request: GenerateRequest): EditorialPlan {
  const inputTokens = estimateTokens(JSON.stringify(request));
  const recommended = request.mode === "synthesis"
    ? synthesisRecommendation(request)
    : originalRecommendation(request);
  const formats = reorderFormats(request.mode === "synthesis" ? SYNTHESIS_FORMATS : ORIGINAL_FORMATS, recommended);
  const alternative = formats.find((format) => format.id !== recommended)?.id ?? recommended;
  const steps = buildSteps(request.mode, recommended);
  const declaredSources = request.mode === "synthesis"
    ? request.sources.filter((source) => source.content.trim()).length
    : 0;
  const readableSources = request.mode === "synthesis"
    ? request.sources.filter((source) => {
        const content = source.content.trim();
        return content && !(source.kind === "url" && /^https?:\/\/\S+$/i.test(content));
      }).length
    : 0;
  const defaultTitle = request.mode === "synthesis"
    ? clean(request.workingTitle, "Dịch chuyển thương mại toàn cầu: Những tín hiệu mới đối với Việt Nam")
    : clean(request.workingTitle, clean(request.topic, "Kinh tế quốc tế trong một trật tự đang chuyển dịch"));
  const missingInputs = request.mode === "synthesis"
    ? [
        ...(readableSources === 0 ? ["Chưa có nội dung nguồn có thể đọc; URL đơn thuần chưa được hệ thống truy cập."] : []),
        ...(recommended === "multi_source_synthesis" && readableSources < 3 ? ["Cần tối thiểu 3 nguồn có nội dung để lập ma trận đa nguồn."] : []),
        "Cần kiểm tra tác giả, ngày xuất bản và quyền sử dụng từng nguồn.",
      ]
    : [
        ...(request.evidenceNotes.trim() ? [] : ["Chưa khai báo dữ kiện hoặc tài liệu bắt buộc cho bài viết."]),
        "Cần bổ sung nguồn thực tế trước khi fact-check bản thảo.",
      ];
  const outputTokens = 620;
  const recommendedFormat = formats.find((format) => format.id === recommended) ?? formats[0];

  return {
    id: `plan-${Date.now()}`,
    mode: request.mode,
    provider: "mock",
    workingTitles: [
      defaultTitle,
      request.mode === "synthesis" ? "Từ tín hiệu quốc tế đến lựa chọn của doanh nghiệp Việt Nam" : `${clean(request.topic, "Chủ đề")}: Ba câu hỏi chính sách cần trả lời`,
      request.mode === "synthesis" ? "Kinh tế quốc tế tuần này: Dữ kiện, tranh luận và hàm ý Việt Nam" : "Việt Nam trước một bước ngoặt mới của kinh tế quốc tế",
    ],
    selectedTitle: defaultTitle,
    recommendedFormatId: recommended,
    selectedFormatId: recommended,
    alternativeFormatId: alternative,
    formatOptions: formats,
    rationale: [
      recommendedFormat.bestFor,
      `Độ dài ${request.targetLength.toLocaleString("vi-VN")} từ nằm ${request.targetLength >= recommendedFormat.wordRange[0] && request.targetLength <= recommendedFormat.wordRange[1] ? "trong" : "ngoài"} khoảng phù hợp của dạng bài.`,
      request.mode === "synthesis" ? `Brief khai báo ${declaredSources} nguồn, trong đó ${readableSources} nguồn có nội dung để xử lý.` : "Brief đã xác định độc giả, phạm vi và lăng kính phân tích.",
    ],
    missingInputs,
    sourceTreatment: request.mode === "synthesis" ? request.sourceTreatment : undefined,
    intensity: request.mode === "synthesis" ? request.commentaryRatio : 55,
    intensityLabel: request.mode === "synthesis" ? "Phân tích cân bằng" : "Phân tích chuyên sâu",
    selectedAspects: request.mode === "synthesis" ? request.commentaryAspects : request.lenses,
    availableAspects: request.mode === "synthesis" ? SYNTHESIS_ASPECTS : ORIGINAL_ASPECTS,
    editorialPrinciples: PRINCIPLES,
    steps,
    estimatedTotalTokens: steps.reduce((total, step) => total + step.estimatedTokens, 0),
    usage: { inputTokens, outputTokens, totalTokens: inputTokens + outputTokens, estimated: true },
  };
}

function synthesisResult(request: SynthesisRequest): Omit<GenerateResponse, "id" | "usage"> {
  const angle = clean(request.angle, "tác động đối với Việt Nam");
  const sourceNames = request.sources
    .filter((source) => source.content.trim())
    .map((source) => source.label || "Nguồn tham khảo");

  return {
    mode: "synthesis",
    provider: "mock",
    citationStyle: request.citationStyle,
    title: request.approvedPlan?.selectedTitle || clean(request.workingTitle, "Thương mại toàn cầu đang đổi hướng ra sao?"),
    dek:
      "Các điều chỉnh chính sách gần đây đang làm thay đổi dòng hàng hóa. Doanh nghiệp Việt Nam cần đánh giá lại vị trí của mình trong chuỗi cung ứng khu vực.",
    outline: [
      "Bối cảnh và tín hiệu chính từ các nguồn",
      "Những điểm đồng thuận và khác biệt",
      `Bình luận biên tập: ${angle}`,
      "Hàm ý chính sách và khuyến nghị cho doanh nghiệp",
    ],
    sections: [
      {
        heading: "Một trật tự thương mại nhiều tầng đang hình thành",
        body:
          "Những thay đổi được đề cập trong các nguồn cho thấy chính sách thương mại ngày càng gắn chặt với mục tiêu an ninh kinh tế. Thay vì tách rời thuế quan, đầu tư và công nghệ, các nền kinh tế lớn đang sử dụng đồng thời nhiều công cụ để định hình lại chuỗi cung ứng.",
      },
      {
        heading: "Bản dịch cần đi cùng ngữ cảnh",
        body:
          "Các biện pháp riêng lẻ đang tạo ra hiệu ứng cộng hưởng. Với độc giả Việt Nam, khái niệm và dữ kiện quốc tế cần được đặt trong bối cảnh năng lực sản xuất, tiêu chuẩn xuất xứ và dư địa điều chỉnh của doanh nghiệp trong nước.",
      },
      {
        heading: "Bình luận biên tập",
        body:
          `Từ góc nhìn ${angle}, cơ hội dịch chuyển đơn hàng chỉ có thể chuyển thành lợi thế dài hạn nếu doanh nghiệp đầu tư vào khả năng truy xuất, tuân thủ và dự báo chính sách. Đây là phần cần được tiếp tục kiểm chứng bằng dữ liệu và trao đổi chuyên gia trước khi xuất bản.`,
      },
    ],
    citations: sourceNames.map((label, index) => ({
      id: `S${index + 1}`,
      label,
      note: "Nguồn do biên tập viên cung cấp — cần kiểm tra tác giả, ngày và đường dẫn trước khi xuất bản.",
    })),
    warnings: [
      "Đây là nội dung mô phỏng, chưa sử dụng mô hình AI hoặc truy cập nguồn trực tuyến.",
      "Mọi dữ kiện, trích dẫn và mốc thời gian cần được kiểm chứng thủ công.",
    ],
    review: {
      status: "skipped",
      model: "Mock provider",
      issuesFixed: [],
      note: "Chế độ mô phỏng không gọi hậu kiểm AI.",
    },
  };
}

function originalResult(request: OriginalRequest): Omit<GenerateResponse, "id" | "usage"> {
  const topic = clean(request.topic, "sự thay đổi của môi trường kinh tế quốc tế");
  const thesis = clean(
    request.thesis,
    "Việt Nam cần chuyển từ phản ứng tình huống sang năng lực dự báo chính sách có hệ thống",
  );

  return {
    mode: "original",
    provider: "mock",
    citationStyle: request.citationStyle,
    title: request.approvedPlan?.selectedTitle || clean(request.workingTitle, `${topic}: Từ tín hiệu chính sách đến lựa chọn chiến lược của Việt Nam`),
    dek:
      "Một bài phân tích mới cần nối ba lớp vấn đề: động lực quốc tế, cơ chế tác động và lựa chọn chính sách hoặc kinh doanh phù hợp với Việt Nam.",
    outline: [
      "Vì sao vấn đề trở nên cấp thiết lúc này?",
      "Động lực kinh tế, thương mại và chính trị đan xen",
      "Ba kịch bản tác động tới Việt Nam",
      "Hàm ý hành động cho doanh nghiệp và nhà hoạch định chính sách",
      "Kết luận: năng lực thích ứng cần được thể chế hóa",
    ],
    sections: [
      {
        heading: "Tốc độ và cơ chế của thay đổi",
        body:
          `Với chủ đề ${topic.toLowerCase()}, điều quan trọng là nhận diện tốc độ và cơ chế truyền dẫn của thay đổi. Các quyết định đầu tư, thương mại và công nghệ ngày càng chịu ảnh hưởng đồng thời từ mục tiêu tăng trưởng và cạnh tranh chiến lược.`,
      },
      {
        heading: "Luận điểm trung tâm",
        body:
          `${thesis}. Luận điểm này cần được kiểm tra qua dữ liệu thương mại, văn bản chính sách và ý kiến chuyên gia, thay vì chỉ dựa trên các sự kiện nổi bật trong ngắn hạn.`,
      },
      {
        heading: "Từ phân tích tới hành động",
        body:
          "Một khung phản ứng hữu ích cần phân biệt tín hiệu sớm, thay đổi có tính chu kỳ và dịch chuyển cấu trúc. Từ đó, doanh nghiệp có thể xác định quyết định nào cần thực hiện ngay, quyết định nào nên thử nghiệm và quyết định nào cần chờ thêm bằng chứng.",
      },
    ],
    citations: [],
    warnings: [
      "Bản thảo mới hoàn toàn đang ở chế độ mô phỏng và chưa có nguồn kiểm chứng.",
      "Cần bổ sung số liệu, tài liệu gốc và phản biện chuyên gia trước khi xuất bản.",
    ],
    review: {
      status: "skipped",
      model: "Mock provider",
      issuesFixed: [],
      note: "Chế độ mô phỏng không gọi hậu kiểm AI.",
    },
  };
}

export class MockAiProvider implements AiProvider {
  async plan(request: GenerateRequest): Promise<EditorialPlan> {
    return createPlan(request);
  }

  async generate(request: GenerateRequest): Promise<GenerateResponse> {
    const payload = JSON.stringify(request);
    const base = request.mode === "synthesis" ? synthesisResult(request) : originalResult(request);
    const output = JSON.stringify(base);
    const inputTokens = estimateTokens(payload);
    const outputTokens = estimateTokens(output);

    return {
      ...base,
      id: `draft-${Date.now()}`,
      usage: {
        inputTokens,
        outputTokens,
        totalTokens: inputTokens + outputTokens,
        estimated: true,
      },
    };
  }
}
