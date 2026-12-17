# Nhật Ký Tarot · Tài liệu phát triển Web & MCP

[Mở bản Web](https://tarot-skill-vie.vercel.app/) · [Chọn cách sử dụng](../README.md) · [Bản quyền minh họa](../assets/deck-v0.1/ARTWORK.md)

Ứng dụng web và MCP từ xa hiện được triển khai trên **Vercel** (`vercel.json` + `api/mcp.mjs`), đồng thời vẫn giữ nguyên script đóng gói cho Cloudflare Pages và Plugin ChatGPT. Bản tiếng Việt do **Kim Hoàng Long** duy trì, fork từ [daman-ovo-0404/tarot-skill](https://github.com/daman-ovo-0404/tarot-skill).

| Đường dẫn | Công dụng |
| --- | --- |
| `public/` | Trang web, dữ liệu nghĩa bài, xuất poster trải bài, xác thực rút bài và dự phòng chạy cục bộ trên trình duyệt |
| `pages.js` | Bộ xử lý MCP trên Cloudflare Pages, chỉ xử lý `POST /mcp` |
| `generate.py`, `build_pages.py` | Kiểm tra ảnh bài, đọc định nghĩa trải bài & công cụ từ repo, đóng gói bản triển khai |
| `src/`, `wrangler.toml` | Python Worker dự phòng, độc lập với dự án Pages trực tuyến |
| `instructions.md`, `package_plugin.py` | Chỉ dẫn và script đóng gói cho plugin ChatGPT |

## Build và chạy thử trên máy

Cần Python 3.10+ và Node.js 22.12+ (chỉ cần Node nếu chạy `test_web.mjs`). Từ thư mục gốc repo, chạy:

```bash
cd plugin
python3 build_pages.py
node test_web.mjs
```

Script build kiểm tra SHA-256 của [78 ảnh gốc](../assets/deck-v0.1/), chép ảnh vào `public/deck/` rồi tạo `build/Tarot-Pages-MCP.zip`. Bộ test web chạy bộ xử lý cục bộ để kiểm tra 6 trải bài, tái lập, đầu vào sai, chế độ dự phòng khi mất kết nối và 156 lời giải xuôi/ngược.

Để mở giao diện web ngay trên máy sau khi build, chạy lệnh sau rồi truy cập [http://127.0.0.1:8000/](http://127.0.0.1:8000/):

```bash
python3 -m http.server 8000 --bind 127.0.0.1 --directory public
```

Máy chủ tĩnh không cung cấp endpoint MCP. Khi bắt đầu ván mới mà không gọi được dịch vụ rút bài, trang web sẽ tự động dùng Web Crypto API của trình duyệt để tạo seed ngẫu nhiên cục bộ.

## Triển khai lên Cloudflare Pages

Dự án dùng Direct Upload thông qua [GitHub Actions](../.github/workflows/pages.yml). Có thể tải thủ công tệp `build/Tarot-Pages-MCP.zip` lên cùng dự án Pages. Không chạy trực tiếp `wrangler deploy` trong thư mục này vì lệnh đó sẽ triển khai Python Worker khác.

Khi tự triển khai lần đầu, thêm biến môi trường bí mật `TAROT_SECRET` (chuỗi hex tối thiểu 32 byte ngẫu nhiên) trong môi trường production của Pages rồi triển khai lại. Không commit tệp cấu hình bí mật, khóa, câu hỏi cá nhân hoặc lịch sử rút bài vào repo.

## Kết nối MCP & Tái lập

Địa chỉ dịch vụ: `https://tarot-skill-vie.vercel.app/mcp` (hỗ trợ HTTP POST ẩn danh). Liệt kê 3 công cụ:

```bash
curl -fsS https://tarot-skill-vie.vercel.app/mcp \
  -H 'Content-Type: application/json' \
  -H 'Accept: application/json, text/event-stream' \
  --data '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}'
```

## Đóng gói và kiểm chứng Plugin ChatGPT

```bash
python3 -m pip install "Pillow>=9.1"
ORIGIN="https://tarot-skill-vie.vercel.app"
python3 package_plugin.py "$ORIGIN"
python3 verify.py "$ORIGIN/mcp"
```

Gói plugin được xuất ra tại `build/Tarot-Notes-1.2.0.zip`.
