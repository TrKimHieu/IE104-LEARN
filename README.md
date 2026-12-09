# LEARN: Learning Enhancement and Adaptive Resource Navigator

Website biến tài liệu học (PDF, ảnh) thành bài học, bài tập và flashcard, rồi nhắc ôn theo lặp lại ngắt quãng (SM-2). Đồ án môn IE104: Internet và công nghệ web.

| | |
|---|---|
| Production (AWS EC2, HTTPS) | https://3-107-208-190.sslip.io/ |
| Repo | https://github.com/TrKimHieu/IE104-LEARN |
| Video | `[TODO: link video]` |
| Nhóm | Nhóm 4, lớp IE104.R11 |

Trên Production, người dùng tự đăng ký bằng email thật. Tài khoản mẫu (`demo@learn.ai`, `admin@learn.ai`) chỉ có ở bản chạy local bên dưới.

## Thành viên

| Họ tên | MSSV |
|---|---|
| Trần Kim Hiệu | 24520513 |
| Trần Quang Minh | 24521088 |
| Nguyễn Văn Anh Đức | 25520339 |

## Chạy trên localhost bằng Docker

**Cần có:** Docker Desktop bản có Compose v2 (kiểm tra bằng `docker compose version`), đang chạy, còn trống cổng `8080`, khoảng 6 GB đĩa trống. Không cần cài Node hay cấu hình gì thêm.

**1. Lấy mã nguồn** (cần Git; hoặc giải nén file zip nộp bài rồi vào thư mục đó):

```sh
git clone https://github.com/TrKimHieu/IE104-LEARN.git
cd IE104-LEARN
```

**2. Build và chạy** (làm trong thư mục có file `docker-compose.yml`):

```sh
docker compose up --build
```

Lần đầu build mất vài phút (tùy mạng). Lệnh giữ terminal và in log liên tục. Dòng `Container learn-caddy-1 Started` nghĩa là các container đã được tạo; API cần thêm vài giây để sẵn sàng. Kiểm tra bằng cách mở http://localhost:8080/api/v1/health/ready, kết quả có `"status":"ready"` là xong. Để chạy nền, thêm `-d` (`docker compose up --build -d`).

**3. Mở web:** http://localhost:8080 (tự chuyển đến trang đăng nhập).

| Tài khoản | Email | Mật khẩu | Ghi chú |
|---|---|---|---|
| Người học | `demo@learn.ai` | `Demo@12345` | Có sẵn khóa học mẫu |
| Quản trị | `admin@learn.ai` | `Admin@12345` | Trang `/admin` |

Các tài khoản trên chỉ tồn tại trên máy chạy cục bộ, do bước seed tạo ra mỗi lần khởi động.

**Dùng web:**
- Đăng xuất: bấm ô chữ cái đầu tên người dùng (cuối thanh bên trái; màn hình hẹp thì ở thanh trên cùng) rồi chọn **Đăng xuất**.
- Đăng ký tài khoản mới: web vào thẳng trang học, **không yêu cầu nhập mã xác minh email** (mã 6 số chỉ dùng cho app mobile, không thuộc repo này).
- Quên mật khẩu: thư không gửi đi thật (`MAIL_MODE=log`). Mở link đặt lại mật khẩu trong log. PowerShell: `docker compose logs api | Select-String "Đặt lại mật khẩu"`. Bash: `docker compose logs api | grep "Đặt lại mật khẩu"`. Dòng tìm được có link `http://localhost:8080/reset-password#token=...`.
- AI chạy chế độ giả (`LLM_MODE=mock`), không tốn phí và không cần khóa API. Muốn dùng AI thật, sửa `LLM_MODE=live`, thêm `LLM_PROVIDER`, `LLM_API_KEY` vào phần `environment` của `api` và `worker` trong `docker-compose.yml`, rồi chạy lại `docker compose up -d` (tạo lại container; không cần `--build`).
- Google Analytics 4: chạy với biến `GA_MEASUREMENT_ID` (không cần build lại). PowerShell: `$env:GA_MEASUREMENT_ID="G-XXXXXXXXXX"; docker compose up -d`. Bash: `GA_MEASUREMENT_ID=G-XXXXXXXXXX docker compose up -d`. Để trống thì không đo. Sự kiện gửi đi: `sign_up`, `login`, `course_created`, `document_uploaded`, `lessons_generated`, `exercise_submitted`, `review_submitted`. Không gửi email hay tên người dùng.
- Dừng, giữ dữ liệu: `docker compose down`. Xóa cả dữ liệu: `docker compose down -v`.

**Lỗi thường gặp**

| Hiện tượng | Cách xử lý |
|---|---|
| `Cannot connect to the Docker daemon` | Mở Docker Desktop, đợi biểu tượng báo đang chạy, rồi chạy lại |
| `port is already allocated` hoặc `address already in use` (8080) | Tắt chương trình đang dùng cổng 8080, hoặc trong `docker-compose.yml` đổi `'8080:80'` ở mục `caddy` thành cổng khác (ví dụ `'8090:80'`) và sửa cả ba dòng `APP_URL`, `API_URL`, `S3_PUBLIC_ENDPOINT` ở khối `x-env` đầu file thành `http://localhost:8090` |
| `docker: 'compose' is not a docker command` | Cập nhật Docker Desktop lên bản có Compose v2 |
| Build lỗi tải thư viện | Kiểm tra mạng rồi chạy lại cùng lệnh |
| Trang trắng hoặc lỗi 502 ngay sau khi chạy | Đợi vài chục giây để API khởi động xong rồi tải lại trang |

## Kiến trúc

```
Trình duyệt ─▶ Caddy :8080 ─┬─▶ Web (Next.js :3000)
                            ├─▶ API (NestJS :4000) ─┬─▶ PostgreSQL (Prisma)
                            │                       ├─▶ Redis (hàng đợi BullMQ, rate limit)
                            └─▶ MinIO (S3)          └─▶ MinIO (tài liệu tải lên)
                  Worker (BullMQ) ◀── Redis: trích chữ, gọi LLM sinh khóa học và flashcard
```

| Thành phần | Công nghệ |
|---|---|
| Web | Next.js (App Router), Tailwind |
| API | NestJS, REST `/api/v1`, JWT + refresh token cookie httpOnly |
| Worker | BullMQ: việc nặng chạy nền, API trả lời nhanh |
| CSDL | PostgreSQL + Prisma |
| Lưu file | MinIO (S3 tương thích), tải lên bằng presigned URL |
| Hợp đồng dữ liệu | Zod trong `packages/contracts`, web và API dùng chung |

## Cấu trúc mã nguồn

```
apps/api        NestJS API (domains: auth, courses, documents, learning, flashcards, reviews, ...)
apps/worker     Tiến trình nền
apps/web        Giao diện web
packages/       contracts, db (schema, migration, seed), ai (gọi LLM), config
infra/          Dockerfile của web, api, worker
docker/         Caddyfile cho bản chạy local
```

## Chạy để phát triển (không dùng Docker cho app)

Cần Node 22+.

```sh
npm ci
npm run db:generate
docker compose up -d postgres redis minio storage-init   # chỉ hạ tầng
npm run db:migrate && npm run db:seed
npm run dev          # API + worker
npm run dev:web      # web, terminal khác
```

Kiểm tra: `npm run lint && npm run typecheck && npm test`.
