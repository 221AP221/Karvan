// Peşə üzrə başlanğıc şablonları: xidmət gizli yaradılır, satıcı qiyməti yazıb özü yayımlayır.
export const SERVICE_TEMPLATES = [
  { key: "usta", label: "Usta", data: { title: "Seans", description: "Seansın təsviri. Vaxtı təqvimdən seçin, beh ödənişi ilə rezervasiya təsdiqlənir.", priceType: "NEGOTIABLE", bookingEnabled: true, durationMin: 60, depositPercent: 30, location: "SELLER" } },
  { key: "repetitor", label: "Repetitor", data: { title: "Aylıq dərs paketi (8 dərs)", description: "Ayda 8 dərs. Qalan dərs sayı paket üzrə izlənilir.", priceType: "NEGOTIABLE", durationMin: 60, location: "ONLINE" } },
  { key: "foto", label: "Fotoqraf", data: { title: "Foto çəkiliş", description: "Çəkiliş, seçim və redaktə. Avans ödənilir, şəkillər razılaşdırılan tarixdə təhvil verilir.", priceType: "NEGOTIABLE", bookingEnabled: true, durationMin: 120, depositPercent: 50, location: "CUSTOMER" } },
  { key: "tort", label: "Tort və ev yeməyi", data: { title: "Sifarişlə tort", description: "Çatdırılma tarixini sifarişdə yazın. Hazırlığa avans alındıqdan sonra başlanır.", priceType: "NEGOTIABLE", depositPercent: 50, location: "CUSTOMER" } },
  { key: "dizayn", label: "Dizayner", data: { title: "Dizayn layihəsi", description: "Mərhələli iş: eskiz, düzəlişlər, yekun fayllar. Ödəniş mərhələlərlə aparılır.", priceType: "NEGOTIABLE", depositPercent: 30, location: "ONLINE" } },
] as const;
