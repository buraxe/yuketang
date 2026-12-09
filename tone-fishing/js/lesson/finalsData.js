// 单韵母 (single finals) and 复韵母 (ai ei ao ou). a, o, e follow the class slides (汉语拼音 第一课);
// i, u, ü are written in the same style. The Chinese text stays the source; `i18n`
// carries Turkish and English for the trilingual classroom.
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
    i18n: {
      tr: {
        rhyme: 'Ağzını kocaman aç: a a a',
        mouth: 'Ağzını kocaman aç, dişlerini hizala, ses yüksek ve net olsun!',
        picture: 'Doktor boğazına bakarken “aaa” der gibi.',
        action: 'Öğretmenle birlikte yap: ağzını kocaman aç ve yüksek sesle “aaa” de!',
      },
      en: {
        rhyme: 'Open your mouth wide: a a a',
        mouth: 'Open your mouth wide, keep your teeth aligned, and let the sound ring out!',
        picture: 'Like a doctor checking your throat: “ahh—”',
        action: 'Do it with the teacher: open wide and say “ahh—” loudly!',
      },
    },
  },
  o: {
    repeat: 'o — o — o',
    letter: 'o', syl: 'o', color: '#d98a12',
    rhyme: '圆圆嘴巴 o o o',
    mouth: '嘴巴圆圆拢起来，不要扁扁的，声音响亮传出来！',
    picture: '想象大公鸡打鸣：“喔喔喔”，嘴巴也是圆圆的。',
    action: '大家一起模仿口型，大声读：o — o — o！',
    img: 'mouth_o',
    i18n: {
      tr: {
        rhyme: 'Dudaklar yuvarlak: o o o',
        mouth: 'Dudaklarını yuvarlak ve öne doğru topla, düzleştirme; ses net çıksın!',
        picture: 'Horozun ötüşünü düşün: “ooo”, ağzı da yuvarlak.',
        action: 'Herkes ağız şeklini taklit etsin, yüksek sesle oku: o — o — o!',
      },
      en: {
        rhyme: 'Round your lips: o o o',
        mouth: 'Round and pucker your lips, do not flatten them; let the sound come out clearly!',
        picture: 'Think of a rooster crowing: “oh-oh-oh”, with round lips.',
        action: 'Everyone copy the mouth shape and read aloud: o — o — o!',
      },
    },
  },
  e: {
    repeat: 'e — e — e',
    letter: 'e', syl: 'e', color: '#2f8a52',
    rhyme: '扁扁嘴巴 e e e',
    mouth: '嘴角向两边拉开，像微笑一样，轻轻发出“鹅”的声音。',
    picture: '大白鹅，水中游，身体弯弯像小桥，嘴巴扁扁 e e e！',
    action: '模仿大白鹅的样子，一起读三遍吧！',
    img: 'mouth_e',
    i18n: {
      tr: {
        rhyme: 'Dudaklar yayvan: e e e',
        mouth: 'Ağız kenarlarını yanlara çek, gülümser gibi, yumuşak bir “e” sesi çıkar.',
        picture: 'Beyaz kaz suda yüzüyor, gövdesi köprü gibi kıvrık, ağzı yayvan e e e!',
        action: 'Beyaz kazı taklit et, üç kez birlikte oku!',
      },
      en: {
        rhyme: 'Spread your lips: e e e',
        mouth: 'Pull the corners of your mouth to the sides like a smile and make a soft “e” sound.',
        picture: 'A white goose swimming, its body curved like a bridge, beak flat: e e e!',
        action: 'Copy the white goose and read three times together!',
      },
    },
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
    i18n: {
      tr: {
        rhyme: 'Dişler hizalı: i i i',
        mouth: 'Üst ve alt dişleri hizala, ağız kenarlarını yanlara aç, dil ucu alt dişlere değsin; ses ince ve uzun.',
        picture: 'İnce bir ip gibi, ya da “giysi” anlamındaki 衣 gibi.',
        action: 'Dişlerini hizala, dudaklarını yanlara aç, öğretmenle oku: i — i — i!',
        note: 'i tek başına hece olunca yi (衣) yazılır.',
      },
      en: {
        rhyme: 'Teeth aligned: i i i',
        mouth: 'Align your upper and lower teeth, spread the corners of your mouth, tongue tip behind the lower teeth; keep the sound thin and long.',
        picture: 'Like a thin thread, or the “clothes” character 衣.',
        action: 'Align your teeth, spread your lips, read with the teacher: i — i — i!',
        note: 'When i stands alone as a syllable, write yi (衣).',
      },
    },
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
    i18n: {
      tr: {
        rhyme: 'Dudaklar önde: u u u',
        mouth: 'Dudakları yuvarlak yap ve öne çıkar, küçük bir delik bırak, dil geriye çekilsin.',
        picture: 'Kuzgunun sesi gibi: “uu — uu —”',
        action: 'Dudaklarını mum üfler gibi öne çıkar, oku: u — u — u!',
        note: 'u tek başına hece olunca wu (乌) yazılır.',
      },
      en: {
        rhyme: 'Push your lips forward: u u u',
        mouth: 'Round your lips and push them forward, leaving a small opening, tongue pulled back.',
        picture: 'Like a crow calling: “oo—oo—”',
        action: 'Pucker your lips as if blowing out a candle, read: u — u — u!',
        note: 'When u stands alone as a syllable, write wu (乌).',
      },
    },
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
    i18n: {
      tr: {
        rhyme: 'Dudaklarla ıslık: ü ü ü',
        mouth: 'Önce i de, dil hareket etmesin, sonra dudakları yavaşça yuvarlak yap, ıslık çalar gibi.',
        picture: 'Balığın baloncuk çıkarması gibi: “ü—”',
        action: 'Önce i de, sonra dudaklarını yuvarlak yap, işte ü!',
        note: 'ü tek başına hece olunca yu yazılır, iki nokta kalkar (鱼).',
      },
      en: {
        rhyme: 'Whistle with your lips: ü ü ü',
        mouth: 'Say i first, keep your tongue still, then slowly round your lips as if whistling.',
        picture: 'Like a fish blowing bubbles: “ü—”',
        action: 'Say i, then round your lips, and it becomes ü!',
        note: 'When ü stands alone as a syllable, write yu and drop the two dots (鱼).',
      },
    },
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
    i18n: {
      tr: {
        rhyme: 'Önce a, sonra i: ai ai ai',
        mouth: 'Önce ağzını kocaman açıp a de, sonra ağzını yavaşça yayvanlaştırıp i’ye kay. Ortada durma, tek ses olarak oku.',
        picture: 'Yan yana oturan iki arkadaş: “ay—”',
        action: 'Okurken elini açıp yavaşça kapat: ai — ai — ai!',
      },
      en: {
        rhyme: 'a first, then i: ai ai ai',
        mouth: 'Open wide for a, then slowly flatten your mouth and glide to i. Do not stop in between; read it as one sound.',
        picture: 'Two friends sitting close together: “eye—”',
        action: 'Open your hand and slowly close it while reading: ai — ai — ai!',
      },
    },
  },
  ei: {
    repeat: 'ei — ei — ei',
    letter: 'ei', syl: 'ei', color: '#2f8a52', glide: ['e', 'i'],
    rhyme: '先 e 后 i，ei ei ei',
    mouth: '嘴巴半张开读 e，再滑到 i，嘴角慢慢向两边拉开。',
    picture: '叫住朋友的时候说：“诶——等等我！”',
    action: '读得轻快一点，跟老师读：ei — ei — ei！',
    img: null,
    i18n: {
      tr: {
        rhyme: 'Önce e, sonra i: ei ei ei',
        mouth: 'Ağzın yarı açıkken e de, sonra i’ye kay, ağız kenarları yavaşça yanlara açılsın.',
        picture: 'Arkadaşını çağırırken: “hey— beni bekle!”',
        action: 'Biraz daha hafif oku, öğretmenle: ei — ei — ei!',
      },
      en: {
        rhyme: 'e first, then i: ei ei ei',
        mouth: 'Say e with your mouth half open, then glide to i as the corners of your mouth spread.',
        picture: 'Calling a friend: “hey—wait for me!”',
        action: 'Read it lightly, with the teacher: ei — ei — ei!',
      },
    },
  },
  ao: {
    repeat: 'ao — ao — ao',
    letter: 'ao', syl: 'ao', color: '#d98a12', glide: ['a', 'o'],
    rhyme: '先 a 后 o，ao ao ao',
    mouth: '先张大嘴巴读 a，再把嘴巴慢慢收圆，滑到 o。',
    picture: '小狼在山上叫：“嗷——”',
    action: '嘴巴从大变圆，跟老师读：ao — ao — ao！',
    img: null,
    i18n: {
      tr: {
        rhyme: 'Önce a, sonra o: ao ao ao',
        mouth: 'Önce ağzını kocaman açıp a de, sonra ağzını yavaşça yuvarlak yapıp o’ya kay.',
        picture: 'Dağda uluyan kurt: “aoo—”',
        action: 'Ağız büyükten yuvarlağa geçsin, öğretmenle oku: ao — ao — ao!',
      },
      en: {
        rhyme: 'a first, then o: ao ao ao',
        mouth: 'Open wide for a, then slowly round your mouth and glide to o.',
        picture: 'A wolf howling on a hill: “aoo—”',
        action: 'Let your mouth go from wide to round, read with the teacher: ao — ao — ao!',
      },
    },
  },
  ou: {
    repeat: 'ou — ou — ou',
    letter: 'ou', syl: 'ou', color: '#7a4fb0', glide: ['o', 'u'],
    rhyme: '先 o 后 u，ou ou ou',
    mouth: '先圆圆嘴巴读 o，再把嘴唇往前收小，滑到 u。',
    picture: '海鸥在海边飞：“鸥——”',
    action: '嘴巴从圆变小，跟老师读：ou — ou — ou！',
    img: null,
    i18n: {
      tr: {
        rhyme: 'Önce o, sonra u: ou ou ou',
        mouth: 'Önce yuvarlak ağızla o de, sonra dudakları öne doğru küçültüp u’ya kay.',
        picture: 'Deniz kenarında uçan martı: “ou—”',
        action: 'Ağız yuvarlaktan küçüğe geçsin, öğretmenle oku: ou — ou — ou!',
      },
      en: {
        rhyme: 'o first, then u: ou ou ou',
        mouth: 'Say o with round lips, then shrink your lips forward and glide to u.',
        picture: 'A seagull flying by the sea: “oh—”',
        action: 'Let your mouth go from round to small, read with the teacher: ou — ou — ou!',
      },
    },
  },
};

// Contrast tips shown on the lesson's last listening step.
export const FINALS_COMPARE = {
  aoe: [
    { pair: 'a — o', text: 'a 嘴巴张得最大；o 嘴巴变圆。', i18n: { tr: { text: 'a’da ağız en geniş; o’da ağız yuvarlak.' }, en: { text: 'a opens the mouth widest; o rounds it.' } } },
    { pair: 'o — e', text: 'o 嘴巴是圆的；e 嘴巴是扁的。', i18n: { tr: { text: 'o’da ağız yuvarlak; e’de ağız yayvan.' }, en: { text: 'o is round; e is flat.' } } },
  ],
  iuv: [
    { pair: 'i — ü', text: '舌头的位置一样；i 嘴唇扁，ü 嘴唇圆。', i18n: { tr: { text: 'Dil aynı yerde; i’de dudaklar yayvan, ü’de yuvarlak.' }, en: { text: 'Tongue position is the same; i has flat lips, ü has round lips.' } } },
    { pair: 'u — ü', text: '嘴唇都是圆的；u 舌头往后，ü 舌头往前。', i18n: { tr: { text: 'Dudaklar ikisinde de yuvarlak; u’da dil geride, ü’de dil önde.' }, en: { text: 'Both have round lips; u has the tongue back, ü has it forward.' } } },
  ],
  fu: [
    { pair: 'ai — ei', text: 'ai 开头嘴巴张得大；ei 开头嘴巴只张开一半。', i18n: { tr: { text: 'ai geniş ağızla başlar; ei yarım açık ağızla başlar.' }, en: { text: 'ai starts with a wide mouth; ei starts half open.' } } },
    { pair: 'ao — ou', text: 'ao 从大嘴巴 a 开始；ou 从圆嘴巴 o 开始。', i18n: { tr: { text: 'ao geniş ağızdan a ile başlar; ou yuvarlak o ile başlar.' }, en: { text: 'ao starts from wide a; ou starts from round o.' } } },
  ],
};

export const COMPOUND_LEAD = '两个单韵母手拉手，就变成了复韵母。读的时候从前一个滑到后一个，中间不停，读成一个音。';
export const COMPOUND_LEAD_I18N = {
  tr: 'İki tek ünlü el ele verince birleşik ünlü olur. Okurken birinciden ikinciye kay, ortada durma, tek ses olarak oku.',
  en: 'Two single finals join hands to make a compound final. Glide from the first to the second without stopping, and read it as one sound.',
};

export const SIX_FINALS_SONG = '张大嘴巴 a a a，圆圆嘴巴 o o o，扁扁嘴巴 e e e，牙齿对齐 i i i，嘴巴突出 u u u，嘴吹口哨 ü ü ü。';
export const SIX_FINALS_SONG_I18N = {
  tr: 'Ağzını kocaman aç a a a, dudaklar yuvarlak o o o, dudaklar yayvan e e e, dişler hizalı i i i, dudaklar önde u u u, ıslık gibi ü ü ü.',
  en: 'Open wide a a a, round lips o o o, spread lips e e e, teeth aligned i i i, lips forward u u u, whistle ü ü ü.',
};
