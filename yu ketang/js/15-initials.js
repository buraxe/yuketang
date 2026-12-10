/* 鱼课堂 — initials (声母).
   Loaded by the main HTML in order; do not reorder. */
"use strict";
const __m37 = (() => {

// 声母 (initials). Each initial is read with a helper vowel (b → bo, d → de …),
// which is also how its recordings are named. No tone marks: tones are a separate lesson.
// The Chinese text stays the source; `i18n` carries Turkish and English.
//
// air: 'weak' (不送气) / 'strong' (送气) for the six pairs; used by the paper-strip demo.

const C = {
  lips: '#c0392b', tip: '#d98a12', root: '#2f8a52', face: '#0f8a8a', flat: '#3657b8', curl: '#7a4fb0',
};

const INITIALS = {
  b: { letter: 'b', syl: 'bo', color: C.lips, rhyme: '右下半圆 b b b', air: 'weak',
    mouth: '双唇闭紧，突然轻轻打开，气流弱。', picture: '像收音机里的广播：“播——”',
    i18n: { tr: { rhyme: 'Sağ alt yarım daire b b b', mouth: 'Dudakları sıkıca kapat, sonra hafifçe aç, hava akışı zayıf.', picture: 'Radyodaki yayın gibi: “bo—”' }, en: { rhyme: 'Right lower half-circle b b b', mouth: 'Close your lips tightly, then open them gently; the airflow is weak.', picture: 'Like a radio broadcast: “boh—”' } } },
  p: { letter: 'p', syl: 'po', color: C.lips, rhyme: '右上半圆 p p p', air: 'strong',
    mouth: '双唇闭紧，突然打开，送出一股强气流。', picture: '像往外泼水：“泼——”',
    i18n: { tr: { rhyme: 'Sağ üst yarım daire p p p', mouth: 'Dudakları sıkıca kapat, sonra aniden aç, güçlü bir hava akışı ver.', picture: 'Su dökerken: “po—”' }, en: { rhyme: 'Right upper half-circle p p p', mouth: 'Close your lips tightly, then open them suddenly with a strong puff of air.', picture: 'Like splashing water: “poh—”' } } },
  m: { letter: 'm', syl: 'mo', color: C.lips, rhyme: '两个门洞 m m m',
    mouth: '双唇闭上，声音从鼻子里出来。', picture: '像用手摸一摸：“摸——”',
    i18n: { tr: { rhyme: 'İki kapı gözü m m m', mouth: 'Dudakları kapat, ses burundan çıksın.', picture: 'Elinle yoklama gibi: “mo—”' }, en: { rhyme: 'Two doorways m m m', mouth: 'Close your lips and let the sound come out through your nose.', picture: 'Like feeling with your hand: “moh—”' } } },
  f: { letter: 'f', syl: 'fo', color: C.lips, rhyme: '一根拐棍 f f f',
    mouth: '上牙轻轻咬住下唇，气从缝里吹出来。', picture: '像一根小拐棍，上面弯弯的。',
    i18n: { tr: { rhyme: 'Bir baston f f f', mouth: 'Üst dişler alt dudağı hafifçe ısırsın, hava aralıktan çıksın.', picture: 'Üstü kıvrık küçük bir baston gibi.' }, en: { rhyme: 'A walking stick f f f', mouth: 'Let your upper teeth gently bite your lower lip and blow air through the gap.', picture: 'Like a little walking stick with a curved top.' } } },

  d: { letter: 'd', syl: 'de', color: C.tip, rhyme: '左下半圆 d d d', air: 'weak',
    mouth: '舌尖抵住上牙床，轻轻弹开，气流弱。', picture: '像小马跑步：“嘚嘚嘚”',
    i18n: { tr: { rhyme: 'Sol alt yarım daire d d d', mouth: 'Dil ucu üst diş etine değsin, hafifçe sekerek açılsın, hava zayıf.', picture: 'Dörtnala giden at: “de de de”' }, en: { rhyme: 'Left lower half-circle d d d', mouth: 'Put your tongue tip on the upper gum, release it gently; the airflow is weak.', picture: 'Like a pony trotting: “deh deh deh”' } } },
  t: { letter: 't', syl: 'te', color: C.tip, rhyme: '伞把朝上 t t t', air: 'strong',
    mouth: '舌尖抵住上牙床，突然放开，送出一股强气流。', picture: '像一把倒过来的小雨伞。',
    i18n: { tr: { rhyme: 'Şemsiye sapı yukarı t t t', mouth: 'Dil ucu üst diş etine değsin, aniden bırakılsın, güçlü hava çıksın.', picture: 'Ters çevrilmiş küçük şemsiye gibi.' }, en: { rhyme: 'Umbrella handle up t t t', mouth: 'Put your tongue tip on the upper gum, then release it suddenly with a strong puff of air.', picture: 'Like a little upside-down umbrella.' } } },
  n: { letter: 'n', syl: 'ne', color: C.tip, rhyme: '一个门洞 n n n',
    mouth: '舌尖抵住上牙床，声音从鼻子里出来。', picture: '像一个小门洞。',
    i18n: { tr: { rhyme: 'Bir kapı gözü n n n', mouth: 'Dil ucu üst diş etine değsin, ses burundan çıksın.', picture: 'Küçük bir kapı gözü gibi.' }, en: { rhyme: 'One doorway n n n', mouth: 'Put your tongue tip on the upper gum and let the sound come out through your nose.', picture: 'Like a little doorway.' } } },
  l: { letter: 'l', syl: 'le', color: C.tip, rhyme: '一根小棍 l l l',
    mouth: '舌尖抵住上牙床，声音从舌头两边出来。', picture: '像一根竖着的小棍子。',
    i18n: { tr: { rhyme: 'Bir küçük çubuk l l l', mouth: 'Dil ucu üst diş etine değsin, ses dilin iki yanından çıksın.', picture: 'Dik duran küçük bir çubuk gibi.' }, en: { rhyme: 'A little stick l l l', mouth: 'Put your tongue tip on the upper gum and let the sound come out along both sides of the tongue.', picture: 'Like a small upright stick.' } } },

  g: { letter: 'g', syl: 'ge', color: C.root, rhyme: '鸽子咕咕 g g g', air: 'weak',
    mouth: '舌根抬起，抵住上腭，轻轻放开，气流弱。', picture: '像鸽子在叫：“咕咕咕”',
    i18n: { tr: { rhyme: 'Güvercin güvercin g g g', mouth: 'Dil kökü yükselsin, damağa değsin, hafifçe açılsın, hava zayıf.', picture: 'Güvercin ötüşü: “gu gu gu”' }, en: { rhyme: 'Dove cooing g g g', mouth: 'Raise the back of your tongue to the soft palate, release gently; the airflow is weak.', picture: 'Like a dove cooing: “goo goo goo”' } } },
  k: { letter: 'k', syl: 'ke', color: C.root, rhyme: '小小蝌蚪 k k k', air: 'strong',
    mouth: '舌根抬起，抵住上腭，突然放开，送出强气流。', picture: '像在池塘里游的小蝌蚪。',
    i18n: { tr: { rhyme: 'Küçük iribaş k k k', mouth: 'Dil kökü yükselsin, damağa değsin, aniden açılsın, güçlü hava çıksın.', picture: 'Gölette yüzen küçük iribaş gibi.' }, en: { rhyme: 'Little tadpole k k k', mouth: 'Raise the back of your tongue to the soft palate, then release suddenly with a strong puff of air.', picture: 'Like a little tadpole swimming in a pond.' } } },
  h: { letter: 'h', syl: 'he', color: C.root, rhyme: '一把椅子 h h h',
    mouth: '舌根靠近上腭，气从中间慢慢摩擦出来。', picture: '像一把小椅子，又像在喝水：“喝——”',
    i18n: { tr: { rhyme: 'Bir sandalye h h h', mouth: 'Dil kökü damağa yaklaşsın, hava ortadan sürtünerek çıksın.', picture: 'Küçük bir sandalye, ya da su içerken: “he—”' }, en: { rhyme: 'A chair h h h', mouth: 'Bring the back of your tongue near the soft palate and let air rub through the middle.', picture: 'Like a little chair, or drinking water: “huh—”' } } },

  j: { letter: 'j', syl: 'ji', color: C.face, rhyme: '小鸡叽叽 j j j', air: 'weak',
    mouth: '舌尖抵住下牙，舌面贴住上腭，轻轻放开，气流弱。', picture: '像小鸡在叫：“叽叽叽”',
    i18n: { tr: { rhyme: 'Civciv cik cik j j j', mouth: 'Dil ucu alt dişlere değsin, dil sırtı damağa yapışsın, hafifçe açılsın, hava zayıf.', picture: 'Civciv sesi: “ci ci ci”' }, en: { rhyme: 'Chick cheeping j j j', mouth: 'Put your tongue tip behind the lower teeth, press the tongue body to the palate, release gently; the airflow is weak.', picture: 'Like a chick cheeping: “jee jee jee”' } } },
  q: { letter: 'q', syl: 'qi', color: C.face, rhyme: '一个气球 q q q', air: 'strong',
    mouth: '舌面贴住上腭，突然放开，送出强气流。', picture: '像拴着线的气球。',
    i18n: { tr: { rhyme: 'Bir balon q q q', mouth: 'Dil sırtı damağa yapışsın, aniden açılsın, güçlü hava çıksın.', picture: 'İpli bir balon gibi.' }, en: { rhyme: 'A balloon q q q', mouth: 'Press the tongue body to the palate, then release suddenly with a strong puff of air.', picture: 'Like a balloon on a string.' } } },
  x: { letter: 'x', syl: 'xi', color: C.face, rhyme: '切开西瓜 x x x',
    mouth: '舌面靠近上腭，气从中间摩擦出来，像轻轻地“嘘”。', picture: '像切成两半的西瓜。',
    i18n: { tr: { rhyme: 'Karpuz dilimi x x x', mouth: 'Dil sırtı damağa yaklaşsın, hava ortadan sürtünsün, hafif bir “şş” gibi.', picture: 'İkiye bölünmüş karpuz gibi.' }, en: { rhyme: 'Sliced watermelon x x x', mouth: 'Bring the tongue body near the palate and let air rub through the middle, like a soft “shh”.', picture: 'Like a watermelon cut in half.' } } },

  z: { letter: 'z', syl: 'zi', color: C.flat, rhyme: '像个 2 字 z z z', air: 'weak',
    mouth: '舌尖平伸，抵住上牙背，轻轻放开，气流弱。', picture: '像写字的“字”，也像个 2 字。',
    i18n: { tr: { rhyme: '2 rakamı gibi z z z', mouth: 'Dil ucu düz uzansın, üst dişlerin arkasına değsin, hafifçe açılsın, hava zayıf.', picture: 'Yazı yazmak, ya da 2 rakamı gibi.' }, en: { rhyme: 'Like a 2 z z z', mouth: 'Stretch your tongue tip flat against the back of the upper teeth, release gently; the airflow is weak.', picture: 'Like writing a character, or the number 2.' } } },
  c: { letter: 'c', syl: 'ci', color: C.flat, rhyme: '半个圆圈 c c c', air: 'strong',
    mouth: '舌尖平伸，抵住上牙背，突然放开，送出强气流。', picture: '像小刺猬身上的刺：“刺——”',
    i18n: { tr: { rhyme: 'Yarım daire c c c', mouth: 'Dil ucu düz uzansın, üst dişlerin arkasına değsin, aniden açılsın, güçlü hava çıksın.', picture: 'Kirpinin dikenleri: “ci—”' }, en: { rhyme: 'Half a circle c c c', mouth: 'Stretch your tongue tip flat against the back of the upper teeth, then release suddenly with a strong puff of air.', picture: 'Like a hedgehog’s spines: “tsih—”' } } },
  s: { letter: 's', syl: 'si', color: C.flat, rhyme: '半个 8 字 s s s',
    mouth: '舌尖靠近上牙背，气从缝里摩擦出来。', picture: '像蚕宝宝吐丝：“丝——”',
    i18n: { tr: { rhyme: 'Yarım 8 s s s', mouth: 'Dil ucu üst dişlerin arkasına yaklaşsın, hava aralıktan sürtünsün.', picture: 'İpek böceği iplik salıyor: “si—”' }, en: { rhyme: 'Half an 8 s s s', mouth: 'Bring your tongue tip near the back of the upper teeth and let air rub through the gap.', picture: 'Like a silkworm spinning thread: “sss—”' } } },

  zh: { letter: 'zh', syl: 'zhi', color: C.curl, rhyme: 'z 戴帽 zh zh zh', air: 'weak',
    mouth: '舌尖翘起来，抵住上腭前面，轻轻放开，气流弱。', picture: '像织毛衣：“织——”',
    i18n: { tr: { rhyme: 'z’ye şapka zh zh zh', mouth: 'Dil ucu yukarı kıvrılsın, damağın önüne değsin, hafifçe açılsın, hava zayıf.', picture: 'Kazak örmek: “zh—”' }, en: { rhyme: 'z with a hat zh zh zh', mouth: 'Curl your tongue tip up to the front of the palate, release gently; the airflow is weak.', picture: 'Like knitting: “jrh—”' } } },
  ch: { letter: 'ch', syl: 'chi', color: C.curl, rhyme: 'c 戴帽 ch ch ch', air: 'strong',
    mouth: '舌尖翘起来，抵住上腭前面，突然放开，送出强气流。', picture: '像在吃东西：“吃——”',
    i18n: { tr: { rhyme: 'c’ye şapka ch ch ch', mouth: 'Dil ucu yukarı kıvrılsın, damağın önüne değsin, aniden açılsın, güçlü hava çıksın.', picture: 'Bir şey yerken: “ch—”' }, en: { rhyme: 'c with a hat ch ch ch', mouth: 'Curl your tongue tip up to the front of the palate, then release suddenly with a strong puff of air.', picture: 'Like eating something: “chrr—”' } } },
  sh: { letter: 'sh', syl: 'shi', color: C.curl, rhyme: 's 戴帽 sh sh sh',
    mouth: '舌尖翘起来，靠近上腭，气从缝里摩擦出来。', picture: '像大狮子：“狮——”',
    i18n: { tr: { rhyme: 's’ye şapka sh sh sh', mouth: 'Dil ucu yukarı kıvrılsın, damağa yaklaşsın, hava aralıktan sürtünsün.', picture: 'Büyük aslan: “sh—”' }, en: { rhyme: 's with a hat sh sh sh', mouth: 'Curl your tongue tip up near the palate and let air rub through the gap.', picture: 'Like a big lion: “shh—”' } } },
  r: { letter: 'r', syl: 'ri', color: C.curl, rhyme: '小苗发芽 r r r',
    mouth: '舌尖翘起来，靠近上腭，声带振动，声音像 sh 但是更“响”。', picture: '像一棵刚发芽的小苗，也像早上的太阳：“日”。',
    i18n: { tr: { rhyme: 'Filiz r r r', mouth: 'Dil ucu yukarı kıvrılsın, damağa yaklaşsın, ses telleri titresin, sh’den daha “gür”.', picture: 'Yeni filizlenen bir bitki, ya da sabah güneşi: “ri”' }, en: { rhyme: 'A sprouting seedling r r r', mouth: 'Curl your tongue tip up near the palate, vibrate your vocal cords; it sounds like sh but “fuller”.', picture: 'Like a newly sprouting plant, or the morning sun: “ri”' } } },
};

// Teaching groups: shown together on one 看一看 page
const INITIAL_GROUPS = {
  bpmf: { letters: ['b', 'p', 'm', 'f'], place: '嘴唇音', color: C.lips,
    tip: '这四个声母都用嘴唇发音。读的时候加上 o：bo、po、mo、fo。',
    i18n: { tr: { place: 'Dudak sesleri', tip: 'Bu dört ünsüz dudaklarla söylenir. Okurken o ekleyin: bo, po, mo, fo.' }, en: { place: 'Lip sounds', tip: 'These four initials are made with the lips. Add o when reading: bo, po, mo, fo.' } } },
  dtnl: { letters: ['d', 't', 'n', 'l'], place: '舌尖音', color: C.tip,
    tip: '这四个声母都用舌尖碰上牙床。读的时候加上 e：de、te、ne、le。',
    i18n: { tr: { place: 'Tongue-tip sounds', tip: 'These four initials use the tongue tip on the upper gum. Add e when reading: de, te, ne, le.' }, en: { place: 'Tongue-tip sounds', tip: 'These four initials use the tongue tip against the upper gum. Add e when reading: de, te, ne, le.' } } },
  gkh: { letters: ['g', 'k', 'h'], place: '舌根音', color: C.root,
    tip: '这三个声母都用舌头后面发音。读的时候加上 e：ge、ke、he。',
    i18n: { tr: { place: 'Dil kökü sesleri', tip: 'Bu üç ünsüz dilin arkasıyla söylenir. Okurken e ekleyin: ge, ke, he.' }, en: { place: 'Back-of-tongue sounds', tip: 'These three initials are made with the back of the tongue. Add e when reading: ge, ke, he.' } } },
  jqx: { letters: ['j', 'q', 'x'], place: '舌面音', color: C.face,
    tip: '这三个声母都用舌面发音。读的时候加上 i：ji、qi、xi。',
    note: '小规则：j q x 和 ü 拼的时候，ü 上的两点要去掉：ju、qu、xu。',
    i18n: { tr: { place: 'Dil sırtı sesleri', tip: 'Bu üç ünsüz dil sırtıyla söylenir. Okurken i ekleyin: ji, qi, xi.', note: 'Küçük kural: j q x ile ü birleşince ü’nün iki noktası kalkar: ju, qu, xu.' }, en: { place: 'Tongue-body sounds', tip: 'These three initials are made with the tongue body. Add i when reading: ji, qi, xi.', note: 'Little rule: when j q x combine with ü, drop the two dots: ju, qu, xu.' } } },
  zcs: { letters: ['z', 'c', 's'], place: '平舌音', color: C.flat,
    tip: '舌头平平地伸着，舌尖碰上牙背。读的时候加上 i：zi、ci、si。',
    i18n: { tr: { place: 'Düz dil sesleri', tip: 'Dil düz uzansın, ucu üst dişlerin arkasına değsin. Okurken i ekleyin: zi, ci, si.' }, en: { place: 'Flat-tongue sounds', tip: 'Stretch the tongue flat, tip against the back of the upper teeth. Add i when reading: zi, ci, si.' } } },
  zhchshr: { letters: ['zh', 'ch', 'sh', 'r'], place: '翘舌音', color: C.curl,
    tip: '舌尖要翘起来！读的时候加上 i：zhi、chi、shi、ri。',
    i18n: { tr: { place: 'Kıvrık dil sesleri', tip: 'Dil ucu yukarı kıvrılmalı! Okurken i ekleyin: zhi, chi, shi, ri.' }, en: { place: 'Curled-tongue sounds', tip: 'Curl your tongue tip up! Add i when reading: zhi, chi, shi, ri.' } } },
};

// 有气 / 无气: the paper-strip experiment
const ASPIR = {
  title: '纸条实验：气流有多强？',
  how: '把一张小纸条放在嘴巴前面。读送气的声母，纸条会被吹起来；读不送气的声母，纸条几乎不动。也可以把手心放在嘴前感觉一下。',
  weak: '不送气 · 气流弱',
  strong: '送气 · 气流强',
  key: '口型一样，只差气流：左边轻轻地，右边用力“噗”出一股气。',
  i18n: {
    tr: {
      title: 'Kağıt şerit deneyi: hava ne kadar güçlü?',
      how: 'Ağzınızın önüne küçük bir kağıt şerit koyun. Aspiralı ünsüzü okuyunca kağıt havalanır; aspirasyonsuzda neredeyse hiç kıpırdamaz. Elinizi de ağzınızın önüne koyup hissedebilirsiniz.',
      weak: 'Aspirasyonsuz · zayıf hava',
      strong: 'Aspiralı · güçlü hava',
      key: 'Ağız şekli aynı, fark sadece havada: soldaki hafif, sağdaki “puf” diye güçlü hava verir.',
    },
    en: {
      title: 'Paper-strip experiment: how strong is the air?',
      how: 'Hold a small paper strip in front of your mouth. Say an aspirated initial and the strip flies up; say an unaspirated one and it barely moves. You can also feel the air on your palm.',
      weak: 'Unaspirated · weak air',
      strong: 'Aspirated · strong air',
      key: 'The mouth shape is the same; only the air differs: the left one is gentle, the right one puffs hard.',
    },
  },
};

// Tips on the listening result page
const INITIALS_COMPARE = {
  sm1: [
    { pair: 'b — p', text: '嘴巴一样；p 送出一股强气流。', i18n: { tr: { text: 'Ağız aynı; p güçlü hava verir.' }, en: { text: 'The mouth is the same; p sends a strong puff of air.' } } },
    { pair: 'd — t', text: '舌尖一样；t 送出一股强气流。', i18n: { tr: { text: 'Dil ucu aynı; t güçlü hava verir.' }, en: { text: 'The tongue tip is the same; t sends a strong puff of air.' } } },
    { pair: 'n — l', text: 'n 声音从鼻子出来；l 声音从舌头两边出来。', i18n: { tr: { text: 'n’de ses burundan; l’de ses dilin iki yanından çıkar.' }, en: { text: 'n lets sound out through the nose; l lets it out along both sides of the tongue.' } } },
  ],
  sm2: [
    { pair: 'g — k', text: '舌根一样；k 送出一股强气流。', i18n: { tr: { text: 'Dil kökü aynı; k güçlü hava verir.' }, en: { text: 'The back of the tongue is the same; k sends a strong puff of air.' } } },
    { pair: 'j — q', text: '舌面一样；q 送出一股强气流。', i18n: { tr: { text: 'Dil sırtı aynı; q güçlü hava verir.' }, en: { text: 'The tongue body is the same; q sends a strong puff of air.' } } },
    { pair: 'h — x', text: 'h 在舌头后面摩擦；x 在舌面前面摩擦。', i18n: { tr: { text: 'h dilin arkasında sürtünür; x dil sırtının önünde sürtünür.' }, en: { text: 'h rubs at the back of the tongue; x rubs at the front of the tongue body.' } } },
  ],
  sm3: [
    { pair: 'z — zh', text: 'z 舌头平平的（平舌）；zh 舌尖翘起来（翘舌）。', i18n: { tr: { text: 'z’de dil düz (düz dil); zh’de dil ucu kıvrık (kıvrık dil).' }, en: { text: 'z uses a flat tongue; zh curls the tongue tip up.' } } },
    { pair: 'c — ch', text: 'c 平舌；ch 翘舌。两个都送气。', i18n: { tr: { text: 'c düz dil; ch kıvrık dil. İkisi de hava verir.' }, en: { text: 'c is flat-tongue; ch is curled-tongue. Both are aspirated.' } } },
    { pair: 's — sh', text: 's 平舌；sh 翘舌。', i18n: { tr: { text: 's düz dil; sh kıvrık dil.' }, en: { text: 's is flat-tongue; sh is curled-tongue.' } } },
  ],
};

const INITIALS_LEAD = '声母站在音节的最前面。认识声母，要看三样：用哪里发音，气流强不强，读的时候加什么韵母。';
const INITIALS_LEAD_I18N = {
  tr: 'Ünsüzler hecenin en başında durur. Bir ünsüzü tanımak için üç şeye bak: nerede söyleniyor, hava güçlü mü, okurken hangi ünlü ekleniyor.',
  en: 'Initials stand at the front of a syllable. To know an initial, look at three things: where it is pronounced, whether the air is strong, and which vowel is added when reading.',
};

return { INITIALS, INITIAL_GROUPS, ASPIR, INITIALS_COMPARE, INITIALS_LEAD, INITIALS_LEAD_I18N };
})();

