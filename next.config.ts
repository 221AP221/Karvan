import { fileURLToPath } from "node:url";
import { dirname } from "node:path";
import type { NextConfig } from "next";

// Turbopack layihənin kökünü lock faylına görə tapır. İstifadəçinin ev qovluğunda
// təsadüfi bir package-lock.json qalıbsa, kök oraya sürüşür və xəbərdarlıq çıxır.
// Kökü açıq göstəririk: bu fayl layihənin kökündədir.
const root = dirname(fileURLToPath(import.meta.url));

// NFR-SEC-11: bütün cavablara tətbiq olunan təhlükəsizlik başlıqları.
// CSP nisbətən sərbəstdir ('unsafe-inline'), çünki Tailwind sətiriçi style
// atributları və Next.js-in öz runtime-ı buna etibar edir; xarici skript/şəkil
// domeni yoxdur (bütün media /api/media üzərindən eyni mənbədən gəlir).
const SECURITY_HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      // React yalnız dev rejimində eval() işlədir; produksiyada icazə verilmir
      `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "font-src 'self' data:",
      "connect-src 'self'",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  serverExternalPackages: ["@react-pdf/renderer"],
  outputFileTracingIncludes: { "/api/invoices/*": ["./assets/fonts/*.ttf"] },
  turbopack: { root },
  experimental: {
    // Next.js-in təhlükəsizlik yeniləmələri bu bayraqla izlənir.
    agentUpgrade: "security",
    // Panel səhifələri dinamikdir: standart olaraq hər keçid serverə gedir.
    // 30 saniyəlik müştəri keşi "geri/irəli" və menyu arasında gedib-gəlməni ani edir.
    // Dəyişiklik edən əməliyyatlar revalidatePath çağırdığı üçün köhnə məlumat qalmır.
    staleTimes: { dynamic: 30, static: 180 },
  },
  async headers() {
    return [{ source: "/:path*", headers: SECURITY_HEADERS }];
  },
};

export default nextConfig;
