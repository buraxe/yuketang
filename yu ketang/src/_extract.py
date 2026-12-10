# -*- coding: utf-8 -*-
"""Extract the main inline script for syntax checking."""
import io
import os

HERE = os.path.dirname(os.path.abspath(__file__))
HTML = os.path.join(HERE, "..", "鱼课堂 · 鱼老师 AI 智能体.html")

h = io.open(HTML, encoding="utf-8").read()
i = h.index('"use strict";')
j = h.index("</script>", i)
js = h[i:j]
out = os.path.join(HERE, "_main.js")
io.open(out, "w", encoding="utf-8", newline="\n").write(js)
print("extracted", len(js), "chars")
print("hskModule count", js.count("const hskModule"))
print("randItem", "const randItem" in js, "| function pick(k)", "function pick(k)" in js)
print("data tag before script", 'src="data/yu-data.js"' in h)
