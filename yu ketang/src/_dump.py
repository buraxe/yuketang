import json, io, os

BASE = r"C:\Users\burax\Desktop\complete-hsk-vocabulary-main\wordlists\inclusive\newest"
HERE = os.path.dirname(os.path.abspath(__file__))

seen = {}
order = []
for n in (1, 2, 3):
    d = json.load(io.open(os.path.join(BASE, f"{n}.min.json"), encoding="utf-8"))
    for x in d:
        s = x["s"]
        if s in seen:
            continue
        f = x["f"][0] if x.get("f") else {}
        p = (f.get("i") or {}).get("y", "")
        m = "; ".join((f.get("m") or [])[:2])
        pos = ",".join(x.get("p") or [])
        seen[s] = {"l": n, "s": s, "p": p, "pos": pos, "m": m}
        order.append(seen[s])

with io.open(os.path.join(HERE, "_vocab_list.txt"), "w", encoding="utf-8") as out:
    for e in order:
        out.write(f"{e['l']}|{e['s']}|{e['p']}|{e['pos']}|{e['m']}\n")

print("unique", len(order))
print("level counts", {k: sum(1 for e in order if e["l"] == k) for k in (1, 2, 3)})
