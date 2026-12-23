# 鱼课堂 · 鱼老师 AI 智能体 — Çevrimdışı + Gemini + diğer API'ler

Bu sürüm, Claude olmadan da çalışır. Varsayılan olarak **tamamen çevrimdışı** bir kural motoru kullanır; isteğe bağlı olarak **Gemini**, **OpenAI uyumlu servisler** (OpenAI, DeepSeek, Groq, OpenRouter, Mistral, Alibaba DashScope/Qwen, Ollama/LM Studio) veya **Anthropic** API'sine bağlanabilir.

## Hızlı başlangıç

1. Klasör yapısını **birlikte** tut:
   - `鱼课堂 · 鱼老师 AI 智能体.html` (ana sayfa)
   - `data/yu-data.js` (978 kelime + 77 gramer noktası + 53 ders)
   - `css/base.css`, `css/app.css`
   - `js/data/strokes-hsk.js` (笔顺 geometrisi)
   - `album/` (我的卡册 + kelime mini oyunları: `kp-config.js`, `kp-vocab.js`, `kp-cards.js`, `kp-review.js`, `kp-profile.js`, `kp-packs.js`, `kp-album.js`, `kp-games.js`, `kp-dev.js`, `kp.css`)
2. HTML dosyasına çift tıkla. `file://` üzerinden çalışır, sunucu gerekmez; alt klasörler HTML'in yanında olmalıdır.
3. Uygulama **ana ekranla** açılır (拼音课堂, 小游戏, 鱼老师 · AI 智能体, 我的卡册, 我的鱼缸). AI 智能体 ekranına **去练习** düğmesiyle, derslere **进入课堂** ile, karta **去翻卡** ile geçilir; her ekrandan sağ üstteki **返回首页** ile ana ekrana dönülür.

`data/yu-data.js` yoksa sayfa yine açılır ama üstte “Veri yüklenmedi” uyarısı görünür; kelime/gramer pratiği çalışmaz.

## Dil seçimi ve tema

Üstteki **设置 / Ayarlar / Settings** panelinde iki satır vardır:

- **Açıklama dili** — **Türkçe / English / 简单中文**. Seçim anında kaydedilir ve menü, dersler, gramer, sözlük, hanzi dersi, vuruş sırası, alıştırmalar, sonuç ekranı, sohbet ve sağ alttaki hızlı soru penceresi dahil tüm bölümleri yeniden çizer. Dil düğmeleri artık AI ayar kartında değil, yalnızca bu genel ayar panelindedir.
- **Tema** — **Açık / Koyu**. Tema tüm siteye uygulanır: gömülü 声调钓鱼 oyunu, göl, gökyüzü (açıkta güneş, koyuda ay + yıldızlar), pitch grafiği, AI kartları ve 汉字 笔顺 ekranı koyu palete geçer. Hanzi ve vuruş çizgileri koyu zeminde de net görünür.

Dil ve tema tercihi `localStorage`'da (`yu-lang`, `tone-fishing-theme`) tutulur; HSK uygulaması ile gömülü oyun aynı dili paylaşır.

## Ne yapabilirsin?

- **词语课程** — HSK 1–3 için 53 ders: 30 temalı ders (kelime → gramer → diyalog) + 23 “ek kelimeler” dersi. Tüm 978 kelime kurs içinde erişilebilir. Her derste kelime kartları, gramer açıklamaları, sesli diyalog ve 6 soruluk kısa pratik var. Ders içeriği Türkçe, İngilizce ve Çince modlarına göre değişir.
- **语法课程** — HSK 1/2/3 için 77 gramer noktası; kalıp, Türkçe/İngilizce açıklama, Türkçe/İngilizce örnek cümleler, sık hatalar ve soru gerekçeleri (üç dilde).
- **词库** — 978 kelimeyi Çince, pinyin, Türkçe veya İngilizce ile ara; HSK 1/2/3 seviyeleri arasında geçiş yap; dokununca sesli okunur.
- **汉字课** — 12 slaytlık genel sunum: 汉字 tarihi (甲骨文 → 金文 → 小篆 → 隶书 → 楷书), 六书, temel 笔画 (永字八法), 笔顺 kuralları, yapı, 部首 ve 形声字. Her slaytta büyük örnek karakter ve kendiliğinden yazılan 笔顺; ok tuşları / düğmelerle ilerleme, tam ekran.
- **汉字教学** — HSK 1–3 kelimelerindeki **653 karakterin tamamı** (artı 永字八法 için 永) yani 654 karakter için kendiliğinden yazılan 笔顺 animasyonu. Sunum için büyük ekran, tekrar, duraklatma, hız ve tam ekran var. HSK 1/2/3 filtresi ve Çince/pinyin/anlam araması. Kısayollar: `Space` tekrar, `←` `→` önceki/sonraki karakter.
- **我的卡册** — HSK 1–3 kelimelerinin tamamı (978) kart ızgarasında durur: kartlar balık kartları gibi mini ticaret kartı görünümündedir (nadirlik çerçevesi, kâğıt iç panel, HSK köşesi, seri numarası ve kopya sayısı). Henüz paketten çıkmamış kelimeler çerçevesiz düz kart olarak durur; hiçbir kelime kilitli veya soluk değildir. HSK 1/2/3 sekmeleri, seviye ilerleme çubuğu ve 60 kartlık sayfalama vardır. Paketten çıkan kelime aynı kartın üzerine nadirlik çerçevesi (青铜 → 白银 → 黄金 → 翡翠 → 钻石) ve kopya sayısı ekler; üst iki kademede sabit holografik parlaklık olur. Fareyle kartın üzerine gelince hafif bir eğim (tilt) oluşur, elmas kartlardaki parıltılar bu eğimi izler; `prefers-reduced-motion` ve dokunmatik cihazlarda eğim kapanır. Karta dokununca aynı kart büyütülmüş olarak açılır: büyük hanzi, pinyin, **o anki arayüz dilinde** anlam (Türkçe/English; 中文 modunda 繁体), 繁体, numaralı pinyin ve 量词 gösterilir; büyük kart da fareyi izleyerek eğilir, altın/yeşim/gümüşte ışık parlaması, elmasta tilti izleyen parıltılar vardır.
  - **Ustalık / kart tekrarı (SRS) ayrı bir yoldur.** Her kelimenin nadirlikten bağımsız bir ustalık seviyesi (0–5 yıldız) ve tekrar tarihi vardır. 鱼老师'daki **Kartlar** oturumu kelimeyi **sahip olduğun ticaret kartıyla** gösterir: ön yüzde hanzi, pinyin, nadirlik çerçevesi ve yıldızlar vardır; kart albümdeki gibi fareyi izleyerek eğilir, nadirliğe göre ışık/parıltı verir ve 3B dönerek arkasındaki anlamı (o anki arayüz dilinde) ve `Sıradaki tekrar` bilgisini gösterir. "Biliyorum" bir yıldız ekler ve kartı 1 → 3 → 7 → 16 → 35 gün sonraya atar; "Bilmiyorum" bir yıldız düşürür ve kartı bir sonraki tura bırakır. Kart nadirliği bu hesaba hiç girmez. Albümdeki **Kartlar** şeridi (kaç kartın hazır olduğunu söyler) doğrudan bu oturumu açar, **Oyunlar** düğmesi mini oyun merkezine gider. Yıldızlar kartın alt satırında, kart arkasında ve detay sayfasında (`Ustalık`, `Sıradaki tekrar`) görünür. Ustalık da `yuketang.cards.v1` içindeki `mastery` haritasında saklanır.
  - **İnci (珍珠) tek para birimidir.** Bitirilen ders 20, incelenen gramer noktası 5, ilk kez doğru bilinen kelime 2, günde 30 doğru cevap hedefi 30 inci verir; dersler, kelime ve gramer testleri **ne paket ne balık kartı** verir — yalnızca inci verir. 100 inciye 5 kartlık paket (en az 1 gümüş veya üstü), 60 inciye balık yemi alınır. Paket sonucu "Yeni kart", "Birleşti → Gümüş", "×n" veya "✦n" rozetiyle gösterilir.
  - **Kopya birleşimi:** her 5 kopya kartı bir üst nadirliğe yükseltir (5 eski → 1 yeni); en üst nadirlik olan elmasta her ek kopya holo kademesini artırır (en fazla ✦10). Birleşen kart sonuç ekranında yeni çerçevesiyle görünür.
  - **Balık yemi** balığın seviyesini yükseltir (+8 XP); aynı balığın kopyaları azalan verimle (20/16/12/10) daha değerlidir, böylece bir yem her zaman bir kopyadan az kazandırır.
  - Sağ üstteki **⋯ veri paneli** tüm ilerlemeyi (kartlar + profil) JSON olarak dışa aktarır ve geri yükler. Kartlar `yuketang.cards.v1`, inci/günlük hedef/balık XP'si `yuketang.profile.v1` anahtarında saklanır. Kart yüzünü denemek için tarayıcı konsolunda `KP.grant('1-爱', 'gold')` yazabilirsin (`bronze`, `silver`, `gold`, `jade`, `diamond`).
- **小游戏 · 汉字忍者** — 小游戏 hub'ında Fruit Ninja tarzı vuruş sırası oyunu. Para keseleri sağdan sola uçar ve ortada durur; üzerindeki hanziyi fare, parmak veya kalemle doğru sırada çizince kese yarılır ve altınlar saçılır. 3 can, sonsuz tur; puan = vuruş × 10 × kombo (en fazla ×1.5), her seviyenin en iyi puanı saklanır. Kolay HSK 1 (248 karakter, soluk çizgi + başlangıç noktası + numaralar), Normal HSK 1-2 (371, yalnızca başlangıç noktası), Zor HSK 1-3 (653, ipucu yok). HUD'da ses aç/kapat düğmesi vardır.
- **词语练习** — HSK 1/2/3 kelime testi (5 soru). Anlam, pinyin, karakter ve ölçü sözcüğü soruları karışık gelir.
- **语法练习** — HSK 1/2/3 gramer testi (5 soru).
- **词语小游戏 (Kelime Oyunları)** — 小游戏 sayfasının üstünde, balık oyunlarının yanında 8 kelime modu: Anlamı seç, Pinyin seç, Ters çevir (anlamdan karaktere), Hayatta kal (süre her doğruda kısalır, en az 3 sn), Günlük görev (günde bir kez 10 karışık soru, hepsi doğruysa +50 inci), Hafıza (6 çift), Kelime avı (benzer karakterler arasından doğru hanziyi bul) ve Boşluk doldurma (ders diyaloglarından cümleler). HSK 1–3 kelimeleriyle oynanır: 10 soru, 3 can, soru başına 15 sn. Her doğru HSK 1/2/3'te 3/4/6 inci, 3'lük seriden sonra +1/+1/+2 bonus verir; yanlış cevap inci kaybettirmez. Doğrular günlük hedefe sayılır. Yalnızca inci verir; balık kartı veya kelime kartı vermez.
- **鱼老师 hızlı soru** — Sağ alttaki 🐟 düğmesi **her ekranda** (ana sayfa, ders, albüm, kart paketi paneli, oyunlar, mini oyunlar, akvaryum, 鱼老师) açılır ve sayfa değişince kaybolmaz. Çevrimdışıyken bile HSK 1–3 kelime/gramer/soru düzeltmesinin yanında **sitenin her özelliğini** (kart albümü, nadirlikler ve oranlar, paket, kopya birleşimi, inci kazanma, günlük hedef, balık yemi, flashcard tekrarı, kelime/balık oyunları, hanzi, gramer, dersler, veri yedeği, ayarlar) üç dilde açıklar. Kısa komutlarla sayfaları da açar: `kart albümünü aç`, `paket al`, `balık yemi`, `verilerimi yedekle`, `kartları tekrar et`, `oyunları aç`, `survival oyna`, `akvaryumumu aç`, `gramer kursunu aç`, `sözlük aç`, `hanzi öğretimini aç`, `pinyin dersleri aç`, `ana sayfaya git`, `dili ingilizceye çevir`, `koyu temaya geç` (İngilizce ve Çince karşılıkları da var). Bağlı API varsa online model kullanılır ve yönlendirme komutları yine site tarafından işlenir; API'ye ulaşılamazsa çevrimdışı motora döner. Hızlı soru penceresi başlığından sürüklenebilir, sağ alt köşesinden büyütülüp küçültülebilir; başlığa çift tıklamak pencereyi varsayılan yerine döndürür.
- **Tarayıcı Geri düğmesi** — Uygulama içindeki ekran geçişleri tarayıcı geçmişine kaydedilir: pinyin dersleri, 鱼老师 bölümleri (ders listesi, ders, alıştırma, flashcard, gramer, sözlük, hanzi, sohbet), balık oyunları (声调钓鱼 başlık/oyun), mini balık oyunları (听声捞鱼, 找不同, 汉字忍者), kelime mini oyunları, kart albümü ve akvaryum. Tarayıcının **Geri** düğmesi uygulamadan çıkmak yerine bir önceki ekrana döner; ileri/geri gezinme ekranı yeniden açar. Ekranlardaki geri bağlantıları da hedef önceki geçmiş kaydıysa tarayıcının Geri'sini kullanır; dil değiştirmek geçmişe yeni kayıt eklemez. Başlangıç ekranında Geri'ye basmak normal biçimde sayfadan çıkar. `file://` gibi geçmiş API'sinin kısıtlı olduğu ortamlarda eski doğrudan gezinme davranışı korunur.
- **问问鱼老师** — Türkçe, İngilizce veya Çince yazabilirsin:
  - `苹果 ne demek?` → kelime kartı (pinyin, Türkçe anlam, ölçü sözcüğü)
  - `pingguo` → pinyin ile arama
  - `elma Çince nasıl denir?` → Türkçeden Çinceye
  - `把 nasıl kullanılır?` → gramer kartı, kalıp ve örnekler
  - `把 örnek` → o gramer noktasından örnek cümleler
  - `ölçü sözcüğü 书` → 本
  - `我昨天去了商店买东西很多` → cümle düzeltmesi + gerekçe
  - `bana soru sor` → pratik yönlendirmesi

Her doğru cevap **inci** kazandırır; yanlışlar **错题本**'e düşer ve sonraki turlarda öne alınır.

## Gizli geliştirici aracı (dev tool)

Normal kullanımda görünmez; ne düğmesi ne de paneli vardır. Yalnızca etkinleştirildiğinde sol alta küçük koyu bir **🛠 DEV** paneli eklenir. Etkinleştirme durumu `yuketang.dev.v1` anahtarında saklanır.

- **Tarayıcı konsolundan (terminalden):** DevTools konsolunu açıp `KP.dev.enable()` yaz. Panel açılır. Kapatmak için paneldeki **Devre dışı** ya da konsolda `KP.dev.disable()`; geçici gizlemek için paneldeki **Gizle** (veya `Esc`).
- **URL / işletim sistemi terminalinden:** Sayfayı `?dev=1` ekli adresle aç; araç etkinleşir ve adres çubuğundan parametre temizlenir. Kapatmak için `?dev=0` ile aç ya da `KP.dev.disable()` çalıştır. Örnek (klasörde basit sunucu açtıktan sonra, Windows PowerShell):
  ```powershell
  python -m http.server 8765 --bind 127.0.0.1
  Start-Process "http://127.0.0.1:8765/鱼课堂%20·%20鱼老师%20AI%20智能体.html?dev=1"
  ```
  Yayındaki adreste de sayfa adresinin sonuna `?dev=1` eklemek yeterlidir (`open` / `xdg-open` / `Start-Process` ile açılabilir).
- **Panelden:** Mevcut inci sayısı görünür; `+100`, `+1000` veya kendi girilen sayı kadar inci eklenir. İnci eklenince albüm/cüzdan ekranı anında yenilenir. Ayrıca o an açık olan sınav, ders testi, flashcard, pinyin dersi, kelime mini oyunu ya da balık/çizim oyununa göre bağlamsal düğmeler çıkar: **doğru yanıt ver**, **soruyu/turu/karakteri atla** ve **testi/dersi/oyunu bitir**. Balık oyunlarında (声调钓鱼, 听声捞鱼, 找不同, 汉字忍者) **doğru yanıt ver** gerçek bir doğru cevap gibi işlenir (balık tutulur, puan/kart kazanılır); demo sırasında soruyu konuşmadan doğru cevaplamak için kullanılır. Soru atlamak puan/inci/can uydurmaz; dersi tamamlamak mevcut normal tamamlama akışını (tek seferlik ders ödülü dahil) çalıştırır.
- **Konsol komutları:** `KP.dev.addPearls(500)` inci ekler; `KP.dev.correct()` aktif oyundaki/sorudaki doğru yanıtı işler; `KP.dev.skip()` aktif soruyu/turu/kartı/adımı atlar; `KP.dev.complete()` aktif testi/dersi/oyunu bitirir; `KP.dev.context()` o an algılanan bağlamı döndürür. Dil değişince panel ve düğmeler Türkçe/English/中文 olarak güncellenir; panel klavyeyle kullanılabilir ve `prefers-reduced-motion` durumunda animasyonsuzdur. Panel başlık çubuğundan sürüklenebilir, sağ alt köşesindeki tutamaçtan yeniden boyutlandırılabilir; başlığa çift tıklamak (veya `FloatWin.reset('dev')`) başlangıç yerine döndürür. Konum ve boyut `yuketang.floatwin.v1` anahtarında saklanır (鱼老师 hızlı soru penceresiyle ortak).

## Gemini (ücretsiz, isteğe bağlı)

1. [Google AI Studio](https://aistudio.google.com/apikey) üzerinden ücretsiz bir API anahtarı al.
2. Uygulamada **AI 引擎 → Gemini** seç.
3. `Gemini API Key` alanına anahtarı yapıştır → **Kaydet**.
4. **Bağlantıyı test et** ile dene. “Bağlantı başarılı ✓” görürsen hazır.
5. Model varsayılan `gemini-3.8-flash`; istersen değiştirip kaydedebilirsin.
6. **Modelleri getir** düğmesi, anahtarına açık olan modelleri listeler; birine dokunarak seçebilirsin.

Anahtar yalnızca tarayıcının `localStorage`'ında tutulur, başka yere gönderilmez. Ağ/anahtar sorunu olursa uygulama otomatik olarak çevrimdışı motora döner ve bunu sohbette belirtir.

### HTTP 404 / “model not found” sorunu

- Eski model adları (1.5 / 2.0 / 2.5 serisi, `gemini-flash-latest`) yeni anahtarlarda 404 döndürebilir.
- Uygulama önce kayıtlı modeli dener; 404 gelirse sırayla `gemini-3.8-flash`, `gemini-3.6-flash`, `gemini-3.5-flash`, `gemini-3.5-flash-lite`, `gemini-3.1-flash-lite` dener ve çalışanı kaydeder.
- Hiçbiri olmazsa **Modelleri getir** ile anahtarındaki listeyi çekip uygun bir Flash modelini seç.
- 400 “API key not valid” hatası model sorunu değildir; anahtar yanlış veya kısıtlıdır. Yeni bir anahtar oluştur.

> Not: Tarayıcıdan doğrudan Google'a istek gittiği için anahtarın Google tarafında **HTTP referrer kısıtı** yoksa sorunsuz çalışır. Kısıtlıysa çevrimdışı mod her zaman kullanılabilir.

## Diğer API'ler (OpenAI uyumlu + Anthropic)

**AI 引擎 → OpenAI 兼容** seç:

1. Hazır sağlayıcı düğmelerinden birini seç: OpenAI, DeepSeek, Groq, OpenRouter, Mistral, **Alibaba / Qwen**, Ollama (yerel) veya Özel.
2. `API Key`, `Base URL` ve `Model` alanlarını doldur → **Kaydet**.
3. **Bağlantıyı test et** ile dene; **Modelleri getir** ile servisin model listesini çek.
4. Base URL genelde `/v1` ile biter. Ollama/LM Studio için anahtar gerekmez (`http://localhost:11434/v1`).
5. **Alibaba / Qwen** hazır ayarı `https://dashscope-intl.aliyuncs.com/compatible-mode/v1` ve `qwen-plus` kullanır. DashScope bazı modellerde `response_format` alanını reddederse uygulama isteği bu alan olmadan otomatik yeniden dener; soru üretimi yine JSON olarak ayrıştırılır.

**AI 引擎 → Anthropic** seç:

- `Base URL` varsayılan `https://api.anthropic.com/v1`, model `claude-sonnet-4-5`.
- Tarayıcıdan doğrudan istek için gerekli `anthropic-dangerous-direct-browser-access` başlığı otomatik eklenir.
- **Modelleri getir** Anthropic model listesini getirir.

Anahtarlar yalnızca tarayıcının `localStorage`'ında tutulur. API'ye ulaşılamazsa uygulama otomatik olarak çevrimdışı motora döner.

Her API yanıtının altında küçük bir satırda o yanıtın harcadığı **token** miktarı görünür: toplam token ile birlikte giriş (prompt) ve çıkış (yanıt) tokenları. Gemini, OpenAI uyumlu servisler ve Anthropic için sağlayıcının döndürdüğü `usage` / `usageMetadata` alanları kullanılır; çevrimdışı yanıtlarda ve yanıt üretilemeyen durumlarda bu satır gösterilmez. Hem 鱼老师 sohbetinde hem sağ alttaki hızlı soru penceresinde geçerlidir; arayüz dili değişince satır da o dile göre yeniden yazılır.

> CORS notu: Bazı servisler tarayıcıdan doğrudan isteğe izin vermez. OpenRouter, Groq, DeepSeek ve Ollama genelde çalışır; çalışmayan bir servis için kendi proxy'nizi `Base URL` olarak girebilirsiniz.

## Claude

Eski Claude yolu korunmuştur ama yalnızca `window.claude.use` bulunan ortamlarda (Claude içi önizleme) görünür. Normal tarayıcıda bu seçenek gizlenir.

## Veriyi yeniden üretmek

Kaynaklar:

- Kelimeler: `C:\Users\burax\Desktop\complete-hsk-vocabulary-main\wordlists\inclusive\newest\{1,2,3}.min.json`
- Türkçe karşılıklar: `src/tr_1.json`, `src/tr_2.json`, `src/tr_3.json`
- Gramer: `src/grammar.json` (77 nokta; `id, l, zh, zhEn, tr, en, pattern, patternEn, examples[{zh,py,tr,en}], pitfalls, pitfallsEn, quiz[{stem,correct,wrong,why,whyEn}]`)
- Dersler: `src/lessons.json` (30 temalı ders; `id, l, zh, tr, goal, g, words, dialog`). `build.py` kalan kelimeleri otomatik “扩展词汇” derslerine böler.
- Arayüz modülü: `src/hsk-module.js`

Komutlar (proje klasöründe):

```powershell
python build.py                 # data/yu-data.js üretir, eksik Türkçe/pinyin varsa uyarır
python tools/build_strokes.py   # src/yu-chars.txt -> js/data/strokes-hsk.js (653 HSK + 永)
node src/test-offline.js        # çevrimdışı motoru ve soru üretimini test eder
```

`tools/build_strokes.py`, hanzi-writer-data 2.0.1 paketini (Arphic Public License) yerel olarak okur. Varsayılan paket yolu `%TEMP%\opencode\hwd\package`; başka bir yerdeyse ilk argüman olarak ver. Kelime listesi değişirse `src/yu-chars.txt` yeniden üretilmelidir (`data/yu-data.js`'deki tüm tek karakterler, HSK sırasıyla).

`build.py` çıktısı: 978 kelime (HSK 1: 294, HSK 2: 197 yeni, HSK 3: 487 yeni), 77 gramer noktası ve 53 ders. Tüm kelimeler en az bir derste yer alır; `build.py` bilinmeyen kelime/gramer kimliği görürse hata verip durur.

### Gömülü 小游戏 (tone-fishing)

Ana HTML'deki 小游戏 hub'ı ve **汉字忍者** oyunu eskiden `../tone-fishing` kaynağından üretilip şu dosyalara aktarılırdı: `js/12-fish.js`, `js/17-hanzi-ninja.js`, `js/18-games.js`, `js/11-clips.js` (ses/klip katmanı) ve `js/data/syllable-audio.js`. `tone-fishing` kaynak klasörü artık depoda değildir; bu dosyalar doğrudan `yu ketang/js/` altında düzenlenir. Değişiklikten sonra:

```powershell
node src/test-offline.js
```

汉字忍者 verisi eskiden `tone-fishing/tools/build-hanzi-data.mjs` ile üretilirdi; çıktı `js/data/hanziGameData.js` içinde 653 karakterin 12 noktalı vuruş medyanları, yalnızca HSK 1'in 248 karakteri için dış çizgiler ve kümülatif seviye havuzları olarak hazır durur. Kaynak hanzi-writer-data 2.0.1'dir (Arphic Public License).

## Dosyalar

| Dosya | Açıklama |
| --- | --- |
| `鱼课堂 · 鱼老师 AI 智能体.html` | Ana uygulama: yalnızca markup + sıralı `<script>` etiketleri; açılışta ana ekran gelir |
| `css/base.css` | Küçük taban sıfırlama (eski `<head>` style bloğu) |
| `css/app.css` | Uygulamanın tüm stilleri (eski gövde `<style>` bloğu) |
| `data/yu-data.js` | Üretilen kelime + gramer + ders verisi |
| `js/01-config.js` … `js/19-app.js` | Uygulama kodu, yükleme sırasıyla 19 dosya (aşağıda) |
| `js/data/lesson-images.js` | Ders slayt görselleri (üretilmiş, base64) |
| `js/data/syllable-audio.js` | Hece ses kayıtları (üretilmiş, base64) |
| `js/data/strokes-hsk.js` | Üretilen 654 karakterlik 笔顺 geometrisi (653 HSK + 永) |
| `js/data/hanzi-strokes.js` | 汉字忍者 için hanzi vuruş geometrisi (üretilmiş) |
| `build.py` | Veri üretici (kelime, gramer, ders birleştirme) |
| `src/hsk-module.js` | Eski AI modülü kopyası (artık kullanılmıyor; `src/test-offline.js` modülü doğrudan `js/19-app.js` içinden çıkarır) |
| `src/grammar.json` | Gramer bankası |
| `src/lessons.json` | Ders programı (30 temalı ders; Türkçe + İngilizce başlık/hedef/diyalog) |
| `src/tr_*.json` | Türkçe karşılıklar |
| `src/yu-chars.txt` | HSK 1–3 kelimelerindeki 653 benzersiz karakter (HSK sırasıyla) |
| `tools/build_strokes.py` | hanzi-writer-data paketinden `js/data/strokes-hsk.js` üretir |
| `src/test-offline.js` | Node test betiği (笔顺 kapsamı dahil) |

### Kod dosyaları (yükleme sırası — değiştirmeyin)

| Dosya | İçerik |
| --- | --- |
| `js/01-config.js` | Ayar sabitleri (`CONFIG`) |
| `js/02-audio-dsp.js` | Ses grafiği + YIN perde algılama |
| `js/03-state.js` | Dil ve tema durumu |
| `js/04-tones.js` | Ton modelleri, ünlü sentezi, ses efektleri |
| `js/05-scene.js` | Göl sahnesi |
| `js/06-strings.js` | Oyuncu metinleri (TR/EN/ZH) |
| `js/07-analysis.js` | Cümle bölme, ton sınıflandırma, olta dolumu |
| `js/08-targets.js` | Kelime listesi, hedef üretimi, puanlama |
| `js/09-ui.js` | DOM bağları, ton çizimi, ipuçları, deneme kaydı |
| `js/10-game.js` | Oyun döngüsü + perde grafiği |
| `js/data/lesson-images.js` | Ders görselleri (üretilmiş) |
| `js/data/syllable-audio.js` | Hece sesleri (üretilmiş) |
| `js/11-clips.js` | Pinyin işaretleme, klipler, konuşma, ton çubuğu, ağız şekilleri |
| `js/12-fish.js` | Balık türleri ve koleksiyon |
| `js/13-pinyin-lessons.js` | 拼音课堂 içeriği ve ders listesi |
| `js/14-fish-cards.js` | Balık kartları ve bildirimler |
| `js/15-initials.js` | 声母 (başlangıç sesleri) |
| `js/16-lesson.js` | Ders yürütücü |
| `js/data/hanzi-strokes.js` | Hanzi vuruş geometrisi (üretilmiş) |
| `js/17-hanzi-ninja.js` | Vuruş eşleştirme + 汉字忍者 |
| `js/18-games.js` | Koi çizimi, ders kataloğu, oyun merkezi, dinleme/fark oyunları, 鱼缸 |
| `js/floatwin.js` | Küçük yüzen pencereler (geliştirici paneli + 鱼老师 hızlı soru) için sürükleme, köşeden boyutlandırma, görünüm alanına sığdırma ve konum kaydı (`yuketang.floatwin.v1`) |
| `js/19-app.js` | Ekran geçişleri, ayarlar, olay bağları, ana döngü; sonunda salt okunur `window.YU` köprüsü |
| `album/kp-config.js` | 我的卡册 sabitleri: nadirlikler, paket olasılıkları, inci ödülleri, balık yemi eğrisi, tekrar aralıkları |
| `album/kp-vocab.js` | 978 kelimeyi `data/yu-data.js`'ten türetir (kopya veri yok) |
| `album/kp-cards.js` | `yuketang.cards.v1` sahiplik + `mastery` deposu (sürümlü, try/catch); kopya birleştirme (`fuseEntry`) |
| `album/kp-review.js` | Ustalık/kart tekrarı: yıldız, tekrar tarihi, kuyruk ve özet; nadirliği hiç okumaz |
| `album/kp-profile.js` | `yuketang.profile.v1`: inci, günlük hedef, balık XP'si, tek seferlik ödüller, dışa/içe aktarma |
| `album/kp-packs.js` | 5 kartlık paket: seviye ağırlığı, nadirlik zarı, gümüş garantisi, kopyaları ekleme |
| `album/kp-album.js` | 我的卡册 ekranı: cüzdan, kart tekrarı şeridi, sekmeler, ızgara, ilerleme, detay sayfası, paket/yem/veri panelleri |
| `album/kp-games.js` | Kelime Oyunları: 8 mod, HSK 1/2/3 seviye seçimi, günlük görev tohumu, inci ödülleri |
| `album/kp-dev.js` | Gizli geliştirici aracı (`KP.dev`): `?dev=1` / konsol ile açılan panel, inci ekleme, doğru yanıt, soru/ders/oyun atlama |
| `album/kp.css` | Yalnızca `kp-` önekli albüm stilleri |

`album/` dosyaları `js/19-app.js`'ten **sonra** yüklenir; `window.YU` köprüsü ve `KP` ad alanı olmadan çalışmazlar.

## Çevrimdışı motorun sınırları

- Yalnızca HSK 1–3 kapsamındaki 978 kelime ve 77 gramer noktası.
- Çevrimdışıyken site rehberi de çalışır: 19 özellik başlığı (albüm, paket, nadirlik, günlük hedef, balık yemi, kelime/balık oyunları, flashcard, hanzi, gramer, dersler, veri, ayarlar, AI vb.) üç dilde yanıtlanır ve kısa komutlar gerçek ekranları açar. Komutlar yalnızca açık emir kipinde çalışır; “kart albümü nedir?” gibi sorular bilgi yanıtı alır.
- Cümle düzeltmesi yaygın kalıplarla sınırlıdır (比 + 很, 没…了, 不有, 是 + sıfat, 得/地 karışması, 太…了, ölçü sözcüğü uyumu, 把 cümlesinde tamamlayıcı vb.). Serbest metin çevirisi yapmaz.
- Gemini seçiliyse serbest sohbet ve yeni soru üretimi için model kullanılır; model yanıt veremezse çevrimdışı yanıt devreye girer.
