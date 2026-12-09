# LEARN: Learning Enhancement and Adaptive Resource Navigator

Website biến tài liệu học (PDF, ảnh) thành bài học, bài tập và flashcard, rồi nhắc ôn theo lặp lại ngắt quãng (SM-2). Đồ án môn IE104: Internet và công nghệ web.

| | |
|---|---|
| Production | `[TODO: link production]` |
| Repo | https://github.com/TrKimHieu/IE104-LEARN |
| Video | `[TODO: link video]` |
| Nhóm | Nhóm 4, lớp IE104.R11 |

## Thành viên

| Họ tên | MSSV |
|---|---|
| Trần Kim Hiệu | 24520513 |
| Trần Quang Minh | 24520513 |
| Nguyễn Văn Anh Đức | 24520513 |

## Chạy trên localhost bằng Docker

Cần Docker Desktop. Không cần Node hay cấu hình thêm.

```sh
docker compose up --build
```

Lần đầu build mất vài phút. Khi các container chạy xong, mở http://localhost:8080.

| Tài khoản | Email | Mật khẩu | Ghi chú |
|---|---|---|---|
| Người học | `demo@learn.ai` | `Demo@12345` | Có sẵn khóa học mẫu |
| Quản trị | `admin@learn.ai` | `Admin@12345` | Trang `/admin` |

Các tài khoản trên chỉ tồn tại trên máy chạy cục bộ, do bước seed tạo ra.

- Đăng ký tài khoản mới: mã xác minh 6 số **không gửi qua email** (`MAIL_MODE=log`). Xem mã bằng `docker compose logs api`.
- AI chạy chế độ giả (`LLM_MODE=mock`), không tốn phí và không cần khóa API. Muốn dùng AI thật, đặt `LLM_MODE=live`, `LLM_PROVIDER`, `LLM_API_KEY` trong phần `environment` của `api` và `worker` trong `docker-compose.yml`.
- Google Analytics 4: đặt `GA_MEASUREMENT_ID=G-XXXXXXXXXX` cho container `web` rồi khởi động lại (không cần build lại). Để trống thì không đo. Sự kiện gửi đi: `sign_up`, `login`, `course_created`, `document_uploaded`, `lessons_generated`, `exercise_submitted`, `review_submitted`. Không gửi email hay tên người dùng.
- Dừng: `docker compose down`. Xóa cả dữ liệu: `docker compose down -v`.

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
