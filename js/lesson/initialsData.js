// 声母 (initials). Each initial is read with a helper vowel (b → bo, d → de …),
// which is also how its recordings are named. No tone marks: tones are a separate lesson.
// All text is player-facing Chinese (pinyin allowed).
//
// air: 'weak' (不送气) / 'strong' (送气) for the six pairs; used by the paper-strip demo.

const C = {
  lips: '#c0392b', tip: '#d98a12', root: '#2f8a52', face: '#0f8a8a', flat: '#3657b8', curl: '#7a4fb0',
};

export const INITIALS = {
  b: { letter: 'b', syl: 'bo', color: C.lips, rhyme: '右下半圆 b b b', air: 'weak',
    mouth: '双唇闭紧，突然轻轻打开，气流弱。', picture: '像收音机里的广播：“播——”' },
  p: { letter: 'p', syl: 'po', color: C.lips, rhyme: '右上半圆 p p p', air: 'strong',
    mouth: '双唇闭紧，突然打开，送出一股强气流。', picture: '像往外泼水：“泼——”' },
  m: { letter: 'm', syl: 'mo', color: C.lips, rhyme: '两个门洞 m m m',
    mouth: '双唇闭上，声音从鼻子里出来。', picture: '像用手摸一摸：“摸——”' },
  f: { letter: 'f', syl: 'fo', color: C.lips, rhyme: '一根拐棍 f f f',
    mouth: '上牙轻轻咬住下唇，气从缝里吹出来。', picture: '像一根小拐棍，上面弯弯的。' },

  d: { letter: 'd', syl: 'de', color: C.tip, rhyme: '左下半圆 d d d', air: 'weak',
    mouth: '舌尖抵住上牙床，轻轻弹开，气流弱。', picture: '像小马跑步：“嘚嘚嘚”' },
  t: { letter: 't', syl: 'te', color: C.tip, rhyme: '伞把朝上 t t t', air: 'strong',
    mouth: '舌尖抵住上牙床，突然放开，送出一股强气流。', picture: '像一把倒过来的小雨伞。' },
  n: { letter: 'n', syl: 'ne', color: C.tip, rhyme: '一个门洞 n n n',
    mouth: '舌尖抵住上牙床，声音从鼻子里出来。', picture: '像一个小门洞。' },
  l: { letter: 'l', syl: 'le', color: C.tip, rhyme: '一根小棍 l l l',
    mouth: '舌尖抵住上牙床，声音从舌头两边出来。', picture: '像一根竖着的小棍子。' },

  g: { letter: 'g', syl: 'ge', color: C.root, rhyme: '鸽子咕咕 g g g', air: 'weak',
    mouth: '舌根抬起，抵住上腭，轻轻放开，气流弱。', picture: '像鸽子在叫：“咕咕咕”' },
  k: { letter: 'k', syl: 'ke', color: C.root, rhyme: '小小蝌蚪 k k k', air: 'strong',
    mouth: '舌根抬起，抵住上腭，突然放开，送出强气流。', picture: '像在池塘里游的小蝌蚪。' },
  h: { letter: 'h', syl: 'he', color: C.root, rhyme: '一把椅子 h h h',
    mouth: '舌根靠近上腭，气从中间慢慢摩擦出来。', picture: '像一把小椅子，又像在喝水：“喝——”' },

  j: { letter: 'j', syl: 'ji', color: C.face, rhyme: '小鸡叽叽 j j j', air: 'weak',
    mouth: '舌尖抵住下牙，舌面贴住上腭，轻轻放开，气流弱。', picture: '像小鸡在叫：“叽叽叽”' },
  q: { letter: 'q', syl: 'qi', color: C.face, rhyme: '一个气球 q q q', air: 'strong',
    mouth: '舌面贴住上腭，突然放开，送出强气流。', picture: '像拴着线的气球。' },
  x: { letter: 'x', syl: 'xi', color: C.face, rhyme: '切开西瓜 x x x',
    mouth: '舌面靠近上腭，气从中间摩擦出来，像轻轻地“嘘”。', picture: '像切成两半的西瓜。' },

  z: { letter: 'z', syl: 'zi', color: C.flat, rhyme: '像个 2 字 z z z', air: 'weak',
    mouth: '舌尖平伸，抵住上牙背，轻轻放开，气流弱。', picture: '像写字的“字”，也像个 2 字。' },
  c: { letter: 'c', syl: 'ci', color: C.flat, rhyme: '半个圆圈 c c c', air: 'strong',
    mouth: '舌尖平伸，抵住上牙背，突然放开，送出强气流。', picture: '像小刺猬身上的刺：“刺——”' },
  s: { letter: 's', syl: 'si', color: C.flat, rhyme: '半个 8 字 s s s',
    mouth: '舌尖靠近上牙背，气从缝里摩擦出来。', picture: '像蚕宝宝吐丝：“丝——”' },

  zh: { letter: 'zh', syl: 'zhi', color: C.curl, rhyme: 'z 戴帽 zh zh zh', air: 'weak',
    mouth: '舌尖翘起来，抵住上腭前面，轻轻放开，气流弱。', picture: '像织毛衣：“织——”' },
  ch: { letter: 'ch', syl: 'chi', color: C.curl, rhyme: 'c 戴帽 ch ch ch', air: 'strong',
    mouth: '舌尖翘起来，抵住上腭前面，突然放开，送出强气流。', picture: '像在吃东西：“吃——”' },
  sh: { letter: 'sh', syl: 'shi', color: C.curl, rhyme: 's 戴帽 sh sh sh',
    mouth: '舌尖翘起来，靠近上腭，气从缝里摩擦出来。', picture: '像大狮子：“狮——”' },
  r: { letter: 'r', syl: 'ri', color: C.curl, rhyme: '小苗发芽 r r r',
    mouth: '舌尖翘起来，靠近上腭，声带振动，声音像 sh 但是更“响”。', picture: '像一棵刚发芽的小苗，也像早上的太阳：“日”。' },
};

// Teaching groups: shown together on one 看一看 page
export const INITIAL_GROUPS = {
  bpmf: { letters: ['b', 'p', 'm', 'f'], place: '嘴唇音', color: C.lips,
    tip: '这四个声母都用嘴唇发音。读的时候加上 o：bo、po、mo、fo。' },
  dtnl: { letters: ['d', 't', 'n', 'l'], place: '舌尖音', color: C.tip,
    tip: '这四个声母都用舌尖碰上牙床。读的时候加上 e：de、te、ne、le。' },
  gkh: { letters: ['g', 'k', 'h'], place: '舌根音', color: C.root,
    tip: '这三个声母都用舌头后面发音。读的时候加上 e：ge、ke、he。' },
  jqx: { letters: ['j', 'q', 'x'], place: '舌面音', color: C.face,
    tip: '这三个声母都用舌面发音。读的时候加上 i：ji、qi、xi。',
    note: '小规则：j q x 和 ü 拼的时候，ü 上的两点要去掉：ju、qu、xu。' },
  zcs: { letters: ['z', 'c', 's'], place: '平舌音', color: C.flat,
    tip: '舌头平平地伸着，舌尖碰上牙背。读的时候加上 i：zi、ci、si。' },
  zhchshr: { letters: ['zh', 'ch', 'sh', 'r'], place: '翘舌音', color: C.curl,
    tip: '舌尖要翘起来！读的时候加上 i：zhi、chi、shi、ri。' },
};

// 有气 / 无气: the paper-strip experiment
export const ASPIR = {
  title: '纸条实验：气流有多强？',
  how: '把一张小纸条放在嘴巴前面。读送气的声母，纸条会被吹起来；读不送气的声母，纸条几乎不动。也可以把手心放在嘴前感觉一下。',
  weak: '不送气 · 气流弱',
  strong: '送气 · 气流强',
  key: '口型一样，只差气流：左边轻轻地，右边用力“噗”出一股气。',
};

// Tips on the listening result page
export const INITIALS_COMPARE = {
  sm1: [
    { pair: 'b — p', text: '嘴巴一样；p 送出一股强气流。' },
    { pair: 'd — t', text: '舌尖一样；t 送出一股强气流。' },
    { pair: 'n — l', text: 'n 声音从鼻子出来；l 声音从舌头两边出来。' },
  ],
  sm2: [
    { pair: 'g — k', text: '舌根一样；k 送出一股强气流。' },
    { pair: 'j — q', text: '舌面一样；q 送出一股强气流。' },
    { pair: 'h — x', text: 'h 在舌头后面摩擦；x 在舌面前面摩擦。' },
  ],
  sm3: [
    { pair: 'z — zh', text: 'z 舌头平平的（平舌）；zh 舌尖翘起来（翘舌）。' },
    { pair: 'c — ch', text: 'c 平舌；ch 翘舌。两个都送气。' },
    { pair: 's — sh', text: 's 平舌；sh 翘舌。' },
  ],
};

export const INITIALS_LEAD = '声母站在音节的最前面。认识声母，要看三样：用哪里发音，气流强不强，读的时候加什么韵母。';
