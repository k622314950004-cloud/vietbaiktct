# Editorial Intelligence Desk

Giao diện thử nghiệm cho hệ thống AI agent hỗ trợ viết bài kinh tế quốc tế bằng tiếng Việt. Ứng dụng có hai quy trình độc lập:

1. **Tổng hợp / biên dịch có bình luận** — nhận nhiều nguồn, thiết lập mức độ bám sát và tách riêng bình luận biên tập.
2. **Tự viết mới hoàn toàn** — đi từ editorial brief, lăng kính phân tích, đề cương đến bản thảo.

Mỗi quy trình gồm 5 giai đoạn có kiểm soát:

`Yêu cầu đầu ra → AI đề xuất chiến lược → Duyệt đề cương → Bản thảo → Kiểm định`

AI planner xếp hạng dạng bài, đề xuất tiêu đề, mức phân tích và chuỗi agent. Hệ thống chỉ bắt đầu tạo nội dung sau khi người dùng duyệt chiến lược.

Trong workflow tổng hợp/biên dịch, nút **AI tự tìm nguồn phù hợp** dùng web search để cân bằng nguồn quốc tế và nguồn Việt Nam. Chỉ các URL có citation từ công cụ tìm kiếm mới được hiển thị; người dùng duyệt trước khi thêm. Kết quả tìm nguồn là metadata, không được coi là hệ thống đã đọc toàn văn.

Nút **Xu hướng 12h** quét các tín hiệu kinh tế, thương mại và địa chính trị quốc tế mới nhất, gom nhiều nguồn cùng sự kiện và đề xuất tối đa 5 chủ đề. Mỗi chủ đề cần ít nhất hai domain trích dẫn độc lập trước khi được đưa vào danh sách; người dùng chọn rồi mới điền vào brief tổng hợp hoặc viết mới.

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
AI_REASONING_EFFORT=xhigh
AI_DISABLE_RESPONSE_STORAGE=true
AI_API_KEY=
AI_TIMEOUT_MS=270000
AI_MAX_OUTPUT_TOKENS=12000
AI_WEB_SEARCH_ENABLED=true
AI_DISCOVERY_MODEL=gpt-5.6-sol
AI_DISCOVERY_REASONING_EFFORT=low
AI_DISCOVERY_CONTEXT_SIZE=medium
AI_TRENDING_CONTEXT_SIZE=high
TRENDING_CACHE_SECONDS=600
MAX_INPUT_CHARS=100000
MONTHLY_TOKEN_BUDGET=1000000
```

`AI_TIMEOUT_MS=270000` cho phép model chờ tối đa 4 phút 30 giây. Các route AI được cấu hình `maxDuration=300` giây trên Vercel để chừa khoảng 30 giây cho việc phân tích JSON và trả phản hồi. Không nên đặt timeout nội bộ bằng hoặc vượt 300 giây trên Hobby plan.

Radar xu hướng nằm tại `app/api/trends/scan/route.ts`; tìm nguồn nằm tại `app/api/sources/discover/route.ts`; lập chiến lược nằm tại `app/api/plan/route.ts`; tạo nội dung đã duyệt nằm tại `app/api/generate/route.ts`. API key phải chỉ tồn tại phía server hoặc Vercel Environment Variables, tuyệt đối không dùng biến có tiền tố `NEXT_PUBLIC_`, không đưa vào source và không commit `.env.local`.

## Kiểm tra

```bash
npm run typecheck
npm run build
```

## Triển khai Vercel

Sau khi push repo lên GitHub, import repository vào Vercel. Demo `AI_PROVIDER=mock` không cần khóa. Với provider live, cấu hình toàn bộ biến môi trường trên trong Vercel Project Settings và bảo vệ deployment trước khi cấp khóa để tránh người lạ gọi API trả phí.
