const LOCALES = { en: "en-GB", ru: "ru-RU" };

export const money = (n, lang) =>
  new Intl.NumberFormat(LOCALES[lang], { style: "currency", currency: "USD", currencyDisplay: "narrowSymbol", maximumFractionDigits: 0 }).format(n || 0);

export const num = (n, lang) => new Intl.NumberFormat(LOCALES[lang]).format(n || 0);

export function date(iso, lang, opts = { day: "numeric", month: "long", year: "numeric" }) {
  if (!iso) return "";
  return new Date(iso.length === 10 ? iso + "T00:00:00" : iso.replace(" ", "T") + (iso.length === 19 ? "Z" : "")).toLocaleDateString(LOCALES[lang], opts);
}

export const shortDate = (iso, lang) => date(iso, lang, { day: "numeric", month: "short" });
export const monthYear = (iso, lang) => date(iso.length === 7 ? iso + "-01" : iso, lang, { month: "long", year: "numeric" });

export function dateTime(iso, lang) {
  if (!iso) return "";
  return new Date(iso.replace(" ", "T") + "Z").toLocaleString(LOCALES[lang], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

export function dateRange(a, b, lang) {
  if (!b || a === b) return date(a, lang);
  const sameYear = a.slice(0, 4) === b.slice(0, 4);
  return `${date(a, lang, { day: "numeric", month: "short", ...(sameYear ? {} : { year: "numeric" }) })} – ${date(b, lang, { day: "numeric", month: "short", year: "numeric" })}`;
}

export function ruPlural(n, [one, few, many]) {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}

export const pick = (obj, lang) => (obj && (obj[lang] || obj.en || obj.ru)) || "";
