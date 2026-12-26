# Pollangu · Ormana gir testleri (diğer diller)

Her dil kendi klasöründe: <dil>/pollangu-ormana-gir-<dil>.json (uygulama verisi) ve .xlsx (okuma).
Diller: ispanyolca, fransizca, almanca, italyanca, rusca, arapca (Türkçe konuşanlar için) ve en-turkce (İngilizce konuşanlar için Türkçe; arayüz İngilizce, adı "Into the forest").
Kaynak ve derleyici: _kaynak/ (python3 -I build.py <dil>.json ../<dil>). Hepsi birlikte: pollangu-ormana-gir-tum-diller.zip

## en-turkce farkları
- Hedef anlam İngilizce: alan adı hedef_en (diğerlerinde hedef_tr).
- JSON'da "arayuz" bloğu: test ekranlarının İngilizce metinleri (Choose your path, Into the forest, Fill the flower, Build the sentence, Say the sentence...).
- "neden" açıklamaları İngilizce.
- Türkçe kalıpta yaprak başta, ortada (...) ya da sonda olabilir; yazma/konuşma sorularında merkez kalıp kurs dosyasındaki gibi ("..." ile) gösterilir.

Bu dosya, Türkçe konuşanlar için <dil> kursunun "Ormana gir" seviye testidir. İngilizce kurstaki mevcut testin yapısıyla aynıdır.

Yapı
15 soru: her seviyeden (Tohum, Filiz, Çiçek, Ağaç, Orman) 3 soru, kolaydan zora.
Sıra: Tohum seç-seç-yaz · Filiz seç-seç-yaz · Çiçek seç-yaz-konuş · Ağaç seç-yaz-konuş · Orman seç-yaz-konuş (toplam 3 konuşma).
Tüm cümleler bu dilin kendi seviye dosyalarındaki Flower'lardan alındı; Flower sütunu hangi kalıbı ölçtüğünü gösterir.

Soru türleri
Çiçeği doldur (seçme): merkezde kısa başlangıç, Türkçe hedef anlam, 8 seçenek (1 doğru + 7 Türk öğrencinin sık yaptığı hata). Seçenek sırası karışık; JSON'da dogru_index var. Doğru tam cümle = merkez + seçenek.
Cümle kur (yazma): merkezde Flower kalıbı, çevrede o Flower'ın diğer 7 yaprağı, bir yaprak "?". Öğrenci Türkçe hedef anlamın tam cümlesini yazar.
Sesli cümle kur (konuşma): yazma ile aynı düzen, cevap mikrofondan alınır. Konuşma tanıma dili: dile göre (JSON: konusma_dili).

Seviye açılma kuralı (İngilizce testle aynı)
Bir seviyenin 3 sorusundan en az 2'si doğru ve en az biri yazma ya da konuşma olmalı. Seviyelerin zincirleme mi (önceki geçilmeden sonraki açılmaz) yoksa bağımsız mı açıldığı İngilizce testin kodundaki gibi olsun.

Claude Code için cevap kontrol kuralı (yazma ve konuşma)
1. Öğrencinin cevabı ve kabul edilen her cevap aynı biçimde normalleştirilir: küçük harf; aksan, şapka, vurgu ve Arapça hareke işaretleri atılır (é→e, ñ→n, ü→u, ı→i, ё→е, ß→ss); Arapçada elif biçimleri (أ إ آ) düz elife, ى → ي, ة → ه çevrilir; noktalama atılır (. , ; : ! ? ¡ ¿ « » tırnak, kesme, tire, Arapça ، ؟ ؛); çoklu boşluk teke iner.
2. Normalleşmiş cevap, "kabul" listesindeki herhangi biriyle birebir aynıysa doğrudur.
3. Cevap eşleşmezse bir kez de "merkezdeki kalıp + öğrencinin cevabı" denenir; böylece kalıbı yazmayıp sadece devamını yazan öğrenci de doğru sayılır (uzun kalıplar yeniden yazdırılmasın diye).
4. Konuşmada tanıyıcı sayıları rakamla yazabilir; kabul listesinde gereken yerde rakamlı biçim de var.
5. Aksanların atılması bilinçli bir seçimdir: test seviyeyi ölçer, klavye eksikliği yüzünden kimse geri düşmesin. Seçme sorularında çeldiriciler aksan atıldığında da doğru cevaptan farklı kalacak şekilde kontrol edildi.

Dosyalar
pollangu-ormana-gir-<dil>.json: uygulamaya yüklenecek veri. pollangu-ormana-gir-<dil>.xlsx: insan okuması için aynı içerik.
Alanlar: no, seviye, seviye_sira, tur (sec / yaz / konus), flower, merkez, hedef_tr, secenekler + dogru_index (seçme), gizli_yaprak + yapraklar + kabul (yazma/konuşma), dogru_cumle, okunus (Rusça ve Arapça), konusma_dili, neden (yanlış cevapta gösterilebilecek kısa açıklama).
