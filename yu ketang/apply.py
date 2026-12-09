# -*- coding: utf-8 -*-
"""Apply the offline AI module, data script tag and CSS to the main HTML.

Idempotent: every piece is inserted only when its marker is missing, so the
script can be re-run after editing src/hsk-module.js.
"""
import io
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
HTML = os.path.join(HERE, "鱼课堂 · 鱼老师 AI 智能体.html")
MODULE = os.path.join(HERE, "src", "hsk-module.js")
STROKES = os.path.join(HERE, "src", "strokes-hsk.js")

START = "// ---------- 鱼老师 · AI 智能体"
END = "// ---------- screens ----------"

CSS_ANCHOR = "@media (max-width: 640px) { .ai-modes"

# (marker that proves the rule is already present, css text)
CSS_RULES = [
    (".ai-set {", """.ai-set { display: flex; flex-direction: column; gap: 8px; }
.ai-set label { font-weight: 700; }
.ai-set input { font: inherit; padding: 9px 12px; border-radius: 10px; border: 1px solid var(--line); background: var(--paper); color: var(--ink); min-width: 0; }
.ai-mini { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.ai-mini input { flex: 1; min-width: 150px; }
.ai-status { margin: 0; font-size: 14px; color: var(--ink-soft); }
.ai-status.ok { color: var(--jade-deep); font-weight: 700; }
.ai-status.no { color: var(--koi); font-weight: 700; }
"""),
    (".ai-opt.text {", """.ai-opt.text { font-family: inherit; font-size: 18px; font-weight: 600; }
"""),
    (".ai-mode[disabled]", """.ai-mode[disabled] { opacity: 0.45; cursor: not-allowed; }
"""),
    (".ai-lessons {", """.ai-lessons { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.ai-lesson { text-align: left; font: inherit; color: var(--ink); cursor: pointer; border: 1px solid var(--line); border-radius: 14px; background: var(--paper); padding: 12px 14px; display: flex; flex-direction: column; gap: 3px; }
.ai-lesson:hover { border-color: var(--jade); }
.ai-lesson.done { background: #eef8f1; }
.ai-lesson-top { display: flex; justify-content: space-between; gap: 8px; align-items: baseline; }
.ai-lesson-top b { font-family: var(--hanzi); font-size: 21px; }
.ai-check { color: var(--jade-deep); font-style: normal; font-weight: 700; }
.ai-lesson-tr { font-weight: 700; color: var(--jade-deep); font-size: 15px; }
.ai-lesson-meta { color: var(--ink-soft); font-size: 13px; }
.ai-lesson-title { font-family: var(--hanzi); font-size: clamp(24px, 4vw, 34px); margin: 0; display: flex; flex-direction: column; gap: 2px; }
.ai-lesson-title span { font-family: inherit; font-size: 18px; color: var(--ink-soft); font-weight: 400; }
.ai-words { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 8px; }
.ai-word { text-align: left; font: inherit; color: var(--ink); cursor: pointer; border: 1px solid var(--line); border-radius: 12px; background: var(--paper); padding: 8px 10px; display: flex; flex-direction: column; gap: 1px; }
.ai-word:hover { border-color: var(--jade); background: #f7fbf8; }
.ai-word b { font-family: var(--hanzi); font-size: 22px; }
.ai-word span { color: var(--jade-deep); font-size: 14px; }
.ai-word em { font-style: normal; color: var(--ink-soft); font-size: 14px; line-height: 1.35; }
.ai-word i { font-style: normal; color: var(--koi); font-size: 12px; }
.ai-gcard { border: 1px solid var(--line); border-radius: 12px; padding: 12px 14px; display: flex; flex-direction: column; gap: 6px; background: var(--paper); }
.ai-gcard p { margin: 0; line-height: 1.55; }
.ai-gcard code { font-family: inherit; font-weight: 700; color: var(--jade-deep); background: var(--mist); border-radius: 8px; padding: 3px 8px; align-self: flex-start; }
.ai-ghead { display: flex; justify-content: space-between; gap: 8px; align-items: center; }
.ai-ghead b { font-family: var(--hanzi); font-size: 20px; }
details.ai-gcard summary { cursor: pointer; display: flex; flex-direction: column; gap: 2px; }
details.ai-gcard summary span { color: var(--jade-deep); font-weight: 700; }
.ai-ex { display: grid; grid-template-columns: auto 1fr; gap: 2px 8px; align-items: center; padding: 6px 0; border-top: 1px dashed var(--line); }
.ai-ex span { font-family: var(--hanzi); font-size: 18px; }
.ai-ex small { grid-column: 2; color: var(--jade-deep); }
.ai-ex em { grid-column: 2; font-style: normal; color: var(--ink-soft); font-size: 14px; }
.ai-say { grid-row: span 3; font: inherit; cursor: pointer; border: 0; background: var(--mist); border-radius: 999px; width: 34px; height: 34px; }
.ai-pitfall { color: #8a5a12; background: #fff4d6; border-radius: 8px; padding: 6px 10px; font-size: 14px; margin: 0; }
.ai-dialog { display: flex; flex-direction: column; gap: 8px; }
.ai-line { display: grid; grid-template-columns: 24px 1fr auto; gap: 2px 8px; align-items: start; padding: 8px 10px; border-radius: 10px; background: var(--paper); border: 1px solid var(--line); }
.ai-line b { font-family: var(--hanzi); color: var(--jade-deep); grid-row: span 3; }
.ai-line span { font-family: var(--hanzi); font-size: 20px; }
.ai-line small { color: var(--jade-deep); }
.ai-line em { font-style: normal; color: var(--ink-soft); font-size: 14px; }
.ai-line .ai-say { grid-row: 1 / span 3; grid-column: 3; }
.ai-bank { display: flex; flex-direction: column; gap: 2px; max-height: 58vh; overflow: auto; }
.ai-brow { text-align: left; font: inherit; color: var(--ink); cursor: pointer; border: 0; border-bottom: 1px solid var(--line); background: transparent; padding: 7px 8px; display: grid; grid-template-columns: 84px 120px 1fr auto; gap: 8px; align-items: baseline; }
.ai-brow:hover { background: var(--mist); }
.ai-brow b { font-family: var(--hanzi); font-size: 19px; }
.ai-brow span { color: var(--jade-deep); font-size: 14px; }
.ai-brow em { font-style: normal; color: var(--ink-soft); font-size: 14px; }
.ai-brow i { font-style: normal; color: var(--koi); font-size: 12px; }
@media (max-width: 640px) { .ai-lessons { grid-template-columns: 1fr; } .ai-words { grid-template-columns: repeat(2, minmax(0, 1fr)); } .ai-brow { grid-template-columns: 70px 1fr; } .ai-brow em, .ai-brow i { display: none; } }
"""),
    (".ai-float {", """.ai-float { position: fixed; right: 18px; bottom: 18px; z-index: 80; display: flex; flex-direction: column; align-items: flex-end; gap: 8px; }
.ai-float-btn { font: inherit; font-weight: 700; cursor: pointer; border: 0; border-radius: 999px; padding: 10px 16px; background: var(--jade); color: #fff; box-shadow: 0 10px 24px -10px rgba(31,42,46,0.55); display: inline-flex; align-items: center; gap: 7px; }
.ai-float-btn:hover { filter: brightness(1.05); }
.ai-float-panel { width: min(360px, calc(100vw - 28px)); max-height: min(72vh, 540px); background: var(--panel); border: 1px solid var(--line); border-radius: 16px; box-shadow: 0 18px 40px -18px rgba(31,42,46,0.55); display: flex; flex-direction: column; overflow: hidden; }
.ai-float-panel[hidden] { display: none; }
.ai-float-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 10px 12px; background: var(--mist); }
.ai-float-head b { font-size: 15px; }
.ai-float-x { font: inherit; font-size: 20px; line-height: 1; cursor: pointer; border: 0; background: transparent; color: var(--ink-soft); padding: 2px 6px; }
.ai-float-log { padding: 10px 12px; display: flex; flex-direction: column; gap: 8px; overflow: auto; min-height: 90px; max-height: 48vh; }
.ai-float-msg { max-width: 90%; padding: 7px 10px; border-radius: 12px; font-size: 14px; line-height: 1.5; white-space: pre-wrap; overflow-wrap: anywhere; }
.ai-float-msg.bot { background: var(--mist); color: var(--ink); align-self: flex-start; }
.ai-float-msg.me { background: var(--jade); color: #fff; align-self: flex-end; }
.ai-float-in { display: flex; gap: 6px; padding: 8px; border-top: 1px solid var(--line); }
.ai-float-in input { flex: 1; min-width: 0; font: inherit; padding: 8px 10px; border-radius: 10px; border: 1px solid var(--line); background: var(--paper); color: var(--ink); }
@media (max-width: 640px) { .ai-float { right: 10px; bottom: 10px; } .ai-float-panel { width: calc(100vw - 20px); } }
"""),
    (".hz-stage {", """.hz-search { width: 100%; font: inherit; padding: 9px 12px; border-radius: 10px; border: 1px solid var(--line); background: var(--paper); color: var(--ink); }
.hz-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(74px, 1fr)); gap: 8px; max-height: 54vh; overflow: auto; padding: 4px; }
.hz-cell { font: inherit; cursor: pointer; border: 1px solid var(--line); border-radius: 12px; background: var(--paper); color: var(--ink); padding: 10px 4px 6px; display: flex; flex-direction: column; align-items: center; gap: 2px; min-width: 0; }
.hz-cell:hover, .hz-cell:focus-visible { border-color: var(--jade); background: #f7fbf8; outline: none; }
.hz-cell b { font-family: var(--hanzi); font-size: 31px; font-weight: 400; line-height: 1.05; }
.hz-cell small { font-size: 11px; color: var(--ink-soft); max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.hz-stage { position: relative; width: min(68vh, 560px); max-width: 100%; aspect-ratio: 1 / 1; margin: 0 auto; display: grid; place-items: center; background-color: #fffdf6; background-image: linear-gradient(to right, transparent calc(50% - 0.5px), rgba(31,42,46,.18) calc(50% - 0.5px), rgba(31,42,46,.18) calc(50% + 0.5px), transparent calc(50% + 0.5px)), linear-gradient(to bottom, transparent calc(50% - 0.5px), rgba(31,42,46,.18) calc(50% - 0.5px), rgba(31,42,46,.18) calc(50% + 0.5px), transparent calc(50% + 0.5px)); border: 1px solid var(--line); border-radius: 18px; overflow: hidden; }
.hz-svg { width: 92%; height: 92%; }
.hz-ghost { fill: rgba(31,42,46,.09); }
.hz-stroke { fill: var(--ink); opacity: 0; transition: opacity .16s ease; }
.hz-stroke.on { opacity: 1; }
.hz-dot { fill: var(--koi); opacity: .9; }
.hz-num { fill: #fff; font-size: 6px; font-weight: 700; text-anchor: middle; pointer-events: none; }
.hz-info { text-align: center; display: flex; flex-direction: column; gap: 2px; }
.hz-info b { font-size: 27px; color: var(--jade-deep); }
.hz-info span { color: var(--ink-soft); line-height: 1.4; }
.hz-info small { color: var(--koi); }
.hz-counter { text-align: center; color: var(--ink-soft); font-size: 14px; margin: 0; }
.hz-controls { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
.hz-stage:fullscreen { width: 100vw; height: 100vh; border-radius: 0; border: 0; }
.hz-stage:fullscreen .hz-svg { width: min(92vh, 92vw); height: min(92vh, 92vw); }
@media (max-width: 640px) { .hz-grid { grid-template-columns: repeat(auto-fill, minmax(58px, 1fr)); max-height: 46vh; } .hz-cell b { font-size: 25px; } .hz-stage { width: min(62vh, 100%); } }
"""),
    (".hz-deck {", """.hz-banner { display: flex; align-items: center; justify-content: space-between; gap: 14px; flex-wrap: wrap; background: linear-gradient(135deg, #f3fbf7, #fff8ec); border-left: 4px solid var(--jade); }
.hz-banner b { font-size: 20px; }
.hz-banner .ai-lead { margin: 4px 0 0; }
.hz-deck { display: flex; flex-direction: column; gap: 14px; background: var(--panel); border: 1px solid var(--line); border-radius: 18px; padding: 16px; min-height: 70vh; }
.hz-deck-top { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.hz-deck-count { font-weight: 700; color: var(--ink-soft); font-size: 14px; }
.hz-slide { flex: 1; display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(220px, .75fr); gap: 24px; align-items: center; }
.hz-slide-main { min-width: 0; display: flex; flex-direction: column; gap: 10px; }
.hz-slide-kicker { margin: 0; color: var(--koi); font-weight: 800; letter-spacing: .08em; text-transform: uppercase; font-size: 12px; }
.hz-slide h2 { margin: 0; font-size: clamp(26px, 3vw, 42px); line-height: 1.15; color: var(--jade-deep); }
.hz-slide-lead { margin: 0; font-size: clamp(16px, 1.5vw, 20px); line-height: 1.6; }
.hz-slide-list { margin: 4px 0 0; padding-left: 1.2em; display: flex; flex-direction: column; gap: 6px; line-height: 1.55; }
.hz-slide-hint { margin: 6px 0 0; font-size: 13px; color: var(--ink-soft); }
.hz-slide-demo { display: flex; flex-direction: column; align-items: center; gap: 8px; background: #fffdf6; border: 1px solid var(--line); border-radius: 16px; padding: 14px; }
.hz-slide-svg { width: min(30vh, 280px); height: auto; }
.hz-slide-charlabel { display: flex; align-items: baseline; gap: 8px; }
.hz-slide-charlabel b { font-family: var(--hanzi); font-size: 34px; font-weight: 400; }
.hz-slide-charlabel span { font-size: 13px; color: var(--ink-soft); }
.hz-deck-nav { display: flex; align-items: center; justify-content: space-between; gap: 10px; border-top: 1px solid var(--line); padding-top: 12px; }
.hz-deck-dots { display: flex; gap: 5px; flex-wrap: wrap; justify-content: center; }
.hz-deck-dots i { width: 7px; height: 7px; border-radius: 50%; background: var(--line); }
.hz-deck-dots i.on { background: var(--jade); transform: scale(1.25); }
.hz-points { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 8px; margin-top: 6px; }
.hz-point { display: flex; flex-direction: column; gap: 1px; padding: 8px 10px; border: 1px solid var(--line); border-radius: 12px; background: var(--paper); text-align: left; font: inherit; color: var(--ink); }
.hz-point.clickable { cursor: pointer; }
.hz-point.clickable:hover, .hz-point.clickable:focus-visible { border-color: var(--jade); background: #f7fbf8; outline: none; }
.hz-point b { font-family: var(--hanzi); font-size: 24px; font-weight: 400; line-height: 1.2; }
.hz-point span { font-size: 12px; color: var(--jade-deep); }
.hz-point em { font-style: normal; font-size: 13px; color: var(--ink-soft); }
.hz-point small { font-size: 12px; color: var(--koi); }
.hz-timeline { display: flex; align-items: stretch; gap: 6px; flex-wrap: wrap; margin-top: 4px; }
.hz-tl { flex: 1 1 120px; display: flex; flex-direction: column; gap: 2px; padding: 8px 10px; border: 1px solid var(--line); border-radius: 12px; background: var(--paper); }
.hz-tl b { font-family: var(--hanzi); font-size: 20px; font-weight: 400; }
.hz-tl span { font-size: 12px; color: var(--jade-deep); font-weight: 700; }
.hz-tl small { font-size: 12px; color: var(--ink-soft); line-height: 1.4; }
.hz-arrow { align-self: center; color: var(--ink-soft); font-style: normal; }
.hz-pictos { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 4px; }
.hz-picto { display: flex; flex-direction: column; align-items: center; gap: 0; padding: 6px 8px; border: 1px solid var(--line); border-radius: 12px; background: #fffdf6; cursor: pointer; font: inherit; color: var(--ink); }
.hz-picto:hover, .hz-picto:focus-visible { border-color: var(--jade); outline: none; }
.hz-picto svg { width: 46px; height: 46px; fill: none; stroke: currentColor; stroke-width: 5; stroke-linecap: round; stroke-linejoin: round; color: var(--jade-deep); }
.hz-picto b { font-family: var(--hanzi); font-size: 18px; font-weight: 400; }
.hz-deck:fullscreen { width: 100vw; height: 100vh; border-radius: 0; border: 0; padding: clamp(16px, 3vw, 42px); background: var(--paper); }
.hz-deck:fullscreen .hz-slide h2 { font-size: clamp(38px, 5vw, 76px); }
.hz-deck:fullscreen .hz-slide-lead { font-size: clamp(20px, 2.2vw, 30px); }
.hz-deck:fullscreen .hz-slide-list { font-size: clamp(18px, 1.8vw, 26px); }
.hz-deck:fullscreen .hz-slide-svg { width: min(46vh, 460px); }
.hz-deck:fullscreen .hz-point b { font-size: clamp(28px, 2.4vw, 40px); }
.hz-deck:fullscreen .hz-tl b { font-size: clamp(22px, 2vw, 34px); }
@media (max-width: 760px) { .hz-slide { grid-template-columns: 1fr; } .hz-slide-demo { order: -1; } .hz-slide-svg { width: min(24vh, 190px); } .hz-deck { min-height: 0; padding: 12px; } .hz-deck-count { font-size: 12px; } }
"""),
    (".hz-deck:fullscreen .hz-slide-main {", """.hz-deck:fullscreen .hz-slide-main { max-height: calc(100vh - 170px); overflow: auto; padding-right: 6px; }
.hz-deck:fullscreen .hz-slide-demo { position: sticky; top: 0; }
"""),
    (".hz-deck.presenting {", """.hz-deck.presenting { position: fixed; inset: 0; z-index: 9999; width: 100vw; height: 100vh; border-radius: 0; border: 0; padding: clamp(16px, 3vw, 42px); background: var(--paper); overflow: auto; }
.hz-deck.presenting .hz-slide h2 { font-size: clamp(38px, 5vw, 76px); }
.hz-deck.presenting .hz-slide-lead { font-size: clamp(20px, 2.2vw, 30px); }
.hz-deck.presenting .hz-slide-list { font-size: clamp(18px, 1.8vw, 26px); }
.hz-deck.presenting .hz-slide-svg { width: min(46vh, 460px); }
.hz-deck.presenting .hz-point b { font-size: clamp(28px, 2.4vw, 40px); }
.hz-deck.presenting .hz-tl b { font-size: clamp(22px, 2vw, 34px); }
.hz-deck.presenting .hz-slide-main { max-height: calc(100vh - 170px); overflow: auto; padding-right: 6px; }
.hz-deck.presenting .hz-slide-demo { position: sticky; top: 0; }
"""),
    ("[data-theme=\"dark\"] .hz-slide-demo", """[data-theme="dark"] .hz-slide-demo,
[data-theme="dark"] .hz-picto { background: #172c2f; border-color: #2d565c; }
[data-theme="dark"] .hz-banner { background: linear-gradient(135deg, #17382c, #2a3320); }
[data-theme="dark"] .hz-point.clickable:hover,
[data-theme="dark"] .hz-point.clickable:focus-visible { background: #1d3c3a; }
[data-theme="dark"] .ai-note,
[data-theme="dark"] .ai-pitfall { color: #ffe9ad; }
[data-theme="dark"] .ai-why.ok { background: #17382c; }
[data-theme="dark"] .ai-why.no { background: #43231f; }
[data-theme="dark"] .fcard.locked .fc-inner { background: #1a2c30; }
[data-theme="dark"] .fcard.locked .fc-art { background: #22383c; border-color: #34565c; }
"""),
    (".ex-meaning {", """.ex-meaning { display: block; font-size: 12px; line-height: 1.2; color: var(--ink-soft); text-align: center; }
"""),
    (".ninja-shell {", """/* 汉字忍者: money pouches, stroke drawing and the blade trail. */
.ninja-shell { gap: 10px; }
.ninja-top { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.ninja-stat { display: flex; flex-direction: column; line-height: 1.05; padding: 4px 12px; border-radius: 12px; background: var(--panel); border: 1px solid var(--line); }
.ninja-stat small { font-size: 11px; font-weight: 700; color: var(--ink-soft); letter-spacing: 0.04em; }
.ninja-stat b { font-size: 22px; font-weight: 800; font-variant-numeric: tabular-nums; }
.ninja-stat.combo b { color: var(--gold); }
.ninja-spacer { flex: 1; }
.ninja-lives { font-size: 26px; letter-spacing: 2px; color: var(--koi); }
.ninja-lives.low { animation: pulse-life 1s ease-in-out infinite; }
@keyframes pulse-life { 50% { opacity: 0.45; } }
.ninja-sound { font: inherit; font-size: 20px; line-height: 1; cursor: pointer; width: 44px; height: 44px; border-radius: 50%; border: 1px solid var(--line); background: var(--panel); color: var(--ink); }
.ninja-sound:hover { border-color: var(--jade); }
.ninja-sound:focus-visible { outline: 3px solid var(--gold); outline-offset: 2px; }
.ninja-wrap { position: relative; height: clamp(360px, 60vh, 620px); height: clamp(360px, 60dvh, 620px); min-height: 340px; border-radius: 24px; overflow: hidden; box-shadow: inset 0 0 0 1px var(--line), 0 18px 40px -28px rgba(0, 0, 0, 0.5); }
.ninja-canvas { position: absolute; inset: 0; display: block; width: 100%; height: 100%; touch-action: none; -webkit-user-select: none; user-select: none; cursor: crosshair; }
.ninja-prompt { position: absolute; top: 10px; left: 50%; transform: translateX(-50%); display: flex; align-items: baseline; gap: 10px; padding: 4px 16px 5px; border-radius: 999px; background: color-mix(in srgb, var(--surface) 78%, transparent); border: 1px solid var(--line); backdrop-filter: blur(4px); pointer-events: none; }
.np-char { font-family: var(--hanzi); font-size: 34px; line-height: 1; font-weight: 700; color: var(--ink); }
.np-meta { font-size: 13px; font-weight: 700; color: var(--ink-soft); }
.ninja-tip { position: absolute; left: 50%; bottom: 10px; transform: translateX(-50%); margin: 0; width: min(92%, 640px); text-align: center; font-size: 13px; font-weight: 600; color: var(--ink-soft); background: color-mix(in srgb, var(--surface) 74%, transparent); padding: 5px 14px; border-radius: 999px; pointer-events: none; }
.ninja-art { position: relative; display: inline-flex; align-items: center; }
.ninja-blade { position: absolute; left: -6px; top: 50%; width: 74px; height: 4px; border-radius: 4px; background: linear-gradient(90deg, rgba(255,255,255,0), #fff 60%, var(--gold)); transform: rotate(-24deg); box-shadow: 0 0 10px #fff; }
.ninja-done-art { font-size: 56px; line-height: 1; }
.ninja-result-stats { display: flex; gap: 18px; justify-content: center; flex-wrap: wrap; margin: 6px 0 4px; }
.ninja-result-stats span { display: flex; flex-direction: column; align-items: center; }
.ninja-result-stats small { font-size: 12px; font-weight: 700; color: var(--ink-soft); }
.ninja-result-stats b { font-size: 24px; font-variant-numeric: tabular-nums; }
@media (max-width: 640px) {
  .ninja-wrap { height: clamp(330px, 64vh, 560px); height: clamp(330px, 64dvh, 560px); border-radius: 18px; }
  .ninja-stat { padding: 3px 9px; }
  .ninja-stat b { font-size: 18px; }
  .ninja-stat small { font-size: 10px; }
  .ninja-lives { font-size: 22px; letter-spacing: 1px; }
  .np-char { font-size: 28px; }
  .ninja-tip { font-size: 11px; }
}
[data-theme="dark"] .ninja-wrap { box-shadow: inset 0 0 0 1px var(--line), 0 20px 46px -26px rgba(0, 0, 0, 0.85); }
[data-theme="dark"] .ninja-prompt,
[data-theme="dark"] .ninja-tip { background: color-mix(in srgb, #0d1c20 82%, transparent); }
"""),
    ("@keyframes swap { from { transform:", """@keyframes swap { from { transform: translateY(8px) scale(0.96); } }
"""),
]


def main():
    try:
        sys.stdout.reconfigure(errors="replace")
    except Exception:
        pass
    with io.open(HTML, encoding="utf-8") as f:
        html = f.read()
    with io.open(MODULE, encoding="utf-8") as f:
        module = f.read().strip() + "\n"

    # 1) data script tag
    if 'src="yu-data.js"' not in html:
        needle = '<script>\n"use strict";'
        if needle not in html:
            print("ERROR: main script anchor not found")
            sys.exit(1)
        html = html.replace(needle, '<script src="yu-data.js"></script>\n<script>\n"use strict";', 1)

    # 1b) stroke-order data for every HSK 1-3 character, embedded so the app
    # still works when the HTML and yu-data.js are the only files copied.
    if os.path.exists(STROKES):
        with io.open(STROKES, encoding="utf-8") as f:
            strokes = f.read().strip()
        block = '<script id="yu-strokes">\n' + strokes + '\n</script>'
        current = re.search(r'<script id="yu-strokes">.*?</script>', html, re.S)
        legacy = re.search(r'<script>\s*// AUTO-GENERATED by tools/build_strokes_data\.py.*?</script>', html, re.S)
        if current:
            html = html[:current.start()] + block + html[current.end():]
        elif legacy:
            html = html[:legacy.start()] + block + html[legacy.end():]
        elif 'window.STROKE_CHARS' not in html:
            anchor = '<script src="yu-data.js"></script>'
            if anchor not in html:
                print("ERROR: yu-data script tag not found for strokes")
                sys.exit(1)
            html = html.replace(anchor, anchor + '\n' + block, 1)
    else:
        print("WARN: stroke data not found:", STROKES)

    # 2) replace old hsk module
    i = html.find(START)
    j = html.find(END)
    if i < 0 or j < 0 or j <= i:
        print("ERROR: module markers not found", i, j)
        sys.exit(1)
    html = html[:i] + module + "\n" + html[j:]

    # 3) extra CSS, one rule group at a time
    for marker, css in CSS_RULES:
        if marker in html:
            continue
        if CSS_ANCHOR not in html:
            print("ERROR: css anchor not found")
            sys.exit(1)
        html = html.replace(CSS_ANCHOR, css + CSS_ANCHOR, 1)

    with io.open(HTML, "w", encoding="utf-8", newline="\n") as f:
        f.write(html)
    print("applied to", HTML)
    print("bytes", os.path.getsize(HTML))


if __name__ == "__main__":
    main()
