/**
 * Satıcının öz ödəniş linkini (Payriff, m10, bank) yoxlayır. Link ictimai faktura səhifəsində
 * <a href> kimi göstərildiyi üçün yalnız https qəbul olunur (`javascript:` və s. olmaz).
 * Boş dəyər → null (link yoxdur), yanlış dəyər → false.
 */
export function parsePaymentLink(value: string): string | null | false {
  const text = value.trim();
  if (!text) return null;
  const url = URL.parse(/^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`);
  if (!url || url.protocol !== "https:" || url.username || url.password || !url.hostname.includes(".")) return false;
  return url.href.length <= 500 ? url.href : false;
}
