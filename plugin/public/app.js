import { prepare, reveal, draw, readSpread, spreadHash } from "./engine.js";
import { makePoster, readingPrompt } from "./share.js";
import { meaning } from "./meanings.js";

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const byAction = (a) => $('[data-do="' + a + '"]');
const icon = (id) => '<svg aria-hidden="true"><use href="#' + id + '"/></svg>';
const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (x) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        x
      ],
  );
const pretty = (name) => name;
const pathFor = (c) =>
  /^deck\/[a-z]+-\d{2}\.jpg$/.test(c.image.original_url)
    ? c.image.original_url
    : "";
const topic = $("#question"),
  fan = $(".fan"),
  dlg = $("dialog"),
  panel = $("#content");
const spreads = [
  ["single", "Một Lá", "Chỉ dẫn hiện tại", "Góc nhìn để quan sát ngày hôm nay"],
  [
    "three",
    "Ba Lá",
    "Quá khứ · Hiện tại · Tương lai",
    "Xem một sự việc đi tới hôm nay ra sao và có thể phát triển thế nào",
  ],
  [
    "moon",
    "Trăng Khuyết",
    "Trăng non · Thượng huyền · Trăng tròn · Hạ huyền",
    "Từ ý định đến hành động, nhìn lại chuyển biến trong một tháng",
  ],
  [
    "diamond",
    "Năm Lá",
    "Cốt lõi · Gốc rễ · Trở lực · Tiềm năng · Lời khuyên",
    "Tìm ra chỗ đang vướng mắc và bước đầu tiên có thể bắt tay vào làm",
  ],
  [
    "horseshoe",
    "Móng Ngựa",
    "Bảy lá bài, nhìn rõ chuyển biến theo dòng thời gian",
    "Gỡ rối tác động trong ngoài và bước tiếp theo theo dòng thời gian",
  ],
  [
    "celtic",
    "Celtic Cross",
    "Mười lá bài, soi rõ cục diện và nội tâm",
    "Bóc tách tình huống phức tạp để thấy rõ bối cảnh, kỳ vọng và nỗi lo",
  ],
];
const HISTORY = "tarot-notes:saved:1";
let idx = 1,
  screen = "home",
  prepared = null,
  picks = [],
  receipt = null,
  question = "",
  busy = false,
  opened = new Set(),
  stamp = 0;
let audio = null,
  sound = false,
  toastTimer,
  posterURL,
  posterBlob,
  posterCount = 0;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const ticks = $(".ticks");
for (let i = -7; i <= 7; i++) {
  const mark = document.createElementNS("http://www.w3.org/2000/svg", "use");
  mark.setAttribute("href", "#arc-unit");
  mark.setAttribute("transform", "rotate(" + i * 12 + " 160 150)");
  ticks.append(mark);
  const ray = document.createElementNS(mark.namespaceURI, "path");
  ray.setAttribute("d", "M160 67v61");
  ray.setAttribute("transform", "rotate(" + (i * 12 + 6) + " 160 150)");
  ray.setAttribute("opacity", ".74");
  ticks.append(ray);
}
function pulseLight() {
  if (reduced.matches || !Element.prototype.animate) return;
  $(".glint").animate(
    [
      { opacity: 0.1 },
      { opacity: 1, transform: "scale(1.8,1.18)", offset: 0.46 },
      { opacity: 0.5 },
    ],
    { duration: 1400, easing: "ease-out" },
  );
}
function placeNumber(n) {
  if (reduced.matches || !Element.prototype.animate) return;
  const target = $('#slots [data-n="' + n + '"]');
  const start = $('#numbers [data-n="' + n + '"]').getBoundingClientRect();
  const dest = target.getBoundingClientRect();
  if (dest.bottom < 0) return;
  const x = start.left + start.width / 2 - dest.left - dest.width / 2;
  const y = start.top + start.height / 2 - dest.top - dest.height / 2;
  target.animate(
    [
      {
        transform:
          "translate(" + x + "px," + y + "px) scale(.54) rotate(-9deg)",
        opacity: 0.68,
      },
      { transform: "translate(0,-4px) scale(1.04) rotate(2deg)", offset: 0.8 },
      { transform: "none" },
    ],
    { duration: 435, easing: "cubic-bezier(.24,.58,.27,1)" },
  );
}
const wait = (ms) => new Promise((res) => setTimeout(res, ms));
const chime = (tone = 0) => {
  if (!audio || !sound) return;
  const t = audio.currentTime;
  for (const [i, freq] of [
    [0, 440],
    [1, 660],
    [2, 880],
  ]) {
    const wave = audio.createOscillator(),
      gain = audio.createGain();
    wave.type = "sine";
    wave.frequency.value = freq * 2 ** (tone / 12);
    const start = t + 0.055 * i;
    gain.gain.setValueAtTime(0.00001, start);
    gain.gain.exponentialRampToValueAtTime(0.038 / (i + 1), start + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.00001, start + 1.45);
    wave.connect(gain).connect(audio.destination);
    wave.start(start);
    wave.stop(start + 1.5);
  }
};
function notice(text) {
  clearTimeout(toastTimer);
  $("#toast").textContent = text;
  toastTimer = setTimeout(() => ($("#toast").textContent = ""), 3500);
}
function show(title, html) {
  $("#dialog-title").textContent = title;
  panel.innerHTML = html;
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
}
function close() {
  dlg.close();
}
dlg.addEventListener("click", (e) => {
  if (e.target === dlg) close();
});
dlg.onclose = () => {
  posterCount++;
  if (posterURL) {
    URL.revokeObjectURL(posterURL);
    posterURL = null;
    posterBlob = null;
  }
  if (Object.hasOwn(pages, location.hash.slice(1)))
    history.replaceState(null, "", location.pathname + location.search);
};
function go(s) {
  if (dlg.open) close();
  screen = s;
  document.body.classList.remove("unveiled");
  document.body.classList.toggle("inner", s !== "home");
  $$("main>section").forEach((el) => (el.hidden = el.id !== s));
  scrollTo(0, 0);
}
function select(i) {
  idx = (i + spreads.length) % spreads.length;
  const [id, title, description] = spreads[idx];
  $("#spread").textContent = title;
  $("#positions").textContent = description;
  const n = [1, 3, 4, 5, 7, 10][idx];
  const list = Array.from({ length: n }, (_, i) => i - (n - 1) / 2).sort(
    (a, b) => Math.abs(b) - Math.abs(a),
  );
  fan.innerHTML = list
    .map((i) => {
      const scale = n > 5 ? 0.83 : n > 3 ? 0.9 : 1;
      const k = n === 1 ? 0 : (2 * i) / (n - 1);
      return (
        '<img src="back.webp" alt="" ' +
        (id === "three"
          ? ""
          : 'style="--x:' +
            k * (n > 5 ? 106 : 88) +
            "%;--a:" +
            k * 15 +
            "deg;--y:" +
            (Math.abs(k) * 5 + (1 - scale) * 45) +
            "%;width:calc(var(--card)*" +
            scale +
            ");height:" +
            scale * 100 +
            '%"') +
        ">"
      );
    })
    .join("");
  pulseLight();
  fan.setAttribute("aria-label", title + ", bấm để đổi trải bài");
}
function startOver(clear = false) {
  if (location.hash.startsWith("#v1/")) history.replaceState(null, "", location.pathname);
  if (clear) topic.value = "";
  picks = [];
  receipt = null;
  prepared = null;
  opened.clear();
  go("home");
}
function home() {
  if (screen === "result" && receipt.mode === "snapshot") return startOver(true);
  if (screen === "home") return;
  if (screen === "choose" || (screen === "result" && !saved())) {
    show(
      "Quay về trang chủ?",
      "<p>" +
        (screen === "choose"
          ? "Nếu rời đi, lần xáo bài và các số đã chọn sẽ không được giữ lại."
          : "Lần rút bài này chưa được lưu, rời đi sẽ không thể tìm lại.") +
        '</p><div class="row"><button class="outline" data-do="close">Ở lại</button><button data-do="leave" class="cta">Về trang chủ</button></div>',
    );
  } else startOver(true);
}
async function begin(auto) {
  if (busy) return;
  busy = true;
  question = topic.value.trim();
  picks = [];
  opened.clear();
  const label = byAction("prepare").querySelector("span");
  label.textContent = auto ? "Đang rút bài…" : "Đang xáo bài…";
  fan.classList.add("loading");
  pulseLight();
  topic.readOnly = true;
  const startTime = Date.now();
  try {
    const data = await (auto
      ? draw(spreads[idx][0])
      : prepare(spreads[idx][0]));
    if (!reduced.matches)
      await wait(Math.max(0, 1030 - (Date.now() - startTime)));
    if (auto) {
      result(data);
      return;
    }
    prepared = data;
    $("#select-title").textContent = prepared.spread_name;
    $("#numbers").innerHTML = Array.from(
      { length: 78 },
      (_, i) =>
        '<button data-do="pick" data-n="' +
        (i + 1) +
        '" aria-label="Lá số ' +
        (i + 1) +
        '">' +
        (i + 1) +
        "</button>",
    ).join("");
    $$("#numbers button").forEach((el, i) =>
      el.style.setProperty("--delay", Math.floor(i / 8) * 21 + "ms"),
    );
    $(".check").textContent =
      (data.local ? "Xáo bài cục bộ" : "Mã xác thực xáo bài") +
      " · " +
      data.commitment.slice(0, 12) +
      "…";
    updatePicks();
    go("choose");
  } catch (e) {
    notice(e.message);
  } finally {
    label.textContent = "Bắt đầu xáo bài";
    fan.classList.remove("loading");
    topic.readOnly = false;
    busy = false;
  }
}
function updatePicks() {
  const n = picks.length,
    max = prepared.count;
  $("#step").textContent =
    n === max
      ? "Đã chọn đủ " + n + " lá, xác nhận để lật lần lượt"
      : "Chọn từ 1 đến 78: " +
        max +
        " lá, lá tiếp theo xem \"" +
        prepared.positions[n] +
        '"';
  const slots = $("#slots");
  slots.dataset.size = max;
  slots.toggleAttribute("data-many", max > 5);
  slots.innerHTML = prepared.positions
    .map((pos, i) => {
      const value = picks[i];
      const attr = value
        ? 'data-do="pick" data-n="' +
          value +
          '" aria-label="Bỏ chọn ' +
          esc(pos) +
          " " +
          value +
          '"'
        : 'disabled aria-label="' +
          esc(pos) +
          ' chưa chọn" class="' +
          (n === i ? "next" : "") +
          '"';
      return (
        "<label><button " +
        attr +
        ">" +
        (value || i + 1) +
        "</button><span>" +
        esc(pos) +
        "</span></label>"
      );
    })
    .join("");
  for (const b of $$("#numbers button")) {
    const slot = picks.indexOf(+b.dataset.n);
    b.setAttribute("aria-pressed", String(slot >= 0));
    b.textContent = b.dataset.n;
    if (slot >= 0)
      b.insertAdjacentHTML("beforeend", "<sup>" + (slot + 1) + "</sup>");
  }
  const confirm = byAction("reveal");
  confirm.disabled = n !== max;
  confirm.textContent = "Xác nhận chọn bài  " + n + " / " + max;
  if (n === max)
    requestAnimationFrame(() => {
      if (confirm.getBoundingClientRect().bottom > innerHeight - 8)
        confirm.scrollIntoView({
          behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
            ? "auto"
            : "smooth",
          block: "center",
        });
    });
}
function inputPicks() {
  show(
    "Nhập số theo thứ tự",
    "<p>Nhập " +
      prepared.count +
      ' số khác nhau từ 1 đến 78. Có thể ngăn cách bằng dấu cách, dấu phẩy hoặc dấu gạch chéo.</p><form id="manual"><input type="text" class="manual-field" maxlength="100" autocomplete="off" aria-label="Số chọn bài" placeholder="Ví dụ: 17 / 3 / 52"><p class="error" role="alert"></p><button class="cta">Xong</button></form>',
  );
  const field = $(".manual-field");
  field.value = picks.join(" / ");
  field.focus();
  $("#manual").onsubmit = (e) => {
    e.preventDefault();
    const raw = field.value
        .normalize("NFKC")
        .trim()
        .split(/[\s/,、;]+/),
      v = raw.map(Number);
    let err = "";
    if (raw.some((x) => !/^\d{1,2}$/.test(x)) || v.some((x) => x < 1 || x > 78))
      err = "Mỗi số phải là số nguyên từ 1 đến 78.";
    else if (new Set(v).size !== v.length) err = "Các số không được trùng nhau, hãy đổi số khác.";
    else if (v.length !== prepared.count)
      err =
        "Trải bài này cần " +
        prepared.count +
        " số, hiện tại là " +
        v.length +
        " số.";
    if (err) {
      $(".error").textContent = err;
      return;
    }
    picks = v;
    updatePicks();
    close();
  };
}
async function confirm() {
  busy = true;
  const b = byAction("reveal");
  b.disabled = true;
  b.textContent = "Đang xếp bài…";
  try {
    const data = await reveal(prepared, picks);
    result(data);
  } catch (e) {
    notice(e.message);
    updatePicks();
  } finally {
    busy = false;
  }
}
// Move each numbered position into its place in the new spread. The parent
// carries the motion, leaving each card free to flip while it settles.
function dealFrom(origins) {
  if (!origins.length) return;
  const targets = $$(".tarot").map((button) => ({
    button,
    rect: button.querySelector(".tile").getBoundingClientRect(),
  }));
  targets.forEach(({ button, rect }, i) => {
    const from = origins[i] ?? origins[0];
    if (rect.top >= innerHeight) return;
    const scale = Math.min(0.96, Math.max(0.23, from.width / rect.width));
    const x = from.left + from.width / 2 - rect.left - rect.width / 2;
    const y = Math.max(
      -rect.top,
      from.top + from.height / 2 - rect.top - rect.height / 2,
    );
    button.animate(
      [
        {
          transform:
            "translate(" +
            x +
            "px," +
            y +
            "px) scale(" +
            scale +
            ") rotate(" +
            ((i % 3) - 1) * 5 +
            "deg)",
          opacity: 0,
        },
        { opacity: 1, offset: 0.28 },
        { transform: "none", opacity: 1 },
      ],
      {
        duration: 630,
        delay: Math.min(i, 6) * 61,
        easing: "cubic-bezier(.22,.7,.2,1)",
        fill: "backwards",
      },
    );
  });
}
function result(data, historyEntry) {
  const origins =
    historyEntry || reduced.matches || !Element.prototype.animate
      ? []
      : $$(screen === "choose" ? "#slots button" : ".fan img:last-child").map(
          (el) => el.getBoundingClientRect(),
        );
  receipt = data;
  $("#result [data-do=proof]").textContent = data.mode === "snapshot" ? "Thông tin liên kết" : "Chứng thực rút bài";
  stamp = historyEntry?.time || Date.now();
  opened.clear();
  question = historyEntry?.question ?? question;
  $("#result h1").textContent = data.spread_name;
  $("#topic").textContent = question || "";
  const el = $("#spread-result");
  el.dataset.size = data.cards.length;
  el.innerHTML = data.cards
    .map(
      (c, i) =>
        '<button class="tarot" data-do="flip" data-n="' +
        i +
        '" aria-label="Lật lá thứ ' +
        (i + 1) +
        ", " +
        esc(c.position) +
        '"><b>' +
        esc(c.position) +
        '</b><div class="tile"><img src="back.webp" alt=""><span class="' +
        (c.orientation === "Ngược" ? "rev" : "") +
        '"><img src="' +
        pathFor(c) +
        '" alt=""></span></div><em>' +
        (data.picks ? "Số " + data.picks[i] : "Chạm để lật") +
        "</em></button>",
    )
    .join("");
  for (const img of $$(".tile span img"))
    img.onerror = () => {
      img.parentNode.textContent = "Tạm thời không có ảnh bài";
    };
  $("#flipall").hidden = false;
  $("#after").hidden = true;
  $("#reveal-info").textContent = "Chạm vào mặt lưng để lật bài, chạm lại vào mặt bài để xem ý nghĩa";
  go("result");
  dealFrom(origins);
  if (historyEntry) data.cards.forEach((_, i) => flip(i, true));
}
function flip(i, restored = false) {
  const c = receipt.cards[i];
  if (opened.has(i)) {
    detail(i);
    return;
  }
  opened.add(i);
  const b = $$(".tarot")[i];
  b.classList.add("open");
  if (!restored && (!busy || opened.size === receipt.cards.length))
    pulseLight();
  b.setAttribute(
    "aria-label",
    "Xem " + c.position + ", " + c.card + " (" + c.orientation + ")",
  );
  b.querySelector("em").innerHTML =
    esc(pretty(c.card)) + " <small>" + esc(c.orientation) + "</small>";
  if (opened.size === receipt.cards.length) {
    document.body.classList.add("unveiled");
    $("#flipall").hidden = true;
    $("#after").hidden = false;
    $("#reveal-info").textContent = (receipt.mode === "snapshot" ? "Đã khôi phục trải bài · " : "") + "Chạm vào bất kỳ lá nào để xem hình ảnh và ý nghĩa";
    refreshSave();
  }
}
function detail(i) {
  const c = receipt.cards[i],
    m = meaning(c.card, c.orientation);
  show(
    pretty(c.card) + " · " + c.orientation,
    '<img class="info" alt="' +
      esc(c.card) +
      '" src="' +
      pathFor(c) +
      '" ' +
      (c.orientation === "Ngược" ? 'style="transform:rotate(180deg)"' : "") +
      '><p class="key">' +
      esc(c.position) +
      "　|　" +
      esc(m.keywords) +
      "</p><p>" +
      esc(m.text) +
      '</p><p class="reflect">' +
      esc(m.question) +
      "</p><details><summary>Mô tả hình ảnh (đặt xuôi)</summary><p>" +
      esc(c.image.description) +
      "</p></details>" +
      (opened.size > 1
        ? '<div class="row"><button class="link" data-do="detail-prev" data-n="' +
          i +
          '">Lá trước</button>  <button class="link" data-do="detail-next" data-n="' +
          i +
          '">Lá tiếp</button></div>'
        : ""),
  );
}
function proof() {
  const r = screen === "choose" ? prepared : receipt;
  if (r.mode === "snapshot")
    return show("Thông tin liên kết", "<p>Trang này hiển thị thứ tự và chiều Xuôi/Ngược được mã hóa trong liên kết. Không xáo bài lại và không có chứng thực rút bài gốc. Liên kết có thể chỉnh sửa nên không dùng làm bằng chứng rút bài.</p>");
  const items = [
    ["Trải bài", r.spread],
    ["Chế độ", r.mode],
    ["Khung giờ", r.time_factor],
    ["Thứ tự chọn số", r.picks?.join(" / ")],
    ["Seed", r.seed],
    ["Mã xác thực (Commitment)", r.commitment],
  ];
  show(
    "Chứng thực rút bài",
    "<p>" +
      (r.local
        ? "Lần này sử dụng số ngẫu nhiên cục bộ trên máy cùng thuật toán rút bài chuẩn."
        : "Lần này được tạo bởi dịch vụ rút bài trực tuyến Nhật Ký Tarot.") +
      (r.mode === "pick-v1"
        ? "Thứ tự và chiều Xuôi/Ngược đã được cố định ngay lúc xáo bài. " +
          (r.seed
            ? "Có thể dùng script gốc để kiểm chứng lại kết quả."
            : "Vui lòng chọn xong trong vòng 1 giờ, seed sẽ hiển thị sau khi lật bài.")
        : "Rút tự động chọn đồng xác suất không hoàn lại, xác suất ra Xuôi theo vị trí là 60% hoặc 70%.") +
      "</p>" +
      items
        .filter((x) => x[1])
        .map(([k, v]) => "<p>" + k + "<code>" + esc(v) + "</code></p>")
        .join("") +
      '<a href="https://github.com/longme179/tarot-skill-vie#readme" target="_blank" rel="noopener">Xem thuật toán rút bài</a>',
  );
}
function records() {
  try {
    const saved = JSON.parse(localStorage.getItem(HISTORY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}
const sameReading = (other) =>
  receipt.mode === "snapshot"
    ? other.mode === "snapshot" && spreadHash(other) === spreadHash(receipt)
    : other.seed === receipt.seed;
const saved = () => records().some((r) => sameReading(r.receipt));
function refreshSave() {
  byAction("save").textContent = saved() ? "Bỏ lưu" : "Lưu vào lịch sử";
}
function changeSaved() {
  const list = records(),
    remove = saved();
  if (!remove && list.length >= 50) {
    notice("Lưu tối đa 50 ván bài, vui lòng xóa bớt bản ghi cũ.");
    return;
  }
  try {
    localStorage.setItem(
      HISTORY,
      JSON.stringify(
        remove
          ? list.filter((x) => !sameReading(x.receipt))
          : [{ time: stamp, receipt, question }, ...list],
      ),
    );
    refreshSave();
    notice(remove ? "Đã xóa khỏi máy" : "Đã lưu câu hỏi và trải bài vào máy");
  } catch {
    notice("Không thể ghi vào bộ nhớ trình duyệt, hãy lưu ảnh poster trước.");
  }
}
function historyView() {
  const list = records();
  show(
    "Lịch sử rút bài",
    "<p>" +
      (list.length
        ? "Chỉ lưu trong trình duyệt hiện tại, bấm vào từng mục để xem lại."
        : "Chưa có bản lưu nào. Sau khi lật hết bài, bấm \"Lưu vào lịch sử\" để giữ lại câu hỏi và trải bài trên trình duyệt này.") +
      "</p>" +
      list
        .map(
          ({ receipt: r, question: q, time }, i) =>
            '<button data-do="restore" data-n="' +
            i +
            '" class="entry"><img alt="" src="' +
            pathFor(r.cards[0]) +
            '"><span><b>' +
            esc(q || r.spread_name) +
            "</b><small>" +
            esc(r.spread_name) +
            " · " +
            new Date(time).toLocaleString("vi-VN", {
              month: "numeric",
              day: "numeric",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            }) +
            "</small></span>" +
            icon("next") +
            "</button>",
        )
        .join(""),
  );
}
function restore(n) {
  const item = records()[n];
  if (!item) return;
  if (screen === "choose" || (screen === "result" && !saved())) {
    show(
      "Mở bản đã lưu?",
      '<p>Mở bản đã lưu sẽ rời khỏi ván bài hiện tại chưa lưu.</p><div class="row"><button class="outline" data-do="close">Ở lại</button><button class="cta" data-do="replace" data-n="' +
        n +
        '">Mở bản lưu</button></div>',
    );
  } else result(item.receipt, item);
}
function prompt() {
  show(
    "Nhờ AI giải bài",
    '<p>Xem trước và sao chép đoạn văn bản này để dán vào cuộc trò chuyện AI của bạn. Bạn có thể sửa hoặc xóa câu hỏi trước khi sao chép.</p><textarea id="reading" aria-label="Nội dung giải bài" spellcheck="false"></textarea><div class="row"><button class="cta" data-do="copy">' +
      icon("copy") +
      'Sao chép nội dung</button><a class="outline" href="https://gemini.google.com/" target="_blank" rel="noopener noreferrer">Mở Gemini ↗</a></div><p id="copied" role="status"></p>',
  );
  $("#reading").value = readingPrompt(receipt, question);
}
async function copy() {
  const field = $("#reading");
  let ok = false;
  try {
    await navigator.clipboard.writeText(field.value);
    ok = true;
  } catch {
    field.focus();
    field.select();
    try {
      ok = document.execCommand("copy");
    } catch {}
  }
  if ($("#copied"))
    $("#copied").textContent = ok
      ? "Đã sao chép. Bạn có thể quay lại cuộc trò chuyện, dán và gửi."
      : "Vui lòng nhấn giữ đoạn chữ, chọn tất cả rồi sao chép.";
}
function poster() {
  show(
    "Lưu ảnh trải bài",
    '<div id="render"></div>' +
      (question
        ? '<label><input type="checkbox" id="include">Hiển thị câu hỏi trên ảnh poster</label>'
        : "") +
      '<div class="row" id="downloads"></div>',
  );
  if ($("#include")) $("#include").onchange = paint;
  paint();
}
async function paint() {
  const id = ++posterCount;
  $("#render").textContent = "Đang tạo ảnh poster…";
  $("#downloads").innerHTML = "";
  try {
    const blob = await makePoster(
      receipt,
      $("#include")?.checked ? question : "",
    );
    if (id !== posterCount || !$("#render")) return;
    if (posterURL) URL.revokeObjectURL(posterURL);
    posterURL = URL.createObjectURL(blob);
    posterBlob = blob;
    $("#render").innerHTML =
      '<img id="poster-image" alt="Ảnh poster trải bài, nhấn giữ để lưu" src="' +
      posterURL +
      '"><div>Bạn cũng có thể nhấn giữ ảnh để lưu</div>';
    $("#downloads").innerHTML =
      '<a class="cta" href="' +
      posterURL +
      '" download="Tarot-' +
      stamp +
      '.jpg">' +
      icon("download") +
      "Tải ảnh xuống</a>" +
      (navigator.canShare?.({ files: [file()] })
        ? '<button class="outline" data-do="share">Chia sẻ ảnh</button>'
        : "");
  } catch (e) {
    if (id === posterCount && $("#render"))
      $("#render").textContent = "Ghép ảnh thất bại, vui lòng kiểm tra kết nối và thử lại. Trải bài gốc vẫn được giữ nguyên.";
  }
}
const file = () =>
  new File([posterBlob], "Tarot-" + stamp + ".jpg", { type: "image/jpeg" });
const pages = {
  help: [
    "Hướng dẫn sử dụng",
    '<h3>Chọn một trải bài</h3><p>Chuyển trái/phải hoặc bấm vào mặt lưng bài để xem đủ 6 trải bài. Bạn có thể viết câu hỏi ra hoặc chỉ nghĩ trong đầu.</p><h3>Tự chọn số hoặc rút tự động</h3><p>Bấm "Bắt đầu xáo bài" rồi chọn các số không trùng nhau từ 1 đến 78 theo thứ tự vị trí, bấm lại số đã chọn để hủy. Hoặc bấm ngay "Rút giúp tôi".</p><h3>Bắt đầu từ hình ảnh lá bài</h3><p>Chạm để lật bài, chạm lần nữa để xem ý nghĩa. Sau khi lật xong bạn có thể lưu ảnh poster hoặc sao chép nội dung để nhờ AI giải tiếp. Trang web không tự động gửi câu hỏi của bạn đi đâu.</p><p>Chỉ phục vụ giải trí và tự chiêm nghiệm, các quyết định quan trọng cần cân nhắc thực tế.</p><div class="row"><button class="link" data-do="privacy">Riêng tư</button><button class="link" data-do="terms">Điều khoản</button><button class="link" data-do="support">Hỗ trợ</button></div>',
  ],
  privacy: [
    "Chính sách riêng tư",
    '<p>Dịch vụ xáo bài chỉ nhận loại trải bài, mã phiên ngẫu nhiên, mã xác thực và các số chọn bài. Câu hỏi chỉ xử lý ngay trên trang này. Khi chạy cục bộ trên máy, mọi thứ đều diễn ra ngay trong trình duyệt của bạn.</p><p>Khi bấm "Lưu vào lịch sử", câu hỏi và trải bài chỉ lưu trong trình duyệt trên thiết bị này cho đến khi bạn xóa. Ảnh poster tải xuống mặc định không kèm câu hỏi.</p><button class="link" data-do="support">Liên hệ hỗ trợ</button>',
  ],
  terms: [
    "Điều khoản sử dụng",
    "<p>Nhật Ký Tarot phục vụ giải trí, sáng tạo và tự chiêm nghiệm. Lá bài không tiên đoán tương lai và không thay thế ý kiến chuyên môn. Phiên tự chọn số có hiệu lực 1 giờ.</p><p>Bản tiếng Việt do Kim Hoàng Long biên dịch và duy trì, fork từ dự án gốc daman-ovo-0404/tarot-skill. Mã nguồn phát hành theo giấy phép MIT; bộ tranh minh họa chỉ được cấp phép hiển thị và phân phối kèm ứng dụng và plugin này.</p>",
  ],
  support: [
    "Hỗ trợ & Liên hệ",
    '<p>Bản tiếng Việt do <strong>Kim Hoàng Long</strong> duy trì tại <a href="https://github.com/longme179/tarot-skill-vie" target="_blank" rel="noopener">longme179/tarot-skill-vie</a> (fork từ dự án gốc <a href="https://github.com/daman-ovo-0404/tarot-skill" target="_blank" rel="noopener">daman-ovo-0404/tarot-skill</a>). Bạn có thể báo lỗi tại <a href="https://github.com/longme179/tarot-skill-vie/issues" target="_blank" rel="noopener">trang Issues trên GitHub</a> (nhớ xóa thông tin cá nhân trước khi đăng).</p>',
  ],
};
function listSpreads() {
  show(
    "Chọn trải bài",
    spreads
      .map(
        ([, name, , desc], i) =>
          '<button class="option ' +
          (i === idx ? "active" : "") +
          '" data-do="select" data-n="' +
          i +
          '"><span><b>' +
          name +
          "</b><small>" +
          desc +
          "</small></span>" +
          (i === idx ? icon("star") : icon("next")) +
          "</button>",
      )
      .join(""),
  );
}
async function toggleAudio() {
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    await audio.resume();
    sound = !sound;
    const b = byAction("audio");
    b.setAttribute("aria-pressed", String(sound));
    b.querySelector("small").textContent = sound ? "on" : "off";
    chime(2);
    notice(sound ? "Đã bật âm thanh lật bài" : "Đã tắt âm thanh");
  } catch {
    notice("Trình duyệt hiện tại không phát được âm thanh");
  }
}
const actions = {
  home,
  close,
  history: historyView,
  audio: toggleAudio,
  spreads: listSpreads,
  select: (i) => {
    select(i);
    close();
  },
  prev: () => select(idx - 1),
  next: () => select(idx + 1),
  prepare: () => begin(false),
  auto: () => begin(true),
  manual: inputPicks,
  pick: (n) => {
    if (picks.includes(n)) picks = picks.filter((i) => i !== n);
    else if (picks.length < prepared.count) picks.push(n);
    else return notice("Đã chọn đủ số, hãy bấm vào một số đã chọn để hủy trước.");
    updatePicks();
    if (picks.includes(n)) placeNumber(n);
  },
  proof,
  reveal: confirm,
  flip,
  flipall: async () => {
    busy = true;
    for (const [i] of receipt.cards.entries())
      if (!opened.has(i)) {
        flip(i);
        chime(i % 5);
        if (!reduced.matches) await wait(118);
      }
    busy = false;
  },
  link: async () => {
    const link = location.origin + "/" + spreadHash(receipt);
    try {
      await navigator.clipboard.writeText(link);
      notice("Đã sao chép liên kết trải bài (không kèm câu hỏi). Người có liên kết có thể xem mặt bài.");
    } catch {
      show("Sao chép liên kết trải bài", '<p>Nhấn giữ để sao chép. Liên kết không kèm câu hỏi, người có liên kết có thể xem mặt bài.</p><textarea readonly>' + esc(link) + '</textarea>');
    }
  },
  save: changeSaved,
  restore,
  replace: (n) => {
    const r = records()[n];
    if (r) result(r.receipt, r);
  },
  reset: () => {
    if (saved()) startOver(true);
    else home();
  },
  leave: () => startOver(screen !== "choose"),
  prompt,
  copy,
  poster,
  share: async () => {
    try {
      await navigator.share({ files: [file()] });
    } catch (e) {
      if (e.name !== "AbortError")
        $("#render div").textContent = "Vui lòng dùng nút Tải ảnh xuống.";
    }
  },
};
document.addEventListener("click", async (e) => {
  const b = e.target.closest("button[data-do]");
  if (!b || busy || b.disabled) return;
  const a = b.dataset.do,
    n = Number(b.dataset.n);
  if (["prepare", "auto", "flip", "pick", "next", "prev", "select"].includes(a))
    chime(a === "flip" ? 4 : 0);
  if (Object.hasOwn(pages, a)) return show(...pages[a]);
  if (a.startsWith("detail-")) {
    const order = [...opened].sort((a, b) => a - b);
    return detail(
      order[
        (order.indexOf(n) + (a === "detail-prev" ? -1 : 1) + order.length) %
          order.length
      ],
    );
  }
  await actions[a]?.(n);
});
document.addEventListener("keydown", (e) => {
  if (busy || dlg.open || screen !== "home" || e.target === topic) return;
  if (e.key === "ArrowLeft") select(idx - 1);
  if (e.key === "ArrowRight") select(idx + 1);
});
let startX = 0,
  startY = 0,
  swiped = false;
fan.ontouchstart = (e) => {
  startX = e.touches[0].clientX;
  startY = e.touches[0].clientY;
  swiped = false;
};
fan.ontouchmove = (e) => {
  if (busy || reduced.matches || e.touches.length !== 1) return;
  const dx = e.touches[0].clientX - startX;
  const dy = e.touches[0].clientY - startY;
  if (Math.abs(dy) > Math.abs(dx)) return;
  const t = Math.max(-1, Math.min(1, dx / 115));
  fan.style.transform = "translateX(" + t * 22 + "px) rotate(" + t * 5 + "deg)";
};
fan.ontouchcancel = () => fan.style.removeProperty("transform");
fan.ontouchend = (e) => {
  fan.style.removeProperty("transform");
  const delta = e.changedTouches[0].clientX - startX;
  if (
    !busy &&
    Math.abs(delta) > 48 &&
    Math.abs(e.changedTouches[0].clientY - startY) < 50
  ) {
    swiped = true;
    select(idx + (delta > 0 ? -1 : 1));
    chime();
  }
};
fan.addEventListener("click", (e) => {
  if (swiped) {
    swiped = false;
    e.stopPropagation();
  }
});
topic.onkeydown = (e) => {
  if (e.key === "Enter" && !e.isComposing) topic.blur();
};
function onHash() {
  const target = location.hash.slice(1);
  if (target.startsWith("v1/")) {
    if (busy || screen === "choose" || (screen === "result" && receipt.mode !== "snapshot" && !saved()))
      return notice("Đã giữ nguyên ván bài hiện tại. Vui lòng mở liên kết trải bài ở thẻ mới.");
    try {
      const data = readSpread(location.hash);
      result(data, {question: ""});
    } catch {
      show("Không thể khôi phục trải bài", "<p>Vui lòng kiểm tra xem liên kết có bị thiếu không. Bài không bị rút lại.</p>");
    }
    return;
  }
  if (Object.hasOwn(pages, target)) show(...pages[target]);
}
window.addEventListener("hashchange", onHash);
onHash();
