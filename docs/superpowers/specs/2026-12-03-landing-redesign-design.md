# Landing page redesign — information architecture + mobile pass

## Intent və niyə

İndiki landing page (`src/components/landing/LandingPage.tsx`) 11 bölmədən
ibarətdir və "AI-generated" hiss yaradır. Sahibi rəng sxemini (bənövşə-çəhrayı
marka) saxlamaq istəyir, amma bölmələrin sırasını/sayını və mobil təcrübəni
əsaslı dəyişdirmək istəyir.

## Goals

- Bölmə sayını azaltmaq, hər bölməni daha güclü etmək (9 bölmə, ən sıx deyil
  amma indikindən yığcam).
- AI demo-nu və qiymətləri ziyarətçiyə daha tez göstərmək (indi səhifənin aşağı
  hissəsindədir).
- Yeni, fərqləndirici bir bölmə ilə indiki statik "əvvəl/sonra" müqayisəsini
  əvəz etmək.
- Mobil görünüşü hər bölmə üçün ayrıca düşünmək (tək sütuna düşmək kifayət
  deyil — hiyerarxiya və sıxlıq nəzərdən keçirilməlidir).

## Non-goals

- Rəng sxemi, marka tipoqrafiyası, logo dəyişmir.
- Backend/API, auth, ödəniş axını bu işin hissəsi deyil.
- i18n strukturu (4 dil: az/en/ru/tr) dəyişmir — yalnız `az` dict-i (`src/i18n/`)
  əsas işlənəcək, digər dillər builder tərəfindən paralel yenilənəcək.

## Anti-goals

- Nəticə yenə "generic SaaS template" hiss etməməlidir — xüsusilə yeni bölmə
  ("Bir mesajdan — bir günə") Karvan-a məxsus, real məzmunla (nümunə sitat,
  real axın) hiss olunmalıdır, generic stat-card yığını kimi deyil.

## Constraints

- Mövcud komponent kitabxanası saxlanılır: `Appear`, `ScrollReveal`, `Magnet`,
  `Marquee`, `SmoothScroll`, `StepsTimeline`, `FeatureCard`, `HeroPhone`,
  `HeroHeadline`, `AiDemo`, `IconBadge` — yenidən istifadə edilir, lazım
  gələndə genişləndirilir, sıfırdan yazılmır.
- Next.js 16 / Tailwind / lucide-react stack-i saxlanılır.
- Dark mode dəstəyi (`dark:` variantları) hər bölmədə qalmalıdır.
- Render-də canlı sayt (`karvan-jbzk.onrender.com`) auto-deploy edir — dəyişiklik
  `main`-ə birbaşa yox, ayrıca branch + PR vasitəsilə gedəcək (əvvəlki işlərin
  hamısı belə edilib).

## Approaches (müzakirə zamanı baxılan)

1. **Tədrici təkmilləşdirmə** — indiki 11 bölməni saxlayıb sırasını düzəltmək.
   Ən az risk, amma struktur özü dəyişmədiyi üçün "yeni" hiss verməz.
2. **Sıfırdan informasiya arxitekturası** — bölmə sayını azaldıb, mobile-first
   qurmaq. Daha təmiz, daha "boutique" nəticə.
3. **İstinad-əsaslı yenidənqurma** — Linear/Stripe/Cal.com tipli sübut olunmuş
   struktur məntiqini əsas götürmək.

**Seçilən: 2 + 3-ün qarışığı** — yeni, yığcam arxitektura (2), hər bölmənin
özü real referanslardan ilhamlanaraq (3). Brauzerdə 3 wireframe variantı
(A/B/C) göstərildi, sahib özü element-səviyyəsində qarışdırıb son sıranı
seçdi (aşağıda).

## Qərarlaşdırılmış informasiya arxitekturası

Yuxarıdan aşağı, bu sırayla:

1. **Hero** — başlıq + CTA + telefon mockup (indiki `HeroHeadline` + `HeroPhone`,
   saxlanılır, kiçik mobil tənzimləmələrlə).
2. **Etibar zolağı** — niş marquee-si, indikindən **kiçildilmiş** (daha az
   diqqət çəkən, incə bir zolaq kimi; indi `py-8` bölmə — daha kompakt olsun).
   Bu zolağın altında (və ya hero-nun CTA düymələrinin altında, `t.hero.note`
   sətrinin yerində/yanında), indiki "Rəqəmlər" bölməsinin 4 dəyər arqumenti
   **itirilmədən**, yığcam bir sətir/badge sırası kimi saxlanılır: "3 dəq-də
   hazır · 0% komissiya · 0 ₼-la başla · 24/7 sifariş qəbulu". Ayrıca tam
   bölmə kimi deyil — kiçik, incə mətn/badge zolağı kimi (dəqiq yer və
   vizual builder-in çağırışı, amma **itirilə bilməz** — sahib açıq şəkildə
   təsdiqlədi).
3. **YENİ bölmə — "Bir mesajdan — bir günə"** — indiki `ChatMock`/`InvoiceMock`
   müqayisəsinin yerinə. Üç hissəli axın (brauzerdə təsdiqlənmiş wireframe
   əsasında):
   - Yuxarı: 3-4 addımlı canlı sifariş xətti (saat möhürləri ilə, son addım
     vurğulanır) — `StepsTimeline`-a bənzər, amma üfüqi deyil, vertikal
     "chat/activity feed" tərzində, yeni komponent kimi yazılmalıdır.
   - Orta: bir gradient kart içində iri sitat (nümunə müştəri sözü + ad/peşə) —
     "körpü" rolunda, vizual fasilə yaradır.
   - Aşağı: 4 mini-stat kartı (bu gün sifariş sayı, faktura yaranma vaxtı,
     yığılan məbləğ, əl hesablama sayı) — indiki "Rəqəmlər" bölməsinin əvəzinə.
     Masaüstündə **4-ü yan-yana, tək sırada** (sahib təsdiqlədi); dar ekranlarda
     2x2-yə düşə bilər.
   - Mobildə timeline/sitat tək sütun, mini-statlar yuxarıda qeyd olunduğu kimi
     kiçik ekranda 2x2-yə düşür.
4. **AI demo** — indi səhifənin aşağısında (~8-ci bölmə) idi, **4-cü yerə
   köçürülür** (yeni "Bir mesajdan — bir günə" bölməsindən dərhal sonra —
   sahib iki bölmənin yerini bu cür dəyişdirdi). Mövcud `AiDemo` komponenti
   istifadə olunur, qara fon (`bg-gray-950`) saxlanıla bilər və ya yuxarıdakı
   açıq fonlu bölmədən keçid üçün yumşaldıla bilər (builder-in çağırışı).
5. **İmkanlar** — indiki `FeatureCard` grid-i saxlanılır, amma indiki 6 kartdan
   builder məzmuna görə azalda bilər (brauzer sessiyasında sahib "İmkan 1,
   İmkan 2" dedi — bunun 2 kartlıq minimal grid demək olduğunu, yoxsa indiki
   6 kartın hamısının qalacağını builder məzmunla qərarlaşdırsın; tövsiyə: 4
   kart, 2x2 grid, ən güclü 4 imkan seçilsin).
6. **Necə işləyir** — 3 addım, **ayrıca bölmə** olaraq qalır (FAQ ilə
   birləşmir — sahib açıq şəkildə ayrı istədi). Mövcud `StepsTimeline`
   komponenti saxlanılır.
7. **Qiymətlər** — indiki 3 paketli kartlar strukturu saxlanılır, yer
   dəyişmədən (artıq nisbətən yuxarıdadır).
8. **FAQ** — akkordeon, **ayrıca bölmə**. Mövcud `<details>` strukturu saxlanılır.
9. **Son çağırış** — indiki gradient CTA bölməsi saxlanılır.

**Çıxarılan/birləşdirilən indiki bölmələr**:
- İndiki ayrıca "Rəqəmlər" (stats grid) bölməsi tam bölmə kimi çıxır, amma
  onun 4 dəyər arqumenti (yuxarıda, 2-ci bölmədə qeyd olundu) itirilmədən
  yığcam formada saxlanılır — sahiblə təsdiqləndi. 4-cü bölmənin mini-dashboard
  rəqəmləri bunlardan **ayrı, əlavə** məzmundur (narrativ/gündəlik nümunə
  rəqəmlər), köhnə dəyər arqumentlərinin əvəzi deyil.
- İndiki "Böyük bəyanat + kataloqa keçid" (`ScrollReveal` + kataloq CTA-sı)
  bölməsi strukturdan çıxır. Kataloqa keçid linki itirilməsin deyə, bu CTA
  ya Header naviqasiyasında, ya footer-də, ya da "İmkanlar" bölməsinin alt
  hissəsində kiçik bir keçid kimi saxlanmalıdır (builder qərarı).

## Mobil tənzimləmələr (fokus sahəsi #2)

Builder hər bölməni mobil üçün ayrıca nəzərdən keçirsin, xüsusilə:
- Yeni "Bir mesajdan — bir günə" bölməsi mobildə sıx olmamalıdır — timeline
  addımları arası boşluq, mini-stat grid 2x2 saxlanıla bilər (kiçik ekranda
  da oxunaqlı olacaq qədər böyük).
- AI demo bölməsi (`AiDemo.tsx`, hazırda 115 sətir) mobil enində test
  edilməlidir — yeni mövqeyi (3-cü yer) ilə ilk "qatın" (fold) yaxınında
  olacaq, ağır/geniş komponentlərdən qaçılmalıdır.
- Pricing kartları mobildə artıq tək sütuna düşür (`lg:grid-cols-3`) — bu
  saxlanılır, əlavə iş tələb olunmur, sadəcə yeni sıra ilə test edilsin.
- Header-in mobil hamburger menyusu mövcuddur və işləkdir — dəyişdirilmir,
  sadəcə yeni anchor ID-ləri (`#nece-isleyir`, `#imkanlar`, `#qiymetler`,
  `#suallar`) yeni sıra ilə uyğunlaşdırılmalıdır.

## Builder-ə buraxılanlar

- Yeni 4-cü bölmənin dəqiq komponent adı, fayl strukturu və animasiya detalları
  (`Appear`/`ScrollReveal` ilə necə inteqrasiya olunacağı).
- Nümunə sitat mətni və müəllifi (real müştəri yoxdursa, inandırıcı nümunə
  yazılsın, aydın şəkildə "nümunə" olduğu hiss olunmamalıdır — amma uydurma
  statistika reklam qaydalarına uyğun olmalıdır).
- İmkanlar bölməsindəki kart sayı (4 vs 6) — məzmuna görə qərar.
- Kataloqa keçid linkinin yeni yeri (yuxarıda qeyd olunub).
- Mini-dashboard-dakı "əl hesablama sayı" **fayda çərçivəsində** yazılsın
  (məs. "0 əl hesablama" — "artıq lazım deyil" hissi), ağrı-nöqtəsi
  çərçivəsində yox (mənim çağırışım, indiki stat-ların da fayda-yönlü
  yazıldığına uyğun).
- Dəqiq rəng/gradient tonları — mövcud marka dəyişənlərindən (`--brand`,
  violet/pink gradient-lər) istifadə, yeni rəng əlavə edilmir.
- i18n: yeni mətnlər əvvəlcə `az` dict-ində yazılsın, digər 3 dil (`en`, `ru`,
  `tr`) builder tərəfindən tərcümə edilib `src/i18n/`-ə əlavə olunsun.

## Çatdırılma

Dəyişiklik `main`-dən yeni branch-də aparılacaq (məs.
`claude/landing-redesign-v2`), GitHub-a push ediləcək, PR açılacaq — sahib
PR-ı özü nəzərdən keçirib merge edəcək (Render auto-deploy PR merge olanda
işə düşəcək).
