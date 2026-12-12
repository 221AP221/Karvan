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

Yoxlanmayanlar: UAT-02a, 03, 05, 06, 10–13, 17–21. UAT-06 və 17 real ödəniş provayderi tələb edir.
UAT-06-nın mətni köhnəlib: nişan artıq abunə ilə verilmir (BRD §33).
