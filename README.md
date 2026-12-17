# Nhật Ký Tarot · Tarot Notes (Tiếng Việt)

> Bản tiếng Việt được biên dịch, tinh chỉnh và duy trì bởi **Kim Hoàng Long** — fork từ dự án gốc [daman-ovo-0404/tarot-skill](https://github.com/daman-ovo-0404/tarot-skill).

**[Mở bản Web trên Vercel ↗](https://tarot-skill-vie.vercel.app/)** · [Cài đặt Skill](#cài-đặt-skill) · [Kết nối MCP](#kết-nối-mcp) · [Chọn trải bài](#chọn-trải-bài) · [Tự deploy Vercel](#tự-triển-khai-lên-vercel) · [Tài liệu phát triển](plugin/README.md)

Bộ bài Tarot minh họa 78 lá với 6 trải bài, hỗ trợ **tự tay chọn số** (xáo cố định có mã xác thực SHA-256) hoặc **rút tự động**. Sau khi lật bài, hãy quan sát chi tiết đầu tiên thu hút ánh nhìn trong tranh, kết hợp vị trí bài, chiều Xuôi/Ngược và bối cảnh của riêng bạn để tự chiêm nghiệm.

<p align="center">
  <a href="https://tarot-skill-vie.vercel.app/"><img src="docs/home.webp" width="31%" alt="Trang chủ Nhật Ký Tarot tiếng Việt trên mặt hồ sương"></a>
  <img src="docs/pick.webp" width="31%" alt="Chọn lần lượt các số 17, 3, 52 cho Quá khứ, Hiện tại, Tương lai">
  <img src="docs/spread.webp" width="31%" alt="Trải bài Ba Lá đã lật: 2 Gậy Xuôi, Kỵ Sĩ Gậy Ngược, 7 Kiếm Xuôi">
</p>

## Xem nhanh trải bài mẫu

[Ví dụ · Trải Ba Lá ↗](https://tarot-skill-vie.vercel.app/#v1/three/major-17.major-18r.major-19) — mở trực tiếp mặt bài, chạm vào từng lá để xem ý nghĩa và câu hỏi tự vấn. Sau khi lật hết bài trên web, bạn có thể bấm **Sao chép liên kết** để chia sẻ trải bài; CLI chế độ hình ảnh và MCP trực tuyến cũng tự động trả về `spread_url`. Liên kết chỉ mã hóa loại trải bài và mặt bài, không chứa câu hỏi hay seed cá nhân.

## Ba cách sử dụng

| Bạn muốn làm gì | Cổng vào | Yêu cầu |
| --- | --- | --- |
| Tự lật bài, đọc nghĩa, lưu lịch sử & xuất poster trên điện thoại/máy tính | [Bản Web (Vercel)](https://tarot-skill-vie.vercel.app/) | Trình duyệt, không cần đăng ký |
| Rút bài ngay trong cuộc trò chuyện AI để Agent nhìn tranh giải bài | [Skill cục bộ](SKILL.md) | Client hỗ trợ Agent Skills + Python 3.8+ |
| Gắn công cụ xáo bài, lật bài, rút hộ vào AI Client qua HTTP | [MCP từ xa](#kết-nối-mcp) | Client hỗ trợ HTTP MCP, không cần API key |

## Trải nghiệm trên Web

1. Nghĩ về một câu hỏi (có thể viết ra hoặc để trống — câu hỏi **không bao giờ** gửi lên máy chủ).
2. Vuốt trái/phải qua mặt lưng bài để chọn trong 6 trải bài, rồi bấm **Bắt đầu xáo bài** để tự chọn số từ `1`–`78` (hoặc bấm **Rút giúp tôi**).
3. Chạm từng lá để lật và xem chi tiết hình ảnh, từ khóa, lời giải cùng câu hỏi tự vấn.
4. Lật xong có thể **Lưu ảnh bài (poster)**, **Lưu vào lịch sử** (chỉ lưu trong trình duyệt hiện tại) hoặc bấm **Nhờ AI giải bài** để sao chép prompt có sẵn mô tả mặt bài.

[Chính sách riêng tư](https://tarot-skill-vie.vercel.app/#privacy) · [Điều khoản sử dụng](https://tarot-skill-vie.vercel.app/#terms) · [Hỗ trợ](https://tarot-skill-vie.vercel.app/#support)

## Cài đặt Skill

Clone repo này hoặc [tải mã nguồn nhánh `main`](https://github.com/longme179/tarot-skill-vie/archive/refs/heads/main.zip). Rút bài chỉ cần thư viện chuẩn Python 3.8+, ghép ảnh trải bài cần thêm Pillow 9.1+.

```bash
git clone https://github.com/longme179/tarot-skill-vie.git
cd tarot-skill-vie

# Ví dụ cài vào thư mục skill của Claude Code / Antigravity
DEST="$HOME/.claude/skills/tarot"
mkdir -p "$DEST"
cp -R SKILL.md scripts references assets LICENSE "$DEST/"
python3 -m pip install "Pillow>=9.1"
```

Sau khi cài, bạn có thể nhắn trực tiếp với Agent:

> *Gần đây mình muốn đổi hướng công việc, muốn xem mình đang do dự điều gì. Dùng trải Ba Lá, mình muốn tự rút.*

Agent sẽ xáo bài trước, gửi mã xác thực (`commitment`), chờ bạn chọn số rồi mới lật theo đúng thứ tự. Xem quy tắc đầy đủ tại [SKILL.md](SKILL.md).

## Kết nối MCP

Thêm máy chủ MCP từ xa vào AI Client của bạn (giao thức **HTTP**, xác thực **None**):

```text
https://tarot-skill-vie.vercel.app/mcp
```

> Lưu ý: địa chỉ này dành cho yêu cầu `POST` JSON-RPC từ MCP Client (mở trực tiếp bằng trình duyệt sẽ trả về `405 POST required`). Muốn tự rút bài trên trình duyệt, hãy vào [trang chủ web](https://tarot-skill-vie.vercel.app/).

| Công cụ | Tham số | Công dụng |
| --- | --- | --- |
| `tarot_prepare` | `spread` | Xáo cố định 78 lá (50% Xuôi/Ngược), trả về `session` và mã `commitment` (hiệu lực 1 giờ) |
| `tarot_reveal` | `session`, `commitment`, `picks` | Lật các lá theo đúng thứ tự số người dùng chọn từ phiên đã xáo |
| `tarot_draw` | `spread` | Rút tự động không hoàn lại, trả về mặt bài, hình ảnh, `spread_url` và tham số tái lập |

## Chọn trải bài

| Mã trải bài | Số lá | Vị trí / Mục đích |
| --- | ---: | --- |
| `single` | 1 | Chỉ dẫn hiện tại |
| `three` | 3 | Quá khứ · Hiện tại · Tương lai |
| `moon` | 4 | Trăng non · Thượng huyền · Trăng tròn · Hạ huyền |
| `diamond` | 5 | Cốt lõi · Gốc rễ · Trở lực · Tiềm năng · Lời khuyên |
| `horseshoe` | 7 | Dòng thời gian, tác động ngoài, lời khuyên và kết quả |
| `celtic` | 10 | Celtic Cross — bóc tách tình huống phức tạp và nội tâm |

## Một lá "Mặt Trăng", cách đọc từ hình ảnh

<img src="assets/deck-v0.1/major-18.jpg" width="215" alt="Mặt Trăng Xuôi, vầng trăng tròn treo giữa hai vách đá, bên cạnh người mặc áo choàng trắng có một chiếc đèn lồng đỏ nhỏ.">

Giả sử bạn hỏi: *"Mình muốn đổi hướng công việc, tại sao mãi vẫn chưa bước được bước đầu tiên?"*

> **Quan sát trong tranh:** Vầng trăng tròn gần như phủ kín bầu trời giữa hai vách đá; trong màn sương, bên cạnh người mặc áo choàng trắng có một chiếc đèn lồng đỏ nhỏ.
>
> **Nghĩa truyền thống:** Mặt Trăng gắn với sự mơ hồ, trí tưởng tượng và những cảm xúc chưa phân định rõ.
>
> **Gợi mở:** Chiếc đèn nhỏ ấy nhắc rằng có thể bạn đang chờ nhìn rõ cả con đường mới dám đi. Nếu chỉ cần soi rõ bước kế tiếp, tuần này bạn có thể hẹn cà phê với một người đang làm nghề đó để nghe họ kể về một ngày làm việc bình thường không?

Tái lập đúng lá bài này tại thư mục gốc repo:

```bash
python3 scripts/draw.py --spread single --mode uniform --seed 3 --time-factor morning
```

## Chạy CLI cục bộ

```bash
# 1. Tự chọn số (xáo trước -> chọn số -> lật bài)
python3 scripts/self_draw.py prepare --spread three
python3 scripts/self_draw.py reveal --commitment "<mã commitment đầy đủ>" --picks 17 3 52

# 2. Rút tự động (thêm --deck text nếu chỉ cần JSON thuần chữ)
python3 scripts/draw.py --spread three --mode uniform --question "Định hướng sự nghiệp"

# 3. Ghép ảnh trải bài từ kết quả rút (cần Pillow >= 9.1)
python3 scripts/draw.py --spread three --mode uniform > receipt.json
python3 scripts/render.py receipt.json spread.jpg
```

| Chế độ tự động | Quy tắc | Ảnh hưởng khung giờ |
| --- | --- | --- |
| `uniform` | Mặc định của Skill — 78 lá đồng xác suất không hoàn lại | Chỉ ghi nhận |
| `limited` | Nhân trọng số `1.15` cho Ẩn Chính ở vị trí then chốt | Chỉ ghi nhận |
| `legacy` | Trọng số vị trí (`60/28`) và khung giờ gốc (`1.08`) | Sáng Lửa/Khí, Chiều Nước/Đất, Đêm Ẩn Chính |

## Tự triển khai lên Vercel

Repo đã cấu hình sẵn [vercel.json](vercel.json) và [api/mcp.mjs](api/mcp.mjs):

1. Import repo `longme179/tarot-skill-vie` tại [vercel.com/new](https://vercel.com/new).
2. Thêm biến môi trường `TAROT_SECRET` (chuỗi hex ngẫu nhiên tối thiểu 32 ký tự, ví dụ `openssl rand -hex 32`).
3. Bấm **Deploy** — cả bản Web lẫn endpoint `/mcp` sẽ hoạt động ngay.

## Kiểm thử & Tài liệu

```bash
python3 -m unittest discover -s tests -v
python3 plugin/build_pages.py
node plugin/test_web.mjs
```

Tài liệu giải bài: [Kỷ luật giải nghĩa](references/cards.md) · [Quan hệ lá bài](references/card-relations.md) · [Tổ hợp kinh điển](references/combinations.md) · [Tài liệu phát triển Web & MCP](plugin/README.md).

## Tác giả, Ghi nhận & Bản quyền

- **Phiên bản tiếng Việt & triển khai Vercel:** **Kim Hoàng Long** ([longme179/tarot-skill-vie](https://github.com/longme179/tarot-skill-vie))
- **Dự án gốc (Upstream):** Fork từ [daman-ovo-0404/tarot-skill](https://github.com/daman-ovo-0404/tarot-skill)
- **Giấy phép:** Mã nguồn phát hành theo [Giấy phép MIT](LICENSE). 78 bức tranh minh họa thuộc bản quyền của chủ sở hữu gốc, được phép hiển thị và phân phối kèm Skill, ứng dụng web và plugin Nhật Ký Tarot (giấy phép MIT không áp dụng cho bộ tranh — xem [ARTWORK.md](assets/deck-v0.1/ARTWORK.md) và [gói PNG gốc](https://github.com/daman-ovo-0404/tarot-skill/releases/tag/deck-v0.1)).

> Nhật Ký Tarot phục vụ mục đích giải trí, sáng tạo và tự chiêm nghiệm. Các quyết định quan trọng cần cân nhắc theo thực tế.
