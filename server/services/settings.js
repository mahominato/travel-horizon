import { db, json } from "../db.js";

/**
 * Editable site content. Values marked as placeholders must be replaced by the company in the admin panel;
 * the demo notice stays on until the manager switches it off.
 */
export const DEFAULT_SETTINGS = {
  site: {
    name: "Travel Horizon",
    tagline: { en: "Small-group tours across Kyrgyzstan", ru: "Туры по Кыргызстану в небольших группах" },
    demoNotice: true,
    demoText: {
      en: "Demo version: tours, prices, dates, contacts and example reviews are sample content. No real payments are taken.",
      ru: "Демо-версия: туры, цены, даты, контакты и примеры отзывов — демонстрационные. Реальные платежи не принимаются.",
    },
  },
  hero: {
    image: "photo:kel-suu",
    eyebrow: { en: "Kyrgyzstan · Tien Shan mountains", ru: "Кыргызстан · горы Тянь-Шаня" },
    title: { en: "Alpine lakes, nomad camps and roads few travellers take", ru: "Горные озёра, кочевые стоянки и дороги, по которым ездят немногие" },
    subtitle: {
      en: "Guided small-group tours with local drivers and hosts. Clear prices, fixed departure dates and a real person to talk to before you book.",
      ru: "Туры в небольших группах с местными водителями и хозяевами. Понятные цены, фиксированные даты выездов и живой менеджер, с которым можно поговорить до бронирования.",
    },
  },
  contact: {
    phone: "+996 000 000 000",
    whatsapp: "996000000000",
    telegram: "travelhorizon_demo",
    email: "hello@example.com",
    address: { en: "Bishkek, Kyrgyzstan (replace with office address)", ru: "Бишкек, Кыргызстан (укажите адрес офиса)" },
    hours: { en: "Every day, 9:00–21:00 (GMT+6)", ru: "Ежедневно, 9:00–21:00 (GMT+6)" },
    emergency: {
      en: "During a tour, call your guide first. Unified emergency number in Kyrgyzstan: 112.",
      ru: "Во время тура сначала звоните своему гиду. Единый номер экстренных служб в Кыргызстане: 112.",
    },
  },
  social: { instagram: "", facebook: "", tiktok: "", youtube: "" },
  about: {
    title: { en: "A small team that knows the roads", ru: "Небольшая команда, которая знает дороги" },
    body: {
      en: "Travel Horizon organises small-group tours across Kyrgyzstan together with local drivers, guides, guesthouses and yurt-camp families.\n\nWe publish fixed departure dates with the full price, so you know what you pay for before you book. A manager answers every request personally and stays in touch until you are back home.",
      ru: "Travel Horizon организует туры по Кыргызстану в небольших группах вместе с местными водителями, гидами, гостевыми домами и семьями из юрточных лагерей.\n\nМы публикуем фиксированные даты выездов с полной ценой, чтобы вы знали, за что платите, ещё до бронирования. Менеджер лично отвечает на каждую заявку и остаётся на связи, пока вы не вернётесь домой.",
    },
    company: {
      en: "Company details (registration number, licence) are added by the company in the admin panel.",
      ru: "Реквизиты компании (регистрационный номер, лицензия) добавляются в админ-панели.",
    },
  },
  home: {
    why: [
      {
        icon: "users",
        title: { en: "Small groups", ru: "Небольшие группы" },
        body: { en: "Every tour shows its group size. You travel with a few people, not a bus.", ru: "У каждого тура указан размер группы. Вы едете с несколькими людьми, а не автобусом." },
      },
      {
        icon: "receipt",
        title: { en: "The full price up front", ru: "Полная цена сразу" },
        body: { en: "What is included and what is not is listed on every tour page. No hidden fees.", ru: "Что входит в стоимость, а что нет — указано на странице каждого тура. Без скрытых платежей." },
      },
      {
        icon: "calendar",
        title: { en: "Real dates and seats", ru: "Реальные даты и места" },
        body: { en: "Pick a departure and see how many seats are left before you book.", ru: "Выберите дату выезда и посмотрите, сколько мест осталось, ещё до бронирования." },
      },
      {
        icon: "phone",
        title: { en: "A person, not a bot", ru: "Живой человек, а не бот" },
        body: { en: "A manager confirms each booking and is on WhatsApp and Telegram during your trip.", ru: "Менеджер подтверждает каждое бронирование и на связи в WhatsApp и Telegram во время поездки." },
      },
    ],
    experiences: [
      {
        image: "photo:song-kul-yurts",
        title: { en: "Nights in a yurt", ru: "Ночь в юрте" },
        body: { en: "Sleep in felt yurts on summer pastures and share dinner with herding families.", ru: "Ночёвка в войлочных юртах на летних пастбищах и ужин с семьями чабанов." },
      },
      {
        image: "photo:song-kul-horse",
        title: { en: "Horses and high pastures", ru: "Лошади и высокогорные пастбища" },
        body: { en: "Horses are part of daily life here. Short rides are possible on most lake tours.", ru: "Лошади здесь — часть повседневной жизни. На большинстве озёрных туров можно прокатиться верхом." },
      },
      {
        image: "photo:karakol-mosque",
        title: { en: "Silk Road towns", ru: "Города Шёлкового пути" },
        body: { en: "Wooden mosques, Russian churches and stone caravanserais tell the story of the region.", ru: "Деревянные мечети, русские храмы и каменные караван-сараи рассказывают историю региона." },
      },
    ],
  },
  booking: { depositPercent: 30, balanceDueDays: 7 },
  // Share of the tour price the company keeps when a booking is cancelled N or more days before departure.
  refundTiers: [
    { minDays: 14, retainPercent: 0 },
    { minDays: 7, retainPercent: 50 },
    { minDays: 0, retainPercent: 100 },
  ],
  policies: {
    cancellation: {
      en: "You can cancel online from your booking page or by contacting us. The refund depends on how many days are left before departure (see the table above).\n\nIf we cancel a departure, for example because of weather or road closures, you receive a full refund or can move to another date.\n\nRefunds are made to the original payment method. Card refunds usually take 3–10 business days to appear on your statement.",
      ru: "Отменить бронирование можно онлайн на странице бронирования или связавшись с нами. Размер возврата зависит от того, сколько дней осталось до выезда (см. таблицу выше).\n\nЕсли мы отменяем выезд, например из-за погоды или закрытой дороги, вы получаете полный возврат или можете перенести поездку на другую дату.\n\nДеньги возвращаются тем же способом, которым была оплата. Возврат на карту обычно занимает 3–10 рабочих дней.",
    },
    payment: {
      en: "Choose one of three options when you book: pay in full, pay a deposit to secure your seats, or ask a manager to call you and agree the payment.\n\nOnline card payment is not connected yet. Until it is, a manager sends payment details (bank transfer or payment link) after confirming your seats. Your booking page always shows what has been paid and what is due.\n\nPrices are per person in US dollars. If you pay in som, the amount is converted at the bank rate on the day of payment.",
      ru: "При бронировании выберите один из трёх вариантов: полная оплата, предоплата для закрепления мест или звонок менеджера для согласования оплаты.\n\nОнлайн-оплата картой пока не подключена. До подключения менеджер присылает реквизиты (банковский перевод или ссылку на оплату) после подтверждения мест. На странице бронирования всегда видно, что оплачено и сколько осталось.\n\nЦены указаны за человека в долларах США. При оплате в сомах сумма пересчитывается по курсу банка на день оплаты.",
    },
    privacy: {
      en: "We collect only the details needed to organise your trip: name, email, phone and the number of travellers. We share them only with the guide, driver and accommodation of your tour.\n\nWe do not sell your data. You can ask us to delete it at any time by email.",
      ru: "Мы собираем только данные, необходимые для организации поездки: имя, email, телефон и число участников. Мы передаём их только гиду, водителю и месту размещения вашего тура.\n\nМы не продаём ваши данные. Вы можете попросить удалить их в любой момент, написав нам на почту.",
    },
    terms: {
      en: "A booking is confirmed when a manager confirms it or when the required payment is received; you will see the status on your booking page and receive an email.\n\nMountain itineraries can change because of weather or road conditions. The guide may adjust the day plan for safety; the overall programme and services stay the same.\n\nTravel insurance with mountain activity cover is strongly recommended.",
      ru: "Бронирование подтверждено, когда его подтвердил менеджер или поступила необходимая оплата; статус виден на странице бронирования, также приходит письмо.\n\nВ горах маршрут может меняться из-за погоды или состояния дорог. Гид может скорректировать план дня ради безопасности; программа и услуги в целом сохраняются.\n\nНастоятельно рекомендуем страховку, покрывающую активный отдых в горах.",
    },
  },
};

export const SETTING_KEYS = Object.keys(DEFAULT_SETTINGS);

export function getSettings() {
  const rows = db.prepare("SELECT key, value FROM settings").all();
  const out = structuredClone(DEFAULT_SETTINGS);
  for (const r of rows) if (r.key in out) out[r.key] = json.parse(r.value, out[r.key]);
  return out;
}

export function getSetting(key) {
  return getSettings()[key];
}

export function saveSetting(key, value) {
  db.prepare(
    "INSERT INTO settings (key, value, updated_at) VALUES (?, ?, datetime('now')) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at"
  ).run(key, json.str(value));
}
