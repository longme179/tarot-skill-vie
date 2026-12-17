// All user text stays on-device. No session tokens or question in image URLs.
const layouts = {
  single: [632, 1, [[0, 0]]],
  three: [
    328,
    3,
    [
      [0, 0],
      [1, 0],
      [2, 0],
    ],
  ],
  moon: [
    414,
    2,
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ],
  ],
  diamond: [
    304,
    3,
    [
      [1, 1],
      [1, 2],
      [0, 1],
      [2, 1],
      [1, 0],
    ],
  ],
  horseshoe: [
    302,
    3,
    [
      [0, 2],
      [0, 1],
      [0, 0],
      [1, 0],
      [2, 0],
      [2, 1],
      [2, 2],
    ],
  ],
  celtic: [
    234,
    4,
    [
      [1, 1],
      [1, 2],
      [1, 0],
      [1, 3],
      [0, 1.5],
      [2, 1.5],
      [3, 3],
      [3, 2],
      [3, 1],
      [3, 0],
    ],
  ],
};
const serif =
  'Georgia, "Noto Serif", "Times New Roman", "Songti SC", serif';
const latin = 'Georgia, "Times New Roman", serif';
const ink = "#263c3d",
  bronze = "#694b35",
  quiet = "#385252",
  rule = "#81715d";

function spreadLayout(receipt) {
  const spec = layouts[receipt?.spread];
  if (
    !Array.isArray(receipt?.cards) ||
    !Array.isArray(spec) ||
    spec[2].length !== receipt.cards.length
  )
    throw new Error("Vui lòng lật hết toàn bộ trải bài trước.");
  return spec;
}

export function readingPrompt(receipt, question = "") {
  spreadLayout(receipt);
  const topic = String(question).trim();
  const lines = receipt.cards.map(
    ({ position, card, orientation, image }, i) => {
      const detail = image?.description?.trim();
      return [
        i + 1 + "．" + position + "｜" + card + "（" + orientation + "）",
        detail,
      ]
        .filter(Boolean)
        .join("　");
    },
  );
  return [
    "Mình đã rút xong trải bài " +
      receipt.spread_name +
      ", hãy giải trực tiếp bộ bài này bằng tiếng Việt, giữ nguyên thứ tự và chiều Xuôi/Ngược, không rút lại bài.",
    topic
      ? "Câu hỏi của mình là: \"" + topic + "\""
      : "Mình không đặt câu hỏi cụ thể, muốn xem trước các chủ đề đáng chú ý trên mặt bài.",
    lines.join("\n"),
    "Phần mô tả bằng chữ là bố cục khi tranh đặt xuôi. Hãy xuất phát từ chi tiết cụ thể của từng lá, kết nối vị trí bài, nghĩa truyền thống và chiều Xuôi/Ngược để chia sẻ góc nhìn của bạn. Tách bạch quan sát và liên tưởng, không tự thêm chi tiết không có trong mô tả.",
    (lines.length > 1 ? "Hãy phân tích thêm sự tương ứng và mâu thuẫn giữa các lá bài. " : "") +
      "Hãy xem đây là một cuộc tự khám phá, diễn đạt theo hướng gợi mở khả năng, không khẳng định tương lai hay quyết định thay mình. Cuối cùng gợi ý một hành động nhỏ có thể thử trong tuần này và để lại một câu hỏi để mình tự suy ngẫm.",
  ].join("\n\n");
}

async function cardImage(card) {
  const path = new URL(card.image.original_url, location.href).pathname;
  if (!/^\/deck\/(major|wands|cups|swords|pentacles)-\d\d\.jpg$/.test(path))
    throw new Error("Đường dẫn ảnh bài không hợp lệ, vui lòng kiểm tra lại trải bài.");
  const image = new Image();
  image.referrerPolicy = "no-referrer";
  return new Promise((resolve, reject) => {
    const fail = () => {
      clearTimeout(timer);
      reject(
        new Error("Không thể tải ảnh của lá \"" + card.card + "\", vui lòng thử lưu lại sau."),
      );
    };
    const timer = setTimeout(fail, 18000);
    image.onload = () => {
      clearTimeout(timer);
      resolve(image);
    };
    image.onerror = fail;
    image.src = path;
  });
}

function questionLines(ctx, question) {
  const text = String(question).replace(/\s+/gu, " ").trim();
  if (!text) return [];
  const lines = [];
  let line = "";
  for (const word of text.split(" ")) {
    const candidate = line ? line + " " + word : word;
    if (ctx.measureText(candidate).width <= 965) {
      line = candidate;
      continue;
    }
    if (line) {
      if (lines.length === 1) {
        lines.push(line + "…");
        return lines;
      }
      lines.push(line);
      line = "";
    }
    if (ctx.measureText(word).width <= 965) {
      line = word;
      continue;
    }
    const chars =
      typeof Intl.Segmenter === "function"
        ? Array.from(
            new Intl.Segmenter("vi", { granularity: "grapheme" }).segment(word),
            (s) => s.segment,
          )
        : Array.from(word);
    for (const char of chars) {
      if (ctx.measureText(line + char).width > 965) {
        if (lines.length === 1) {
          lines.push(line + "…");
          return lines;
        }
        lines.push(line);
        line = "";
      }
      line += char;
    }
  }
  if (line) lines.push(line);
  return lines;
}

// The print is a larger version of the deck's ivory mount. Paint it entirely
// locally, with fixed grain and skyline so that repeated exports look alike.
function paintPaper(ctx, width, height, top) {
  const mid = width / 2;
  const margin = 29;
  const horizon = height - 199;
  let state = 818;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };

  function wash(start, end, colors) {
    const gradient = ctx.createLinearGradient(0, start, 0, end);
    colors.forEach((color, i) =>
      gradient.addColorStop(i / (colors.length - 1), color),
    );
    return gradient;
  }

  ctx.save();
  ctx.fillStyle = "#e8e1d6";
  ctx.fillRect(0, 0, width, height);
  ctx.beginPath();
  ctx.rect(margin, margin, width - margin * 2, height - margin - 138);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = wash(0, height, [
    "#c3cfcb",
    "#e4e6df",
    "#cecfc1",
    "#ecede5",
    "#b4c4c1",
  ]);
  ctx.fillRect(0, 0, width, height);

  // A peach sun glimpsed through the mist.
  const light = ctx.createRadialGradient(mid, 165, 85, mid, 165, 500);
  light.addColorStop(0, "#fff1dfae");
  light.addColorStop(1, "#fff1df00");
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, width, 670);
  ctx.fillStyle = wash(66, 263, ["#f9e9d8", "#f3c5ad", "#f2cfb600"]);
  ctx.beginPath();
  ctx.arc(mid, 165, 99, 0, 2 * Math.PI);
  ctx.fill();

  // Layers of mountain ink disperse towards the centre and lower slopes.
  function ridge(base, rise, fall, opacity) {
    const peaks = Array(width + 1).fill(0);
    for (let step = 194; step > 1; step = Math.floor(step / 2)) {
      let a = random() - 0.5;
      let b = random() - 0.5;
      for (let i = 0; i <= width; i++) {
        if (i % step === 0) {
          a = b;
          b = random() - 0.5;
        }
        peaks[i] += (a + (b - a) * ((i % step) / step)) * Math.pow(step, 0.8);
      }
    }
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.fillStyle = wash(base - rise, base + fall, [
      "#415e60",
      "#58747482",
      "#e2e7dd00",
    ]);
    ctx.beginPath();
    ctx.moveTo(0, base + fall);
    for (let i = 0; i <= width; i += 2)
      ctx.lineTo(i, base - rise * Math.abs((i - mid) / mid) + peaks[i]);
    ctx.lineTo(width, base + fall);
    ctx.fill();
    ctx.restore();
  }
  ridge(top + 25, 147, 102, 0.29);
  ridge(top + 90, 172, 100, 0.41);
  ridge(top + 183, 202, 122, 0.31);
  if (height > 1400) ridge(height * 0.56, 198, 255, 0.22);
  ridge(horizon - 35, 193, 80, 0.29);
  ridge(horizon + 5, 124, 74, 0.38);

  ctx.fillStyle = wash(horizon - 171, horizon, [
    "#f4f3e800",
    "#f4f3e895",
    "#f4f3e82c",
  ]);
  ctx.fillRect(0, horizon - 171, width, 171);
  ctx.fillStyle = wash(horizon, horizon + 64, ["#e0e4da", "#b2c2c0"]);
  ctx.fillRect(0, horizon, width, 65);
  for (let i = 0; i < 440; i++) {
    const x = random() * width;
    const y = random() * 65;
    ctx.fillStyle = i % 4 === 0 ? "#4d686722" : "#fff2e344";
    ctx.fillRect(x, horizon + y, 2 + random() * y * 1.3, 0.5 + random() * 1.4);
  }
  ctx.restore();
  // Small reusable tile keeps paper texture inexpensive on mobile.
  const tile = document.createElement("canvas");
  tile.width = tile.height = 192;
  const tc = tile.getContext("2d");
  const grain = tc.createImageData(tile.width, tile.height);
  for (let i = 0; i < grain.data.length; i += 4) {
    const tone = random() * 255;
    grain.data[i] = grain.data[i + 1] = grain.data[i + 2] = tone;
    grain.data[i + 3] = 255;
  }
  tc.putImageData(grain, 0, 0);
  ctx.fillStyle = ctx.createPattern(tile, "repeat");
  for (const [scale, alpha] of [
    [1, 0.052],
    [5, 0.025],
    [26, 0.027],
  ]) {
    ctx.save();
    ctx.scale(scale, scale);
    ctx.globalAlpha = alpha;
    ctx.fillRect(0, 0, width / scale, height / scale);
    ctx.restore();
  }
  ctx.strokeStyle = rule;
  ctx.lineWidth = 1.7;
  ctx.strokeRect(margin, margin, width - margin * 2, height - margin - 138);
  ctx.strokeStyle = "#83715b73";
  ctx.strokeRect(8, 8, width - 16, height - 16);
  ctx.restore();
}

export async function makePoster(receipt, question = "") {
  const [w, cols, positions] = spreadLayout(receipt);
  const images = await Promise.all(receipt.cards.map(cardImage));
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) throw new Error("Trình duyệt hiện tại không hỗ trợ tạo ảnh poster.");
  ctx.font = "38px " + serif;
  const q = questionLines(ctx, question);
  const W = 1200,
    mid = W / 2,
    h = w * 1.5;
  const gap = cols === 4 ? 38 : cols === 3 ? 42 : 80;
  const top = 256 + (q.length ? 24 + q.length * 55 : 0);
  const row = h + 168;
  const bottom = top + Math.max(...positions.map((p) => p[1])) * row + h + 95;
  const H = bottom + 260;
  canvas.width = W;
  canvas.height = H;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  paintPaper(ctx, W, H, top);
  function line(x, y, x1, y1, opacity = 0.8) {
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = rule;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.restore();
  }
  function label(str, x, y, size, color = ink, font = serif, width = W) {
    ctx.fillStyle = color;
    ctx.font = size + "px " + font;
    ctx.fillText(str, x, y, width);
  }
  const title = receipt.spread_name;
  ctx.font = "66px " + serif;
  const halfTitle = ctx.measureText(title).width / 2;
  for (const side of [-1, 1]) {
    const anchor = mid + side * (halfTitle + 46);
    line(anchor, 153, anchor + side * 105, 153, 0.77);
    ctx.fillStyle = rule;
    ctx.beginPath();
    ctx.arc(anchor, 153, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  label(title, mid, 156, 66);
  q.forEach((s, i) => label(s, mid, 257 + i * 55, 38, ink, serif, 1024));
  const cx = (col) => mid + (col - (cols - 1) / 2) * (w + gap);
  if (receipt.spread === "celtic") {
    const x = (cx(2) + cx(3)) / 2;
    line(x, top, x, bottom, 0.56);
  }
  if (receipt.spread === "horseshoe") {
    const y = top + 1.5 * row + h * 0.5;
    ctx.strokeStyle = rule;
    ctx.beginPath();
    ctx.arc(mid, y, 65, 0, 2 * Math.PI);
    ctx.stroke();
    line(mid, y - 143, mid, y + 143, 0.6);
    const pearl = ctx.createLinearGradient(mid, y - 47, mid, y + 47);
    pearl.addColorStop(0, "#fff2e2");
    pearl.addColorStop(1, "#dfa68d");
    ctx.fillStyle = pearl;
    ctx.beginPath();
    ctx.arc(mid, y, 47, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.imageSmoothingQuality = "high";
  receipt.cards.forEach(({ position, card, orientation }, i) => {
    const [col, r] = positions[i];
    const x = cx(col),
      y = top + r * row;
    ctx.save();
    ctx.translate(x, y + h * 0.5);
    if (orientation === "Ngược") ctx.rotate(Math.PI);
    ctx.strokeStyle = "#76644cba";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-w * 0.5 - 6, -h * 0.5 - 6, w + 12, h + 12);
    ctx.shadowColor = "#253c3d69";
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 9;
    ctx.drawImage(images[i], -w * 0.5, -h * 0.5, w, h);
    ctx.restore();
    const size = cols === 4 ? 33 : cols === 3 ? 39 : 43;
    label(
      String(i + 1).padStart(2, "0") + " · " + position,
      x,
      y + h + 46,
      size - 4,
      bronze,
      serif,
      w,
    );
    label(
      card + " · " + orientation,
      x,
      y + h + 99,
      size,
      ink,
      serif,
      w + 10,
    );
  });
  label("N H Ậ T   K Ý   T A R O T   ·   T A R O T   N O T E S", mid, H - 94, 33, ink);
  label(globalThis.location?.host || "tarot-skill-vie.vercel.app", mid, H - 49, 28, quiet, latin);
  try {
    return await new Promise((resolve, reject) =>
      canvas.toBlob(
        (blob) =>
          blob ? resolve(blob) : reject(new Error("Tạo ảnh poster thất bại, vui lòng thử lại.")),
        "image/jpeg",
        0.95,
      ),
    );
  } finally {
    canvas.width = canvas.height = 1;
  }
}
