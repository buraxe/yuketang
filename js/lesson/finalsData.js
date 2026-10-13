// 单韵母 (single finals) and 复韵母 (ai ei ao ou). a, o, e follow the class slides (汉语拼音 第一课);
// i, u, ü are written in the same style. All text is player-facing Chinese.
//
// syl: how the final is written as a syllable on its own (and how recordings are named).
// repeat: the 跟读 line (read three times after the model).
// Tones are taught separately (四个声调), so nothing here uses tone marks.

export const FINALS = {
  a: {
    repeat: 'a — a — a',
    letter: 'a', syl: 'a', color: '#d2412f',
    rhyme: '张大嘴巴 a a a',
    mouth: '嘴巴要张大，牙齿对齐，声音要响亮哦！',
    picture: '就像医生检查喉咙时的样子：“啊——”',
    action: '跟老师一起做：张大嘴巴，大声喊出“啊——”！',
    img: 'mouth_a',
  },
  o: {
    repeat: 'o — o — o',
    letter: 'o', syl: 'o', color: '#d98a12',
    rhyme: '圆圆嘴巴 o o o',
    mouth: '嘴巴圆圆拢起来，不要扁扁的，声音响亮传出来！',
    picture: '想象大公鸡打鸣：“喔喔喔”，嘴巴也是圆圆的。',
    action: '大家一起模仿口型，大声读：o — o — o！',
    img: 'mouth_o',
  },
  e: {
    repeat: 'e — e — e',
    letter: 'e', syl: 'e', color: '#2f8a52',
    rhyme: '扁扁嘴巴 e e e',
    mouth: '嘴角向两边拉开，像微笑一样，轻轻发出“鹅”的声音。',
    picture: '大白鹅，水中游，身体弯弯像小桥，嘴巴扁扁 e e e！',
    action: '模仿大白鹅的样子，一起读三遍吧！',
    img: 'mouth_e',
  },
  i: {
    repeat: 'i — i — i',
    letter: 'i', syl: 'yi', color: '#3657b8',
    rhyme: '牙齿对齐 i i i',
    mouth: '上下牙齿对齐，嘴角向两边展开，舌尖抵住下牙，声音细细长长。',
    picture: '像一根细细的线，又像穿衣服的“衣”。',
    action: '牙齿对齐，嘴角展开，跟老师读：i — i — i！',
    note: 'i 自己成音节时写作 yi（衣）',
    img: null,
  },
  u: {
    repeat: 'u — u — u',
    letter: 'u', syl: 'wu', color: '#7a4fb0',
    rhyme: '嘴巴突出 u u u',
    mouth: '嘴唇拢圆，向前突出，只留一个小孔，舌头往后缩。',
    picture: '像乌鸦在叫：“乌——乌——”',
    action: '把嘴唇往前噘，像吹蜡烛前的样子，读：u — u — u！',
    note: 'u 自己成音节时写作 wu（乌）',
    img: null,
  },
  ü: {
    repeat: 'ü — ü — ü',
    letter: 'ü', syl: 'yu', color: '#0f8a8a',
    rhyme: '嘴吹口哨 ü ü ü',
    mouth: '先发 i，舌头不动，嘴唇慢慢拢圆，像吹口哨一样。',
    picture: '像小鱼吐泡泡：“鱼——”',
    action: '先读 i，再把嘴唇拢圆，就变成了 ü！',
    note: 'ü 自己成音节时写作 yu，两点要去掉（鱼）',
    img: null,
  },

  // 复韵母: two single finals glide into one sound. `glide` = the mouth shapes it moves through.
  ai: {
    repeat: 'ai — ai — ai',
    letter: 'ai', syl: 'ai', color: '#d2412f', glide: ['a', 'i'],
    rhyme: '先 a 后 i，ai ai ai',
    mouth: '先张大嘴巴读 a，再让嘴巴慢慢变扁，滑到 i。中间不要停，读成一个音。',
    picture: '两个小朋友挨在一起坐：“挨——”',
    action: '一边读，一边把手从张开慢慢合上：ai — ai — ai！',
    img: null,
  },
  ei: {
    repeat: 'ei — ei — ei',
    letter: 'ei', syl: 'ei', color: '#2f8a52', glide: ['e', 'i'],
    rhyme: '先 e 后 i，ei ei ei',
    mouth: '嘴巴半张开读 e，再滑到 i，嘴角慢慢向两边拉开。',
    picture: '叫住朋友的时候说：“诶——等等我！”',
    action: '读得轻快一点，跟老师读：ei — ei — ei！',
    img: null,
  },
  ao: {
    repeat: 'ao — ao — ao',
    letter: 'ao', syl: 'ao', color: '#d98a12', glide: ['a', 'o'],
    rhyme: '先 a 后 o，ao ao ao',
    mouth: '先张大嘴巴读 a，再把嘴巴慢慢收圆，滑到 o。',
    picture: '小狼在山上叫：“嗷——”',
    action: '嘴巴从大变圆，跟老师读：ao — ao — ao！',
    img: null,
  },
  ou: {
    repeat: 'ou — ou — ou',
    letter: 'ou', syl: 'ou', color: '#7a4fb0', glide: ['o', 'u'],
    rhyme: '先 o 后 u，ou ou ou',
    mouth: '先圆圆嘴巴读 o，再把嘴唇往前收小，滑到 u。',
    picture: '海鸥在海边飞：“鸥——”',
    action: '嘴巴从圆变小，跟老师读：ou — ou — ou！',
    img: null,
  },
};

// Contrast tips shown on the lesson's last listening step.
export const FINALS_COMPARE = {
  aoe: [
    { pair: 'a — o', text: 'a 嘴巴张得最大；o 嘴巴变圆。' },
    { pair: 'o — e', text: 'o 嘴巴是圆的；e 嘴巴是扁的。' },
  ],
  iuv: [
    { pair: 'i — ü', text: '舌头的位置一样；i 嘴唇扁，ü 嘴唇圆。' },
    { pair: 'u — ü', text: '嘴唇都是圆的；u 舌头往后，ü 舌头往前。' },
  ],
  fu: [
    { pair: 'ai — ei', text: 'ai 开头嘴巴张得大；ei 开头嘴巴只张开一半。' },
    { pair: 'ao — ou', text: 'ao 从大嘴巴 a 开始；ou 从圆嘴巴 o 开始。' },
  ],
};

export const COMPOUND_LEAD = '两个单韵母手拉手，就变成了复韵母。读的时候从前一个滑到后一个，中间不停，读成一个音。';

export const SIX_FINALS_SONG = '张大嘴巴 a a a，圆圆嘴巴 o o o，扁扁嘴巴 e e e，牙齿对齐 i i i，嘴巴突出 u u u，嘴吹口哨 ü ü ü。';
