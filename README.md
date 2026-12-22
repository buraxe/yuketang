# 鱼课堂 projeleri

Bu depo 鱼课堂 uygulamasını tutar:

| Klasör | Ne yapar |
|---|---|
| `yu ketang/` | 鱼课堂: 拼音课堂 + 小游戏 (ton algılama, dokuz pinyin dersi, dinleme oyunları, 汉字忍者, balık koleksiyonu) + 鱼老师 HSK uygulaması (HSK 1–3 kelime/gramer/dersler, 汉字课, 我的卡册 kart albümü, kelime mini oyunları ve çevrimdışı 鱼老师 asistanı) |

## Hızlı başlangıç

- **Kurulum yok:** `yu ketang/鱼课堂 · 鱼老师 AI 智能体.html` dosyasını çift tıkla; yanındaki `css/`, `js/`, `data/`, `album/` klasörleri aynı yerde olmalı. Uygulama ana ekranla açılır (拼音课堂, 小游戏, 鱼老师, 我的卡册, 我的鱼缸); AI 智能体 ekranına **去练习**, karta **去翻卡** düğmesiyle geçilir.
- **GitHub Pages:** kök `index.html`, `yu ketang/鱼课堂 · 鱼老师 AI 智能体.html` dosyasına yönlendirir; siteye girince ana ekran açılır.
- **Geliştirme:** `yu ketang/README.md` içindeki komutlar.

## Yeniden üretim

```powershell
# yu ketang verisi
cd yu ketang
python build.py
node src/test-offline.js
```

`yu ketang` kodu `js/` altında yükleme sırasıyla numaralı dosyalara ayrılmıştır; veri blokları `js/data/`, stiller `css/` ve `album/kp.css`, kart albümü ve kelime mini oyunları `album/` altındadır. Ayrıntılar `yu ketang/README.md` içindedir.

## Testler

```powershell
cd yu ketang
node src/test-offline.js
```

Çevrimdışı motoru, soru üretimini, 笔顺 kapsamını ve site rehberi/komut testlerini çalıştırır.

## Notlar

- Uygulama `file://` üzerinden çalışır; sunucu gerekmez.
- API anahtarları yalnızca tarayıcının `localStorage`'ında tutulur; depoya yazılmaz.
- Eski yedek dosyaları, yinelenen `dist/artifact.html` ve eski `tone-fishing` klasörü silindi.
