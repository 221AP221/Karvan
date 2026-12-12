# Mobil UX yaxşılaşdırması

**Niyə:** sayt responsiv olsa da, telefonda hissələr həddən artıq böyükdür və əsas məzmun ilk ekrana düşmür.
**Məqsəd:** 375px ekranda hər səhifənin əsas işi (siyahı, sifariş, ödəniş) ilk ekranda görünsün.

## Ölçülənlər (375×812)

| Yer | Problem |
|---|---|
| Satıcı paneli | Menyu 3 sıra + loqo sətri, ekranın təxminən dörddə biri |
| Panel siyahıları | 5 statistika qutusu və filtrlər siyahını ilk ekrandan çıxarır |
| Panel formaları | Yazı 14px: iPhone sahəyə toxunanda səhifəni böyüdür |
| Alətlər | Uzun formalar açıq halda ard-arda |
| `/demo` | Profil kartı bütün ekranı tutur, xidmətlər aşağıdadır |
| `/xidmetler` | Filtrlər bütün ekranı tutur; yana 25px sürüşmə |
| Faktura | Cookie zolağı ödəniş düymələrinin üstünə düşür |
| Ana səhifə | 13 ekran uzunluq, qiymətlər 2,6 ekran, başlıq 40px |

## Yanaşmalar

1. **Mövcud komponentləri telefon ölçüsü üçün tənzimləmək (seçilən).** Tailwind breakpoint-ləri və bir neçə ortaq komponent. Desktop görünüşü dəyişmir.
2. Ayrıca mobil komponentlər. Daha sərbəstdir, amma hər dəyişiklik iki yerdə edilir.

## Qərarlar (sizin seçiminiz)

- Telefonda **alt panel**: Panel, Sifarişlər, Fakturalar, Xidmətlər, Daha çox.
- **Tətbiq kimi yığcam** sıxlıq.
- Əhatə: müştəri səhifələri, satıcı paneli, ana səhifə. Admin kənarda qalır.

## Dizayn

**Ortaq qaydalar (768px-dən aşağı)**
- Toxunma sahəsi ən azı 44px; yazı sahələri 16px; əsas mətn ən azı 14px.
- Səhifə başlığı 20–22px, kart daxili boşluq 12–16px.
- Yana sürüşmə yoxdur.

**Satıcı paneli**
- Yuxarıda bir sətir: loqo, iş sahəsi, parametrlər. Menyu və "Çıxış" alt paneldəki "Daha çox" vərəqinə keçir.
- Alt panel rola görə filtrlənir; gözləyən sifariş sayı "Sifarişlər"in üstündə qalır.
- Statistika qutuları yana sürüşən kiçik çiplərdir.
- Axtarış görünür, qalan filtrlər "Filtr" düyməsi ilə açılır.
- "Yeni faktura / xidmət" düyməsi bir sətirlik, yığcam.
- Alətlər: hər alət bağlı bölmədir, toxunanda açılır.

**Müştəri səhifələri**
- Profil: kiçik üz şəkli ad ilə yanaşı, əlaqə düymələri bir sırada; ilk xidmət ilk ekranda.
- Kataloq: axtarış və "Filtr" düyməsi; yana sürüşmə aradan qaldırılır.
- Faktura: məbləğ və ödəniş düyməsi yuxarıda, QR açılan bölmədədir (telefonda öz ekranını skan etmək olmur).
- Cookie zolağı alçalır və əsas düymələri örtmür.

**Ana səhifə**
- Başlıq ~30px, bölmə boşluqları təxminən yarıya.
- Qiymət planları yana sürüşən kartlar; imkanlar iki sütunlu yığcam siyahı.
- Hədəf: 13 ekran yerinə 8 və daha az.

**Mənim qərarlarım (etiraz edə bilərsiniz)**
- Desktop (768px və yuxarı) olduğu kimi qalır.
- Yeni kitabxana əlavə edilmir.
- Rəng və şrift dəyişmir.

## Yoxlama

Hər səhifə 375px və 1280px-də: yana sürüşmə yoxdur, əsas iş ilk ekrandadır, düymələr 44px. Sonunda əvvəl/sonra skrinşotları göstərilir. Real telefonda yoxlama sizə qalır.
