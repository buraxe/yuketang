/* 鱼课堂 — language and theme state.
   Loaded by the main HTML in order; do not reorder. */
"use strict";
const __m6 = (() => {

// Shared language and theme state for the pinyin classroom and the game UI.
// The language is stored once for the whole site (`yu-lang`), so the HSK app
// and the embedded fishing game always agree. Standalone builds still work:
// they fall back to their own key and then to Chinese.

const LANG_KEY = 'tone-fishing-lang';
const THEME_KEY = 'tone-fishing-theme';

const LANGS = { tr: 'Türkçe', en: 'English', zh: '中文' };

const safeGet = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const safeSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* storage unavailable */ } };

function detectLang() {
  const shared = safeGet('yu-lang');
  if (LANGS[shared]) return shared;
  try {
    const pack = JSON.parse(safeGet('yu-hsk') || '{}');
    if (LANGS[pack.lang]) return pack.lang;
  } catch (e) { /* bad json */ }
  const own = safeGet(LANG_KEY);
  return LANGS[own] ? own : 'zh';
}

let lang = detectLang();
const langFns = new Set();

const getLang = () => lang;
const htmlLang = (v) => (v === 'zh' ? 'zh-CN' : v === 'en' ? 'en' : 'tr');

function applyLangAttr(v) {
  try { document.documentElement.lang = htmlLang(v); } catch (e) { /* no document */ }
}
applyLangAttr(lang);

function setLang(next, opts = {}) {
  if (!LANGS[next]) return;
  const changed = next !== lang;
  lang = next;
  if (opts.persist !== false) {
    safeSet(LANG_KEY, next);
    // Mirror to the shared key so the HSK app and the game agree after reload.
    safeSet('yu-lang', next);
  }
  applyLangAttr(next);
  if (changed || opts.force) {
    langFns.forEach((fn) => { try { fn(next); } catch (e) { /* listener error */ } });
    try { window.dispatchEvent(new CustomEvent('tone-lang', { detail: next })); } catch (e) { /* no window */ }
  }
}

// The merged yu-ketang app dispatches `yu-lang` from its own settings panel.
if (typeof window !== 'undefined') {
  window.addEventListener('yu-lang', (e) => {
    const v = e && e.detail;
    if (LANGS[v]) setLang(v, { persist: false });
  });
}

function onLang(fn) { langFns.add(fn); return () => langFns.delete(fn); }

/** Pick one of three strings for the current language. */
const T = (tr, en, zh) => (lang === 'en' ? en : lang === 'zh' ? zh : tr);

/** Read `obj[key]`, preferring `obj.i18n[lang][key]` when present. */
function pick(obj, key) {
  if (!obj) return '';
  const i = obj.i18n && obj.i18n[lang];
  return i && i[key] != null ? i[key] : obj[key];
}

/** A `{ zh, tr, en }` text object rendered in the current language. */
function text(obj) {
  if (obj == null) return '';
  if (typeof obj === 'string') return obj;
  return obj[lang] != null ? obj[lang] : (obj.zh || obj.tr || obj.en || '');
}

// ---------- theme ----------
function detectTheme() {
  const own = safeGet(THEME_KEY);
  if (own === 'dark' || own === 'light') return own;
  try { if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) return 'dark'; } catch (e) { /* no matchMedia */ }
  return 'light';
}

let theme = detectTheme();
const themeFns = new Set();

const getTheme = () => theme;

function setTheme(next, opts = {}) {
  const changed = (next === 'dark' ? 'dark' : 'light') !== theme;
  theme = next === 'dark' ? 'dark' : 'light';
  if (opts.persist !== false) {
    safeSet(THEME_KEY, theme);
    safeSet('yu-theme', theme);
  }
  try {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
  } catch (e) { /* no document */ }
  if (changed || opts.force) {
    themeFns.forEach((fn) => { try { fn(theme); } catch (e) { /* listener error */ } });
    try { window.dispatchEvent(new CustomEvent('tone-theme', { detail: theme })); } catch (e) { /* no window */ }
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('yu-theme', (e) => {
    const v = e && e.detail;
    if (v === 'dark' || v === 'light') setTheme(v, { persist: false });
  });
}

function initTheme() { setTheme(detectTheme(), { persist: false, force: true }); }
function onTheme(fn) { themeFns.add(fn); return () => themeFns.delete(fn); }

// ---------- settings overlay text ----------
const SETTINGS_TEXT = {
  tr: {
    settings: 'Ayarlar', strictness: 'Değerlendirme ölçütü', lenient: 'Gevşek', standard: 'Standart', strict: 'Sıkı',
    sensitivity: 'Mikrofon hassasiyeti', high: 'Yüksek', medium: 'Orta', low: 'Düşük',
    language: 'Arayüz dili', theme: 'Tema', light: 'Açık', dark: 'Koyu',
    diag: 'Ses tanılama', diagEmpty: 'Henüz kayıt yok. Bir karakter okuduktan sonra sonuç burada görünür.',
    diagCopy: 'Tanılama verisini kopyala', diagNote: 'Tanılama verisi yalnızca perde sayılarını içerir, sesi içermez. Tanıma yanlışsa geliştiriciye kopyalayabilirsin.',
    done: 'Tamam', backHome: 'Ana sayfa',
  },
  en: {
    settings: 'Settings', strictness: 'Strictness', lenient: 'Lenient', standard: 'Standard', strict: 'Strict',
    sensitivity: 'Microphone sensitivity', high: 'High', medium: 'Medium', low: 'Low',
    language: 'Interface language', theme: 'Theme', light: 'Light', dark: 'Dark',
    diag: 'Voice diagnostics', diagEmpty: 'No recording yet. After you read a character, the result appears here.',
    diagCopy: 'Copy diagnostics', diagNote: 'Diagnostics contain pitch numbers only, never audio. Copy them to the developer if recognition is off.',
    done: 'Done', backHome: 'Home',
  },
  zh: {
    settings: '设置', strictness: '判定标准', lenient: '宽松', standard: '标准', strict: '严格',
    sensitivity: '麦克风灵敏度', high: '高', medium: '中', low: '低',
    language: '界面语言', theme: '主题', light: '浅色', dark: '深色',
    diag: '声音诊断', diagEmpty: '还没有发音记录。读一个字以后，这里会显示识别结果。',
    diagCopy: '复制诊断数据', diagNote: '诊断数据只包含音高数字，不包含声音。识别不准时可以复制给开发者。',
    done: '完成', backHome: '返回首页',
  },
};

/** Rewrite every `[data-i18n]` element inside `root` in the current language. */
function localizeSettings(root = document) {
  const dict = SETTINGS_TEXT[lang] || SETTINGS_TEXT.zh;
  root.querySelectorAll('[data-i18n]').forEach((el) => {
    const k = el.dataset.i18n;
    if (dict[k] != null) el.textContent = dict[k];
  });
  root.querySelectorAll('[data-i18n-aria]').forEach((el) => {
    const k = el.dataset.i18nAria;
    if (dict[k] != null) el.setAttribute('aria-label', dict[k]);
  });
}

return { LANGS, getLang, htmlLang, setLang, onLang, T, pick, text, getTheme, setTheme, initTheme, onTheme, SETTINGS_TEXT, localizeSettings };
})();

