# Editorial Intelligence Desk

Giao diện thử nghiệm cho hệ thống AI agent hỗ trợ viết bài kinh tế quốc tế bằng tiếng Việt. Ứng dụng có hai quy trình độc lập:

1. **Tổng hợp / biên dịch có bình luận** — nhận nhiều nguồn, thiết lập mức độ bám sát và tách riêng bình luận biên tập.
2. **Tự viết mới hoàn toàn** — đi từ editorial brief, lăng kính phân tích, đề cương đến bản thảo.

Mỗi quy trình gồm 5 giai đoạn có kiểm soát:

`Yêu cầu đầu ra → AI đề xuất chiến lược → Duyệt đề cương → Bản thảo → Kiểm định`

AI planner xếp hạng dạng bài, đề xuất tiêu đề, mức phân tích và chuỗi agent. Hệ thống chỉ bắt đầu tạo nội dung sau khi người dùng duyệt chiến lược.

Trong workflow tổng hợp/biên dịch, nút **AI tự tìm nguồn phù hợp** dùng web search để cân bằng nguồn quốc tế và nguồn Việt Nam. Chỉ các URL có citation từ công cụ tìm kiếm mới được hiển thị; người dùng duyệt trước khi thêm. Kết quả tìm nguồn là metadata, không được coi là hệ thống đã đọc toàn văn.

Nút **Radar xu hướng** hỗ trợ ba cửa sổ 12 giờ, 7 ngày và 21 ngày để quét các tín hiệu kinh tế, thương mại và địa chính trị quốc tế, gom nhiều nguồn cùng sự kiện và đề xuất tối đa 5 chủ đề. Mỗi chủ đề cần ít nhất hai domain trích dẫn độc lập trước khi được đưa vào danh sách; người dùng chọn rồi mới điền vào brief tổng hợp hoặc viết mới.

Cả hai workflow hỗ trợ APA 7, Harvard, Chicago Author–Date, IEEE, Vancouver và Chicago chú thích. Bài viết mới dùng research agent đa vòng: tự tìm nguồn quốc tế, nguồn Việt Nam và nguồn phản biện; không đặt hạn mức nguồn biên tập trên giao diện và dừng theo độ phủ/bão hòa. Các ngưỡng vòng và số nguồn trong env chỉ là guardrail vận hành để bảo vệ thời gian/chi phí.

Giao diện dùng mô hình writing workspace ba vùng: điều hướng và lịch sử bài ở bên trái, brief/editor ở trung tâm, AI trợ lý theo ngữ cảnh cùng thống kê usage ở bên phải. Trên tablet và mobile, các vùng phụ tự thu gọn để ưu tiên nội dung đang viết.

## Chạy tại máy

```bash
npm install
npm run dev
```

Mở `http://localhost:3000`.

## API AI

Bản hiện tại hỗ trợ hai provider: `mock` để chạy demo không phát sinh chi phí và `responses` để gọi Responses API tương thích OpenAI. Hệ thống không tự truy cập URL nguồn. Sao chép `.env.example` thành `.env.local` khi chạy provider thật tại máy.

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
AI_WRITER_RETRY_REASONING_EFFORT=high
AI_ORIGINAL_WRITER_REASONING_EFFORT=
AI_WRITER_SOURCE_MAX=40
AI_WRITER_RESEARCH_NOTES_CHARS=30000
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

Khi chạy local, hệ thống dùng pipeline hai lượt: writer tạo bản thảo có citation marker, sau đó `AI_REVIEW_MODEL` hậu kiểm văn phong trên JSON trước khi render HTML. Guard phía server từ chối bản hậu kiểm nếu làm thay đổi số liệu, URL, mã nguồn hoặc cấu trúc section. Nếu lượt hậu kiểm lỗi, bản nháp lượt một vẫn được giữ nguyên.

Research local có thể thu thập nhiều nguồn hơn số writer cần đọc trong một lần. `AI_WRITER_SOURCE_MAX` và `AI_WRITER_RESEARCH_NOTES_CHARS` chỉ thu gọn gói chuyển giao sang writer để tránh lỗi gateway; thống kê research vẫn phản ánh toàn bộ tập nguồn đã tìm. Trên local, để trống `AI_ORIGINAL_WRITER_REASONING_EFFORT` để writer kế thừa `xhigh`; lỗi gateway tạm thời được thử lại một lần với `AI_WRITER_RETRY_REASONING_EFFORT`. Vercel đặt writer bài mới ở `high` và không retry để bảo toàn giới hạn 300 giây.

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
