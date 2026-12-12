# UAT nəticəsi — 12 dekabr 2026

Mühit: lokal server və lokal baza, müvəqqəti satıcı, avtomatik skript. Canlı mühitdə keçirilməyib.

| Ssenari | Nəticə | Qeyd |
|---|---|---|
| UAT-01 sifariş → faktura → PDF | Keçdi | |
| UAT-02 limit dolanda qaralama | Keçdi | Status yoxlanıb; düymənin görünüşü yoxlanmayıb |
| UAT-04 "Ödədim" | Qismən | Müştəri hissəsi keçdi; satıcı təsdiqi və analitika yoxlanmayıb |
| UAT-07 təkrar webhook | Keçdi | |
| UAT-08 hesabın bloklanması | Qismən | Səhifə 404 və kataloqdan çıxma keçdi; admin əməliyyatı və jurnal yoxlanmayıb |
| UAT-09 kataloq SEO | Keçdi | noindex yoxdur, 4 dildə hreflang var |
| UAT-14 dil seçimi | Keçdi | |
| UAT-15 ödənişli planda platforma qeydi yoxdur | Keçdi | |
| UAT-16 abunə müddəti bitəndə Pulsuz | Keçdi | |
| UAT-05 "Gəlməyib" | Keçdi | Brauzerdə; müştəri yenidən "Ödədim" basa bilir |
| UAT-10 mənbə Instagram | Keçdi | Sifarişdə mənbə yazılır; analitika ekranı yoxlanmayıb |
| UAT-11 istifadəçi kimi daxil olma | Keçdi | Zolaq, jurnal və qayıdış (brauzerdə) |
| UAT-12 kart məlumatı toplanmır | Keçdi | Ödəniş səhifəsində kart sahəsi yoxdur; aqreqatora yönləndirmə sınanmayıb |
| UAT-13 ixracda FİN yoxdur | Keçdi | |
| UAT-19 boş saatın rezervasiyası | Keçdi | Eyni saat ikinci dəfə rədd edilir; usta bildirişi yoxlanmayıb |
| UAT-18 beh ödənməyəndə slot | **Uğursuz** | Slot beh ödənməsə də bağlanır. Ödəniş əllə təsdiqləndiyi üçün dəyişiklik məhsul qərarıdır |

Yoxlanmayanlar: UAT-02a (yüksəltmə təklifi paneldə 80%-də göstərilir, uğur ekranında yox), 03, 06, 17, 20, 21. UAT-06 və 17 real ödəniş provayderi tələb edir.
UAT-06-nın mətni köhnəlib: nişan artıq abunə ilə verilmir (BRD §33).
