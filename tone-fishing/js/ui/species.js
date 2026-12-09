// 我的鱼缸: the collectable fish. Each has a rarity (青铜 → 钻石), a pinyin name,
// habitat, size and a short fact. Lesson fish come only from their lesson; the
// others are drawn at random as cards in the games. Drawn facing right in 120×80.

import { DRAW2 } from './fishArt.js';
import { T } from '../data/i18n.js';

const O = 'stroke="#2a2a2a" stroke-opacity=".5" stroke-width="1.6" stroke-linejoin="round"';
const eye = (x, y, r = 4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" ${O}/><circle cx="${x + r * 0.25}" cy="${y}" r="${r * 0.5}" fill="#1b1b1b"/>`;

const DRAW = {
  goldfish: () => `
    <path d="M42 40 C30 22 12 14 6 20 C14 30 14 50 6 60 C12 66 30 58 42 40Z" fill="#f59e3a" ${O}/>
    <path d="M56 22 C62 10 76 10 82 20Z" fill="#f59e3a" ${O}/>
    <ellipse cx="68" cy="42" rx="30" ry="22" fill="#f47b20" ${O}/>
    <path d="M62 60 q6 12 16 8 q-4 -6 -6 -10Z" fill="#f59e3a" ${O}/>
    <path d="M78 34 q6 8 0 16" fill="none" stroke="#c8540f" stroke-width="2"/>
    ${eye(86, 36)}`,
  koi: () => `
    <path d="M30 40 L8 26 Q14 40 8 54Z" fill="#fff" ${O}/>
    <ellipse cx="62" cy="40" rx="36" ry="15" fill="#fbfaf6" ${O}/>
    <path d="M44 30 q10 -6 18 2 q-4 10 -16 8Z M70 44 q10 -4 14 4 q-6 6 -14 2Z" fill="#e2412f"/>
    <path d="M52 26 q10 -12 22 -2Z" fill="#fff" ${O}/>
    <path d="M96 44 q8 4 10 10 M96 44 q6 6 4 14" fill="none" stroke="#c9a36a" stroke-width="1.6" stroke-linecap="round"/>
    ${eye(86, 36, 3.6)}`,
  clown: (u) => `
    <defs><clipPath id="cl-${u}"><ellipse cx="62" cy="40" rx="34" ry="18"/></clipPath></defs>
    <path d="M30 40 L10 26 Q16 40 10 54Z" fill="#f77f1e" ${O}/>
    <path d="M50 24 q12 -14 26 -2Z" fill="#f77f1e" ${O}/>
    <ellipse cx="62" cy="40" rx="34" ry="18" fill="#f77f1e"/>
    <g clip-path="url(#cl-${u})" stroke="#1b1b1b" stroke-width="2"><rect x="40" y="14" width="9" height="54" fill="#fff"/><rect x="66" y="14" width="10" height="54" fill="#fff"/><rect x="88" y="14" width="6" height="54" fill="#fff"/></g>
    <ellipse cx="62" cy="40" rx="34" ry="18" fill="none" ${O}/>
    ${eye(84, 34)}`,
  angel: () => `
    <path d="M58 22 C62 4 74 2 80 2 C74 12 72 18 72 24Z M58 58 C62 76 74 78 82 78 C74 68 72 62 72 56Z" fill="#e9d48a" ${O}/>
    <path d="M38 40 L20 30 Q26 40 20 50Z" fill="#e9d48a" ${O}/>
    <path d="M38 40 C46 18 70 14 96 40 C70 66 46 62 38 40Z" fill="#f4e7b4" ${O}/>
    <path d="M52 26 v28 M66 22 v36" stroke="#3a3a3a" stroke-width="4" stroke-linecap="round" opacity=".75"/>
    ${eye(84, 37, 3.6)}`,
  puffer: () => `
    <g stroke="#9a7a2a" stroke-width="2" stroke-linecap="round">
      <path d="M62 10 v-6 M44 16 l-4 -5 M80 16 l4 -5 M34 30 l-6 -2 M90 30 l6 -2 M34 52 l-6 2 M44 64 l-4 5 M62 70 v6 M80 64 l4 5"/></g>
    <path d="M38 40 L22 30 Q26 40 22 50Z" fill="#e6c25a" ${O}/>
    <circle cx="62" cy="40" r="28" fill="#f2d47a" ${O}/>
    <path d="M40 50 q22 16 44 0 q-22 10 -44 0Z" fill="#fff6dc"/>
    <g fill="#b48a30" opacity=".7"><circle cx="50" cy="28" r="2.4"/><circle cx="60" cy="22" r="2.4"/><circle cx="70" cy="28" r="2.4"/><circle cx="54" cy="36" r="2"/></g>
    <ellipse cx="88" cy="44" rx="3" ry="2.4" fill="#d06a4a"/>
    ${eye(78, 34, 5)}`,
  betta: () => `
    <path d="M44 40 C30 10 4 8 2 24 C10 34 10 46 2 56 C4 72 30 70 44 40Z" fill="#7a4fb0" ${O}/>
    <path d="M44 32 C50 8 78 6 74 26Z" fill="#9b6ad0" ${O}/>
    <path d="M46 48 C50 72 78 76 76 54Z" fill="#c2415a" ${O}/>
    <ellipse cx="66" cy="40" rx="24" ry="11" fill="#3657b8" ${O}/>
    <path d="M18 26 q12 14 0 28 M28 22 q12 18 0 36" fill="none" stroke="#c9b4ec" stroke-width="1.4" opacity=".7"/>
    ${eye(80, 37, 3.4)}`,
  flatfish: () => `
    <path d="M30 40 L10 30 Q14 40 10 50Z" fill="#b8916a" ${O}/>
    <path d="M30 40 C34 22 90 16 102 40 C90 64 34 58 30 40Z" fill="#d7b48a" ${O}/>
    <path d="M36 32 C50 14 88 14 100 36 M36 48 C50 66 88 66 100 44" fill="none" stroke="#a37b52" stroke-width="5" stroke-dasharray="2 3" opacity=".8"/>
    <g fill="#9c744c" opacity=".55"><circle cx="50" cy="38" r="3"/><circle cx="62" cy="46" r="3.4"/><circle cx="72" cy="34" r="2.6"/><circle cx="58" cy="30" r="2"/></g>
    ${eye(86, 32, 3.4)}${eye(92, 40, 3.4)}`,
  lantern: () => `
    <path d="M78 22 C82 8 96 4 104 10" fill="none" stroke="#5a6a8a" stroke-width="2.2"/>
    <circle cx="104" cy="12" r="6" fill="#ffe27a"/><circle cx="104" cy="12" r="11" fill="#ffe27a" opacity=".3"/>
    <path d="M34 40 L14 28 Q20 40 14 52Z" fill="#33415e" ${O}/>
    <ellipse cx="62" cy="42" rx="32" ry="22" fill="#3e4f73" ${O}/>
    <path d="M78 52 q10 4 16 -2" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>
    <g fill="#8fd3ff" opacity=".8"><circle cx="48" cy="52" r="2"/><circle cx="58" cy="56" r="2"/><circle cx="68" cy="58" r="2"/></g>
    ${eye(80, 36, 5)}`,
  carp: () => `
    <path d="M28 40 L6 24 Q14 40 6 56Z" fill="#e2582f" ${O}/>
    <path d="M50 26 q14 -14 30 -2Z" fill="#e2582f" ${O}/>
    <path d="M56 54 q4 10 14 10 q-2 -6 -2 -10Z" fill="#e2582f" ${O}/>
    <ellipse cx="62" cy="40" rx="36" ry="16" fill="#f2b53a" ${O}/>
    <g fill="none" stroke="#c98a1a" stroke-width="1.3" opacity=".9"><path d="M40 34 q4 4 8 0 q4 4 8 0 q4 4 8 0 q4 4 8 0"/><path d="M40 44 q4 4 8 0 q4 4 8 0 q4 4 8 0 q4 4 8 0"/></g>
    <path d="M96 44 q8 2 12 10 M94 46 q4 8 2 14" fill="none" stroke="#8a5a1a" stroke-width="1.5" stroke-linecap="round"/>
    ${eye(86, 36, 3.6)}`,
  sword: () => `
    <path d="M30 40 L10 22 L18 40 L10 58Z" fill="#2e5d9a" ${O}/>
    <path d="M48 28 C52 6 70 4 74 28Z" fill="#3a74b8" ${O}/>
    <path d="M30 40 C40 26 80 26 92 38 L118 39 L92 42 C80 54 40 54 30 40Z" fill="#4a86c8" ${O}/>
    <path d="M36 44 C50 50 80 50 90 42" fill="none" stroke="#dbe9f6" stroke-width="5" stroke-linecap="round" opacity=".8"/>
    ${eye(84, 36, 3.2)}`,
  shark: () => `
    <path d="M26 40 L8 20 L16 40 L10 56Z" fill="#7d8b99" ${O}/>
    <path d="M54 28 L62 8 L72 28Z" fill="#7d8b99" ${O}/>
    <path d="M24 40 C36 24 84 22 106 40 C84 56 36 56 24 40Z" fill="#94a3b1" ${O}/>
    <path d="M34 44 C52 54 86 54 104 42 C88 50 52 50 34 44Z" fill="#fff"/>
    <path d="M78 36 v8 M82 35 v9 M86 35 v8" stroke="#5a6672" stroke-width="1.4" stroke-linecap="round"/>
    <path d="M56 50 l-6 12 l12 -10Z" fill="#7d8b99" ${O}/>
    <path d="M96 46 q4 2 6 0" fill="none" stroke="#2a2a2a" stroke-width="1.4"/>
    ${eye(94, 36, 3)}`,
  seahorse: () => `
    <path d="M64 12 C82 10 90 20 86 26 L104 28 L104 34 L84 34 C80 40 76 44 76 52 C76 64 66 74 54 70 C46 66 48 58 54 58 C60 58 60 64 56 64" fill="#f0a64a" ${O}/>
    <path d="M64 12 C56 16 54 26 60 34 C66 42 70 46 76 52" fill="#f0a64a" ${O}/>
    <path d="M58 32 q-8 4 -6 12 q6 -2 10 -6Z" fill="#f7c27a" ${O}/>
    <g stroke="#c9792a" stroke-width="1.3" fill="none" opacity=".9"><path d="M66 40 l6 -4 M68 46 l7 -3 M68 54 l7 0 M64 62 l6 3"/></g>
    <path d="M66 12 l2 -6 l4 6 l3 -5 l2 6" fill="#f0a64a" ${O}/>
    ${eye(76, 22, 3.6)}`,
};


export const RARITY = {
  bronze: { get name() { return T('Bronz', 'Bronze', '青铜'); }, rank: 1, color: '#b0713a', weight: 55 },
  silver: { get name() { return T('Gümüş', 'Silver', '白银'); }, rank: 2, color: '#8e9bab', weight: 27 },
  gold: { get name() { return T('Altın', 'Gold', '黄金'); }, rank: 3, color: '#d4a017', weight: 12 },
  jade: { get name() { return T('Yeşim', 'Jade', '翡翠'); }, rank: 4, color: '#2f9e78', weight: 4.5 },
  diamond: { get name() { return T('Elmas', 'Diamond', '钻石'); }, rank: 5, color: '#8b6cf0', weight: 1.5 },
};
export const RARITY_ORDER = ['bronze', 'silver', 'gold', 'jade', 'diamond'];

const HAB = {
  get fresh() { return T('Tatlı su', 'Fresh water', '淡水'); },
  get sea() { return T('Deniz', 'Sea', '海水'); },
  get deep() { return T('Derin deniz', 'Deep sea', '深海'); },
};

// py: syllables with tone marks, space separated (coloured by tone on the card).
// lesson: only earned by finishing that lesson.
const LIST = [
  // 青铜
  ['goldfish', '小金鱼', 'xiǎo jīn yú', 'bronze', 'fresh', '约 10 厘米', '中国人养金鱼已经有一千多年了。', 'aoe'],
  ['crucian', '鲫鱼', 'jì yú', 'bronze', 'fresh', '约 20 厘米', '很常见的鱼，可以做鲜美的鲫鱼汤。'],
  ['grasscarp', '草鱼', 'cǎo yú', 'bronze', 'fresh', '约 1 米', '爱吃水草，所以叫草鱼。'],
  ['perch', '鲈鱼', 'lú yú', 'bronze', 'sea', '约 60 厘米', '清蒸鲈鱼是一道有名的菜。'],
  ['catfish', '鲶鱼', 'nián yú', 'bronze', 'fresh', '约 1 米', '长长的胡子能帮它在浑水里找吃的。'],
  ['croaker', '小黄鱼', 'xiǎo huáng yú', 'bronze', 'sea', '约 25 厘米', '会“咕咕”地叫，渔民在水下能听到。'],
  ['hairtail', '带鱼', 'dài yú', 'bronze', 'sea', '约 1 米', '身体又长又扁，像一条银色的带子。'],
  ['loach', '泥鳅', 'ní qiu', 'bronze', 'fresh', '约 15 厘米', '身上滑滑的，很难抓住。'],
  ['guppy', '孔雀鱼', 'kǒng què yú', 'bronze', 'fresh', '约 4 厘米', '尾巴像孔雀开屏一样漂亮。'],
  ['neon', '霓虹灯鱼', 'ní hóng dēng yú', 'bronze', 'fresh', '约 3 厘米', '身上的蓝线在水里一闪一闪。'],
  ['sardine', '沙丁鱼', 'shā dīng yú', 'bronze', 'sea', '约 20 厘米', '成千上万条一起游，像一个大球。'],
  // 白银
  ['koi', '锦鲤', 'jǐn lǐ', 'silver', 'fresh', '约 60 厘米', '红白花纹，可以活几十年。', 'iuv'],
  ['clown', '小丑鱼', 'xiǎo chǒu yú', 'silver', 'sea', '约 10 厘米', '住在海葵里，海葵保护它。', 'tones'],
  ['angel', '神仙鱼', 'shén xiān yú', 'silver', 'fresh', '约 15 厘米', '又高又扁，像一面小旗子。', 't23'],
  ['seahorse', '海马', 'hǎi mǎ', 'silver', 'sea', '约 15 厘米', '站着游泳，海马宝宝是爸爸生的。'],
  ['trout', '鳟鱼', 'zūn yú', 'silver', 'fresh', '约 50 厘米', '喜欢又冷又干净的河水。'],
  ['salmon', '三文鱼', 'sān wén yú', 'silver', 'sea', '约 80 厘米', '长大以后，会游回出生的那条河。'],
  ['butterfly', '蝴蝶鱼', 'hú dié yú', 'silver', 'sea', '约 15 厘米', '尾巴旁边的黑点像一只“假眼睛”。'],
  ['parrot', '鹦鹉鱼', 'yīng wǔ yú', 'silver', 'sea', '约 50 厘米', '嘴像鹦鹉，会啃珊瑚。'],
  ['eel', '鳗鱼', 'mán yú', 'silver', 'fresh', '约 1 米', '长得像蛇，可它是一条鱼。'],
  ['boxfish', '箱鲀', 'xiāng tún', 'silver', 'sea', '约 40 厘米', '身体像一个硬硬的小盒子。'],
  // 黄金
  ['puffer', '河豚', 'hé tún', 'gold', 'sea', '约 30 厘米', '一紧张就鼓成一个球。', 'sm1'],
  ['betta', '斗鱼', 'dòu yú', 'gold', 'fresh', '约 6 厘米', '尾巴像一条漂亮的裙子。', 'sm2'],
  ['flatfish', '比目鱼', 'bǐ mù yú', 'gold', 'sea', '约 40 厘米', '两只眼睛长在同一边。', 'sm3'],
  ['lantern', '灯笼鱼', 'dēng long yú', 'gold', 'deep', '约 10 厘米', '身上会发光，在深海里自己带着小灯。', 'fu'],
  ['sword', '剑鱼', 'jiàn yú', 'gold', 'sea', '约 3 米', '嘴巴像一把长剑，游得非常快。'],
  ['tuna', '金枪鱼', 'jīn qiāng yú', 'gold', 'sea', '约 2 米', '一辈子都在不停地游。'],
  ['lionfish', '狮子鱼', 'shī zi yú', 'gold', 'sea', '约 35 厘米', '背上的刺有毒，不要碰！'],
  ['flyingfish', '飞鱼', 'fēi yú', 'gold', 'sea', '约 30 厘米', '能跳出水面，在空中“飞”很远。'],
  ['grouper', '石斑鱼', 'shí bān yú', 'gold', 'sea', '约 1 米', '身上的斑点像石头一样。'],
  ['manta', '魔鬼鱼', 'mó guǐ yú', 'gold', 'sea', '宽约 5 米', '名字很可怕，其实很温和。'],
  // 翡翠
  ['carp', '鲤鱼', 'lǐ yú', 'jade', 'fresh', '约 50 厘米', '鲤鱼跳龙门！', 'review'],
  ['shark', '小鲨鱼', 'xiǎo shā yú', 'jade', 'sea', '约 1 米', '牙齿掉了，还会长出新的。'],
  ['sunfish', '翻车鱼', 'fān chē yú', 'jade', 'sea', '约 3 米', '像一个大圆盘，是最重的硬骨鱼之一。'],
  ['hammerhead', '锤头鲨', 'chuí tóu shā', 'jade', 'sea', '约 4 米', '头像一把锤子，两只眼睛离得很远。'],
  ['arowana', '龙鱼', 'lóng yú', 'jade', 'fresh', '约 90 厘米', '鳞片又大又亮，人们说它能带来好运。'],
  // 钻石
  ['sturgeon', '中华鲟', 'zhōng huá xún', 'diamond', 'sea', '约 4 米', '非常古老的鱼，和恐龙生活在同一个时代，是国家保护动物。'],
  ['coelacanth', '腔棘鱼', 'qiāng jí yú', 'diamond', 'deep', '约 2 米', '人们以为它早就灭绝了，后来又在深海里找到了它。'],
  ['oarfish', '皇带鱼', 'huáng dài yú', 'diamond', 'deep', '约 8 米', '世界上最长的硬骨鱼，很少有人见过。'],
];

export const SPECIES = LIST.map(([id, name, py, rarity, hab, size, fact, lesson], i) => ({
  id, no: i + 1, name, py, rarity, habitat: hab, get habitatName() { return HAB[hab]; }, size, fact, lesson: lesson || null,
}));

export const speciesById = (id) => SPECIES.find((s) => s.id === id);

let uid = 0; // unique clip-path ids: the same fish can be on several (hidden) screens at once

export function speciesSVG(id, { size = 96, cls = '' } = {}) {
  const h = Math.round(size * 80 / 120);
  const draw = DRAW[id] || DRAW2[id];
  return `<svg class="species ${cls}" viewBox="0 0 120 80" width="${size}" height="${h}" aria-hidden="true">${draw(++uid)}</svg>`;
}
