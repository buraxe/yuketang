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

import { getLang, T, text } from '../data/i18n.js';

export const TONE_SONG_I18N = {
  tr: 'Birinci ton düz, ikinci ton yükselir, üçüncü ton kıvrılır, dördüncü ton düşer!',
  en: 'First tone level, second tone rising, third tone dipping, fourth tone falling!',
};
export const TONE_SONG = '一声平、二声扬、三声拐弯、四声降！';
export const toneSong = () => text({ tr: TONE_SONG_I18N.tr, en: TONE_SONG_I18N.en, zh: TONE_SONG });

export const THREE_STEPS = [
  { name: '看音高线', text: '把声音的高低画成一条线：高音在上面，低音在下面。',
    i18n: { tr: { name: 'Perde çizgisine bak', text: 'Sesin yüksekliğini bir çizgi gibi düşün: tiz ses yukarıda, pes ses aşağıda.' }, en: { name: 'Look at the pitch line', text: 'Draw the height of your voice as a line: high sounds above, low sounds below.' } } },
  { name: '用手比出来', text: '手就是你的音高线：平着划、往上抬、画个勾、往下压。',
    i18n: { tr: { name: 'Elinle göster', text: 'Elin senin perde çizgin: düz çiz, yukarı kaldır, kanca çiz, aşağı bastır.' }, en: { name: 'Show it with your hand', text: 'Your hand is the pitch line: move it flat, lift it, draw a hook, or press it down.' } } },
  { name: '跟着口诀念', text: '一声平、二声扬、三声拐弯、四声降。',
    i18n: { tr: { name: 'Tekerlemeyle oku', text: 'Birinci düz, ikinci yükselir, üçüncü kıvrılır, dördüncü düşer.' }, en: { name: 'Chant the rhyme', text: 'First tone level, second rising, third dipping, fourth falling.' } } },
];

export const MINIMAL_MA = [
  { hanzi: '妈', pinyin: 'mā', syl: 'ma', tone: 1, meaning: '妈妈', img: 'meaning_ma1', i18n: { tr: { meaning: 'anne' }, en: { meaning: 'mother' } } },
  { hanzi: '麻', pinyin: 'má', syl: 'ma', tone: 2, meaning: '麻绳', img: 'meaning_ma2', i18n: { tr: { meaning: 'kenevir ipi' }, en: { meaning: 'hemp rope' } } },
  { hanzi: '马', pinyin: 'mǎ', syl: 'ma', tone: 3, meaning: '小马', img: 'meaning_ma3', i18n: { tr: { meaning: 'at' }, en: { meaning: 'horse' } } },
  { hanzi: '骂', pinyin: 'mà', syl: 'ma', tone: 4, meaning: '骂人', img: 'meaning_ma4', i18n: { tr: { meaning: 'azarlamak' }, en: { meaning: 'to scold' } } },
];

// One entry per tone. `path` describes the movement in three parts.
export const LESSON_TONES = {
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

export const COMPARE_23 = {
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

export const DAILY_PRACTICE = {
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

export const LESSON_TEXT = new Proxy({}, {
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
export const TONE_MOVES = new Proxy({}, {
  get(_, key) { return (MOVES[getLang()] || MOVES.zh)[key]; },
});

export const TONE_MOVES_I18N = MOVES;
