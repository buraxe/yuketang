# 鱼课堂 — 拼音课堂 + 小游戏

鱼课堂 (yú kètáng) is a nod to 雨课堂 (yǔ kètáng), the classroom platform used in our
courses; 鱼 yú / 雨 yǔ is itself a 2nd/3rd-tone pair, and the home page plays both.

A browser game for practising Mandarin tones. It starts with a short lesson
(声调课堂) that teaches the four tones one at a time; then the player reads characters
aloud, the game tracks the pitch contour (F0) of their voice, compares its shape with
the target tone, charges the fishing rod in real time, and casts. Correct tone → fish.
Wrong tone → trash, with a concrete hint about what to change.

Besides the tone game there are nine pinyin lessons (单韵母, 声调, 声母, 复韵母,
复习), two listening games plus a stroke-order game that need no microphone
(听声捞鱼, 找不同, 汉字忍者), and a fish collection (我的鱼缸): every finished
lesson and each fish game earns a fish.

听声捞鱼 also has 声母 and 韵母 levels: the learner hears one initial or final and
nets the fish carrying that letter. 声母 choices come from the same articulation
group (b/p/m/f, d/t/n/l, …), 韵母 choices from the same family (a/o/e/i/u/ü,
ai/ei/ao/ou), so the round trains the ear instead of random guessing.

All player-facing text is available in **Turkish, English and Chinese**; the
language and the light/dark theme are chosen in 设置 (Settings) and shared with
the yu-ketang HSK app when the game is embedded there. In dark mode the lake and
sky switch to night — the sun becomes a moon with stars — and the pitch graph,
cards and 汉字 stroke-order screens follow the dark palette. Tone example words
show their meaning (e.g. 妈 · mā · mother) in the chosen language.
Everything runs locally in the browser: no backend, no recording, no upload.

## Project layout

```
index.html              page structure (Chinese UI text)
style.css               layout and look
js/
  main.js               wiring, screens (home → lessons / games / tank), main loop
  collection.js         我的鱼缸: card counts, weighted random draws (localStorage)
  config.js             ALL tunable thresholds
  diagnostics.js        last 12 attempts as pitch numbers (设置 → 声音诊断)
  audio/
    microphone.js       getUserMedia → 55 Hz high-pass ×2 → 1 kHz low-pass → AudioWorklet tap (10 ms)
    pitchDetector.js    YIN F0 estimator, sub-harmonic guard, minimum-statistics noise gate
    segmenter.js        splits the frame stream into utterances
    toneClassifier.js   continuity tracking, normalisation, DTW over tone variants, shape features, confidence
    toneSynth.js        synthetic voice for 听声调示范 and 示范模式
    speech.js           browser Mandarin voice fallback for words without a recording
    clips.js            native-speaker recordings: decode, play, speaker rotation, listening sets
    sfx.js              synthesised sound effects
  games/
    listenGame.js       听声捞鱼: hear a syllable, net the fish with that tone
    oddGame.js          找不同: three syllables, find the one with a different tone
    hanziMatch.js       汉字忍者: resampled stroke matcher and round timer
    hanziNinja.js       汉字忍者: canvas scene, pouch flight, drawing and scoring
    hubViews.js         小游戏 list and 我的鱼缸 view
  game/
    gameState.js        round flow (listen → charge → verdict → cast → result)
    power.js            live power-bar logic
    fishing.js          canvas lake scene + cast animation
    targetGenerator.js  word choice + random fish/trash placement
    scoring.js          score and combo
  lesson/
    catalog.js          the nine lessons, their steps, and the fish each earns
    lesson.js           lesson runner: steps × phases (看一看 / 听一听 / 说一说 / 读一读 / 比一比)
    lessonData.js       tone content (from the slides), shared lesson text
    finalsData.js       单韵母 a o e (slides), i u ü, 复韵母 ai ei ao ou
    initialsData.js     声母: 口诀, how to read, place of articulation, 送气/不送气
    hints.js            contour features → one sentence about what to change
  ui/
    ui.js               DOM updates
    toneAnim.js         contour drawn in step with audio + moving hand marker
    catalogView.js      拼音课堂 lesson list
    mouth.js            mouth-shape faces for the six finals (+ glide pairs for ai ei ao ou)
    species.js          the 39 collectable fish: rarity, pinyin, facts, SVG
    fishArt.js          drawings of the fish added with the card system
    cards.js            trading-card view, tilt/holo, big-card overlay, 获得卡片 toast
    pond.js             water strip where fish swim and face the way they go
    fishIcon.js         the site's small koi mark
    pitchGraph.js       目标声调 vs 你的发音 graph
    toneGlyph.js        small SVG tone curves
  data/
    vocabulary.js       words, pinyin, tones, levels
    tones.js            tone models on the Chao 1–5 scale, names, colours
    strings.js          every Chinese UI string
    audioBank.js        generated: native recordings (base64 MP3)
    pinyin.js           numbered → tone-marked pinyin
    images.js           generated: slide pictures (base64 JPEG)
    hanziGameData.js    generated: stroke medians, HSK 1 outlines and level pools for 汉字忍者
assets/audio/           the same recordings as files + CREDITS.md
assets/img/             pictures from the class slides
tests/                  offline tests (Node 18+); real-voice tests need tests/fetch-real-data.py
tools/build.mjs         bundles everything into one HTML file
tools/build-hanzi-data.mjs  regenerates hanziGameData.js from hanzi-writer-data
dist/                   locally built single-file bundle (not committed)
```

## How tone detection works

1. **Filtering** — two 55 Hz high-pass stages remove mains hum and desk rumble; a
   1 kHz low-pass keeps the voice's fundamental and low harmonics.
2. **Fixed analysis rate** — an AudioWorklet hands over every 10 ms of audio, so
   analysis does not depend on the screen's frame rate. (Browsers without
   AudioWorklet fall back to once per animation frame.)
3. **F0 per frame** — YIN on the newest ~45 ms, decimated to ~12 kHz, 60–600 Hz.
   A sub-harmonic guard prefers the true period when a dip at 2×–8× the period
   sneaks under the threshold (this happens at every onset and offset).
4. **Voicing** — a frame counts only if YIN's clarity is high and it is 2.5× louder
   than the background. The background level is tracked by minimum statistics
   (falls fast, rises over ~6 s), and continuous periodic sound longer than 2.5 s
   (a hum, a machine) is learned as background.
5. **Segmentation** — an utterance starts after 3 voiced frames and ends after
   230 ms of silence.
6. **Continuity tracking** — the pitch track is split wherever it jumps more than
   3 semitones between frames (a voice cannot). The loudest run is the anchor;
   neighbouring runs are joined if they line up directly or after an octave
   correction (×2, ×3), otherwise dropped. This removes stray frames and repairs
   the creaky low part of the 3rd tone.
7. **Normalisation** — semitones, resampled to 24 points, mean removed. The
   comparison depends on shape, not the speaker's pitch.
8. **Matching** — each tone has 2–3 accepted variants measured from native speech
   (e.g. a 2nd tone with a small dip before the rise; a "half third" whose rise is
   faint). Each variant is scaled and compared by banded DTW. Shape features (dip
   depth and position, late rise, range, time spent low) add penalties that
   separate the 2nd and 3rd tones and the low 3rd from the 4th.
9. **Decision** — soft posterior over the four tones × signal quality. Below
   `minConfidence` the result is `unknown` and the game says 请再说一次.

### Measured accuracy

On 309 real recordings from three native speakers (`node tests/real.test.mjs`),
judged with the 标准 setting:

| Condition | Before (v1) | Now |
|---|---|---|
| Clean | 53% | 92% |
| Lower voice (pitch ×0.8) | 77% | 92% |
| Higher voice (pitch ×1.25) | 50% | 89% |
| Quiet microphone | 58% | 93% |
| Noisy room | 53% | 92% |

Wrong tones accepted as correct: about 2% of cross-checks. 宽松 accepts ~95% with
~3% false passes; 严格 accepts ~86% with ~1%.

The v1 failures came from four bugs that synthetic test voices did not have:
stray sub-harmonic frames (≈50 Hz) at syllable edges, low-frequency rumble being
treated as voice, the end of falling tones being trimmed away, and a noise gate
that rose above quiet speech.

## Site structure

```
首页 (home)
├── 拼音课堂 (lesson list) ── pick any lesson
│   ├── 第一课 单韵母 a o e      a · o · e · 听一听   (no tones, no microphone)
│   ├── 第二课 单韵母 i u ü      i · u · ü · 听一听   (no tones, no microphone)
│   ├── 第三课 四个声调          第一声 · 第四声 · 第二声 · 第三声 · 过关
│   ├── 第四课 二声和三声        比一比 · 听和读
│   ├── 第五课 声母 b p m f d t n l   b p m f · d t n l · 有气无气 · 听一听
│   ├── 第六课 声母 g k h j q x       g k h · j q x · 有气无气 · 听一听
│   ├── 第七课 声母 z c s zh ch sh r  z c s · zh ch sh r · 有气无气 · 听一听
│   ├── 第八课 复韵母 ai ei ao ou     ai · ei · ao · ou · 听一听
│   └── 第九课 综合练习          听韵母 · 听声调 · 过关
├── 小游戏 (games)
│   ├── 声调钓鱼             say the tone (microphone)
│   ├── 听声捞鱼             一声和四声 / 二声和三声 / 四个声调, 10 rounds
│   ├── 声母韵母捞鱼         声母 21 / 韵母 10, hear the letter and net it
│   ├── 找不同               同一个音节 / 不同的音节, 8 rounds
│   └── 汉字忍者             钱袋飞来，按笔顺写汉字: 简单 HSK 1 / 普通 HSK 1-2 / 困难 HSK 1-3
└── 我的鱼缸 (fish tank)       earned fish swim here; locked ones show how to get them
```

The 声母 and 复韵母 lessons have no speaking part and no tones (all recordings are
first tone), like the 单韵母 lessons.

**Fish cards (我的鱼缸).** 39 fish, each a collectable card with a rarity:
青铜 (bronze, 11), 白银 (silver, 10), 黄金 (gold, 10), 翡翠 (jade, 5), 钻石 (diamond, 3).
Every card shows the Chinese name, its pinyin coloured by tone, habitat, size, a
short fact and how many times it has been caught.

- Lessons: each lesson gives its own fish (only obtainable there), one more card
  every time it is finished.
- 声调钓鱼: every fish caught draws a card. A combo (连胜) multiplies the chance of
  黄金/翡翠/钻石 (up to ×2.5).
- 听声捞鱼 / 找不同: every right answer draws a card; the harder level (四个声调 /
  不同的音节) has ×1.6 luck; a perfect game adds a bonus card of 黄金 or better.
- Base odds in the games: 青铜 55% · 白银 27% · 黄金 12% · 翡翠 4.5% · 钻石 1.5%
  (`RARITY` in `js/ui/species.js`, `draw()` in `js/collection.js`).

Cards tilt toward the pointer; silver, gold and jade cards have a moving sheen,
diamond cards a rainbow holo foil and sparkles that follow the pointer. Tapping a
card (in the tank, a toast, a result screen) opens it large. The tank view filters
by rarity and swims the rarest fish you own. Progress is stored in the browser
only; saves from the earlier one-of-each version are carried over.

**Microphone switch.** Every speaking part (the lessons' 说一说/读一读 and the game)
has a 打开麦克风 switch. It starts off, so classroom noise is ignored until a
student presses it; while off the microphone track is muted and nothing is
analysed. The switch is a loan, not a hot line: after 15 s without a voiced frame
(or 45 s at most) it closes itself, releases the hardware track, and the browser's
recording indicator disappears. Leaving a lesson, leaving the game, hiding the
tab or leaving the page also closes it. The finals lessons (a o e, i u ü) have no
speaking part and never ask for the microphone. In 示范模式 the demo voice is
analysed even with the switch off.

The top bar's 返回首页 (and the 鱼课堂 logo) always leads home; inside a lesson,
返回课程列表 leads back to the list. Finished lessons are marked 已完成 (stored in
the browser only).

### Lesson content sources

- **单韵母 a o e** and the tone wording (口诀 一声平、二声扬、三声拐弯、四声降, the
  gestures, tips, example words 妈天/麻鱼/马好/骂大, the 2nd/3rd comparison, the
  每天 5 分钟练法 and the 过关 rule "四个词里读对三个") come from the class slides
  汉语拼音 第一课 / 汉语四声调 微课 (第四组). The pictures in `assets/img/` (a/o/e mouth
  shapes, 妈麻马骂 meanings, practice) are taken from the same slides. The car
  pictures were left out: the 3rd-tone car does not show a dip-and-rise, and a
  picture that does not match the sound works against learning (congruency).
- **单韵母 i u ü** is new, written in the same style: standard 口诀 (牙齿对齐 i i i,
  嘴巴突出 u u u, 嘴吹口哨 ü ü ü), mouth instructions, the yi/wu/yu spelling rule,
  four-tone lines with example characters, and i–ü / u–ü comparisons. Their mouth
  pictures are drawn in code (`js/ui/mouth.js`).

- **声母** and **复韵母** are new. 声母 are grouped by place of articulation (嘴唇音,
  舌尖音, 舌根音, 舌面音, 平舌音, 翘舌音), each with a 口诀, a mouth instruction, a
  picture cue and the helper vowel used to read it (bo po mo fo, de te ne le, …).
  The aspirated/unaspirated pairs (b–p, d–t, g–k, j–q, z–c, zh–ch) are shown as the
  classic paper-strip experiment: a strip in front of a face that barely moves for
  不送气 and is blown away for 送气 — aspiration is the contrast Turkish speakers
  are least used to hearing as meaningful. The j q x + ü spelling rule (ju qu xu) and
  the 平舌/翘舌 contrast appear as tips. 复韵母 show the two mouth shapes they glide
  through (a → i, e → i, a → o, o → u).

### Phases inside a lesson

| Step kind | Phases |
|---|---|
| a single final | 看一看: mouth picture, 口诀, mouth tip, 跟读 (hear it once or three times, repeat after it). No tones: they are taught separately in 四个声调 |
| final quiz | 听一听: which final did you hear? (first-tone recordings, several voices) |
| a tone | 看一看 → 听一听 → 说一说 (one word, hints on misses) |
| 比一比 | 2nd and 3rd tone side by side, with gestures and the class task |
| 过关 | read 妈 麻 马 骂, three of four to pass |
| a group of 声母 | 看一看: letters with 口诀, how each is read; tap one for the mouth tip; 按顺序听一遍 |
| 有气无气 | 比一比 (paper strip, weak vs strong) → 听一听 which initial it was |
| 声母 quiz | 听一听: which initial did you hear? |

## Research basis of the lessons

The design follows a literature review on teaching Mandarin tones to
adult speakers of non-tonal languages (Turkish in particular). How each finding
shows up in the lesson:

| Finding | In the lesson |
|---|---|
| Learners hear *pitch height*, not *movement*; teach where a tone starts, goes and ends | Every tone is introduced as 起点 / 走向 / 终点 and a one-word movement (平 · 降 · 升 · 折). The intro says to listen to how the voice moves, not how high it is. |
| Difficulty order T1 ≈ T4 > T3 > T2; the 2nd/3rd contrast is the hardest and longest-lasting | Order is 第一声 → 第四声 → 第二声 → 第三声 → 二声·三声 → 综合. The 3rd-tone step shows the 2nd/3rd difference side by side ("区别在开头：往上，还是往下？"); its listening set is 2nd vs 3rd only; step 5 is a minimal-pair drill (same syllable, same speaker) plus saying 麻/马 and 鱼/雨. |
| Perception before production | Each tone (after the first) has 听一听 (pick the tone you heard) before 说一说. Below 75% the lesson suggests another set. |
| Visual contours beat audio alone; dynamic contours show movement | 看一看 draws the contour while the recording plays, in step with it. |
| Congruency: a visual that does not match the sound harms learning | Only the tone being heard is ever animated. Listening feedback replays the same clip while its contour is drawn. A failed spoken attempt shows the learner's real pitch curve against the target, then replays the model with its contour. |
| Pitch gestures (embodied cognition) help, even just watching them | A hand marker moves along the contour; each tone has a gesture instruction (e.g. 第三声：手先往下压到腰部，停一下，再慢慢抬起来). Drawing the tone is left to the teacher in class (demonstrating in front of everyone is more practical than having each student draw on a device). |
| Consistent colour as a mnemonic | Fixed colours everywhere: 1 red, 2 orange, 3 green, 4 blue. |
| High-variability perceptual training | Recordings from three native speakers, rotated on every play (发音人一/二/三). |
| Low extraneous load (no split attention, progressive disclosure) | One card per activity with sound, contour, colour and gesture together; only the tones taught so far appear as answer options. |

Phases per tone: 看一看 → 听一听 → 说一说. 说一说 needs one correct word to
continue; after 2 misses 换一个字 appears, after 3 跳过这一步.

Native recordings live in `js/data/audioBank.js` (216 clips, ~760 KB), built by
`node tools/build-audio.mjs ../realdata` from the test recordings. Credits and licences:
`assets/audio/CREDITS.md` (speakers A and C: CC BY-SA, speaker B: public domain).
In 示范模式 the demo buttons play these recordings into the detector. The 声母 and
复韵母 syllables (first tone only) come from the same two syllable sets; fetch them
with `git checkout` in those repos (list in `tools/build-audio.mjs`).

### Listening games

Both games use plain-syllable recordings that exist in all four tones (a, o, e, ma,
ba, da, yi, wu, yu, shi, …) and pick the speaker at random, so the voice never gives
the answer away. 找不同 picks the 2nd/3rd pair twice as often as any other pair.
In 听声捞鱼 fish carry the tone-marked pinyin and the contour in the tone's colour;
after each answer the clip is replayed while its contour is drawn. A fish stops
swimming under the mouse so it is easy to click. The 声母/韵母 levels show the bare
letter on the fish instead of a tone contour, and after the answer the heard letter
is shown large on the stage.

The same pronunciation hints appear in the game when a cast fails.
`node tests/hints.test.mjs` prints which hint each wrong-tone pairing produces.

### 汉字忍者 (Hanzi Ninja)

A Fruit-Ninja-style stroke-order game in 小游戏. Money pouches fly in from the
right and stop in the middle; the character they carry is shown in the prompt.
Draw it with mouse, finger or pen: each correct stroke leaves a blade slash,
the finished character splits the pouch open and scatters coins. A wrong stroke
costs 0.7 s, there are three lives, and rounds keep coming until the lives run
out. Each level keeps its own best score, and the HUD has a sound on/off button;
both are stored in the browser. `Esc` leaves the game.

| Level | Cumulative pool | Hint |
|---|---|---|
| 简单 · HSK 1 | HSK 1, 248 characters | faint outline, start dot and stroke numbers |
| 普通 · HSK 1-2 | HSK 1-2, 371 characters | start dot only |
| 困难 · HSK 1-3 | HSK 1-3, 653 characters | no hint; only the character in the prompt |

Score per character = strokes × 10 × combo. The combo grows with every
character and caps at ×1.5. The time limit grows with the number of strokes
(more strokes, more time) and is slightly tighter on the harder levels.

`js/data/hanziGameData.js` is generated: 12-point stroke medians for all 653
characters, filled outlines only for the 248 HSK 1 characters, and the
cumulative pools. Regenerate it with:

```bash
node tools/build-hanzi-data.mjs              # default %TEMP%/opencode/hwd/package
node tools/build-hanzi-data.mjs C:/path/to/hanzi-writer-data/package
```

The source is hanzi-writer-data 2.0.1 (Arphic Public License), at the same
0-100 scale, bounding box and transform as `strokes-hsk.js`, so the ghost
outline and the medians used by the matcher line up. The matcher
(`js/games/hanziMatch.js`) resamples the drawn points, then checks start and
end distance, mean distance, one-way Hausdorff distance in both directions,
chord direction and length ratio. Taps are rejected as too short and starts far
from the stroke's first point as stray marks; short strokes get looser length
bounds.

## 1. Running the game locally

The modular version uses ES modules, so it needs a local web server (browsers block
modules from `file://`):

```bash
cd tone-fishing
python3 -m http.server 8000
# open http://localhost:8000
```

Or with Node: `npx serve .`

**No server at all:** build the single-file bundle with `node tools/build.mjs` and open
`dist/tone-fishing.html` by double-clicking it. The bundle is a local build artifact and
is not committed; the site entry point is the combined app in `../yu ketang/`.

## 2. Granting microphone permission

Click 开始游戏. The browser asks for the microphone; choose Allow.

- Browsers only allow the microphone on `https://` pages, `http://localhost`, or a
  local file. On a plain `http://` address on your network, the game shows
  当前页面无法使用麦克风 instead.
- If you clicked Block, re-enable it from the padlock / site-settings icon in the
  address bar, then press 重新尝试.
- With no microphone, 使用示范声音 starts 示范模式: buttons make a synthetic voice
  say the right or a wrong tone, so you can demonstrate the game on a projector.

## 3. Deploying as a static website

Upload the `tone-fishing/` folder as-is (`index.html`, `style.css`, `js/`). No build step
is required.

The main site in this repo is the combined app: GitHub Pages serves the root
`index.html`, which opens `yu ketang/鱼课堂 · 鱼老师 AI 智能体.html` (lessons, AI agent
and the embedded 小游戏).

- **GitHub Pages:** push to a repo → Settings → Pages → deploy from the branch root.
- **Netlify / Cloudflare Pages:** drag the folder into the dashboard, or connect the
  repo with no build command and the root as the output directory.

All of these serve over https, so the microphone works.

Fonts load from Google Fonts with system fallbacks (PingFang SC, Microsoft YaHei,
Songti SC). Where Google Fonts is blocked (e.g. mainland China networks) the game
looks slightly different but works the same. To make it fully self-contained,
download the font files into `assets/` and replace the Google Fonts `<link>`
with `@font-face` rules.

## 4. Testing microphone functionality

- **设置 → 声音诊断** shows what the last attempt was heard as (tone, pitch range,
  voiced frames, confidence). **复制诊断数据** copies the last 12 attempts as
  numbers only (pitch track, levels, verdicts; no audio). If recognition is off
  for someone, paste that data to the developer: it is enough to see why.
- The five bars next to 得分 are a live level meter. They turn green when sound
  passes the gate and orange when the frame is recognised as voiced (pitch found).
- Hum a steady note: bars go orange and the graph draws a flat line.
- Say 妈 / 马 and watch the 你的发音 curve follow the 目标声调 curve.
- If bars never light: check the OS input device and site permission.
- If bars light but never turn orange: noise is too high or the voice too quiet.
  Try 设置 → 麦克风灵敏度 → 高.
- If background noise triggers 正在听……: set 麦克风灵敏度 to 低.

Offline tests (no browser, no mic):

```bash
node tests/classifier.test.mjs   # 432 synthetic learner-style voices
node tests/stress.test.mjs       # quiet / noisy / slow synthetic speech, live power bar
node tests/ui-language.test.mjs  # tr/en/zh strings and lesson data are complete
node tests/hanzi-match.test.mjs  # stroke matcher tolerances and order checks
node tests/hanzi-data.test.mjs   # level pools, medians and HSK 1 outlines
node tests/hanzi-ninja.test.mjs  # ninja levels, timing and labels

python3 tests/fetch-real-data.py ../realdata   # once: 309 real recordings (git + ffmpeg)
node tests/real.test.mjs         # real voices × 5 conditions (STRICT=lenient|strict, -v for misses)
node tests/real-live.test.mjs    # live power bar on real voices
node tests/hints.test.mjs        # which hint each wrong tone produces
```

## 5. Adding new vocabulary

Edit `js/data/vocabulary.js`:

```js
one('猫', 'māo', 1, 2),   // hanzi, pinyin with tone mark, tone 1-4, level
```

Levels 1 and 2 are single syllables and playable. Level 2 includes all level 1
words. Multi-syllable entries use the `syllables` array form (see 你好); levels 3–4
are locked in the menu until per-syllable segmentation is added.

Run `node tests/ui-language.test.mjs` afterwards; it knows every pinyin in the
vocabulary, so new pinyin is accepted automatically.

Lesson words live in `js/lesson/lessonData.js` (`LESSON_TONES[n].words`, with a
`syl` field for matching recordings); the first word of each tone is the one the
learner reads first. To add recordings, extend the lists in `tools/build-audio.mjs`
and rerun it.

## 6. Adjusting tone-classification thresholds

All numbers are in `js/config.js`:

| Setting | Effect |
|---|---|
| `strictness.*` | What counts as correct. Players switch between 宽松 / 标准 / 严格 in 设置. |
| `tone.minConfidence` | Higher → more 请再说一次, fewer wrong verdicts on unclear audio. |
| `tone.sigma` | Lower → sharper decisions between tones. |
| `tone.scaleMin` / `scaleMax` | How compressed or exaggerated a contour can be and still match. Raise `scaleMin` to demand clearer pitch movement. |
| `tone` variants in `data/tones.js` | Accepted shapes per tone. Add one if a common pronunciation is rejected. |
| `tone.chaoToSemitone` | Assumed size of one Chao step (1.8 st). Raise for expressive speakers. |
| `pitch.minClarity` | Voicing strictness. Lower for breathy or creaky voices. |
| `pitch.minRms` | Absolute loudness floor (scaled by 麦克风灵敏度). |
| `pitch.noiseRatio` | How far above the background a voice must be. Raise for noisy rooms. |
| `segment.releaseMs` | Silence that ends an utterance. Raise for slow speakers. |
| `power.chargeRate` / `liveCap` | How quickly the bar fills while speaking. |
| `game.attemptsPerRound` | Tries before the cast goes to trash. |

The tone shapes themselves are in `js/data/tones.js`. After any change, run the
tests in section 4.

Known limits: the test speakers are natives; learners vary more. Very short
syllables (under ~0.2 s) with a late, fast rise can still be misread, so ask
students to stretch each syllable a little. The lesson text already says so.
If one student is consistently misread, copy 声音诊断 data from their device.

## 7. Testing on mobile browsers

- Deploy over https first (section 3). Phones will not grant the microphone on
  plain `http://` LAN addresses.
- For quick testing from a laptop, `npx localtunnel --port 8000` or
  `cloudflared tunnel --url http://localhost:8000` gives an https URL to open on
  the phone.
- **iOS Safari:** audio starts only after a tap, which 开始游戏 provides. If the
  phone is in silent mode, effects and 听声调示范 are muted but detection still works.
- **Android Chrome:** permission prompt appears on first start; manage it later under
  Site settings → Microphone.
- Hold the phone 20–30 cm from your mouth. Headphones avoid the demo tone leaking
  back into the microphone (the game also ignores the microphone while it plays).
- Layout stacks to one column below 860 px wide.
