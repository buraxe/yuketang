// 拼音课堂: the list of lessons and the steps of each.
//
// Step kinds
//   final      one single final: 看一看 (mouth picture, 口诀, listen and repeat). No tones here:
//              tones are a separate lesson.
//   pickFinal  听一听: which final was that? (options = the lesson's finals; plain1 = first-tone recordings only)
//   tone       one tone: 看一看 → 听一听 (optional) → 说一说
//   compare23  side-by-side 2nd vs 3rd tone (look and listen)
//   contrast   听一听 2nd vs 3rd minimal pairs → 读一读 麻/马 鱼/雨
//   check      过关: read 妈 麻 马 骂, three of four to pass
//   mix        听一听: all four tones, several voices
//   initials   one group of initials (b p m f …): 看一看 letters, 口诀, how to read, listen
//   aspir      有气/无气 pairs: paper-strip demo → 听一听 which one
//   pickFinal is also used for initials (keys of INITIALS)

import { MINIMAL_MA } from './lessonData.js';
import { COMPOUND_LEAD } from './finalsData.js';

export const GROUPS = [
  { id: 'finals', name: '单韵母', desc: '先学会六个单韵母的口型和读音。' },
  { id: 'tones', name: '声调', desc: '用“音高线 + 手势 + 口诀”学会四个声调。' },
  { id: 'initials', name: '声母', desc: '看发音部位，听气流强弱：b 和 p 怎么分？z 和 zh 怎么分？' },
  { id: 'compound', name: '复韵母', desc: '两个单韵母手拉手：ai ei ao ou。' },
  { id: 'review', name: '复习', desc: '听一听，比一比，把学过的放在一起练。' },
];

const pair = (h2, p2, h3, p3, syl) => [
  { hanzi: h2, pinyin: p2, syl, tone: 2 },
  { hanzi: h3, pinyin: p3, syl, tone: 3 },
];

export const LESSONS = [
  {
    id: 'aoe', group: 'finals', title: '单韵母 a o e',
    short: 'a o e',
    desc: '张大嘴巴 a a a，圆圆嘴巴 o o o，扁扁嘴巴 e e e。',
    intro: { type: 'finals', finals: ['a', 'o', 'e'], lead: '今天认识三个单韵母朋友：a、o、e。看口型，听声音，再跟着读。声调以后再学。' },
    steps: [
      { id: 'a', kind: 'final', final: 'a', label: 'a' },
      { id: 'o', kind: 'final', final: 'o', label: 'o' },
      { id: 'e', kind: 'final', final: 'e', label: 'e' },
      { id: 'pick', kind: 'pickFinal', finals: ['a', 'o', 'e'], n: 6, label: '听一听', compare: 'aoe', plain1: true },
    ],
  },
  {
    id: 'iuv', group: 'finals', title: '单韵母 i u ü',
    short: 'i u ü',
    desc: '牙齿对齐 i i i，嘴巴突出 u u u，嘴吹口哨 ü ü ü。',
    intro: { type: 'finals', finals: ['i', 'u', 'ü'], lead: '再认识三个单韵母朋友：i、u、ü。它们自己成音节时，要写成 yi、wu、yu。' },
    steps: [
      { id: 'i', kind: 'final', final: 'i', label: 'i' },
      { id: 'u', kind: 'final', final: 'u', label: 'u' },
      { id: 'ü', kind: 'final', final: 'ü', label: 'ü' },
      { id: 'pick', kind: 'pickFinal', finals: ['i', 'u', 'ü'], n: 6, label: '听一听', compare: 'iuv', plain1: true },
    ],
  },
  {
    id: 'tones', group: 'tones', title: '四个声调',
    short: '一声平 二声扬',
    desc: '一声平、二声扬、三声拐弯、四声降。先学容易的，再学难的。',
    intro: { type: 'tones' },
    steps: [
      { id: 't1', kind: 'tone', tone: 1, label: '第一声' },
      { id: 't4', kind: 'tone', tone: 4, label: '第四声', listen: { tones: [1, 4], n: 4 } },
      { id: 't2', kind: 'tone', tone: 2, label: '第二声', listen: { tones: [2, 1, 4, 2], n: 4 } },
      { id: 't3', kind: 'tone', tone: 3, label: '第三声', listen: { tones: [2, 3], n: 6 } },
      { id: 'check', kind: 'check', label: '过关', words: MINIMAL_MA, need: 3 },
    ],
  },
  {
    id: 't23', group: 'tones', title: '二声和三声',
    short: '二声 · 三声',
    desc: '最容易混的两个声调：二声一直往上，三声先下再上。',
    intro: { type: 'contrast' },
    steps: [
      { id: 'cmp', kind: 'compare23', label: '比一比' },
      { id: 'c23', kind: 'contrast', label: '听和读', listen: { contrast: true, n: 6 },
        words: [...pair('麻', 'má', '马', 'mǎ', 'ma'), ...pair('鱼', 'yú', '雨', 'yǔ', 'yu')], need: 3 },
    ],
  },
  {
    id: 'sm1', group: 'initials', title: '声母 b p m f d t n l',
    short: 'b p m f · d t n l',
    desc: '嘴唇音和舌尖音。b 和 p、d 和 t：口型一样，气流不一样。',
    intro: { type: 'initials', groups: ['bpmf', 'dtnl'] },
    steps: [
      { id: 'bpmf', kind: 'initials', group: 'bpmf', label: 'b p m f' },
      { id: 'dtnl', kind: 'initials', group: 'dtnl', label: 'd t n l' },
      { id: 'air', kind: 'aspir', pairs: [['b', 'p'], ['d', 't']], n: 6, label: '有气无气' },
      { id: 'pick', kind: 'pickFinal', finals: ['b', 'p', 'm', 'f', 'd', 't', 'n', 'l'], n: 8, label: '听一听', compare: 'sm1', plain1: true },
    ],
  },
  {
    id: 'sm2', group: 'initials', title: '声母 g k h j q x',
    short: 'g k h · j q x',
    desc: '舌根音和舌面音。g 和 k、j 和 q：一个轻，一个送气。',
    intro: { type: 'initials', groups: ['gkh', 'jqx'] },
    steps: [
      { id: 'gkh', kind: 'initials', group: 'gkh', label: 'g k h' },
      { id: 'jqx', kind: 'initials', group: 'jqx', label: 'j q x' },
      { id: 'air', kind: 'aspir', pairs: [['g', 'k'], ['j', 'q']], n: 6, label: '有气无气' },
      { id: 'pick', kind: 'pickFinal', finals: ['g', 'k', 'h', 'j', 'q', 'x'], n: 8, label: '听一听', compare: 'sm2', plain1: true },
    ],
  },
  {
    id: 'sm3', group: 'initials', title: '声母 z c s zh ch sh r',
    short: '平舌 · 翘舌',
    desc: '平舌音和翘舌音。z c s 舌头平平的，zh ch sh r 舌尖翘起来。',
    intro: { type: 'initials', groups: ['zcs', 'zhchshr'] },
    steps: [
      { id: 'zcs', kind: 'initials', group: 'zcs', label: 'z c s' },
      { id: 'zhchshr', kind: 'initials', group: 'zhchshr', label: 'zh ch sh r' },
      { id: 'air', kind: 'aspir', pairs: [['z', 'c'], ['zh', 'ch']], n: 6, label: '有气无气' },
      { id: 'pick', kind: 'pickFinal', finals: ['z', 'c', 's', 'zh', 'ch', 'sh', 'r'], n: 8, label: '听一听', compare: 'sm3', plain1: true },
    ],
  },
  {
    id: 'fu', group: 'compound', title: '复韵母 ai ei ao ou',
    short: 'ai ei ao ou',
    desc: '从前一个韵母滑到后一个，读成一个音。',
    intro: { type: 'finals', finals: ['ai', 'ei', 'ao', 'ou'], lead: COMPOUND_LEAD },
    steps: [
      { id: 'ai', kind: 'final', final: 'ai', label: 'ai' },
      { id: 'ei', kind: 'final', final: 'ei', label: 'ei' },
      { id: 'ao', kind: 'final', final: 'ao', label: 'ao' },
      { id: 'ou', kind: 'final', final: 'ou', label: 'ou' },
      { id: 'pick', kind: 'pickFinal', finals: ['ai', 'ei', 'ao', 'ou'], n: 8, label: '听一听', compare: 'fu', plain1: true },
    ],
  },
  {
    id: 'review', group: 'review', title: '综合练习',
    short: '韵母 + 声调',
    desc: '六个单韵母、四个声调，听不同的人读，看你能不能都听出来。',
    intro: { type: 'review' },
    steps: [
      { id: 'pick6', kind: 'pickFinal', finals: ['a', 'o', 'e', 'i', 'u', 'ü'], n: 8, label: '听韵母', plain1: true },
      { id: 'mix', kind: 'mix', label: '听声调', listen: { tones: [1, 2, 3, 4], n: 8 } },
      { id: 'check', kind: 'check', label: '过关', words: MINIMAL_MA, need: 3 },
    ],
  },
];

/** Lessons with a speaking part need the microphone; the others only play sounds. */
export const needsMic = (lesson) => lesson.steps.some((s) => ['tone', 'contrast', 'check'].includes(s.kind));

/** The fish each lesson earns for the collection (see ui/species.js). */
export const LESSON_FISH = { aoe: 'goldfish', iuv: 'koi', tones: 'clown', t23: 'angel', sm1: 'puffer', sm2: 'betta', sm3: 'flatfish', fu: 'lantern', review: 'carp' };

export const lessonById = (id) => LESSONS.find((l) => l.id === id);
