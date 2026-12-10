# -*- coding: utf-8 -*-
"""Build data/yu-data.js from the HSK 1-3 word lists, Turkish glosses and grammar bank."""
import json
import io
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
BASE = r"C:\Users\burax\Desktop\complete-hsk-vocabulary-main\wordlists\inclusive\newest"

# Common reading fixes where the source list puts a surname/variant/rare reading first.
PINYIN_OVERRIDE = {
    "车": "chē", "读": "dú", "听": "tīng", "少": "shǎo", "鸟": "niǎo", "跑": "pǎo",
    "妻子": "qī zi", "便宜": "pián yi", "号": "hào", "几": "jǐ", "家": "jiā", "里": "lǐ",
    "那": "nà", "哪": "nǎ", "能": "néng", "年": "nián", "钱": "qián", "三": "sān",
    "上": "shàng", "书": "shū", "水": "shuǐ", "说": "shuō", "喂": "wèi", "新": "xīn",
    "雪": "xuě", "要": "yào", "也": "yě", "元": "yuán", "坐": "zuò", "比": "bǐ",
    "别": "bié", "从": "cóng", "错": "cuò", "打": "dǎ", "高": "gāo", "过": "guò",
    "花": "huā", "教": "jiāo", "离": "lí", "楼": "lóu", "路": "lù", "门": "mén",
    "面": "miàn", "拿": "ná", "万": "wàn", "为": "wéi", "西": "xī", "行": "xíng",
    "页": "yè", "种": "zhǒng", "子": "zǐ", "总": "zǒng", "越": "yuè", "张": "zhāng",
    "照": "zhào", "中": "zhōng", "发": "fā", "干": "gān", "更": "gèng", "卡": "kǎ",
    "角": "jiǎo", "都": "dōu", "还": "hái", "长": "cháng", "差": "chà", "得": "de",
    "地": "de", "着": "zhe", "空": "kōng", "重": "zhòng", "乐": "lè", "兴": "xìng",
    "相": "xiāng", "数": "shù", "应": "yīng", "处": "chù", "当": "dāng", "倒": "dào",
    "调": "diào", "分": "fēn", "会": "huì", "假": "jià", "间": "jiān", "将": "jiāng",
    "结": "jié", "解": "jiě", "看": "kàn", "难": "nán", "便": "biàn", "片": "piàn",
    "曲": "qǔ", "散": "sàn", "舍": "shě", "省": "shěng", "熟": "shú", "宿": "sù",
    "弹": "tán", "提": "tí", "挑": "tiāo", "同": "tóng", "系": "xì", "鲜": "xiān",
    "校": "xiào", "血": "xuè", "扎": "zhā", "占": "zhàn", "正": "zhèng",
    "转": "zhuǎn", "传": "chuán", "装": "zhuāng", "仔": "zǐ", "钻": "zuān",
}

TONE_MARKS = str.maketrans({
    "ā": "a", "á": "a", "ǎ": "a", "à": "a",
    "ē": "e", "é": "e", "ě": "e", "è": "e",
    "ī": "i", "í": "i", "ǐ": "i", "ì": "i",
    "ō": "o", "ó": "o", "ǒ": "o", "ò": "o",
    "ū": "u", "ú": "u", "ǔ": "u", "ù": "u",
    "ǖ": "v", "ǘ": "v", "ǚ": "v", "ǜ": "v", "ü": "v",
    "ń": "n", "ň": "n", "ǹ": "n", "ḿ": "m",
})


def norm(s):
    return re.sub(r"\s+", "", (s or "").translate(TONE_MARKS).lower())


def form_score(f):
    i = f.get("i") or {}
    p = i.get("y") or ""
    m = (f.get("m") or [""])[0]
    ml = m.lower()
    sc = 0.0
    if p and p[0].islower():
        sc += 10
    else:
        sc -= 20
    if "surname" in ml:
        sc -= 60
    if ml.startswith(("variant", "old variant", "abbr", "used in", "archaic")):
        sc -= 40
    if "variant of" in ml:
        sc -= 30
    sc += min(len(m), 40) * 0.2
    return sc


def pick_form(entry):
    forms = entry.get("f") or []
    if not forms:
        return {}, "", ""
    override = PINYIN_OVERRIDE.get(entry["s"])
    best = None
    if override:
        # Match the exact tone-marked reading, not just the toneless skeleton.
        for f in forms:
            i = f.get("i") or {}
            if (i.get("y") or "").lower() == override.lower():
                best = f
                break
    if best is None:
        best = max(forms, key=form_score)
    i = best.get("i") or {}
    py = override if override else i.get("y", "")
    return best, py, i.get("n", "")


def load_json(path):
    with io.open(path, encoding="utf-8") as f:
        return json.load(f)


def main():
    tr = {}
    for name in ("tr_1.json", "tr_2.json", "tr_3.json"):
        tr.update(load_json(os.path.join(HERE, "src", name)))
    grammar = load_json(os.path.join(HERE, "src", "grammar.json"))
    lessons = load_json(os.path.join(HERE, "src", "lessons.json"))

    seen = {}
    vocab = []
    missing_tr = []
    missing_py = []
    for level in (1, 2, 3):
        data = load_json(os.path.join(BASE, f"{level}.min.json"))
        for x in data:
            s = x["s"]
            if s in seen:
                continue
            seen[s] = True
            form, py, num = pick_form(x)
            if not py:
                missing_py.append(s)
            tr_gloss = tr.get(s, "")
            if not tr_gloss:
                missing_tr.append(s)
            item = {
                "l": level,
                "s": s,
                "t": (form.get("t") or s),
                "p": py,
                "pos": ",".join(x.get("p") or []),
                "m": "; ".join((form.get("m") or [])[:3]),
                "tr": tr_gloss,
                "c": ",".join(form.get("c") or []),
            }
            if num:
                item["n"] = num
            vocab.append(item)

    # ---- curriculum: curated lessons + auto "extra vocabulary" lessons ----
    word_set = {v["s"] for v in vocab}
    g_ids = {g["id"] for g in grammar}
    errors = []
    covered = set()
    used_g = set()
    clean_lessons = []
    for lesson in lessons:
        lid = str(lesson.get("id") or "")
        words = []
        for s in lesson.get("words") or []:
            if s not in word_set:
                errors.append(f"{lid}: unknown word {s}")
            elif s not in words:
                words.append(s)
        gs = []
        for gid in lesson.get("g") or []:
            if gid not in g_ids:
                errors.append(f"{lid}: unknown grammar id {gid}")
            elif gid not in gs:
                gs.append(gid)
        covered.update(words)
        used_g.update(gs)
        clean_lessons.append({
            "id": lid,
            "l": int(lesson.get("l") or 1),
            "zh": str(lesson.get("zh") or ""),
            "tr": str(lesson.get("tr") or ""),
            "en": str(lesson.get("en") or ""),
            "goal": str(lesson.get("goal") or ""),
            "goalEn": str(lesson.get("goalEn") or ""),
            "words": words,
            "g": gs,
            "dialog": lesson.get("dialog") or [],
        })

    # Anything not in a curated lesson still gets a course page, so the whole
    # HSK 1-3 bank is reachable from the curriculum.
    for level in (1, 2, 3):
        left = [v["s"] for v in vocab if v["l"] == level and v["s"] not in covered]
        left_g = [g["id"] for g in grammar if g["l"] == level and g["id"] not in used_g]
        chunk = 18
        for n in range(0, len(left), chunk):
            idx = n // chunk + 1
            clean_lessons.append({
                "id": f"x-{level}-{idx}",
                "l": level,
                "zh": f"扩展词汇 {idx}",
                "tr": f"Ek kelimeler {idx}",
                "en": f"Extra vocabulary {idx}",
                "goal": "Bu ders, temel derslerde yer almayan HSK kelimelerini pekiştirir.",
                "goalEn": "This lesson reinforces HSK words that are not in the themed lessons.",
                "words": left[n:n + chunk],
                "g": left_g[(idx - 1) * 2: idx * 2],
                "dialog": [],
                "auto": True,
            })
            used_g.update(left_g[(idx - 1) * 2: idx * 2])

    if errors:
        print("ERROR in src/lessons.json:")
        for e in errors:
            print("  " + e)
        sys.exit(1)

    meta = {
        "levels": [1, 2, 3],
        "counts": {str(l): sum(1 for v in vocab if v["l"] == l) for l in (1, 2, 3)},
        "words": len(vocab),
        "grammar": len(grammar),
        "lessons": len(clean_lessons),
        "lessonWords": len({w for l in clean_lessons for w in l["words"]}),
    }

    payload = {"v": vocab, "g": grammar, "lessons": clean_lessons, "meta": meta}
    out = os.path.join(HERE, "data", "yu-data.js")
    with io.open(out, "w", encoding="utf-8", newline="\n") as f:
        f.write("/* Yu Ketang offline data - generated by build.py. Do not edit by hand. */\n")
        f.write("window.YU_DATA=")
        f.write(json.dumps(payload, ensure_ascii=False, separators=(",", ":")))
        f.write(";\n")

    size = os.path.getsize(out)
    print(f"wrote {out} ({size/1024:.0f} KB)")
    print(f"words={len(vocab)} grammar={len(grammar)} counts={meta['counts']}")
    if missing_tr:
        print(f"WARNING missing TR glosses ({len(missing_tr)}): {', '.join(missing_tr[:40])}")
    if missing_py:
        print(f"WARNING missing pinyin ({len(missing_py)}): {', '.join(missing_py[:40])}")
    if missing_tr or missing_py:
        sys.exit(1)


if __name__ == "__main__":
    main()
