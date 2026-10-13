// Tone content and shared lesson text. All text is player-facing Chinese.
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

export const TONE_SONG = '一声平、二声扬、三声拐弯、四声降！';

export const THREE_STEPS = [
  { name: '看音高线', text: '把声音的高低画成一条线：高音在上面，低音在下面。' },
  { name: '用手比出来', text: '手就是你的音高线：平着划、往上抬、画个勾、往下压。' },
  { name: '跟着口诀念', text: '一声平、二声扬、三声拐弯、四声降。' },
];

export const MINIMAL_MA = [
  { hanzi: '妈', pinyin: 'mā', syl: 'ma', tone: 1, meaning: '妈妈', img: 'meaning_ma1' },
  { hanzi: '麻', pinyin: 'má', syl: 'ma', tone: 2, meaning: '麻绳', img: 'meaning_ma2' },
  { hanzi: '马', pinyin: 'mǎ', syl: 'ma', tone: 3, meaning: '小马', img: 'meaning_ma3' },
  { hanzi: '骂', pinyin: 'mà', syl: 'ma', tone: 4, meaning: '骂人', img: 'meaning_ma4' },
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
      { hanzi: '妈', pinyin: 'mā', syl: 'ma' },
      { hanzi: '天', pinyin: 'tiān', syl: 'tian' },
      { hanzi: '书', pinyin: 'shū', syl: 'shu' },
      { hanzi: '高', pinyin: 'gāo', syl: 'gao' },
    ],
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
      { hanzi: '骂', pinyin: 'mà', syl: 'ma' },
      { hanzi: '大', pinyin: 'dà', syl: 'da' },
      { hanzi: '去', pinyin: 'qù', syl: 'qu' },
      { hanzi: '是', pinyin: 'shì', syl: 'shi' },
    ],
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
      { hanzi: '麻', pinyin: 'má', syl: 'ma' },
      { hanzi: '鱼', pinyin: 'yú', syl: 'yu' },
      { hanzi: '茶', pinyin: 'chá', syl: 'cha' },
      { hanzi: '人', pinyin: 'rén', syl: 'ren' },
    ],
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
      { hanzi: '马', pinyin: 'mǎ', syl: 'ma' },
      { hanzi: '好', pinyin: 'hǎo', syl: 'hao' },
      { hanzi: '五', pinyin: 'wǔ', syl: 'wu' },
      { hanzi: '水', pinyin: 'shuǐ', syl: 'shui' },
    ],
  },
};

export const COMPARE_23 = {
  title: '二声一直往上，三声先下再上',
  points: [
    { tone: 2, text: '第二声：从中间一直往上走，不回头。', gesture: '手势：手一直往上抬，中间不停。', word: { hanzi: '麻', pinyin: 'má', syl: 'ma' } },
    { tone: 3, text: '第三声：先往下走，再往上走，拐一个弯。', gesture: '手势：手先往下，再往上，画个勾。', word: { hanzi: '马', pinyin: 'mǎ', syl: 'ma' } },
  ],
  key: '区别在开头：往上，还是往下？',
  task: '课堂小任务：请一位同学读“麻”或“马”，其他同学用手势判断是第几声。',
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
};

const CN = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二', '十三', '十四', '十五'];

export const LESSON_TEXT = {
  stepN: (n) => `第${CN[n] || n}步`,
  lessonN: (n) => `第${CN[n] || n}课`,
  listenAgain: '再听一次',
  hearWord: '听发音',
  examples: '例字（点一下，听不同的人读）',
  next: '下一步',
  begin: '开始学习',
  backToList: '返回课程列表',
  // watch
  watchHint: '一边听，一边看手怎么走，也用你的手跟着画。',
  // listen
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
  // finals: listen and repeat
  repeatTitle: '跟读：听一遍，跟着读三遍',
  hearFinal: '听一听',
  hearThree: '听三遍，跟着读',
  // microphone switch
  micOn: '正在听……（按一下关闭麦克风）',
  micOff: '按一下，打开麦克风',
  micOffHint: '先打开麦克风，再读。',
  // speak
  sayThis: '说一说：读出这个字',
  sayGesture: '边说边用手画声调。',
  passed: '读对了！',
  passedDetail: (name) => `你已经掌握了${name}。`,
  practiceMore: '再练一个字',
  changeWord: '换一个字',
  skipStep: '跳过这一步',
  soundsLike: (name) => `听起来像${name}。`,
  listenModel: '听正确发音',
  // sequences (read a row of syllables)
  seqPrompt: '跟着读一读：一个一个读',
  seqPairs: '说一说：先读第二声，再读第三声',
  seqCheck: '过关挑战：读一读 妈、麻、马、骂',
  seqCheckRule: '四个里读对三个就过关！',
  seqResult: (a, n) => `读对 ${a} / ${n} 个`,
  seqPass: '过关了！',
  seqRetry: '再读一遍',
  movedOn: '没关系，先读下一个。',
  // done
  doneTitle: (title) => `${title} · 完成！`,
  doneListen: (a, n) => `听力练习：答对 ${a} / ${n} 题`,
  doneSpeak: (a, n) => `朗读练习：读对 ${a} / ${n} 个`,
  doneSkipped: (names) => `${names}还可以多练习。`,
  startGame: '去钓鱼',
  again: '再学一遍',
  nextLesson: (title) => `下一课：${title}`,
};

// Short movement descriptions used in listening feedback (the slides' song).
export const TONE_MOVES = {
  1: '一声平：高高平又平',
  2: '二声扬：像上山坡',
  3: '三声拐弯：下坡又上坡',
  4: '四声降：像下山坡',
};
