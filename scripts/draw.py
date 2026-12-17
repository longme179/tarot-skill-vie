#!/usr/bin/env python3
"""Rút bài Tarot: không hoàn lại, tùy chọn trọng số, JSON có thể tái lập."""

import argparse, hashlib, json, os, random, time
from datetime import datetime
from pathlib import Path

MAJORS = [
    "Kẻ Khờ", "Pháp Sư", "Nữ Tư Tế", "Nữ Hoàng", "Hoàng Đế", "Giáo Hoàng",
    "Tình Nhân", "Chiến Xa", "Sức Mạnh", "Ẩn Sĩ", "Bánh Xe Số Phận", "Công Lý",
    "Người Treo Ngược", "Thần Chết", "Tiết Độ", "Ác Quỷ", "Tòa Tháp", "Ngôi Sao",
    "Mặt Trăng", "Mặt Trời", "Phán Xét", "Thế Giới",
]
SUITS = {"Gậy": "Lửa", "Cốc": "Nước", "Kiếm": "Khí", "Tiền": "Đất"}
RANKS = ["Át", "2", "3", "4", "5", "6", "7", "8", "9", "10", "Tiểu Đồng", "Kỵ Sĩ", "Hoàng Hậu", "Quốc Vương"]
MINORS = [f"{r} {s}" for s in SUITS for r in RANKS]
ELEMENTS = dict(zip(MAJORS, "Khí Khí Nước Đất Lửa Đất Khí Nước Lửa Đất Lửa Khí Nước Nước Lửa Đất Lửa Khí Nước Lửa Lửa Đất".split()))
ELEMENTS.update({f"{r} {s}": elem for s, elem in SUITS.items() for r in RANKS})
CARDS = MAJORS + MINORS

SPREADS = {
    "single": ("Một Lá", "Chỉ dẫn hiện tại,1,0"),
    "three": ("Ba Lá", "Quá khứ,0,0|Hiện tại,1,0|Tương lai,0,1"),
    "diamond": ("Năm Lá", "Cốt lõi,1,0|Gốc rễ,0,0|Trở lực,0,0|Tiềm năng,0,0|Lời khuyên,1,1"),
    "moon": ("Trăng Khuyết", "Trăng non,1,0|Thượng huyền,0,0|Trăng tròn,1,0|Hạ huyền,0,0"),
    "horseshoe": (
        "Móng Ngựa",
        "Quá khứ xa,0,0|Quá khứ gần,0,0|Hiện tại,1,0|Tương lai gần,0,0|Tác động ngoài,1,0|Lời khuyên,0,1|Kết quả,1,1",
    ),
    "celtic": (
        "Celtic Cross",
        "Cốt lõi,1,0|Giao cắt,0,0|Mục tiêu ý thức,0,0|Nền tảng quá khứ,0,0|Quá khứ gần,1,0|Tương lai gần,0,0|"
        "Bản thân,0,0|Môi trường,0,0|Hy vọng & Nỗi sợ,0,0|Kết quả,1,1",
    ),
}
TIME = {"morning": ("Lửa", "Khí"), "afternoon": ("Nước", "Đất"), "night": ("major",)}
MODES = ("uniform", "limited", "legacy")
LIMITED_MAJOR_WEIGHT = 1.15


def make_seed(question=""):
    data = os.urandom(32) + str(time.time_ns()).encode() + question.encode()
    return int(hashlib.sha256(data).hexdigest()[:16], 16)


def get_time_factor(hour=None):
    h = datetime.now().hour if hour is None else hour
    if 6 <= h < 12:
        return "morning"
    if 12 <= h < 18:
        return "afternoon"
    return "night"


def weight(card, key, boosted):
    major = card in MAJORS
    base = (60 / 28) if int(key) * major else 1.0
    hit = ("major" in boosted) * major + (ELEMENTS[card] in boosted)
    return base * (1.08 if hit else 1.0)


def draw_cards(spread_key, question="", seed=None, time_factor=None, *, mode=None):
    """Omitting mode preserves the original weighted API and JSON contract."""
    if mode is not None and mode not in MODES:
        raise ValueError(f"Unknown draw mode: {mode}")
    spread_name, raw = SPREADS[spread_key]
    final_seed = make_seed(question) if seed is None else seed
    final_factor = get_time_factor() if time_factor is None else time_factor
    rng, pool, boosted, cards = random.Random(final_seed), list(CARDS), TIME[final_factor], []
    for item in raw.split("|"):
        name, key, upright = item.split(",")
        # One selection and one orientation RNG call per position, in that order.
        if mode is None or mode == "legacy":
            weights = [weight(c, key, boosted) for c in pool]
        elif mode == "limited" and key == "1":
            weights = [LIMITED_MAJOR_WEIGHT if c in MAJORS else 1.0 for c in pool]
        else:
            weights = None
        picked = rng.choices(pool, weights=weights, k=1)[0]
        pool.remove(picked)
        card = {
            "position": name,
            "card": picked,
            "orientation": "Xuôi" if rng.random() < (0.7 if int(upright) else 0.6) else "Ngược",
            "is_major": picked in MAJORS,
        }
        cards.append(card)
    result = {
        "seed": final_seed,
        "spread": spread_key,
        "spread_name": spread_name,
        "question": question,
        "time_factor": final_factor,
        "cards": cards,
    }
    if mode is not None:
        result["mode"] = mode
    return result


DECK_DIR = Path(__file__).resolve().parent.parent / "assets" / "deck-v0.1"


def _card_image(card, entry, deck_dir):
    image_path = (deck_dir / entry["path"]).resolve()
    if image_path.parent != deck_dir or not image_path.is_file():
        raise ValueError(f"Card artwork missing: {card['card']}")
    if hashlib.sha256(image_path.read_bytes()).hexdigest() != entry["sha256"]:
        raise ValueError(f"Card artwork checksum mismatch: {card['card']}")
    image = {
        "path": str(image_path),
        "original_url": ("https://raw.githubusercontent.com/daman-ovo-0404/"
                         "tarot-skill/v1.1.0/assets/deck-v0.1/" + image_path.name),
        "rotation_degrees": 180 if card["orientation"] == "Ngược" else 0,
    }
    # Older manifests still provide usable artwork without a description.
    if isinstance(entry.get("description"), str) and entry["description"].strip():
        image["description"] = entry["description"]
    return image


def attach_card_images(result, deck_dir=DECK_DIR, *, allow_partial=False):
    """Verify artwork after drawing. The CLI can keep other cards if one file fails."""
    deck_dir = Path(deck_dir).resolve()
    manifest = json.loads((deck_dir / "manifest.json").read_text(encoding="utf-8"))
    if not isinstance(manifest, dict) or not isinstance(manifest.get("cards"), list):
        raise ValueError("Invalid deck manifest")
    entries = {entry["engine_key"]: entry for entry in manifest["cards"]}
    if len(manifest["cards"]) != len(CARDS) or set(entries) != set(CARDS):
        raise ValueError("Deck manifest must match all 78 tarot engine keys")
    images, missing = [], []
    for card in result["cards"]:
        try:
            images.append((card, _card_image(card, entries[card["card"]], deck_dir)))
        except (OSError, ValueError, KeyError, TypeError, RuntimeError):
            if not allow_partial:
                raise
            missing.append(card["card"])
    for card, image in images:
        card["image"] = image
    if images:
        result["deck"] = "deck-v0.1"
    if not missing and images and result.get("spread") in SPREADS:
        codes = [Path(image["path"]).stem + ("r" if image["rotation_degrees"] else "")
                 for _, image in images]
        result["spread_url"] = ("https://tarot-skill-vie.vercel.app/#v1/" +
                                result["spread"] + "/" + ".".join(codes))
    if missing:
        result["visual_warning"] = "Thiếu ảnh lá bài hoặc lỗi kiểm tra, đã giữ nguyên kết quả rút. Liên quan: " + ", ".join(missing)
    return result


def apply_deck(result, deck):
    """Keep the original draw and replay metadata even if the deck is unavailable."""
    if deck == "visual":
        try:
            attach_card_images(result, allow_partial=True)
        except (OSError, ValueError, KeyError, TypeError, RuntimeError):
            result["visual_warning"] = "Không thể đọc hoặc kiểm tra danh mục ảnh bài, đã giữ nguyên kết quả rút."
    return result


def main():
    parser = argparse.ArgumentParser(description="Script rút bài Tarot")
    parser.add_argument("--spread", required=True, choices=SPREADS)
    parser.add_argument("--question", default="")
    parser.add_argument("--seed", type=int)
    parser.add_argument("--time-factor", choices=TIME)
    parser.add_argument("--mode", choices=MODES,
                        help="uniform: equal cards, limited: 1.15x major on key positions, "
                             "legacy: original weights (default when --mode is omitted)")
    parser.add_argument("--json-only", action="store_true", help=argparse.SUPPRESS)
    parser.add_argument("--deck", choices=("text", "visual"),
                        help="visual (default): include verified images and descriptions. text: omit artwork")
    args = parser.parse_args()
    result = draw_cards(args.spread, args.question, args.seed, args.time_factor, mode=args.mode)
    # Preserve old --json-only callers. An explicit --deck takes precedence.
    apply_deck(result, args.deck or ("text" if args.json_only else "visual"))
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
