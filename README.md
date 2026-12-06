# Policy Advisory Intelligence Desk

Hệ thống AI agent soạn bản tham vấn kinh tế–chính trị quốc tế bằng tiếng Việt cho lãnh đạo cấp sử dụng tương đương Thứ trưởng và đơn vị tham mưu liên ngành. Ứng dụng chỉ có một quy trình mặc định:

`Nguồn hạt giống → nghiên cứu web độc lập → RAG lý thuyết IPE → tác động tới Việt Nam → phương án & đánh đổi → kiến nghị ưu tiên → thẩm định`

Giao diện tổng hợp/biên dịch và các kiểu bài báo đã được tắt. API `/api/generate` và `/api/plan` chỉ nhận mode `original` để tạo bản tham vấn mới từ nguồn.

Mỗi bản tham vấn gồm 5 giai đoạn có kiểm soát:

`Vấn đề cần tham vấn → Chiến lược → Khung tham vấn → Bản tham vấn → Thẩm định`

Nguồn người dùng cung cấp chỉ là hạt giống. Research agent tự tìm thêm nguồn quốc tế, nguồn Việt Nam và bằng chứng phản biện; URL chỉ được đưa vào registry khi Responses web search trả citation hợp lệ.

Nút **Radar xu hướng** hỗ trợ ba cửa sổ 12 giờ, 7 ngày và 21 ngày để quét các tín hiệu kinh tế, thương mại và địa chính trị quốc tế. Mỗi chủ đề cần ít nhất hai domain trích dẫn độc lập trước khi được đưa vào brief tham vấn.

Hệ thống hỗ trợ APA 7, Harvard, Chicago Author–Date, IEEE, Vancouver và Chicago chú thích. Thư viện RAG IPE đóng nằm trong `lib/ai/ipe-theory-library.ts`; retriever chỉ dùng chủ đề, nhận định, địa lý và lăng kính đã duyệt, không dùng ghi chú nguồn không đáng tin cậy. Lý thuyết chỉ giải thích cơ chế; mọi sự kiện, số liệu, chính sách hiện hành và tác động thực chứng tới Việt Nam phải có citation `R…`.

Kiến trúc đầu ra mặc định là: Tóm tắt điều hành 3–4 gạch đầu dòng; Phần I phân tích từng sự kiện theo bốn nhịp và bảng tác động ngành; Phần II có ba kịch bản cùng lộ trình mốc pháp lý–địa chính trị; Phần III có kết luận, ma trận trách nhiệm của bốn khối chủ thể và 3–4 hàm ý trung–dài hạn. `lib/ai/policy-advisory-audit.ts` kiểm toán cấu trúc và hard constraints; `lib/ai/citation-audit.ts` kiểm các câu định lượng không có marker nguồn. Bản live không đạt bị chặn xuất HTML.

Giao diện dùng mô hình writing workspace ba vùng: điều hướng và lịch sử bài ở bên trái, brief/editor ở trung tâm, AI trợ lý theo ngữ cảnh cùng thống kê usage ở bên phải. Trên tablet và mobile, các vùng phụ tự thu gọn để ưu tiên nội dung đang viết.

## Chạy tại máy

```bash
npm install
npm run dev
```

Mở `http://localhost:3000`.

## API AI

Bản hiện tại hỗ trợ hai provider: `mock` để chạy demo không phát sinh chi phí và `responses` để gọi Responses API tương thích OpenAI. Sao chép `.env.example` thành `.env.local` khi chạy provider thật tại máy.

```env
AI_PROVIDER=responses
AI_BASE_URL=https://modelapi.vn/v1
AI_MODEL_DEFAULT=gpt-5.6-sol
AI_REVIEW_MODEL=gpt-5.6-sol
AI_EDITORIAL_REVIEW_ENABLED=true
AI_REVIEW_REASONING_EFFORT=low
AI_REVIEW_TEMPERATURE=0.3
AI_REVIEW_TIMEOUT_MS=600000
AI_REASONING_EFFORT=xhigh
AI_PLAN_RETRY_REASONING_EFFORT=high
AI_WRITER_RETRY_REASONING_EFFORT=medium
AI_ORIGINAL_WRITER_REASONING_EFFORT=high
AI_WRITER_SOURCE_MAX=24
AI_WRITER_RESEARCH_NOTES_CHARS=18000
AI_DISABLE_RESPONSE_STORAGE=true
AI_API_KEY=
AI_TIMEOUT_MS=270000
AI_MAX_OUTPUT_TOKENS=12000
AI_WEB_SEARCH_ENABLED=true
AI_DISCOVERY_MODEL=gpt-5.6-sol
AI_DISCOVERY_REASONING_EFFORT=low
AI_DISCOVERY_CONTEXT_SIZE=medium
AI_ORIGINAL_RESEARCH_MAX_ROUNDS=6
AI_ORIGINAL_RESEARCH_SAFETY_MAX=80
AI_ORIGINAL_RESEARCH_TIMEOUT_MS=300000
AI_TRENDING_CONTEXT_SIZE=high
TRENDING_CACHE_SECONDS=600
MAX_INPUT_CHARS=100000
MONTHLY_TOKEN_BUDGET=1000000
# Optional local override; Vercel uses the bundled template when omitted.
ARTICLE_MASTER_TEMPLATE_PATH=D:\path\to\master-template.html
```

`AI_TIMEOUT_MS=270000` phù hợp khi chạy local hoặc khi một route chỉ gọi một lượt model. Riêng `/api/generate` có thể chạy nối tiếp nghiên cứu, viết và hậu kiểm, vì vậy tổng ba ngân sách phải thấp hơn `maxDuration=300` giây trên Vercel Hobby.

Cấu hình production khuyến nghị trên Vercel:

```env
AI_TIMEOUT_MS=150000
AI_ORIGINAL_RESEARCH_TIMEOUT_MS=90000
AI_ORIGINAL_RESEARCH_MAX_ROUNDS=2
AI_ORIGINAL_RESEARCH_SAFETY_MAX=20
AI_REVIEW_TIMEOUT_MS=30000
AI_REVIEW_REASONING_EFFORT=low
AI_EDITORIAL_REVIEW_ENABLED=true
AI_ORIGINAL_WRITER_REASONING_EFFORT=high
```

Tổng ngân sách lý thuyết là 270 giây, còn khoảng 30 giây cho việc phân tích JSON, định dạng citation và trả phản hồi. Nếu hết ngân sách ở một vòng nghiên cứu sau khi đã thu được nguồn hợp lệ, hệ thống giữ phần nghiên cứu đã hoàn tất thay vì hủy toàn bộ bản thảo.

Các endpoint AI có rate limit theo IP ở tầng ứng dụng để giảm nguy cơ lạm dụng khóa trên deployment công khai. Đây là lớp bảo vệ cơ bản theo từng instance; hệ thống sử dụng công khai dài hạn vẫn nên bổ sung đăng nhập hoặc rate limit lưu trữ tập trung.

Khi chạy local, writer tạo bản tham vấn có citation marker, sau đó `AI_REVIEW_MODEL` thẩm định văn phong tham mưu trên JSON trước khi render HTML. Guard phía server từ chối bản thẩm định nếu làm thay đổi số liệu, URL, mã nguồn hoặc cấu trúc section. Nếu lượt thẩm định lỗi, bản làm việc lượt một vẫn được giữ nguyên.

Research local có thể thu thập nhiều nguồn hơn số writer cần đọc trong một lần. `AI_WRITER_SOURCE_MAX` và `AI_WRITER_RESEARCH_NOTES_CHARS` thu gọn gói chuyển giao sang writer, nhưng thống kê research vẫn phản ánh toàn bộ tập nguồn đã tìm. Writer bài mới chạy ở `high`; nếu gateway từ chối trên local, hệ thống dùng research đã hoàn tất để thử lại bằng gói compact ở `medium`, rồi mới dùng cứu hộ JSON thuần ở `low`. Vercel không chạy chuỗi retry này để bảo toàn giới hạn 300 giây.

Trên local, báo cáo chính sách v3 được soạn theo bốn mô-đun độc lập (tóm tắt, sự kiện, kịch bản, phối hợp) rồi ghép và thẩm định từng section. Lỗi mạng ở một vòng research được thử lại với web-search context hẹp; nếu đã thu được nguồn hợp lệ thì hệ thống giữ nguồn hiện có và tiếp tục thay vì hủy toàn bộ yêu cầu. Sau khi ghép, citation audit có thể gọi lượt sửa riêng cho section chứa số liệu chưa gắn marker R, không chạy lại research.

Radar xu hướng nằm tại `app/api/trends/scan/route.ts`; tìm nguồn nằm tại `app/api/sources/discover/route.ts`; lập chiến lược nằm tại `app/api/plan/route.ts`; tạo nội dung đã duyệt nằm tại `app/api/generate/route.ts`. API key phải chỉ tồn tại phía server hoặc Vercel Environment Variables, tuyệt đối không dùng biến có tiền tố `NEXT_PUBLIC_`, không đưa vào source và không commit `.env.local`.

## Xuất HTML theo master template

Hệ thống đã đóng gói master template tại `lib/article-template/master-template.html` để dùng được trên Vercel. `ARTICLE_MASTER_TEMPLATE_PATH` chỉ là tùy chọn ghi đè khi chạy local. Route `app/api/export/html/route.ts` giữ nguyên CSS/JavaScript và chỉ thay các vùng nội dung được phép. Trong giao diện, `Sao chép HTML` trả mã HTML5 hoàn chỉnh và `Xuất HTML` tải file `.html`.

## Kiểm tra

```bash
npm run typecheck
npm run build
```

## Triển khai Vercel

Sau khi push repo lên GitHub, import repository vào Vercel. Demo `AI_PROVIDER=mock` không cần khóa. Với provider live, cấu hình toàn bộ biến môi trường trên trong Vercel Project Settings và bảo vệ deployment trước khi cấp khóa để tránh người lạ gọi API trả phí.
