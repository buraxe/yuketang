/* 鱼课堂 — pinyin lesson content and list.
   Loaded by the main HTML in order; do not reorder. */
"use strict";
const __m35 = (() => {
const { getLang, T, text } = __m6;
// Tone content and shared lesson text. Chinese is the source; Turkish and
// English translations keep the classroom usable for every learner.
//
// Tone wording (口诀, gestures, tips, example words) comes from the class slides
// 汉语四声调 · 手势 + 音高线 记忆法. The teaching order and the listening design
// follow research on teaching tones to speakers of non-tonal languages
// (see README → 拼音课堂):
//  · easy → hard: 1st and 4th first, then 2nd and 3rd, then a 2nd/3rd contrast;
//  · listen and recognise before speaking;
//  · describe tones as movement (start, direction, end), not "how high";
//  · sound, drawn contour, colour and hand gesture always show the same thing;
//  · several native voices.


const TONE_SONG_I18N = {
  tr: 'Birinci ton düz, ikinci ton yükselir, üçüncü ton kıvrılır, dördüncü ton düşer!',
  en: 'First tone level, second tone rising, third tone dipping, fourth tone falling!',
};
const TONE_SONG = '一声平、二声扬、三声拐弯、四声降！';
const toneSong = () => text({ tr: TONE_SONG_I18N.tr, en: TONE_SONG_I18N.en, zh: TONE_SONG });

const THREE_STEPS = [
  { name: '看音高线', text: '把声音的高低画成一条线：高音在上面，低音在下面。',
    i18n: { tr: { name: 'Perde çizgisine bak', text: 'Sesin yüksekliğini bir çizgi gibi düşün: tiz ses yukarıda, pes ses aşağıda.' }, en: { name: 'Look at the pitch line', text: 'Draw the height of your voice as a line: high sounds above, low sounds below.' } } },
  { name: '用手比出来', text: '手就是你的音高线：平着划、往上抬、画个勾、往下压。',
    i18n: { tr: { name: 'Elinle göster', text: 'Elin senin perde çizgin: düz çiz, yukarı kaldır, kanca çiz, aşağı bastır.' }, en: { name: 'Show it with your hand', text: 'Your hand is the pitch line: move it flat, lift it, draw a hook, or press it down.' } } },
  { name: '跟着口诀念', text: '一声平、二声扬、三声拐弯、四声降。',
    i18n: { tr: { name: 'Tekerlemeyle oku', text: 'Birinci düz, ikinci yükselir, üçüncü kıvrılır, dördüncü düşer.' }, en: { name: 'Chant the rhyme', text: 'First tone level, second rising, third dipping, fourth falling.' } } },
];

const MINIMAL_MA = [
  { hanzi: '妈', pinyin: 'mā', syl: 'ma', tone: 1, meaning: '妈妈', img: 'meaning_ma1', i18n: { tr: { meaning: 'anne' }, en: { meaning: 'mother' } } },
  { hanzi: '麻', pinyin: 'má', syl: 'ma', tone: 2, meaning: '麻绳', img: 'meaning_ma2', i18n: { tr: { meaning: 'kenevir ipi' }, en: { meaning: 'hemp rope' } } },
  { hanzi: '马', pinyin: 'mǎ', syl: 'ma', tone: 3, meaning: '小马', img: 'meaning_ma3', i18n: { tr: { meaning: 'at' }, en: { meaning: 'horse' } } },
  { hanzi: '骂', pinyin: 'mà', syl: 'ma', tone: 4, meaning: '骂人', img: 'meaning_ma4', i18n: { tr: { meaning: 'azarlamak' }, en: { meaning: 'to scold' } } },
];

// One entry per tone. `path` describes the movement in three parts.
const LESSON_TONES = {
  1: {
    style: '高平',
    rhyme: '一声高高平又平',
    rule: '平：一条直线',
    path: ['从高处开始', '保持不动', '在高处结束'],
    gesture: '手势：手掌抬到最高，水平向右慢慢划过去。',
    picture: '像医生让你张开嘴说“啊——”，声音拉成一条直线。',
    tip: '起头就要高，一直保持住，不要往下掉。',
    words: [
      { hanzi: '妈', pinyin: 'mā', syl: 'ma', meaning: '妈妈', i18n: { tr: { meaning: 'anne' }, en: { meaning: 'mother' } } },
      { hanzi: '天', pinyin: 'tiān', syl: 'tian', meaning: '天空', i18n: { tr: { meaning: 'gökyüzü' }, en: { meaning: 'sky' } } },
      { hanzi: '书', pinyin: 'shū', syl: 'shu', meaning: '书本', i18n: { tr: { meaning: 'kitap' }, en: { meaning: 'book' } } },
      { hanzi: '高', pinyin: 'gāo', syl: 'gao', meaning: '高', i18n: { tr: { meaning: 'yüksek' }, en: { meaning: 'high' } } },
    ],
    i18n: {
      tr: {
        style: 'Yüksek ve düz', rhyme: 'Birinci ton yüksek ve düz', rule: 'Düz: tek çizgi',
        path: ['Yüksekten başla', 'Hareket etme', 'Yüksekte bitir'],
        gesture: 'El: avucunu en yükseğe kaldır, sağa doğru düz bir çizgi çiz.',
        picture: 'Doktor “aaa” derken ses düz bir çizgi gibi uzar.',
        tip: 'Baştan yüksek başla, sonuna kadar koru, düşürme.',
      },
      en: {
        style: 'High level', rhyme: 'First tone: high and level', rule: 'Level: one straight line',
        path: ['Start high', 'Stay level', 'End high'],
        gesture: 'Hand: raise your palm to the top and draw a flat line to the right.',
        picture: 'Like a doctor asking you to say “ahh—”: the voice stretches into a straight line.',
        tip: 'Start high and keep it there; do not let it drop.',
      },
    },
  },
  4: {
    style: '全降',
    rhyme: '四声就像下山坡',
    rule: '降：从上往下',
    path: ['从最高处开始', '一口气往下', '落到最低'],
    gesture: '手势：手掌从最高往下压，一口气压到底。',
    picture: '像生气地说“不！”，或者下命令说“去！”',
    tip: '四声最短最有力，像很肯定地说一句“对！”',
    words: [
      { hanzi: '骂', pinyin: 'mà', syl: 'ma', meaning: '骂人', i18n: { tr: { meaning: 'azarlamak' }, en: { meaning: 'to scold' } } },
      { hanzi: '大', pinyin: 'dà', syl: 'da', meaning: '大', i18n: { tr: { meaning: 'büyük' }, en: { meaning: 'big' } } },
      { hanzi: '去', pinyin: 'qù', syl: 'qu', meaning: '去', i18n: { tr: { meaning: 'gitmek' }, en: { meaning: 'to go' } } },
      { hanzi: '是', pinyin: 'shì', syl: 'shi', meaning: '是', i18n: { tr: { meaning: 'olmak' }, en: { meaning: 'to be' } } },
    ],
    i18n: {
      tr: {
        style: 'Tam düşen', rhyme: 'Dördüncü ton yamaçtan iner', rule: 'Düşen: yukarıdan aşağı',
        path: ['En yüksekten başla', 'Tek nefeste in', 'En alta in'],
        gesture: 'El: avucunu en yüksekten aşağı bastır, tek nefeste en alta indir.',
        picture: 'Kızgınca “hayır!” demek ya da emir verir gibi “git!” demek.',
        tip: 'En kısa ve en güçlü ton; kendinden emin “evet!” der gibi.',
      },
      en: {
        style: 'Full fall', rhyme: 'Fourth tone: down the hill', rule: 'Fall: from top to bottom',
        path: ['Start at the top', 'Fall in one breath', 'Land at the bottom'],
        gesture: 'Hand: press your palm down from the top all the way to the bottom.',
        picture: 'Like saying “no!” angrily, or giving an order: “go!”',
        tip: 'The shortest, strongest tone; like a firm “yes!”',
      },
    },
  },
  2: {
    style: '上升',
    rhyme: '二声就像上山坡',
    rule: '扬：一路往上',
    path: ['从中间开始', '一路往上', '在高处结束'],
    gesture: '手势：手掌从中间往上抬，一边抬一边读。',
    picture: '像惊讶地问“啊？”或者“什么？”',
    tip: '像问问题那样，声音一路往上走，不要往下滑。',
    words: [
      { hanzi: '麻', pinyin: 'má', syl: 'ma', meaning: '麻绳', i18n: { tr: { meaning: 'kenevir' }, en: { meaning: 'hemp' } } },
      { hanzi: '鱼', pinyin: 'yú', syl: 'yu', meaning: '鱼', i18n: { tr: { meaning: 'balık' }, en: { meaning: 'fish' } } },
      { hanzi: '茶', pinyin: 'chá', syl: 'cha', meaning: '茶', i18n: { tr: { meaning: 'çay' }, en: { meaning: 'tea' } } },
      { hanzi: '人', pinyin: 'rén', syl: 'ren', meaning: '人', i18n: { tr: { meaning: 'insan' }, en: { meaning: 'person' } } },
    ],
    i18n: {
      tr: {
        style: 'Yükselen', rhyme: 'İkinci ton yamaçtan çıkar', rule: 'Yükselen: hep yukarı',
        path: ['Ortadan başla', 'Hep yukarı', 'Yüksekte bitir'],
        gesture: 'El: avucunu ortadan yukarı kaldır, okurken yükselt.',
        picture: 'Şaşkınca “ha?” ya da “ne?” demek gibi.',
        tip: 'Soru sorar gibi sesi hep yukarı götür; aşağı kaydırma.',
      },
      en: {
        style: 'Rising', rhyme: 'Second tone: up the hill', rule: 'Rise: all the way up',
        path: ['Start in the middle', 'Rise all the way', 'End high'],
        gesture: 'Hand: lift your palm from the middle upwards as you read.',
        picture: 'Like asking in surprise: “huh?” or “what?”',
        tip: 'Like asking a question: let the voice rise all the way; do not slide down.',
      },
    },
  },
  3: {
    style: '降升',
    rhyme: '三声下坡又上坡',
    rule: '拐弯：先下后上',
    path: ['从偏低处开始', '沉到最低，停一下', '再抬起来'],
    gesture: '手势：手掌先往下压，再往上抬，划出一个勾。',
    picture: '像拖长声音、有点怀疑地说“哦——？”',
    tip: '单独读一个字时要读完整：先下去，再上来。最要紧的是先沉到最低。',
    words: [
      { hanzi: '马', pinyin: 'mǎ', syl: 'ma', meaning: '马', i18n: { tr: { meaning: 'at' }, en: { meaning: 'horse' } } },
      { hanzi: '好', pinyin: 'hǎo', syl: 'hao', meaning: '好', i18n: { tr: { meaning: 'iyi' }, en: { meaning: 'good' } } },
      { hanzi: '五', pinyin: 'wǔ', syl: 'wu', meaning: '五', i18n: { tr: { meaning: 'beş' }, en: { meaning: 'five' } } },
      { hanzi: '水', pinyin: 'shuǐ', syl: 'shui', meaning: '水', i18n: { tr: { meaning: 'su' }, en: { meaning: 'water' } } },
    ],
    i18n: {
      tr: {
        style: 'İnip yükselen', rhyme: 'Üçüncü ton iner sonra çıkar', rule: 'Kıvrım: önce in, sonra çık',
        path: ['Alçaktan başla', 'En alta in, dur', 'Yeniden yüksel'],
        gesture: 'El: önce aşağı bastır, sonra yukarı kaldır; bir kanca çiz.',
        picture: 'Sesi uzatarak, biraz kuşkuyla “ööö?” demek gibi.',
        tip: 'Tek hece okurken tam oku: önce in, sonra çık. En önemlisi en alta inmek.',
      },
      en: {
        style: 'Dipping', rhyme: 'Third tone: down then up', rule: 'Dip: first down, then up',
        path: ['Start low', 'Sink to the bottom and pause', 'Rise again'],
        gesture: 'Hand: press down first, then lift up, drawing a hook.',
        picture: 'Like a drawn-out, slightly doubtful “ohh—?”',
        tip: 'For a single character, do the whole shape: down first, then up. The key is to sink low first.',
      },
    },
  },
};

const COMPARE_23 = {
  title: '二声一直往上，三声先下再上',
  points: [
    { tone: 2, text: '第二声：从中间一直往上走，不回头。', gesture: '手势：手一直往上抬，中间不停。', word: { hanzi: '麻', pinyin: 'má', syl: 'ma' },
      i18n: { tr: { text: 'İkinci ton: ortadan hep yukarı çıkar, geri dönmez.', gesture: 'El: hep yukarı kaldır, ortada durma.' }, en: { text: 'Second tone: rise from the middle without turning back.', gesture: 'Hand: keep lifting; do not stop in the middle.' } } },
    { tone: 3, text: '第三声：先往下走，再往上走，拐一个弯。', gesture: '手势：手先往下，再往上，画个勾。', word: { hanzi: '马', pinyin: 'mǎ', syl: 'ma' },
      i18n: { tr: { text: 'Üçüncü ton: önce aşağı, sonra yukarı; bir kıvrım yapar.', gesture: 'El: önce aşağı, sonra yukarı; kanca çiz.' }, en: { text: 'Third tone: go down first, then up; it makes a dip.', gesture: 'Hand: down first, then up; draw a hook.' } } },
  ],
  key: '区别在开头：往上，还是往下？',
  task: '课堂小任务：请一位同学读“麻”或“马”，其他同学用手势判断是第几声。',
  i18n: {
    tr: {
      title: 'İkinci ton hep yukarı, üçüncü ton önce iner sonra çıkar',
      key: 'Fark başlangıçta: yukarı mı, aşağı mı?',
      task: 'Sınıf görevi: bir arkadaş “麻” ya da “马” okusun, diğerleri el hareketiyle kaçıncı ton olduğunu göstersin.',
    },
    en: {
      title: 'Second tone rises; third tone dips then rises',
      key: 'The difference is at the start: up, or down?',
      task: 'Class task: one student reads “麻” or “马”; the others show the tone number with a hand gesture.',
    },
  },
};

const DAILY_PRACTICE = {
  title: '每天 5 分钟练法',
  steps: [
    { name: '听 1 分钟', text: '听老师或录音读四个声调，心里跟着画那条线。' },
    { name: '比 2 分钟', text: '边比手势边读：妈、麻、马、骂，每个读三遍。' },
    { name: '录 2 分钟', text: '录下自己的声音，回听时和手势对一对。' },
  ],
  homework: '今天的作业：用手机录下 妈、麻、马、骂 四个词，明天读给同学听。',
  motto: '声音有高低，意思就不同。看得见 · 比得出 · 念得准。',
  i18n: {
    tr: {
      title: 'Her gün 5 dakikalık çalışma',
      steps: [
        { name: '1 dakika dinle', text: 'Öğretmenin ya da kaydın dört tonu okuyuşunu dinle; içinden çizgiyi çiz.' },
        { name: '2 dakika karşılaştır', text: 'El hareketiyle birlikte oku: 妈, 麻, 马, 骂; her birini üç kez.' },
        { name: '2 dakika kaydet', text: 'Sesini kaydet; geri dinlerken el hareketinle karşılaştır.' },
      ],
      homework: 'Bugünün ödevi: 妈, 麻, 马, 骂 sözlerini telefonla kaydet, yarın arkadaşlarına oku.',
      motto: 'Sesin yüksekliği değişince anlam da değişir. Gör · göster · doğru oku.',
    },
    en: {
      title: 'A 5-minute daily routine',
      steps: [
        { name: 'Listen for 1 minute', text: 'Listen to the teacher or a recording read the four tones; draw the line in your mind.' },
        { name: 'Compare for 2 minutes', text: 'Read with hand gestures: 妈, 麻, 马, 骂, three times each.' },
        { name: 'Record for 2 minutes', text: 'Record yourself and compare the playback with your hand gesture.' },
      ],
      homework: 'Today’s homework: record 妈, 麻, 马, 骂 on your phone and read them to a classmate tomorrow.',
      motto: 'Different pitch, different meaning. See it · show it · say it right.',
    },
  },
};

const CN = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二', '十三', '十四', '十五'];

const ZH_TEXT = {
  stepN: (n) => `第${CN[n] || n}步`,
  lessonN: (n) => `第${CN[n] || n}课`,
  listenAgain: '再听一次',
  hearWord: '听发音',
  examples: '例字（点一下，听不同的人读）',
  next: '下一步',
  begin: '开始学习',
  backToList: '返回课程列表',
  watchHint: '一边听，一边看手怎么走，也用你的手跟着画。',
  listenPrompt: '听一听，是哪个声调？',
  listenPromptPair: '听一听，是第二声还是第三声？',
  listenPromptFinal: '听一听，是哪个韵母？',
  itemN: (i, n) => `第 ${i} / ${n} 题`,
  right: '对了！',
  wrongWas: (name) => `这是${name}。`,
  nextItem: '下一题',
  scoreLine: (a, n) => `答对 ${a} / ${n} 题`,
  scoreGood: '很好！你已经能听出来了。',
  scoreLow: '还不太稳。再听一组，会更清楚。',
  moreSet: '再练一组',
  goOn: '继续',
  repeatTitle: '跟读：听一遍，跟着读三遍',
  hearFinal: '听一听',
  hearThree: '听三遍，跟着读',
  micOn: '正在听……（按一下关闭麦克风）',
  micOff: '按一下，打开麦克风',
  micOffHint: '先打开麦克风，再读。',
  sayThis: '说一说：读出这个字',
  sayGesture: '边说边用手画声调。',
  passed: '读对了！',
  passedDetail: (name) => `你已经掌握了${name}。`,
  practiceMore: '再练一个字',
  changeWord: '换一个字',
  skipStep: '跳过这一步',
  soundsLike: (name) => `听起来像${name}。`,
  listenModel: '听正确发音',
  seqPrompt: '跟着读一读：一个一个读',
  seqPairs: '说一说：先读第二声，再读第三声',
  seqCheck: '过关挑战：读一读 妈、麻、马、骂',
  seqCheckRule: '四个里读对三个就过关！',
  seqResult: (a, n) => `读对 ${a} / ${n} 个`,
  seqPass: '过关了！',
  seqRetry: '再读一遍',
  movedOn: '没关系，先读下一个。',
  doneTitle: (title) => `${title} · 完成！`,
  doneListen: (a, n) => `听力练习：答对 ${a} / ${n} 题`,
  doneSpeak: (a, n) => `朗读练习：读对 ${a} / ${n} 个`,
  doneSkipped: (names) => `${names}还可以多练习。`,
  startGame: '去钓鱼',
  again: '再学一遍',
  nextLesson: (title) => `下一课：${title}`,
};

const TR_TEXT = {
  stepN: (n) => `Adım ${n}`,
  lessonN: (n) => `Ders ${n}`,
  listenAgain: 'Yeniden dinle',
  hearWord: 'Sesi dinle',
  examples: 'Örnekler (farklı kişileri dinlemek için dokun)',
  next: 'Sonraki adım',
  begin: 'Derse başla',
  backToList: 'Ders listesine dön',
  watchHint: 'Dinlerken elin nasıl hareket ettiğine bak; kendi elinle de çiz.',
  listenPrompt: 'Dinle: hangi ton?',
  listenPromptPair: 'Dinle: ikinci ton mu, üçüncü ton mu?',
  listenPromptFinal: 'Dinle: hangi ünlü?',
  itemN: (i, n) => `Soru ${i} / ${n}`,
  right: 'Doğru!',
  wrongWas: (name) => `Bu ${name}.`,
  nextItem: 'Sonraki soru',
  scoreLine: (a, n) => `${n} sorudan ${a} doğru`,
  scoreGood: 'Harika! Artık duyabiliyorsun.',
  scoreLow: 'Henüz tam oturmadı. Bir grup daha dinle, daha net olacak.',
  moreSet: 'Bir grup daha çalış',
  goOn: 'Devam',
  repeatTitle: 'Tekrar: bir kez dinle, üç kez birlikte oku',
  hearFinal: 'Dinle',
  hearThree: 'Üç kez dinle, birlikte oku',
  micOn: 'Dinliyor… (kapatmak için dokun)',
  micOff: 'Açmak için dokun',
  micOffHint: 'Önce mikrofonu aç, sonra oku.',
  sayThis: 'Konuş: bu karakteri oku',
  sayGesture: 'Okurken elinle tonu çiz.',
  passed: 'Doğru okudun!',
  passedDetail: (name) => `${name} artık sende.`,
  practiceMore: 'Bir karakter daha',
  changeWord: 'Başka karakter',
  skipStep: 'Bu adımı atla',
  soundsLike: (name) => `${name} gibi duyuluyor.`,
  listenModel: 'Doğru telaffuzu dinle',
  seqPrompt: 'Birlikte oku: tek tek oku',
  seqPairs: 'Konuş: önce ikinci ton, sonra üçüncü ton',
  seqCheck: 'Geçme sınavı: 妈, 麻, 马, 骂 oku',
  seqCheckRule: 'Dörtten üçü doğruysa geçtin!',
  seqResult: (a, n) => `${n} heceden ${a} doğru`,
  seqPass: 'Geçtin!',
  seqRetry: 'Bir daha oku',
  movedOn: 'Sorun değil, sonrakine geç.',
  doneTitle: (title) => `${title} · Tamamlandı!`,
  doneListen: (a, n) => `Dinleme: ${n} sorudan ${a} doğru`,
  doneSpeak: (a, n) => `Okuma: ${n} heceden ${a} doğru`,
  doneSkipped: (names) => `${names} için biraz daha çalışabilirsin.`,
  startGame: 'Balık tutmaya git',
  again: 'Dersi tekrar çalış',
  nextLesson: (title) => `Sonraki ders: ${title}`,
};

const EN_TEXT = {
  stepN: (n) => `Step ${n}`,
  lessonN: (n) => `Lesson ${n}`,
  listenAgain: 'Listen again',
  hearWord: 'Hear it',
  examples: 'Examples (tap to hear different speakers)',
  next: 'Next step',
  begin: 'Start lesson',
  backToList: 'Back to lessons',
  watchHint: 'Listen and watch the hand; draw along with your own hand.',
  listenPrompt: 'Listen: which tone is it?',
  listenPromptPair: 'Listen: second tone or third tone?',
  listenPromptFinal: 'Listen: which final is it?',
  itemN: (i, n) => `Question ${i} / ${n}`,
  right: 'Correct!',
  wrongWas: (name) => `That was ${name}.`,
  nextItem: 'Next question',
  scoreLine: (a, n) => `${a} / ${n} correct`,
  scoreGood: 'Great! You can hear it now.',
  scoreLow: 'Not quite settled. Try another set; it will get clearer.',
  moreSet: 'Practice another set',
  goOn: 'Continue',
  repeatTitle: 'Repeat: listen once, then read three times',
  hearFinal: 'Listen',
  hearThree: 'Listen three times and repeat',
  micOn: 'Listening… (tap to turn off)',
  micOff: 'Tap to turn on the microphone',
  micOffHint: 'Turn on the microphone first, then read.',
  sayThis: 'Speak: read this character',
  sayGesture: 'Draw the tone with your hand as you speak.',
  passed: 'You read it correctly!',
  passedDetail: (name) => `You have got ${name}.`,
  practiceMore: 'Practice another character',
  changeWord: 'Change character',
  skipStep: 'Skip this step',
  soundsLike: (name) => `It sounds like ${name}.`,
  listenModel: 'Hear the correct reading',
  seqPrompt: 'Read along: one at a time',
  seqPairs: 'Speak: second tone first, then third tone',
  seqCheck: 'Pass challenge: read 妈, 麻, 马, 骂',
  seqCheckRule: 'Three out of four correct passes!',
  seqResult: (a, n) => `${a} / ${n} correct`,
  seqPass: 'Passed!',
  seqRetry: 'Read it again',
  movedOn: 'No problem, move on to the next one.',
  doneTitle: (title) => `${title} · Complete!`,
  doneListen: (a, n) => `Listening: ${a} / ${n} correct`,
  doneSpeak: (a, n) => `Reading: ${a} / ${n} correct`,
  doneSkipped: (names) => `You can practice ${names} some more.`,
  startGame: 'Go fishing',
  again: 'Study again',
  nextLesson: (title) => `Next lesson: ${title}`,
};

const TEXT_DICTS = { tr: TR_TEXT, en: EN_TEXT, zh: ZH_TEXT };

const LESSON_TEXT = new Proxy({}, {
  get(_, key) {
    const d = TEXT_DICTS[getLang()] || ZH_TEXT;
    return d[key] != null ? d[key] : ZH_TEXT[key];
  },
});

// Short movement descriptions used in listening feedback (the slides' song).
const MOVES = {
  zh: { 1: '一声平：高高平又平', 2: '二声扬：像上山坡', 3: '三声拐弯：下坡又上坡', 4: '四声降：像下山坡' },
  tr: { 1: 'Birinci ton düz: yüksek ve düz', 2: 'İkinci ton yükselir: yamaç gibi', 3: 'Üçüncü ton kıvrılır: iner ve çıkar', 4: 'Dördüncü ton düşer: yamaçtan iner' },
  en: { 1: 'First tone level: high and flat', 2: 'Second tone rising: like a hill', 3: 'Third tone dipping: down then up', 4: 'Fourth tone falling: down the hill' },
};
const TONE_MOVES = new Proxy({}, {
  get(_, key) { return (MOVES[getLang()] || MOVES.zh)[key]; },
});

const TONE_MOVES_I18N = MOVES;

return { TONE_SONG_I18N, TONE_SONG, toneSong, THREE_STEPS, MINIMAL_MA, LESSON_TONES, COMPARE_23, DAILY_PRACTICE, LESSON_TEXT, TONE_MOVES, TONE_MOVES_I18N };
})();

const __m36 = (() => {

// 单韵母 (single finals) and 复韵母 (ai ei ao ou). a, o, e follow the class slides (汉语拼音 第一课);
// i, u, ü are written in the same style. The Chinese text stays the source; `i18n`
// carries Turkish and English for the trilingual classroom.
//
// syl: how the final is written as a syllable on its own (and how recordings are named).
// repeat: the 跟读 line (read three times after the model).
// Tones are taught separately (四个声调), so nothing here uses tone marks.

const FINALS = {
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
const FINALS_COMPARE = {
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

const COMPOUND_LEAD = '两个单韵母手拉手，就变成了复韵母。读的时候从前一个滑到后一个，中间不停，读成一个音。';
const COMPOUND_LEAD_I18N = {
  tr: 'İki tek ünlü el ele verince birleşik ünlü olur. Okurken birinciden ikinciye kay, ortada durma, tek ses olarak oku.',
  en: 'Two single finals join hands to make a compound final. Glide from the first to the second without stopping, and read it as one sound.',
};

const SIX_FINALS_SONG = '张大嘴巴 a a a，圆圆嘴巴 o o o，扁扁嘴巴 e e e，牙齿对齐 i i i，嘴巴突出 u u u，嘴吹口哨 ü ü ü。';
const SIX_FINALS_SONG_I18N = {
  tr: 'Ağzını kocaman aç a a a, dudaklar yuvarlak o o o, dudaklar yayvan e e e, dişler hizalı i i i, dudaklar önde u u u, ıslık gibi ü ü ü.',
  en: 'Open wide a a a, round lips o o o, spread lips e e e, teeth aligned i i i, lips forward u u u, whistle ü ü ü.',
};

return { FINALS, FINALS_COMPARE, COMPOUND_LEAD, COMPOUND_LEAD_I18N, SIX_FINALS_SONG, SIX_FINALS_SONG_I18N };
})();

const __m34 = (() => {
const { MINIMAL_MA } = __m35;
const { COMPOUND_LEAD } = __m36;
const { getLang, pick, T } = __m6;
const { TONES } = __m5;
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
//   aspir      有气/无气: paper-strip demo → 听一听 which one
//   pickFinal is also used for initials (keys of INITIALS)





const GROUPS = [
  { id: 'finals', name: '单韵母', desc: '先学会六个单韵母的口型和读音。',
    i18n: { tr: { name: 'Tek ünlüler', desc: 'Önce altı tek ünlünün ağız şeklini ve okunuşunu öğren.' }, en: { name: 'Single finals', desc: 'First learn the mouth shapes and sounds of the six single finals.' } } },
  { id: 'tones', name: '声调', desc: '用“音高线 + 手势 + 口诀”学会四个声调。',
    i18n: { tr: { name: 'Tonlar', desc: 'Dört tonu “perde çizgisi + el hareketi + tekerleme” ile öğren.' }, en: { name: 'Tones', desc: 'Learn the four tones with “pitch line + hand gesture + rhyme”.' } } },
  { id: 'initials', name: '声母', desc: '看发音部位，听气流强弱：b 和 p 怎么分？z 和 zh 怎么分？',
    i18n: { tr: { name: 'Ünsüzler', desc: 'Söyleniş yerine bak, havanın gücünü dinle: b ile p nasıl ayrılır? z ile zh nasıl ayrılır?' }, en: { name: 'Initials', desc: 'Look at where the sound is made and listen to the airflow: how do b and p differ? z and zh?' } } },
  { id: 'compound', name: '复韵母', desc: '两个单韵母手拉手：ai ei ao ou。',
    i18n: { tr: { name: 'Birleşik ünlüler', desc: 'İki tek ünlü el ele: ai ei ao ou.' }, en: { name: 'Compound finals', desc: 'Two single finals join hands: ai ei ao ou.' } } },
  { id: 'review', name: '复习', desc: '听一听，比一比，把学过的放在一起练。',
    i18n: { tr: { name: 'Tekrar', desc: 'Dinle, karşılaştır; öğrendiklerini birlikte çalış.' }, en: { name: 'Review', desc: 'Listen, compare, and practice everything you have learned together.' } } },
];

const pair = (h2, p2, h3, p3, syl) => [
  { hanzi: h2, pinyin: p2, syl, tone: 2 },
  { hanzi: h3, pinyin: p3, syl, tone: 3 },
];

const LESSONS = [
  {
    id: 'aoe', group: 'finals', title: '单韵母 a o e',
    short: 'a o e',
    desc: '张大嘴巴 a a a，圆圆嘴巴 o o o，扁扁嘴巴 e e e。',
    intro: { type: 'finals', finals: ['a', 'o', 'e'], lead: '今天认识三个单韵母朋友：a、o、e。看口型，听声音，再跟着读。声调以后再学。' },
    i18n: {
      tr: {
        title: 'Tek ünlüler a o e', desc: 'Ağzını kocaman aç a a a, dudaklar yuvarlak o o o, dudaklar yayvan e e e.',
        lead: 'Bugün üç tek ünlüyle tanışıyoruz: a, o, e. Ağız şekline bak, sesi dinle, sonra birlikte oku. Tonlar daha sonra.',
      },
      en: {
        title: 'Single finals a o e', desc: 'Open wide a a a, round lips o o o, spread lips e e e.',
        lead: 'Today we meet three single finals: a, o, e. Look at the mouth shape, listen, then read along. Tones come later.',
      },
    },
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
    i18n: {
      tr: {
        title: 'Tek ünlüler i u ü', desc: 'Dişler hizalı i i i, dudaklar önde u u u, ıslık gibi ü ü ü.',
        lead: 'Üç tek ünlüyle daha tanış: i, u, ü. Tek başına hece olunca yi, wu, yu yazılır.',
      },
      en: {
        title: 'Single finals i u ü', desc: 'Teeth aligned i i i, lips forward u u u, whistle ü ü ü.',
        lead: 'Meet three more single finals: i, u, ü. When they stand alone as syllables, write yi, wu, yu.',
      },
    },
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
    i18n: {
      tr: { title: 'Dört ton', desc: 'Birinci düz, ikinci yükselir, üçüncü kıvrılır, dördüncü düşer. Önce kolayı, sonra zoru öğren.' },
      en: { title: 'Four tones', desc: 'First level, second rising, third dipping, fourth falling. Learn the easy ones first.' },
    },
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
    i18n: {
      tr: { title: 'İkinci ve üçüncü ton', short: 'İkinci · üçüncü', desc: 'En çok karışan iki ton: ikinci hep yukarı, üçüncü önce iner sonra çıkar.' },
      en: { title: 'Second and third tones', short: 'Second · third', desc: 'The two most confusing tones: the second rises, the third dips then rises.' },
    },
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
    i18n: {
      tr: {
        title: 'Ünsüzler b p m f d t n l', short: 'b p m f · d t n l',
        desc: 'Dudak ve dil ucu sesleri. b ile p, d ile t: ağız aynı, hava farklı.',
      },
      en: {
        title: 'Initials b p m f d t n l', short: 'b p m f · d t n l',
        desc: 'Lip and tongue-tip sounds. b and p, d and t: same mouth shape, different airflow.',
      },
    },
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
    i18n: {
      tr: {
        title: 'Ünsüzler g k h j q x', short: 'g k h · j q x',
        desc: 'Dil kökü ve dil sırtı sesleri. g ile k, j ile q: biri hafif, biri havayla.',
      },
      en: {
        title: 'Initials g k h j q x', short: 'g k h · j q x',
        desc: 'Back-of-tongue and tongue-body sounds. g and k, j and q: one light, one aspirated.',
      },
    },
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
    i18n: {
      tr: {
        title: 'Ünsüzler z c s zh ch sh r', short: 'Düz · kıvrık dil',
        desc: 'Düz ve kıvrık dil sesleri. z c s dil düz, zh ch sh r dil ucu yukarı kıvrık.',
      },
      en: {
        title: 'Initials z c s zh ch sh r', short: 'Flat · curled tongue',
        desc: 'Flat-tongue and curled-tongue sounds. z c s keep the tongue flat; zh ch sh r curl the tip up.',
      },
    },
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
    i18n: {
      tr: { title: 'Birleşik ünlüler ai ei ao ou', desc: 'Bir ünlüden diğerine kay, tek ses olarak oku.' },
      en: { title: 'Compound finals ai ei ao ou', desc: 'Glide from one final to the next and read it as one sound.' },
    },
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
    i18n: {
      tr: { title: 'Genel alıştırma', short: 'Ünlü + ton', desc: 'Altı tek ünlü, dört ton; farklı kişileri dinle, hepsini duyabiliyor musun?' },
      en: { title: 'Mixed practice', short: 'Finals + tones', desc: 'Six single finals and four tones, read by different speakers. Can you hear them all?' },
    },
    steps: [
      { id: 'pick6', kind: 'pickFinal', finals: ['a', 'o', 'e', 'i', 'u', 'ü'], n: 8, label: '听韵母', plain1: true },
      { id: 'mix', kind: 'mix', label: '听声调', listen: { tones: [1, 2, 3, 4], n: 8 } },
      { id: 'check', kind: 'check', label: '过关', words: MINIMAL_MA, need: 3 },
    ],
  },
];

/** Lessons with a speaking part need the microphone; the others only play sounds. */
const needsMic = (lesson) => lesson.steps.some((s) => ['tone', 'contrast', 'check'].includes(s.kind));

/** The fish each lesson earns for the collection (see ui/species.js). */
const LESSON_FISH = { aoe: 'goldfish', iuv: 'koi', tones: 'clown', t23: 'angel', sm1: 'puffer', sm2: 'betta', sm3: 'flatfish', fu: 'lantern', review: 'carp' };

const lessonById = (id) => LESSONS.find((l) => l.id === id);

/** Lesson title in the current language. */
const lessonTitle = (lesson) => pick(lesson, 'title');

/** Step label: generic labels are translated; tone steps use the tone name. */
const STEP_LABELS = {
  zh: { '听一听': '听一听', '比一比': '比一比', '听和读': '听和读', '过关': '过关', '听韵母': '听韵母', '听声调': '听声调', '有气无气': '有气无气' },
  tr: { '听一听': 'Dinle', '比一比': 'Karşılaştır', '听和读': 'Dinle ve oku', '过关': 'Geçme', '听韵母': 'Ünlüleri dinle', '听声调': 'Tonları dinle', '有气无气': 'Havalı · havasız' },
  en: { '听一听': 'Listen', '比一比': 'Compare', '听和读': 'Listen & read', '过关': 'Pass', '听韵母': 'Hear finals', '听声调': 'Hear tones', '有气无气': 'Aspirated · unaspirated' },
};
function stepLabel(step) {
  if (step && step.tone) return TONES[step.tone].name;
  const dict = STEP_LABELS[getLang()] || STEP_LABELS.zh;
  return dict[step && step.label] || (step ? step.label : '');
}

/** Group name/description in the current language. */
const groupName = (g) => pick(g, 'name');
const groupDesc = (g) => pick(g, 'desc');
const stepLabelOf = stepLabel;

return { GROUPS, LESSONS, needsMic, LESSON_FISH, lessonById, lessonTitle, stepLabel, groupName, groupDesc, stepLabelOf };
})();

