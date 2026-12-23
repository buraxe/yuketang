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
    # Common HSK readings where the source list picked a rare homograph first.
    "的": "de", "见": "jiàn", "雨": "yǔ", "远": "yuǎn", "高中": "gāo zhōng",
    "只": "zhǐ", "吧": "ba", "边": "biān", "东西": "dōng xi", "给": "gěi",
    "好": "hǎo", "好吃": "hǎo chī", "告诉": "gào su", "累": "lèi", "胖": "pàng",
    "骑": "qí", "刷": "shuā", "脏": "zāng", "地方": "dì fang", "起来": "qǐ lai",
    "和": "hé",
}

# Clean English glosses for the HSK 1-3 list. The upstream list orders some
# entries with surname/abbreviation/variant/archaic senses first (e.g. 新 as
# "abbr. for Xinjiang", 能 as "surname Neng"), which are useless as game answers.
# These concise senses match the Turkish glosses in src/tr_*.json.
EN_OVERRIDE = {
    "爸爸": "father; dad",
    "不": "not; no",
    "不客气": "you're welcome; don't mention it",
    "超市": "supermarket",
    "车": "car; vehicle",
    "的": "of; possessive particle",
    "第": "ordinal prefix (e.g. 第一 first)",
    "店": "shop; store",
    "二": "two; 2",
    "个": "general classifier (a, an, one)",
    "国": "country; nation",
    "汉字": "Chinese character",
    "好看": "good-looking; nice to look at",
    "好玩儿": "fun; amusing",
    "喝": "to drink",
    "后": "back; behind; after",
    "家": "home; family; household",
    "见": "to see; to meet",
    "件": "piece; item (classifier)",
    "看病": "to see a doctor; to see a patient",
    "口": "mouth; (classifier for family members, bites)",
    "块": "piece; lump; yuan (unit of money)",
    "里": "inside; in",
    "猫": "cat",
    "面条儿": "noodles",
    "哪儿": "where",
    "能": "can; to be able to; ability",
    "年": "year",
    "钱": "money",
    "三": "three; 3",
    "上": "up; above; on; to get on",
    "书": "book",
    "谁": "who",
    "水": "water",
    "岁": "years of age (classifier)",
    "下课": "to finish class; class is over",
    "小学生": "primary school student",
    "些": "some; a few; several",
    "新": "new; newly",
    "雪": "snow",
    "也": "also; too",
    "一点儿": "a little; a bit",
    "有": "to have; there is",
    "雨": "rain",
    "元": "yuan (Chinese currency)",
    "再见": "goodbye; see you again",
    "这": "this; these",
    "知道": "to know; to be aware of",
    "只": "only; just",
    "坐": "to sit; to take (a vehicle)",
    "做": "to do; to make",
    "白色": "white",
    "本子": "notebook; book",
    "比": "to compare; than (in comparisons)",
    "别": "don't; other; another",
    "床": "bed",
    "从": "from; since",
    "错": "wrong; mistake",
    "地": "adverbial particle (-ly)",
    "得": "structural particle (degree/complement); to get",
    "高": "high; tall",
    "高中": "senior high school",
    "花": "flower; to spend",
    "画": "to draw; picture; painting",
    "机场": "airport",
    "离": "away from; to leave",
    "里面": "inside; interior",
    "楼": "building; floor; story",
    "路": "road; path; way",
    "绿茶": "green tea",
    "门": "door; gate",
    "名": "name; famous; (classifier for people)",
    "拿": "to take; to hold",
    "奶奶": "paternal grandmother; grandma",
    "男孩儿": "boy",
    "鸟": "bird",
    "女孩儿": "girl",
    "起来": "to get up; to stand up; (verb complement) up",
    "上面": "on top; above",
    "送": "to give (as a gift); to send; to see off",
    "踢": "to kick; to play (soccer)",
    "外面": "outside; exterior",
    "万": "ten thousand",
    "下来": "to come down; (verb complement) down",
    "小孩儿": "child",
    "喂": "hello (on the phone); hey",
    "姓": "family name; to be surnamed",
    "姓名": "full name",
    "药": "medicine; drug",
    "爷爷": "paternal grandfather; grandpa",
    "叔叔": "father's younger brother; uncle",
    "着急": "to worry; to feel anxious; to be in a hurry",
    "面": "face; side; surface; noodles",
    "游": "to swim; to travel",
    "右": "right; right-hand side",
    "远": "far; distant",
    "把": "to hold; marker for the object before a verb",
    "北": "north",
    "被": "quilt; passive marker (by)",
    "遍": "time (classifier for actions); everywhere",
    "尝": "to taste; to try",
    "常见": "common; commonly seen",
    "初中": "junior high school",
    "词典": "dictionary",
    "电": "electricity; electric; lightning",
    "感冒": "to catch a cold; a cold",
    "干": "dry; to do",
    "工作日": "workday; weekday",
    "鸡": "chicken; fowl",
    "见面": "to meet; to see each other",
    "节": "section; festival; measure word for classes",
    "卡": "card; to be stuck",
    "开花": "to bloom; to blossom",
    "开会": "to hold a meeting; to attend a meeting",
    "老": "old; aged",
    "老人": "old person; the elderly",
    "辆": "measure word for vehicles",
    "聊": "to chat",
    "聊天儿": "to chat; to gossip",
    "米": "meter; rice",
    "难听": "unpleasant to hear; unpleasant-sounding",
    "努力": "to work hard; diligent",
    "伞": "umbrella",
    "沙发": "sofa",
    "山": "mountain; hill",
    "太阳": "sun",
    "腿": "leg",
    "西": "west",
    "相机": "camera",
    "向": "toward; to face",
    "一块儿": "together; in company",
    "园": "garden; park",
    "越": "to exceed; the more... the more...",
    "咱们": "we; us (including the listener)",
    "张": "measure word for flat objects; to open",
    "照": "to take a photo; to shine; photo",
    "只有": "only have; there is only",
    "纸": "paper",
    "中": "middle; center; in; among; China",
    "字典": "dictionary (of characters)",
    # Other readings/glosses that did not fit the upstream first-sense order.
    "吧": "modal particle (suggestion/request)",
    "边": "side; edge",
    "东西": "thing; stuff",
    "给": "to give; for; to",
    "好": "good; fine; OK",
    "好吃": "tasty; delicious",
    "告诉": "to tell; to inform",
    "累": "tired",
    "胖": "fat; chubby",
    "骑": "to ride (a horse, bike)",
    "刷": "to brush",
    "脏": "dirty",
    "哪": "which; where",
    "地方": "place; area; region",
    "和": "and; with; together with",
    "行": "to walk; to go; capable; all right",
    "为": "as; for; to act as",
    "种": "seed; kind; sort; to plant",
    "过": "to cross; to pass; (experienced action marker)",
    "出租车": "taxi",
    "饭": "cooked rice; meal",
    "听": "to listen; to hear",
    "咖啡": "coffee",
    "啤酒": "beer",
    "斤": "jin (500 grams)",
    # Concise everyday glosses for the remaining long dictionary entries.
    "爱": "to love; to like; affection",
    "吃": "to eat",
    "大": "big; large; great",
    "到": "to arrive; to reach; to (a place); until",
    "读": "to read; to study",
    "对不起": "I'm sorry; excuse me",
    "多": "many; much; a lot",
    "多少": "how much; how many",
    "分": "to divide; minute; point",
    "会": "can; to be able to; to meet; meeting",
    "觉得": "to think; to feel",
    "开": "to open; to start; to turn on; to drive",
    "来": "to come; (verb complement) here",
    "了": "completed action marker; modal particle",
    "们": "plural marker (for pronouns and people)",
    "那": "that; those; then",
    "男": "male; man",
    "呢": "question particle; (what about...?)",
    "你": "you",
    "您": "you (polite)",
    "女士": "lady; madam; Ms.",
    "请问": "excuse me, may I ask...?",
    "是": "to be; yes; correct",
    "说": "to speak; to say; to talk",
    "他": "he; him",
    "先生": "Mr.; sir; husband; teacher",
    "想": "to think; to want; to miss",
    "星期": "week",
    "要": "to want; to need; will; should",
    "再": "again; once more; then",
    "在": "to be at; to exist; (progressive marker)",
    "早": "early; morning; good morning",
    "正在": "in the middle of; currently",
    "啊": "ah!; oh! (interjection)",
    "爱好": "hobby; interest; to be fond of",
    "班": "class; team; shift",
    "不好意思": "excuse me; sorry; embarrassed",
    "出来": "to come out; (verb complement) out",
    "过年": "to celebrate Chinese New Year",
    "后面": "back; rear; behind; later",
    "介绍": "to introduce; to present",
    "经常": "often; frequently; regularly",
    "就": "then; just; as soon as; precisely",
    "开学": "school starts; new term begins",
    "跑步": "to run; to jog",
    "上来": "to come up",
    "上网": "to go online; to use the Internet",
    "手": "hand",
    "虽然": "although; even though",
    "洗": "to wash; to bathe",
    "着": "aspect particle (-ing); in progress",
    "左": "left",
    "爱人": "spouse; lover",
    "搬": "to move; to shift",
    "北方": "north; northern region",
    "笔记": "notes; to take notes",
    "冰": "ice; to chill",
    "才": "only then; just; not until",
    "层": "layer; floor; story",
    "大熊猫": "giant panda",
    "东": "east",
    "发烧": "to have a fever",
    "发现": "to discover; to find; discovery",
    "附近": "nearby; vicinity",
    "关": "to close; to turn off; to concern",
    "关机": "to turn off a device",
    "关注": "to pay attention to; to follow",
    "过节": "to celebrate a festival",
    "后天": "the day after tomorrow",
    "极": "extremely; pole; utmost",
    "季": "season",
    "加": "to add; plus",
    "脚": "foot; leg; base",
    "接": "to receive; to answer (phone); to meet",
    "解决": "to solve; to resolve",
    "酒": "wine; liquor; spirits",
    "开机": "to turn on a device; to boot up",
    "可": "can; may; but; -able",
    "空调": "air conditioner; air conditioning",
    "来自": "to come from",
    "马": "horse",
    "南方": "south; southern region",
    "请客": "to treat; to invite to dinner",
    "认得": "to recognize; to know",
    "受到": "to receive; to be ...ed",
    "数学": "mathematics",
    "四季": "four seasons",
    "特别": "special; especially; particularly",
    "外卖": "takeout; food delivery",
    "卫生间": "bathroom; toilet",
    "西方": "west; the West; Western countries",
    "相信": "to believe; to be convinced",
    "新年": "New Year",
    "兴趣": "interest; hobby",
    "养": "to raise; to keep (pets); to bring up",
    "一直": "continuously; always; straight",
    "以上": "above; more than; the above-mentioned",
    "以为": "to think; to assume (mistakenly)",
    "银行卡": "bank card; ATM card",
    "中间": "middle; center; between; among",
    "总": "always; total; overall",
    "下面": "below; under; underneath",
    "周": "week; circle; to make a circuit",
    "回": "to return; to go back; time (classifier)",
    "叫": "to call; to shout; to be called",
    "玩": "to play; to have fun",
    "刮": "to scrape; to blow (wind)",
    "考": "to test; to take an exam",
    "借": "to lend; to borrow",
    "大家": "everyone",
    "卖": "to sell",
    "同学": "classmate; fellow student",
    "位": "position; place; (polite classifier for people)",
    "颜色": "color",
    "海": "ocean; sea",
    "旧": "old; former",
    "汽车": "car; automobile",
    "室": "room",
    "树": "tree",
    "网站": "website",
    "游客": "tourist; traveler",
    "便宜": "cheap; inexpensive",
    "大人": "adult; grownup",
    "词": "word",
    "先": "first; earlier; before",
}

# Traditional forms to use where the simplified headword maps to several
# traditional characters and the sense is unambiguous.
TRAD_OVERRIDE = {
    "后": "後",
    "里": "裡",
    "年": "年",
    "喂": "喂",
    "面": "面",
    "下面": "下面",
    "周": "週",
    "刮": "刮",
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
        sc -= 30
    if "surname" in ml:
        sc -= 60
    if ml.startswith(("variant", "old variant", "abbr", "used in", "archaic", "see ")):
        sc -= 45
    if "variant of" in ml or "abbr. for" in ml:
        sc -= 35
    for marker in ("(literary)", "(classical)", "(archaic)", "(dialect)", "(slang)",
                   "(vulgar)", "(derogatory)", "(bound form)", "(coll.)", "(fig.)",
                   "(onom.)", "(tw)", "(taiwan pr.", "also written", "also pr."):
        if marker in ml:
            sc -= 25
    sc += min(len(m), 40) * 0.2
    return sc


def pick_form(entry):
    forms = entry.get("f") or []
    if not forms:
        return {}, "", ""
    override = PINYIN_OVERRIDE.get(entry["s"])
    best = None
    if override:
        # Match the exact tone-marked lowercase reading first; comparing lowercase
        # only would pick capitalized surname/abbreviation homographs (Xīn, Néng).
        for f in forms:
            i = f.get("i") or {}
            if (i.get("y") or "") == override:
                if best is None or form_score(f) > form_score(best):
                    best = f
        if best is None:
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
                "t": TRAD_OVERRIDE.get(s, form.get("t") or s),
                "p": py,
                "pos": ",".join(x.get("p") or []),
                "m": EN_OVERRIDE.get(s, "; ".join((form.get("m") or [])[:3])),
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
