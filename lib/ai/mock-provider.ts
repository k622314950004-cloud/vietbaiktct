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
  "Bối cảnh & lợi ích chiến lược",
  "Cơ chế kinh tế chính trị quốc tế",
  "Kênh truyền dẫn tới Việt Nam",
  "Tác động phân bổ theo ngành/nhóm",
  "Lựa chọn & đánh đổi chính sách",
  "Khuyến nghị theo thẩm quyền",
  "Rủi ro thực thi & chỉ báo sớm",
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
    id: "policy_advisory",
    name: "Bản tham vấn chính sách cấp lãnh đạo",
    englishName: "Senior Policy Advisory",
    summary: "Chuyển sự kiện quốc tế thành chẩn đoán chiến lược, lựa chọn chính sách và kiến nghị có thứ tự ưu tiên cho Việt Nam.",
    bestFor: "Vấn đề liên ngành cần báo cáo lãnh đạo và hỗ trợ quyết định ở cấp Bộ hoặc Chính phủ.",
    wordRange: [1600, 2800],
    fit: 96,
    requirements: ["Câu hỏi cần quyết định", "Khung IPE phù hợp", "Tối thiểu hai phương án", "Kiến nghị gắn thẩm quyền và lộ trình"],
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
  void request;
  return "policy_advisory";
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
    { id: "question", agent: "Decision Framer", title: "Chuẩn hóa vấn đề cần quyết định", description: "Xác định quyết định, phạm vi thẩm quyền và tiêu chí lựa chọn.", deliverable: "Câu hỏi quyết định", required: true, approval: false, estimatedTokens: 600 },
    { id: "evidence", agent: "Evidence & Event Analyst", title: "Lập ma trận sự kiện & bằng chứng", description: "Khóa sự kiện, số liệu, chính sách và bằng chứng phản biện theo nguồn.", deliverable: "Ma trận bằng chứng", required: true, approval: true, estimatedTokens: 1300 },
    { id: "theory", agent: "IPE Framework Retriever", title: "Chọn khung IPE", description: "Chọn khung giải thích cơ chế, chỉ báo quan sát được và giới hạn áp dụng.", deliverable: "Khung cơ chế IPE", required: true, approval: true, estimatedTokens: 900 },
    { id: "impact", agent: "Vietnam Impact Analyst", title: "Phân tích kênh tác động tới Việt Nam", description: "Đánh giá tác động phân bổ, dư địa chính sách và vị thế đàm phán.", deliverable: "Bản đồ truyền dẫn", required: true, approval: true, estimatedTokens: 1500 },
    { id: "options", agent: "Policy Options Analyst", title: "So sánh phương án & đánh đổi", description: "Đối chiếu lợi ích, chi phí, rủi ro phản ứng và năng lực thực thi.", deliverable: "Ma trận phương án", required: true, approval: true, estimatedTokens: 1500 },
    { id: "write", agent: "Senior Policy Adviser", title: "Soạn kiến nghị ưu tiên", description: "Soạn bản tham vấn trực diện, có chủ thể, công cụ, thời hạn và chỉ báo.", deliverable: "Bản tham vấn hoàn chỉnh", required: true, approval: false, estimatedTokens: 2800 },
    { id: "check", agent: "Red Team / Evidence Auditor", title: "Phản biện & kiểm định", description: "Kiểm tra nguồn, suy luận lý thuyết, thẩm quyền, rủi ro và kiến nghị vượt bằng chứng.", deliverable: "Phiếu thẩm định", required: true, approval: true, estimatedTokens: 1100 },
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
    : clean(request.workingTitle, `Tác động từ ${clean(request.topic, "biến động quốc tế").toLowerCase()} đối với Việt Nam: Đánh giá theo nhóm sự kiện, ngành nghề và định hướng ứng phó`);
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
      request.mode === "synthesis" ? "Từ tín hiệu quốc tế đến lựa chọn của doanh nghiệp Việt Nam" : `${clean(request.topic, "Biến động quốc tế")}: Tác động theo ngành và trọng tâm ứng phó của Việt Nam`,
      request.mode === "synthesis" ? "Kinh tế quốc tế tuần này: Dữ kiện, tranh luận và hàm ý Việt Nam" : "Đánh giá tác động đối với Việt Nam và định hướng phối hợp chính sách trung–dài hạn",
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
    intensityLabel: request.mode === "synthesis" ? "Phân tích cân bằng" : "Kiến nghị có ưu tiên",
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
    "Việt Nam cần chuyển từ phản ứng tình huống sang năng lực dự báo, điều phối và thực thi chính sách có hệ thống",
  );

  return {
    mode: "original",
    provider: "mock",
    citationStyle: request.citationStyle,
    title: request.approvedPlan?.selectedTitle || clean(request.workingTitle, `Tác động từ ${topic.toLowerCase()} đối với Việt Nam: Đánh giá theo ngành và định hướng ứng phó`),
    dek:
      "Báo cáo xác định các sự kiện cần giám sát, kênh tác động tới Việt Nam và phương án phối hợp chính sách cần tiếp tục kiểm chứng.",
    outline: [
      "Tóm tắt điều hành",
      "Phần I. Đánh giá tác động theo từng sự kiện trọng yếu đối với Việt Nam và các ngành nghề",
      "Phần II. Kịch bản diễn biến và lộ trình các mốc cần giám sát",
      "Phần III. Kết luận, giải pháp phối hợp các bên và hàm ý chính sách vĩ mô",
    ],
    sections: [
      {
        heading: "Tóm tắt điều hành",
        body:
          `- ${topic} cần được đánh giá theo cơ chế liên ngành.\n- Tác động đối với Việt Nam có cả rủi ro và cơ hội nhưng bản mô phỏng chưa có nguồn live.\n- Trọng tâm trước mắt là hoàn thiện bằng chứng, thẩm quyền và chỉ báo giám sát.`,
      },
      {
        heading: "Phần I. Đánh giá tác động theo từng sự kiện trọng yếu đối với Việt Nam và các ngành nghề",
        body:
          `### Sự kiện 1. Diễn biến cần xác minh\n\na) Diễn biến sự kiện thực tiễn: bản mô phỏng chưa gọi nguồn live.\n\nb) Cơ chế tác động: ${thesis}. Khung lý thuyết chỉ dùng để giải thích cơ chế sau khi có bằng chứng.\n\nc) Hệ lụy cấp vĩ mô đối với Việt Nam: chưa đủ dữ liệu để kết luận.\n\nd) Tác động theo nhóm ngành:\n\n| Nhóm ngành / Lĩnh vực | Chiều hướng tác động | Cơ chế tác động và biểu hiện cụ thể |\n|---|---|---|\n| Sản xuất | Chưa xác định | Cần dữ liệu nguồn live |\n| Logistics | Chưa xác định | Cần dữ liệu nguồn live |\n| Công nghệ | Chưa xác định | Cần dữ liệu nguồn live |`,
      },
      {
        heading: "Phần II. Kịch bản diễn biến và lộ trình các mốc cần giám sát",
        body:
          "Cảnh báo nhận thức: không ngoại suy tuyến tính và không gán xác suất khi thiếu nguồn. Kịch bản cơ sở là tiếp tục thu thập bằng chứng.\n\n| Kịch bản | Công cụ pháp lý & dấu hiệu nhận diện | Tác động chuỗi cung ứng / thị trường | Rủi ro & áp lực tới Việt Nam | Trọng tâm ứng phó vĩ mô |\n|---|---|---|---|---|\n| Cơ sở | Chưa xác định | Chưa xác định | Chưa xác định | Bổ sung nguồn |\n| Bất lợi | Chưa xác định | Chưa xác định | Chưa xác định | Chuẩn bị dự phòng |\n| Thuận lợi | Chưa xác định | Chưa xác định | Chưa xác định | Đánh giá cơ hội |\n\n| Mốc thời gian | Sự kiện pháp lý / Chính sách | Trọng tâm theo dõi điều hành |\n|---|---|---|\n| Chưa xác định | Cần nguồn live | Xác minh dữ kiện |",
      },
      {
        heading: "Phần III. Kết luận, giải pháp phối hợp các bên và hàm ý chính sách vĩ mô",
        body:
          "### 1. Kết luận đánh giá tổng quát\nChưa đủ bằng chứng để kết luận.\n\n### 2. Giải pháp phối hợp triển khai\n\n| Khối chủ thể thực thi | Nhiệm vụ trọng tâm | Sản phẩm / Công cụ cốt lõi | Tiến độ ưu tiên |\n|---|---|---|---|\n| Điều phối liên ngành Trung ương | Xác minh thẩm quyền | Ma trận chính sách | Ngắn hạn |\n| Quản lý đầu tư và chính quyền địa phương | Rà soát dữ liệu | Hồ sơ giám sát | Ngắn hạn |\n| Ngoại giao kinh tế và thương mại quốc tế | Thu thập thông tin | Kênh đối thoại | Liên tục |\n| Tập đoàn, doanh nghiệp ngành hàng và hiệp hội | Đánh giá rủi ro | Phương án tuân thủ | Ngắn hạn |\n\n### 3. Hàm ý chính sách vĩ mô trung–dài hạn\n- Củng cố chủ quyền chính sách.\n- Nâng cấp thể chế và dữ liệu.\n- Giảm rủi ro liên kết vấn đề.\n- Đầu tư vào nền tảng cạnh tranh dài hạn.",
      },
    ],
    citations: [],
    warnings: [
      "Bản tham vấn đang ở chế độ mô phỏng và chưa có nguồn kiểm chứng.",
      "Cần bổ sung dữ liệu gốc, khung lý thuyết được truy hồi và phản biện chuyên gia trước khi sử dụng.",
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
