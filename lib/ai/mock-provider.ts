import type {
  AiProvider,
  GenerateRequest,
  GenerateResponse,
  OriginalRequest,
  SynthesisRequest,
} from "./types";

const estimateTokens = (value: string) => Math.max(1, Math.ceil(value.length / 3.5));

const clean = (value: string, fallback: string) => value.trim() || fallback;

function synthesisResult(request: SynthesisRequest): Omit<GenerateResponse, "id" | "usage"> {
  const angle = clean(request.angle, "tác động đối với Việt Nam");
  const sourceNames = request.sources
    .filter((source) => source.content.trim())
    .map((source) => source.label || "Nguồn tham khảo");

  return {
    mode: "synthesis",
    provider: "mock",
    title: "Khi thương mại toàn cầu bước vào thời kỳ tái định tuyến chiến lược",
    dek:
      "Các điều chỉnh chính sách gần đây không chỉ làm thay đổi dòng hàng hóa, mà còn buộc doanh nghiệp Việt Nam đánh giá lại vị trí của mình trong chuỗi cung ứng khu vực.",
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
          "Điểm cần lưu ý không nằm ở từng biện pháp riêng lẻ mà ở hiệu ứng cộng hưởng của chúng. Với độc giả Việt Nam, các khái niệm và dữ kiện quốc tế cần được diễn giải trong bối cảnh năng lực sản xuất, tiêu chuẩn xuất xứ và dư địa điều chỉnh của doanh nghiệp trong nước.",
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
    title: `${topic}: Từ tín hiệu chính sách đến lựa chọn chiến lược của Việt Nam`,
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
        heading: "Câu hỏi không còn là có thay đổi hay không",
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
  };
}

export class MockAiProvider implements AiProvider {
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
