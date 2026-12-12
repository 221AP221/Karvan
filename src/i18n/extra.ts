// Satıcı panelinin əlavə səhifələrinin mətnləri (müştərilər, alətlər, dövriyyə, bildiriş kartları).
import { getLocale } from "@/i18n/server";

const az = {
  customers: "Müştərilər", csv: "CSV yüklə", noCustomers: "Hələ faktura yoxdur. İlk fakturadan sonra müştərilər burada görünəcək.", noPhone: "telefon yoxdur", invoiceCount: "faktura", last: "son", paid: "Ödənilib", owed: "Borc", notePlaceholder: "Qeyd (yalnız siz görürsünüz)", save: "Saxla", portal: "Müştəri kabineti ↗ (linki müştəriyə göndərin)", createPortal: "Kabinet linki yarat",
  turnover: "Dövriyyə", quarterAverage: "Cari rübün aylıq orta dövriyyəsi", ofThreshold: "{limit} həddinin {share}%-i.", overThreshold: "Hədd keçilib: POS-terminal tələbi barədə mühasiblə danışın.", turnoverNote: "Hədd Dövlət Vergi Xidmətinin 28.04.2025 xəbərdarlığına əsaslanır. Yalnız Karvanda “Ödənilib” olan AZN fakturaları sayılır. Bu, vergi məsləhəti deyil.", last12: "Son 12 ay",
  remindTitle: "Müştəriyə avtomatik xatırlatma", remindText: "E-poçtu olan müştəriyə son ödəniş tarixindən 1 gün əvvəl, 1 gün və 7 gün sonra xatırlatma məktubu gedir.", remindNoEmail: "E-poçt provayderi hələ qoşulmayıb, ona görə məktublar göndərilmir.", turnOn: "Aç", turnOff: "Söndür (hazırda açıqdır)",
  tgConnected: "Qoşulub. Ayarlarda Telegram kanalını seçin.", tgHint: "Botu açıb “Start” basın: bildirişlər Telegram-a gələcək.", tgConnect: "Telegram-ı qoş", tgDisconnect: "Ayır",
  testTitle: "Sınaq bildirişi", email: "E-poçt", sent: "göndərildi", notSent: "göndərilmədi",
  tools: "Alətlər", recurring: "Təkrarlanan faktura (aylıq)", next: "növbəti", stopped: "dayandırılıb", stop: "Dayandır", resume: "Davam et", add: "Əlavə et",
  customerName: "Müştərinin adı", phoneOptional: "Telefon (istəyə görə)", emailOptional: "E-poçt (istəyə görə)", service: "Xidmət", amount: "Məbləğ (AZN)", firstDate: "İlk faktura tarixi",
  packages: "Dərs / seans paketi", remaining: "qalıb", held: "Keçirildi", undo: "Geri qaytar", packageName: "Paketin adı", sessionCount: "Seans sayı", createPackage: "Paket yarat",
  offers: "Təklif və müqavilə", offerSENT: "Cavab gözlənilir", offerACCEPTED: "Qəbul edilib", offerDECLINED: "İmtina edilib", customerLink: "Müştəri linki ↗", offerName: "Təklifin adı", terms: "Şərtlər (iş, müddət, ödəniş, ləğv)", createOffer: "Təklif yarat",
  gifts: "Hədiyyə sertifikatı", giftNote: "Pulu özünüz alırsınız; Karvan yalnız kodu və qalığı izləyir.", balance: "qalıq", usedAmount: "İstifadə olunan məbləğ (AZN)", use: "İstifadə et", buyer: "Alan şəxs", createGift: "Sertifikat yarat",
  autoCount: "Rezervasiya vaxtı keçəndə avtomatik çıx (müştərinin telefonu eyni olmalıdır)", weeklyTitle: "Həftəlik xülasə", weeklyText: "Bazar ertəsi e-poçtunuza keçən həftənin qazancı, sifarişləri və gecikən fakturaları gəlir.",
  soon: "Tezliklə", soonText: "Ödənişli tariflər hazırlanır. Pulsuz plan tam işləyir.", docTitle: "Ödənişdən əvvəl bir addım", docText: "Ödənişli tarif üçün şəxsiyyət sənədinizin nömrəsi lazımdır. O, ictimai səhifədə göstərilmir.", foreigner: "Xarici vətəndaşam", passport: "Pasport nömrəsi", fin: "FİN kod", proceed: "Davam et",
};

type Extra = typeof az;

const en: Extra = {
  customers: "Customers", csv: "Download CSV", noCustomers: "No invoices yet. Customers appear here after your first invoice.", noPhone: "no phone", invoiceCount: "invoices", last: "last", paid: "Paid", owed: "Owed", notePlaceholder: "Note (only you can see it)", save: "Save", portal: "Customer portal ↗ (send this link to the customer)", createPortal: "Create portal link",
  turnover: "Turnover", quarterAverage: "Average monthly turnover this quarter", ofThreshold: "{share}% of the {limit} threshold.", overThreshold: "Threshold exceeded: ask an accountant about the POS terminal requirement.", turnoverNote: "The threshold follows the State Tax Service notice of 28.04.2025. Only AZN invoices marked Paid in Karvan are counted. This is not tax advice.", last12: "Last 12 months",
  remindTitle: "Automatic customer reminders", remindText: "Customers with an email get a reminder 1 day before the due date and 1 and 7 days after it.", remindNoEmail: "The email provider is not connected yet, so no messages are sent.", turnOn: "Turn on", turnOff: "Turn off (currently on)",
  tgConnected: "Connected. Choose the Telegram channel in settings.", tgHint: "Open the bot and press Start: notifications will arrive in Telegram.", tgConnect: "Connect Telegram", tgDisconnect: "Disconnect",
  testTitle: "Test notification", email: "Email", sent: "sent", notSent: "not sent",
  tools: "Tools", recurring: "Recurring invoice (monthly)", next: "next", stopped: "paused", stop: "Pause", resume: "Resume", add: "Add",
  customerName: "Customer name", phoneOptional: "Phone (optional)", emailOptional: "Email (optional)", service: "Service", amount: "Amount (AZN)", firstDate: "First invoice date",
  packages: "Lesson / session package", remaining: "left", held: "Held", undo: "Undo", packageName: "Package name", sessionCount: "Number of sessions", createPackage: "Create package",
  offers: "Quote and agreement", offerSENT: "Waiting for reply", offerACCEPTED: "Accepted", offerDECLINED: "Declined", customerLink: "Customer link ↗", offerName: "Quote name", terms: "Terms (work, timing, payment, cancellation)", createOffer: "Create quote",
  gifts: "Gift certificate", giftNote: "You collect the money; Karvan only tracks the code and balance.", balance: "balance", usedAmount: "Amount used (AZN)", use: "Redeem", buyer: "Buyer", createGift: "Create certificate",
  autoCount: "Deduct automatically when a booking time passes (the customer phone must match)", weeklyTitle: "Weekly summary", weeklyText: "On Mondays you get last week's income, orders and overdue invoices by email.",
  soon: "Coming soon", soonText: "Paid plans are being prepared. The free plan works fully.", docTitle: "One step before payment", docText: "A paid plan needs your ID document number. It is never shown on your public page.", foreigner: "I am a foreign citizen", passport: "Passport number", fin: "FIN code", proceed: "Continue",
};

const ru: Extra = {
  customers: "Клиенты", csv: "Скачать CSV", noCustomers: "Счетов пока нет. Клиенты появятся после первого счёта.", noPhone: "нет телефона", invoiceCount: "счетов", last: "последний", paid: "Оплачено", owed: "Долг", notePlaceholder: "Заметка (видите только вы)", save: "Сохранить", portal: "Кабинет клиента ↗ (отправьте ссылку клиенту)", createPortal: "Создать ссылку на кабинет",
  turnover: "Оборот", quarterAverage: "Средний месячный оборот за текущий квартал", ofThreshold: "{share}% от порога {limit}.", overThreshold: "Порог превышен: уточните у бухгалтера требование о POS-терминале.", turnoverNote: "Порог взят из уведомления Государственной налоговой службы от 28.04.2025. Учитываются только счета в AZN со статусом «Оплачено» в Karvan. Это не налоговая консультация.", last12: "Последние 12 месяцев",
  remindTitle: "Автоматические напоминания клиентам", remindText: "Клиенты с e-mail получают напоминание за 1 день до срока и через 1 и 7 дней после него.", remindNoEmail: "Почтовый провайдер ещё не подключён, письма не отправляются.", turnOn: "Включить", turnOff: "Выключить (сейчас включено)",
  tgConnected: "Подключено. Выберите канал Telegram в настройках.", tgHint: "Откройте бота и нажмите Start: уведомления будут приходить в Telegram.", tgConnect: "Подключить Telegram", tgDisconnect: "Отключить",
  testTitle: "Тестовое уведомление", email: "E-mail", sent: "отправлено", notSent: "не отправлено",
  tools: "Инструменты", recurring: "Повторяющийся счёт (ежемесячно)", next: "следующий", stopped: "приостановлен", stop: "Приостановить", resume: "Возобновить", add: "Добавить",
  customerName: "Имя клиента", phoneOptional: "Телефон (по желанию)", emailOptional: "E-mail (по желанию)", service: "Услуга", amount: "Сумма (AZN)", firstDate: "Дата первого счёта",
  packages: "Пакет занятий / сеансов", remaining: "осталось", held: "Проведено", undo: "Отменить", packageName: "Название пакета", sessionCount: "Количество сеансов", createPackage: "Создать пакет",
  offers: "Предложение и договор", offerSENT: "Ждём ответа", offerACCEPTED: "Принято", offerDECLINED: "Отклонено", customerLink: "Ссылка для клиента ↗", offerName: "Название предложения", terms: "Условия (работа, сроки, оплата, отмена)", createOffer: "Создать предложение",
  gifts: "Подарочный сертификат", giftNote: "Деньги вы получаете сами; Karvan только учитывает код и остаток.", balance: "остаток", usedAmount: "Использованная сумма (AZN)", use: "Списать", buyer: "Покупатель", createGift: "Создать сертификат",
  autoCount: "Списывать автоматически, когда время брони прошло (телефон клиента должен совпадать)", weeklyTitle: "Еженедельная сводка", weeklyText: "По понедельникам на почту приходят доход, заказы и просроченные счета за прошлую неделю.",
  soon: "Скоро", soonText: "Платные тарифы готовятся. Бесплатный план работает полностью.", docTitle: "Один шаг перед оплатой", docText: "Для платного тарифа нужен номер удостоверения личности. На публичной странице он не показывается.", foreigner: "Я иностранный гражданин", passport: "Номер паспорта", fin: "FİN-код", proceed: "Продолжить",
};

const tr: Extra = {
  customers: "Müşteriler", csv: "CSV indir", noCustomers: "Henüz fatura yok. Müşteriler ilk faturadan sonra burada görünür.", noPhone: "telefon yok", invoiceCount: "fatura", last: "son", paid: "Ödendi", owed: "Borç", notePlaceholder: "Not (yalnızca siz görürsünüz)", save: "Kaydet", portal: "Müşteri paneli ↗ (linki müşteriye gönderin)", createPortal: "Panel linki oluştur",
  turnover: "Ciro", quarterAverage: "Bu çeyreğin aylık ortalama cirosu", ofThreshold: "{limit} sınırının %{share}'i.", overThreshold: "Sınır aşıldı: POS cihazı zorunluluğunu muhasebecinize danışın.", turnoverNote: "Sınır, Devlet Vergi Servisi'nin 28.04.2025 uyarısına dayanır. Yalnızca Karvan'da Ödendi olan AZN faturaları sayılır. Vergi danışmanlığı değildir.", last12: "Son 12 ay",
  remindTitle: "Müşteriye otomatik hatırlatma", remindText: "E-postası olan müşteriye son ödeme tarihinden 1 gün önce, 1 ve 7 gün sonra hatırlatma gider.", remindNoEmail: "E-posta sağlayıcısı henüz bağlı değil, mesaj gönderilmiyor.", turnOn: "Aç", turnOff: "Kapat (şu an açık)",
  tgConnected: "Bağlandı. Ayarlardan Telegram kanalını seçin.", tgHint: "Botu açıp Start'a basın: bildirimler Telegram'a gelir.", tgConnect: "Telegram'ı bağla", tgDisconnect: "Bağlantıyı kes",
  testTitle: "Test bildirimi", email: "E-posta", sent: "gönderildi", notSent: "gönderilemedi",
  tools: "Araçlar", recurring: "Tekrarlayan fatura (aylık)", next: "sıradaki", stopped: "durduruldu", stop: "Durdur", resume: "Devam et", add: "Ekle",
  customerName: "Müşteri adı", phoneOptional: "Telefon (isteğe bağlı)", emailOptional: "E-posta (isteğe bağlı)", service: "Hizmet", amount: "Tutar (AZN)", firstDate: "İlk fatura tarihi",
  packages: "Ders / seans paketi", remaining: "kaldı", held: "Yapıldı", undo: "Geri al", packageName: "Paket adı", sessionCount: "Seans sayısı", createPackage: "Paket oluştur",
  offers: "Teklif ve sözleşme", offerSENT: "Yanıt bekleniyor", offerACCEPTED: "Kabul edildi", offerDECLINED: "Reddedildi", customerLink: "Müşteri linki ↗", offerName: "Teklif adı", terms: "Şartlar (iş, süre, ödeme, iptal)", createOffer: "Teklif oluştur",
  gifts: "Hediye sertifikası", giftNote: "Parayı siz alırsınız; Karvan yalnızca kodu ve bakiyeyi izler.", balance: "bakiye", usedAmount: "Kullanılan tutar (AZN)", use: "Kullan", buyer: "Satın alan", createGift: "Sertifika oluştur",
  autoCount: "Randevu saati geçince otomatik düş (müşteri telefonu aynı olmalı)", weeklyTitle: "Haftalık özet", weeklyText: "Pazartesi günleri geçen haftanın geliri, siparişleri ve geciken faturaları e-postanıza gelir.",
  soon: "Yakında", soonText: "Ücretli planlar hazırlanıyor. Ücretsiz plan tam çalışır.", docTitle: "Ödemeden önce bir adım", docText: "Ücretli plan için kimlik belge numaranız gerekir. Herkese açık sayfada gösterilmez.", foreigner: "Yabancı uyrukluyum", passport: "Pasaport numarası", fin: "FİN kodu", proceed: "Devam et",
};

const all = { az, en, ru, tr };

export type ExtraWords = Extra;

export async function getExtra(): Promise<Extra> {
  return all[(await getLocale()) as keyof typeof all] ?? az;
}
