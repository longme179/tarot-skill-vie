# Nhật Ký Tarot · Tarot Notes

**[Mở bản Web để rút bài ↗](https://tarot-notes.pages.dev/)**　·　[Cài đặt Skill](#cài-đặt-skill)　·　[Kết nối MCP](#kết-nối-mcp)　·　[Chọn trải bài](#chọn-trải-bài)　·　[Phát triển & Triển khai](plugin/README.md)

Một bộ bài Tarot minh họa 78 lá với 6 trải bài. Bạn có thể tự chọn số hoặc để chương trình rút tự động. Sau khi lật bài, hãy quan sát xem chi tiết nào trong tranh thu hút bạn đầu tiên, rồi kết hợp vị trí bài, chiều xuôi/ngược và câu hỏi của riêng bạn để chiêm nghiệm.

<p align="center">
  <a href="https://tarot-notes.pages.dev/"><img src="docs/home.webp" width="31%" alt="Trang chủ Nhật Ký Tarot, ba lá bài úp trên mặt hồ sương"></a>
  <img src="docs/pick.webp" width="31%" alt="Chọn lần lượt các số 17, 3, 52 tương ứng với Quá khứ, Hiện tại, Tương lai">
  <img src="docs/spread.webp" width="31%" alt="Trải bài Ba Lá đã lật: 2 Gậy Xuôi, Kỵ Sĩ Gậy Ngược, 7 Kiếm Xuôi">
</p>

## Xem trực tiếp trải bài đã rút

[Ví dụ · Trải Ba Lá](https://tarot-notes.pages.dev/#v1/three/major-17.major-18r.major-19) — mở ra xem trực tiếp mặt bài, chạm vào từng lá để xem chi tiết. Sau khi lật hết bài trên web, bạn có thể bấm **Sao chép liên kết trải bài**. Chế độ hình ảnh cục bộ và MCP trực tuyến cũng trả về `spread_url`. Liên kết không chứa câu hỏi hay seed ngẫu nhiên; bất kỳ ai có liên kết đều xem được mặt bài nhưng không dùng để xác minh quy trình rút.

## Bắt đầu từ đâu

| Bạn muốn làm gì | Cổng vào | Cần chuẩn bị gì |
| --- | --- | --- |
| Tự lật bài, xem nghĩa bài và lưu poster trên điện thoại/máy tính | [Bản Web](https://tarot-notes.pages.dev/) | Trình duyệt, không cần đăng ký |
| Rút bài trong cuộc hội thoại và để Agent nhìn tranh giải bài | [Skill cục bộ](SKILL.md) | Client hỗ trợ Agent Skills và Python |
| Kết nối tính năng xáo bài, lật bài và rút hộ vào AI Client của bạn | [MCP từ xa](#kết-nối-mcp) | Client hỗ trợ HTTP MCP từ xa, không cần API key |

### Rút một bộ bài trên Web

1. Nghĩ trước một câu hỏi, ví dụ *"Nếu đi về phương xa, mình sẽ nhìn thấy điều gì?"* — có thể viết ra hoặc để trống.
2. Vuốt trái/phải qua mặt lưng bài để đổi trải bài. Chọn **Ba Lá**, bấm **Bắt đầu xáo bài**, lần lượt chọn 3 số khác nhau từ 1 đến 78. Bạn cũng có thể bấm **Nhập số** để điền `17/3/52`, hoặc bấm **Rút giúp tôi** ngay tại trang chủ.
3. Sau khi xác nhận, chạm vào mặt lưng để lật từng lá, rồi chạm vào mặt bài để phóng to xem tranh, ý nghĩa và câu hỏi tự vấn. Mỗi lần xáo sẽ sắp xếp lại toàn bộ bộ bài nên cùng một số vẫn có thể ra lá khác.
4. Lật xong có thể lưu ảnh poster. Nếu muốn tiếp tục trò chuyện cùng AI, bấm **Nhờ AI giải bài**, xem trước và sao chép nội dung rồi dán vào cuộc trò chuyện của bạn.

Trang web không gửi câu hỏi của bạn lên máy chủ rút bài. Khi bấm **Lưu vào lịch sử**, trải bài và câu hỏi chỉ được lưu trong trình duyệt hiện tại. Poster mặc định ẩn câu hỏi. [Chính sách riêng tư](https://tarot-notes.pages.dev/#privacy) · [Điều khoản sử dụng](https://tarot-notes.pages.dev/#terms)

## Cài đặt Skill

[Tải mã nguồn nhánh chính](https://github.com/longme179/tarot-skill-vie/archive/refs/heads/main.zip) và giải nén, hoặc clone repo này. Muốn dùng bản phát hành cụ thể hãy xem [Releases](https://github.com/longme179/tarot-skill-vie/releases). Vào thư mục chứa `SKILL.md`. Rút bài chỉ cần thư viện chuẩn Python 3.8+, ghép ảnh trải bài cần thêm Pillow 9.1 trở lên.

```bash
# macOS / Linux, ví dụ thư mục skill của Claude Code
DEST="$HOME/.claude/skills/tarot"
mkdir -p "$DEST"
cp -R SKILL.md scripts references assets LICENSE "$DEST/"
python3 -m pip install "Pillow>=9.1"
```

Với các client khác, chỉ cần đổi `DEST` sang thư mục skill tương ứng. Cài Skill cục bộ không cần triển khai web hay cấu hình MCP. Client cần chạy được Python; chế độ tự chọn số cần giữ cùng thư mục tạm giữa hai lượt hội thoại. Khi cập nhật, hãy sao lưu thay đổi cá nhân rồi cập nhật đồng bộ script, tài liệu và tài nguyên.

Sau khi cài xong, bạn có thể bắt đầu bằng một câu:

> Gần đây mình muốn đổi hướng công việc, muốn xem mình đang do dự điều gì. Dùng trải Ba Lá, mình muốn tự rút.

Agent sẽ xáo bài trước và gửi mã xác thực (`commitment`), chờ bạn chọn số rồi lật theo đúng thứ tự. Hoặc chỉ cần nói *"Rút giúp mình một lá chỉ dẫn hôm nay"*. [Xem quy tắc rút và giải bài](SKILL.md)

## Kết nối MCP

Điền địa chỉ máy chủ từ xa vào client, chọn giao thức HTTP và xác thực **Không (None)**:

```text
https://tarot-notes.pages.dev/mcp
```

Đây là địa chỉ để client gửi yêu cầu JSON-RPC. Mở trực tiếp bằng trình duyệt sẽ nhận lỗi `405 POST required`. Nếu muốn tự tay rút bài, hãy mở [trang chủ web](https://tarot-notes.pages.dev/).

| Công cụ | Tham số đầu vào | Công dụng |
| --- | --- | --- |
| `tarot_prepare` | `spread` | Cố định thứ tự và chiều xuôi/ngược của 78 lá, trả về vị trí, phiên và mã xác thực để chờ người dùng chọn số |
| `tarot_reveal` | `session`, `commitment`, `picks` | Dùng lại phiên và mã xác thực lúc xáo bài để lật các lá theo đúng thứ tự người dùng chọn |
| `tarot_draw` | `spread` | Rút tự động không hoàn lại, trả về tên bài, chiều xuôi/ngược, hình ảnh và tham số tái lập |

Ví dụ: gọi `tarot_prepare` với `{"spread":"three"}`. Sau khi người dùng chọn số, truyền nguyên `session`, `commitment` vừa nhận vào `tarot_reveal` cùng `"picks":[17,3,52]`. Công cụ không cần câu hỏi gốc. Phiên từ xa có hiệu lực 1 giờ. Khi tái lập, giữ nguyên chuỗi thập phân của `seed`.

[Mã nguồn đóng gói plugin ChatGPT](plugin/) cũng nằm trong repo này (chưa phát hành trên thư mục ứng dụng ChatGPT). Bản Web, MCP từ xa và Skill cục bộ đều hoạt động độc lập.

## Chọn trải bài

| Tham số | Số lá | Vị trí hoặc chủ đề |
| --- | ---: | --- |
| `single` | 1 | Chỉ dẫn hiện tại |
| `three` | 3 | Quá khứ, Hiện tại, Tương lai |
| `moon` | 4 | Trăng non, Thượng huyền, Trăng tròn, Hạ huyền |
| `diamond` | 5 | Cốt lõi, Gốc rễ, Trở lực, Tiềm năng, Lời khuyên |
| `horseshoe` | 7 | Dòng thời gian, tác động ngoài, lời khuyên và kết quả |
| `celtic` | 10 | Celtic Cross, phù hợp để gỡ rối tình huống phức tạp |

## Một lá "Mặt Trăng", hai cách đọc

<img src="assets/deck-v0.1/major-18.jpg" width="215" alt="Mặt Trăng Xuôi, vầng trăng tròn treo giữa hai vách đá, bên cạnh người mặc áo choàng trắng có một chiếc đèn lồng đỏ nhỏ.">

Giả sử bạn hỏi: *"Mình muốn đổi hướng công việc, tại sao mãi vẫn chưa bước được bước đầu tiên?"*

> **Trong tranh**, vầng trăng tròn gần như phủ kín bầu trời giữa hai vách đá. Trong màn sương, bên cạnh người mặc áo choàng trắng còn có một chiếc đèn lồng đỏ rất nhỏ.
>
> **Theo nghĩa truyền thống**, Mặt Trăng thường gắn với sự bất định, trí tưởng tượng và những cảm xúc khó phân định rõ ràng.
>
> **Chiếc đèn nhỏ ấy gợi ra rằng** có thể bạn đang chờ nhìn rõ cả con đường rồi mới dám đi. Nếu lúc này chỉ cần soi rõ bước kế tiếp, tuần này bạn có thể hẹn cà phê với một người đang làm nghề đó để nghe họ kể về một ngày bình thường không?

Chạy lệnh sau tại thư mục gốc repo để tái lập lá bài này:

```bash
python3 scripts/draw.py --spread single --mode uniform --seed 3 --time-factor morning
```

## Chạy cục bộ trên máy

Các lệnh sau chạy tại thư mục gốc repo hoặc thư mục skill đã cài.

### Tự rút bài

Xáo bài trước, giữ lại `commitment` đầy đủ rồi mời người dùng chọn số:

```bash
python3 scripts/self_draw.py prepare --spread three
```

Thay mã xác thực ở bước trên vào lệnh sau và nhập các số theo đúng thứ tự người dùng chọn (từ 1–78, đúng số lượng của trải bài):

```bash
python3 scripts/self_draw.py reveal --commitment "<mã commitment đầy đủ>" --picks 17 3 52
```

- **Trước khi chọn số**, `pick-v1` đã cố định toàn bộ thứ tự và chiều xuôi/ngược (mỗi lá 50% Xuôi / 50% Ngược, không chịu ảnh hưởng bởi khung giờ hay vị trí).
- **Khi chọn số**, nếu sai số lượng, trùng số hoặc vượt phạm vi đều có thể sửa lại trên cùng mã `commitment`. Bản ghi tạm chỉ lưu trải bài, seed và khung giờ, không lưu câu hỏi.
- **Sau khi lật bài**, script tự xóa bản ghi tạm. Lưu lại `spread`, `seed`, `time_factor`, `commitment` và `picks` để tái lập (replay) bất cứ lúc nào.

### Rút bài tự động & tương thích phiên bản cũ

```bash
python3 scripts/draw.py --spread single --mode uniform
python3 scripts/draw.py --spread three --mode uniform --question "Định hướng sự nghiệp"
python3 scripts/draw.py --spread three --mode uniform --seed 42 --time-factor night --deck text
```

| Chế độ tự động | Quy tắc rút bài | Ảnh hưởng khung giờ |
| --- | --- | --- |
| `uniform` | Mặc định của Skill. Mọi lá còn lại đồng xác suất | Chỉ ghi nhận |
| `limited` | Chỉ nhân trọng số 1.15 cho Ẩn Chính ở vị trí then chốt | Chỉ ghi nhận |
| `legacy` | Nhân trọng số 60/28 cho Ẩn Chính ở vị trí then chốt | Sáng Lửa/Khí, Chiều Nước/Đất, Đêm Ẩn Chính nhân thêm 1.08 |

Cả ba chế độ đều không hoàn lại, xác suất ra Xuôi mặc định 60% (một số vị trí là 70%). Tự rút bài dùng xác suất Xuôi 50% độc lập.

### Ảnh bài, giải bài và chế độ thuần chữ

Rút tự động, `reveal` và `replay` mặc định kèm thông tin hình ảnh gốc (đã kiểm tra SHA-256). Dùng `--deck text` để tắt phần hình ảnh.

```bash
python3 -m pip install "Pillow>=9.1"
python3 scripts/draw.py --spread three --mode uniform > receipt.json
python3 scripts/render.py receipt.json spread.jpg
```

## Kiểm thử & Tài liệu tham khảo

Chạy bộ kiểm thử hồi quy và thống kê tại thư mục gốc repo:

```bash
python3 -m unittest discover -s tests -v
```

Quy tắc giải bài xem tại [Kỷ luật giải nghĩa](references/cards.md), [Quan hệ lá bài](references/card-relations.md) và [Tổ hợp kinh điển](references/combinations.md).

Hướng dẫn build & kiểm thử Web GUI và MCP xem tại [Tài liệu phát triển](plugin/README.md).

## Giấy phép & Minh họa

Mã nguồn dùng [Giấy phép MIT](LICENSE). 78 bức tranh minh họa thuộc bản quyền của chủ sở hữu gốc, được phép hiển thị và phân phối kèm theo Skill, ứng dụng web và plugin của Nhật Ký Tarot; giấy phép MIT không áp dụng cho bộ tranh. Xem chi tiết tại [Bản quyền minh họa](assets/deck-v0.1/ARTWORK.md).

[Bộ ảnh JPEG trong repo](assets/deck-v0.1/) · [Gói ảnh PNG độ phân giải cao](https://github.com/daman-ovo-0404/tarot-skill/releases/tag/deck-v0.1)

Nhật Ký Tarot phục vụ mục đích giải trí, sáng tạo và tự chiêm nghiệm. Các quyết định quan trọng cần cân nhắc theo thực tế.
