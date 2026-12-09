# 鱼课堂 projeleri

Bu depo iki ilişkili tarayıcı uygulamasını bir arada tutar:

| Klasör | Ne yapar |
|---|---|
| `tone-fishing/` | 鱼课堂 拼音课堂 + 小游戏: ton algılama, dokuz pinyin dersi, dinleme oyunları, 汉字忍者 ve balık koleksiyonu |
| `yu ketang/` | 鱼老师 HSK uygulaması: HSK 1–3 kelime/gramer/dersler, 汉字课 ve gömülü 小游戏 (tone-fishing paketi) |

## Hızlı başlangıç

- **Tek dosya, kurulum yok:** `yu ketang/鱼课堂 · 鱼老师 AI 智能体.html` dosyasını çift tıkla. Yanındaki `yu-data.js` aynı klasörde olmalı. Uygulama doğrudan AI 智能体 ekranıyla açılır; ders ve oyunlar için **返回首页**. Ana sayfayla açmak için adrese `#home` ekle.
- **tone-fishing tek dosya:** `tone-fishing/dist/tone-fishing.html` dosyasını çift tıkla.
- **GitHub Pages:** kök `index.html`, `yu ketang/鱼课堂 · 鱼老师 AI 智能体.html` dosyasına yönlendirir; siteye girince doğrudan 鱼老师 AI 智能体 açılır. `tone-fishing/dist/tone-fishing.html` ayrıca doğrudan açılabilir.
- **Geliştirme:** `tone-fishing/README.md` ve `yu ketang/README.md` içindeki komutlar.

## Yeniden üretim

```powershell
# tone-fishing tek dosya paketi
cd tone-fishing
node tools/build.mjs

# yu ketang verisi + modül/CSS uygulaması
cd ..\yu ketang
python build.py
python apply.py
node src/test-offline.js
```

`yu ketang` HTML'i, `tone-fishing/dist/tone-fishing.html` içindeki script bloğu ana HTML'e birleştirilerek güncellenir; ayrıntılar `yu ketang/README.md` içindedir.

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
