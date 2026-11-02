import { getSettings } from "./settings.js";
import { getTourBySlug, listTours, listDepartures, listFaqs } from "./catalog.js";
import { todayIso } from "../lib/http.js";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const pick = (obj, lang) => (obj && (obj[lang] || obj.en || obj.ru)) || "";
const clip = (s, n = 160) => (s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : s);

export const baseUrl = () => (process.env.PUBLIC_URL || `http://localhost:${process.env.PORT || 4173}`).replace(/\/$/, "");

export function imageUrl(img) {
  if (!img) return `${baseUrl()}/photos/kel-suu-1280.jpg`;
  if (img.startsWith("photo:")) return `${baseUrl()}/photos/${img.slice(6)}-1280.jpg`;
  return baseUrl() + img;
}

const PAGES = {
  "/tours": { en: ["Tours in Kyrgyzstan", "Small-group tours to Issyk-Kul, Song-Kul, Karakol and the Tien Shan with fixed dates and clear prices."], ru: ["Туры по Кыргызстану", "Туры в небольших группах на Иссык-Куль, Сон-Куль, в Каракол и горы Тянь-Шаня с фиксированными датами и понятными ценами."] },
  "/destinations": { en: ["Destinations in Kyrgyzstan", "Lakes, canyons, mountain valleys and Silk Road towns we travel to."], ru: ["Направления по Кыргызстану", "Озёра, каньоны, горные долины и города Шёлкового пути, куда мы ездим."] },
  "/about": { en: ["About us", "Who we are and how we organise tours in Kyrgyzstan."], ru: ["О нас", "Кто мы и как организуем туры по Кыргызстану."] },
  "/faq": { en: ["Frequently asked questions", "Booking, payment, cancellation, visas and what to expect on tour."], ru: ["Частые вопросы", "Бронирование, оплата, отмена, визы и чего ждать в поездке."] },
  "/contacts": { en: ["Contacts", "Call, write on WhatsApp or Telegram, or send an email."], ru: ["Контакты", "Позвоните, напишите в WhatsApp или Telegram или отправьте письмо."] },
  "/plan": { en: ["Plan your trip", "Find a tour by trip length and interests."], ru: ["Спланировать поездку", "Подберите тур по длительности и интересам."] },
  "/policies/cancellation": { en: ["Cancellation and refunds", "When and how much we refund if you cancel."], ru: ["Отмена и возврат", "Когда и сколько мы возвращаем при отмене."] },
  "/policies/payment": { en: ["Payment", "How payment works for our tours."], ru: ["Оплата", "Как устроена оплата туров."] },
  "/policies/privacy": { en: ["Privacy", "What personal data we collect and why."], ru: ["Конфиденциальность", "Какие данные мы собираем и зачем."] },
  "/policies/terms": { en: ["Booking terms", "Terms of booking and travel."], ru: ["Условия бронирования", "Условия бронирования и поездки."] },
  "/photo-credits": { en: ["Photo credits", "Authors and licences of the photographs on this site."], ru: ["Авторы фотографий", "Авторы и лицензии фотографий на сайте."] },
};

/** Returns the <head> tags for a URL path; tourists see the same page, crawlers get a meaningful title and preview. */
export function headFor(urlPath, lang) {
  const s = getSettings();
  const site = s.site.name;
  let title = `${site} — ${pick(s.site.tagline, lang)}`;
  let description = clip(pick(s.hero.subtitle, lang));
  let image = imageUrl(s.hero.image);
  let robots = "index,follow";
  let status = 200;
  const ld = [];
  const path = urlPath.replace(/\/+$/, "") || "/";

  if (path === "/") {
    ld.push({
      "@context": "https://schema.org",
      "@type": "TravelAgency",
      name: site,
      url: baseUrl(),
      email: s.contact.email,
      telephone: s.contact.phone,
      address: pick(s.contact.address, lang),
      image,
    });
  } else if (PAGES[path]) {
    const [t, d] = PAGES[path][lang];
    title = `${t} — ${site}`;
    description = d;
  } else if (path.startsWith("/tours/") && path.split("/").length === 3) {
    const tour = getTourBySlug(path.split("/")[2]);
    if (tour) {
      title = `${pick(tour.title, lang)} — ${site}`;
      description = clip(pick(tour.summary, lang));
      image = imageUrl(tour.cover_image);
      const offers = listDepartures(tour.id, { upcomingOnly: true })
        .filter((d) => d.state === "available")
        .slice(0, 10)
        .map((d) => ({ "@type": "Offer", price: d.price, priceCurrency: "USD", availability: "https://schema.org/InStock", validFrom: todayIso(), availabilityStarts: d.start_date, url: `${baseUrl()}/tours/${tour.slug}` }));
      ld.push({
        "@context": "https://schema.org",
        "@type": "TouristTrip",
        name: pick(tour.title, lang),
        description,
        image,
        touristType: tour.categories.map((c) => pick(c.name, "en")),
        itinerary: { "@type": "ItemList", itemListElement: tour.itinerary.map((d, i) => ({ "@type": "ListItem", position: i + 1, name: pick(d.title, lang) })) },
        provider: { "@type": "TravelAgency", name: site, url: baseUrl() },
        ...(offers.length ? { offers } : {}),
      });
    } else {
      title = `Not found — ${site}`;
      robots = "noindex";
      status = 404;
    }
  } else if (path.startsWith("/admin") || path.startsWith("/booking") || /^\/tours\/[^/]+\/book$/.test(path)) {
    robots = "noindex,nofollow";
  } else {
    title = `Not found — ${site}`;
    robots = "noindex";
    status = 404;
  }

  if (path === "/faq") {
    ld.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: listFaqs().map((f) => ({ "@type": "Question", name: pick(f.question, lang), acceptedAnswer: { "@type": "Answer", text: pick(f.answer, lang) } })),
    });
  }

  const canonical = `${baseUrl()}${path === "/" ? "/" : path}${lang === "ru" ? "?lang=ru" : ""}`;
  const tags = [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}">`,
    `<meta name="robots" content="${robots}">`,
    `<link rel="canonical" href="${esc(canonical)}">`,
    `<link rel="alternate" hreflang="en" href="${esc(`${baseUrl()}${path}`)}">`,
    `<link rel="alternate" hreflang="ru" href="${esc(`${baseUrl()}${path}?lang=ru`)}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="${esc(site)}">`,
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(description)}">`,
    `<meta property="og:image" content="${esc(image)}">`,
    `<meta property="og:url" content="${esc(canonical)}">`,
    `<meta property="og:locale" content="${lang === "ru" ? "ru_RU" : "en_GB"}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    ...ld.map((o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`),
  ];
  return { head: tags.join("\n    "), status };
}

export function sitemapXml() {
  const urls = ["/", "/tours", "/destinations", "/plan", "/about", "/faq", "/contacts", "/policies/cancellation", "/policies/payment", "/policies/terms", "/policies/privacy"];
  for (const t of listTours()) urls.push(`/tours/${t.slug}`);
  const body = urls
    .map(
      (u) =>
        `  <url><loc>${esc(baseUrl() + u)}</loc>` +
        `<xhtml:link rel="alternate" hreflang="en" href="${esc(baseUrl() + u)}"/>` +
        `<xhtml:link rel="alternate" hreflang="ru" href="${esc(baseUrl() + u + "?lang=ru")}"/></url>`
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${body}\n</urlset>\n`;
}

export function robotsTxt() {
  return `User-agent: *\nDisallow: /admin\nDisallow: /api/\nDisallow: /booking\nAllow: /\n\nSitemap: ${baseUrl()}/sitemap.xml\n`;
}
