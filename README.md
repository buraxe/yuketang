# 鱼课堂 projeleri

Bu depo iki ilişkili tarayıcı uygulamasını bir arada tutar:

| Klasör | Ne yapar |
|---|---|
| `tone-fishing/` | 鱼课堂 拼音课堂 + 小游戏: ton algılama, dokuz pinyin dersi, dinleme oyunları, 汉字忍者 ve balık koleksiyonu |
| `yu ketang/` | 鱼老师 HSK uygulaması: HSK 1–3 kelime/gramer/dersler, 汉字课, 我的卡册 (kart albümü) ve gömülü 小游戏 (tone-fishing paketi) |

## Hızlı başlangıç

- **Kurulum yok:** `yu ketang/鱼课堂 · 鱼老师 AI 智能体.html` dosyasını çift tıkla; yanındaki `css/`, `js/`, `data/`, `album/` klasörleri aynı yerde olmalı. Uygulama ana ekranla açılır (拼音课堂, 小游戏, 鱼老师, 我的卡册, 我的鱼缸); AI 智能体 ekranına **去练习**, karta **去翻卡** düğmesiyle geçilir.
- **GitHub Pages:** kök `index.html`, `yu ketang/鱼课堂 · 鱼老师 AI 智能体.html` dosyasına yönlendirir; siteye girince ana ekran açılır.
- **Geliştirme:** `tone-fishing/README.md` ve `yu ketang/README.md` içindeki komutlar.

## Yeniden üretim

```powershell
# tone-fishing tek dosya paketi
cd tone-fishing
node tools/build.mjs

# yu ketang verisi
cd ..\yu ketang
python build.py
node src/test-offline.js
```

`yu ketang` kodu `js/` altında yükleme sırasıyla numaralı dosyalara ayrılmıştır; veri blokları `js/data/`, stiller `css/` ve `album/kp.css`, kart albümü `album/` altındadır. `tone-fishing` için yerelde üretilen `dist/tone-fishing.html` içindeki script bloğu ilgili `js/` dosyalarına aktarılır (derleme çıktısı depoya eklenmez); ayrıntılar `yu ketang/README.md` içindedir.

## Testler

```powershell
cd tone-fishing
node --test tests/hanzi-match.test.mjs tests/hanzi-data.test.mjs tests/hanzi-ninja.test.mjs tests/ui-language.test.mjs
```

`tests/hints.test.mjs` ve `tests/real.test.mjs` gerçek ses kayıtları (`realdata/`) gerektirir; bu depoda yoktur.

## Notlar

- Her iki uygulama da `file://` üzerinden çalışır; sunucu gerekmez.
- API anahtarları yalnızca tarayıcının `localStorage`'ında tutulur; depoya yazılmaz.
- Eski yedek dosyaları ve yinelenen `dist/artifact.html` silindi.
