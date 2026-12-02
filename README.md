# Editorial Intelligence Desk

Giao diện thử nghiệm cho hệ thống AI agent hỗ trợ viết bài kinh tế quốc tế bằng tiếng Việt. Ứng dụng có hai quy trình độc lập:

1. **Tổng hợp / biên dịch có bình luận** — nhận nhiều nguồn, thiết lập mức độ bám sát và tách riêng bình luận biên tập.
2. **Tự viết mới hoàn toàn** — đi từ editorial brief, lăng kính phân tích, đề cương đến bản thảo.

Mỗi quy trình gồm 5 giai đoạn có kiểm soát:

`Yêu cầu đầu ra → AI đề xuất chiến lược → Duyệt đề cương → Bản thảo → Kiểm định`

AI planner xếp hạng dạng bài, đề xuất tiêu đề, mức phân tích và chuỗi agent. Hệ thống chỉ bắt đầu tạo nội dung sau khi người dùng duyệt chiến lược.

Giao diện dùng mô hình writing workspace ba vùng: điều hướng và lịch sử bài ở bên trái, brief/editor ở trung tâm, AI trợ lý theo ngữ cảnh cùng thống kê usage ở bên phải. Trên tablet và mobile, các vùng phụ tự thu gọn để ưu tiên nội dung đang viết.

## Chạy tại máy

```bash
npm install
npm run dev
```

Mở `http://localhost:3000`.

## API AI

Bản hiện tại dùng `MockAiProvider`, không gọi API trả phí và không truy cập URL nguồn. Sao chép `.env.example` thành `.env.local` khi bắt đầu tích hợp provider thật.

```env
AI_PROVIDER=mock
AI_MODEL_DEFAULT=
AI_API_KEY=
MAX_INPUT_CHARS=100000
MONTHLY_TOKEN_BUDGET=1000000
```

Luồng lập chiến lược nằm tại `app/api/plan/route.ts`; luồng tạo nội dung đã duyệt nằm tại `app/api/generate/route.ts`. Hợp đồng dữ liệu và provider interface nằm trong `lib/ai/`. API key phải chỉ tồn tại phía server, tuyệt đối không dùng biến có tiền tố `NEXT_PUBLIC_`.

## Kiểm tra

```bash
npm run typecheck
npm run build
```

## Triển khai Vercel

Sau khi push repo lên GitHub, import repository vào Vercel. Với bản demo hiện tại không cần biến môi trường. Khi dùng API thật, cấu hình các biến môi trường trong Vercel Project Settings.
