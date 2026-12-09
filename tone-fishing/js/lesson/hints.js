// Pronunciation hints: turn what the classifier measured (pitch-contour
// features in semitones) into one concrete sentence about what to change.

import { TONES } from '../data/tones.js';
import { T } from '../data/i18n.js';

const TONE_TIPS = {
  get 1() { return T('Birinci ton: biraz yüksek başla, hiç değiştirmeden uzun bir nota gibi tut.', 'First tone: start a little high and hold it flat, like a long sung note.', '第一声：用稍高的声音开始，保持不动，像唱一个长音。'); },
  get 2() { return T('İkinci ton: ortadan başlayıp yukarı çık; şaşkınca “ha?” der gibi.', 'Second tone: start in the middle and rise, like an surprised “huh?”', '第二声：从中间开始往上扬，像惊讶地问“啊？”'); },
  get 3() { return T('Üçüncü ton: önce en alta in, kısa bir dur, sonra yüksel.', 'Third tone: sink to the bottom first, pause, then rise.', '第三声：先沉到最低，停一下，再升上来。'); },
  get 4() { return T('Dördüncü ton: en yüksekten kesin bir inişle düş, “hayır!” der gibi.', 'Fourth tone: drop firmly from the top, like saying “no!”', '第四声：从最高处干脆地降下来，像说“不！”'); },
};

/**
 * @param verdict  result of analyzeUtterance (status, result, contour)
 * @param target   target tone 1-4
 * @returns { problem, fix } short sentences in the current language
 */
export function pronunciationHint(verdict, target) {
  if (!verdict.contour || !verdict.result) {
    return {
      problem: T('Duyamadım.', 'I could not hear that.', '没有听清楚。'),
      fix: T('Biraz daha yüksek sesle, mikrofona yakın ve heceyi yarım saniye kadar uzatarak oku.', 'Speak a little louder, closer to the microphone, and stretch the syllable to about half a second.', '声音大一点，靠近麦克风，把这个字拉长到半秒左右。'),
    };
  }
  const f = verdict.result.features;
  const heard = verdict.result.top;

  if (verdict.status === 'unclear') {
    return {
      problem: T('Ton yeterince net değil, karar veremedim.', 'The tone is not clear enough to judge.', '声调不够清楚，无法判断。'),
      fix: f.range < 1.5 && target !== 1
        ? T('Sesin perde değişimini biraz daha belirgin yap.', 'Make the pitch movement a little more obvious.', '让声音的高低变化更明显一些。')
        : TONE_TIPS[target],
    };
  }

  switch (target) {
    case 1:
      if (f.net < -2) return { problem: T('Sesin düştü.', 'Your voice dropped.', '声音往下掉了。'), fix: T('Birinci ton yüksekte kalmalı; sonunda düşürme.', 'The first tone stays high; do not let it fall at the end.', '第一声要一直停在高处，结尾不要降下来。') };
      if (f.net > 2) return { problem: T('Sesin yükseldi.', 'Your voice rose.', '声音往上扬了。'), fix: T('Birinci ton ne çıkar ne iner: yüksek başla ve öyle kal.', 'The first tone neither rises nor falls: start high and stay there.', '第一声不升也不降，开头就用高音，然后保持。') };
      if (heard === 3) return { problem: T('Ses önce indi sonra çıktı.', 'The voice dipped and then rose.', '声音先降后升了。'), fix: T('Aynı yükseklikte kal, aşağı bastırma.', 'Stay at one height; do not press down.', '保持在同一个高度，不要往下压。') };
      return { problem: T('Perde dalgalandı.', 'The pitch wandered.', '音高有起伏。'), fix: T('Şarkı gibi uzun bir nota: aynı yükseklikte yarım saniye tut.', 'Like a long sung note: hold one height for half a second.', '像唱歌拉长音一样：保持同一个高度，拉长半秒。') };

    case 2:
      if (f.net < -2) return { problem: T('Sesin düştü; yön tam tersi.', 'Your voice fell; the direction is reversed.', '声音往下降了，方向正好相反。'), fix: T('İkinci ton yükselir: ortadan başla, sonunu yükselt.', 'The second tone rises: start in the middle and lift the end.', '第二声是往上升的：从中间开始，结尾提高。') };
      if (heard === 3 || f.fallDepth > 1.8) return { problem: T('Başta aşağı bastırdın.', 'You pressed down at the start.', '开头先往下压了。'), fix: T('Önce indirme; ortadan doğrudan yukarı çık.', 'Do not dip first; go straight up from the middle.', '不要先降，从中间直接往上走。') };
      if (heard === 1 || f.range < 3) return { problem: T('Yükselme yeterli değil, düz duyuluyor.', 'The rise is too small; it sounds flat.', '上升得不够，听起来比较平。'), fix: T('Başlangıcı biraz alçalt, sonu belirgin yükselt; “ha?” der gibi.', 'Lower the start a little and lift the end clearly, like “huh?”', '开头放低一点，结尾明显提高，像问“啊？”') };
      return { problem: T('Yükselen şekil yeterince net değil.', 'The rising shape is not clear enough.', '上升的形状不够清楚。'), fix: TONE_TIPS[2] };

    case 3:
      if (heard === 2 || (f.fallDepth < 1.2 && f.net > 1)) return { problem: T('Başta aşağı inmedi.', 'It did not sink at the start.', '开头没有往下沉。'), fix: T('Önce sesi en alta bastır, orada kısa bir dur, sonra yüksel.', 'Press the voice to the bottom first, pause there, then rise.', '先把声音压到最低，在低处停一下，再升起来。') };
      if (heard === 4 || (f.lowFrac < 0.2 && f.riseAfter < 0.8)) return { problem: T('Hep indi, geri çıkmadı.', 'It kept falling and did not come back up.', '一直往下降，没有升回来。'), fix: T('En alta indikten sonra dur ve yukarı çık; heceyi uzat.', 'After sinking to the bottom, pause and rise; stretch the syllable.', '降到最低以后要停一下，再往上扬，整个字读长一点。') };
      if (heard === 1 || f.range < 2.5) return { problem: T('Perde değişimi çok küçük.', 'The pitch change is too small.', '高低变化太小。'), fix: T('Üçüncü ton en alçak tondur: güçlüce aşağı in, sonra yüksel.', 'The third tone is the lowest: sink hard, then lift.', '第三声是最低的声调：用力往下沉，再抬起来。') };
      return { problem: T('İnip yükselen şekil yeterince belirgin değil.', 'The dip-then-rise shape is not clear enough.', '先降后升的形状不够明显。'), fix: TONE_TIPS[3] };

    case 4:
      if (heard === 3 && f.riseAfter > 1.5) return { problem: T('İndikten sonra yeniden yükseldi.', 'It rose again after falling.', '降下去以后又升上来了。'), fix: T('Dördüncü ton yalnızca iner: yüksekten tek nefeste en alta in ve bitir.', 'The fourth tone only falls: from the top, drop to the bottom in one breath and stop.', '第四声只降不升：从高处一口气降到底就结束。') };
      if (f.net > 2) return { problem: T('Sesin yukarı çıktı.', 'Your voice went up.', '声音往上走了。'), fix: T('Dördüncü ton aşağı iner: yüksekten başla, hızla düş.', 'The fourth tone falls: start high and drop quickly.', '第四声是往下降的：从高处开始，快速落下。') };
      if (heard === 1 || f.range < 3 || f.net > -3) return { problem: T('İniş yeterli değil, düz duyuluyor.', 'The fall is too small; it sounds flat.', '下降得不够，听起来比较平。'), fix: T('Başlangıç yüksek olsun, sonra tek nefeste en alta in; kızgınca “hayır!” der gibi.', 'Start high, then drop all the way in one breath, like an angry “no!”', '开头要高，然后一口气降到最低，像生气地说“不！”') };
      if (heard === 3 || f.lowFrac > 0.4) return { problem: T('Çok yavaş indi, altta fazla durdu.', 'It fell too slowly and stayed low too long.', '降得太慢，在低处停太久。'), fix: T('Kısa ve güçlü bir iniş yap; en alta inince bitir.', 'Make a short, strong fall; stop when you reach the bottom.', '短促有力地降下来，降到底就结束。') };
      return { problem: T('İnen şekil yeterince net değil.', 'The falling shape is not clear enough.', '下降的形状不够清楚。'), fix: TONE_TIPS[4] };
  }
  return { problem: '', fix: TONE_TIPS[target] };
}

export function heardToneName(verdict) {
  const r = verdict.result;
  return r && r.tone !== 'unknown' ? TONES[r.tone].name : null;
}
