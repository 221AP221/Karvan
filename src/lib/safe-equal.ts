import { timingSafeEqual } from "node:crypto";

// Sabit-vaxtlı müqayisə: CRON_SECRET kimi gizli dəyərləri sıradan `===` ilə
// yoxlamaq simvol-simvol vaxt fərqi yaradır (timing attack). Uzunluq fərqlidirsə
// dərhal `false` qaytarır — bu, yalnız uzunluğu açır, məzmunu yox.
export function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  return bufA.length === bufB.length && timingSafeEqual(bufA, bufB);
}
