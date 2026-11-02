import { db, tx, json } from "../db.js";
import { todayIso } from "../lib/http.js";

/*
 * Demo catalogue for a fresh database. Prices, dates and example reviews are sample content
 * (the site shows a demo notice until the company switches it off in the admin panel).
 */

const L = (en, ru) => ({ en, ru });
const day = (title, body) => ({ title, body });

const CATEGORIES = [
  ["adventure", L("Adventure", "Приключения")],
  ["culture", L("Culture", "Культура")],
  ["lakes", L("Lakes", "Озёра")],
  ["relaxation", L("Relaxation", "Отдых")],
];

const DESTINATIONS = [
  {
    slug: "issyk-kul",
    name: L("Issyk-Kul", "Иссык-Куль"),
    region: L("Issyk-Kul Region", "Иссык-Кульская область"),
    description: L(
      "One of the largest alpine lakes in the world, at 1,607 m. It never freezes, and the Tien Shan ranges rise on both shores.",
      "Одно из крупнейших высокогорных озёр мира на высоте 1607 м. Оно не замерзает, а по обоим берегам поднимаются хребты Тянь-Шаня."
    ),
    image: "photo:issyk-kul",
  },
  {
    slug: "karakol",
    name: L("Karakol and the Terskey Ala-Too", "Каракол и Терскей Ала-Тоо"),
    region: L("East of Issyk-Kul", "Восток Иссык-Куля"),
    description: L(
      "A frontier town with a wooden Dungan mosque and an Orthodox cathedral, and the gateway to the best treks in the country.",
      "Город с деревянной дунганской мечетью и православным собором — ворота к лучшим трекам страны."
    ),
    image: "photo:karakol-mosque",
  },
  {
    slug: "naryn",
    name: L("Naryn and the high pastures", "Нарын и высокогорные пастбища"),
    region: L("Naryn Region", "Нарынская область"),
    description: L(
      "Summer pastures above 3,000 m: Song-Kul lake, the Tash Rabat caravanserai and the turquoise Kel-Suu.",
      "Летние пастбища выше 3000 м: озеро Сон-Куль, караван-сарай Таш-Рабат и бирюзовое Кель-Суу."
    ),
    image: "photo:song-kul",
  },
  {
    slug: "chuy",
    name: L("Bishkek and the Chuy valley", "Бишкек и Чуйская долина"),
    region: L("Chuy Region", "Чуйская область"),
    description: L(
      "Day trips from the capital: the Ala-Archa gorge and the 11th-century Burana Tower.",
      "Однодневные поездки из столицы: ущелье Ала-Арча и башня Бурана XI века."
    ),
    image: "photo:ala-archa",
  },
  {
    slug: "osh",
    name: L("Osh and the south", "Ош и юг страны"),
    region: L("Osh Region", "Ошская область"),
    description: L(
      "One of the oldest cities of Central Asia, with the sacred Sulaiman-Too mountain at its centre.",
      "Один из древнейших городов Центральной Азии со священной горой Сулайман-Тоо в центре."
    ),
    image: "photo:sulaiman-too",
  },
];

const BRING_DAY = L(
  ["Comfortable walking shoes", "Sun hat and sunscreen", "Water bottle", "Light rain jacket", "Passport or ID"],
  ["Удобная обувь для ходьбы", "Головной убор и солнцезащитный крем", "Бутылка для воды", "Лёгкая непромокаемая куртка", "Паспорт или удостоверение личности"]
);
const BRING_MULTI = L(
  ["Passport", "Warm layers (nights are cold above 2,500 m)", "Rain jacket", "Sturdy shoes", "Sunglasses and sunscreen", "Personal medicine", "Cash in som for small purchases"],
  ["Паспорт", "Тёплые вещи (выше 2500 м ночи холодные)", "Дождевик", "Крепкая обувь", "Солнцезащитные очки и крем", "Личная аптечка", "Наличные в сомах для мелких покупок"]
);
const EXCLUDED = L(
  ["Flights to Kyrgyzstan", "Travel insurance", "Alcoholic drinks", "Tips for guide and driver"],
  ["Перелёт в Кыргызстан", "Туристическая страховка", "Алкогольные напитки", "Чаевые гиду и водителю"]
);
const withExtra = (base, extraEn = [], extraRu = []) => ({ en: [...base.en, ...extraEn], ru: [...base.ru, ...extraRu] });

const TOURS = [
  {
    slug: "song-kul-yurt-camp",
    featured: 1,
    destination: "naryn",
    categories: ["lakes", "culture"],
    title: L("Song-Kul: three days with herders at 3,016 m", "Сон-Куль: три дня у чабанов на высоте 3016 м"),
    summary: L(
      "Cross the Kalmak-Ashuu pass to a high pasture lake, sleep in a yurt camp and ride with local herders at dawn.",
      "Через перевал Калмак-Ашуу к высокогорному озеру, ночёвка в юрточном лагере и конная прогулка с чабанами на рассвете."
    ),
    description: L(
      "Song-Kul is a summer pasture lake where families bring their horses, sheep and yaks from June to August. There are no permanent buildings on the shore, only seasonal yurt camps.\n\nYou stay two nights in a family-run camp, eat home-cooked meals and have time to walk, ride or simply watch the weather move over the lake.",
      "Сон-Куль — озеро на летних пастбищах, куда с июня по август семьи пригоняют лошадей, овец и яков. На берегу нет постоянных построек, только сезонные юрточные лагеря.\n\nВы проведёте две ночи в семейном лагере, будете есть домашнюю еду и сможете гулять, кататься верхом или просто смотреть, как над озером меняется погода."
    ),
    duration_days: 3,
    base_price: 190,
    difficulty: "easy",
    group_size: 10,
    altitude: 3016,
    season: L("June – August", "июнь – август"),
    months: [6, 7, 8],
    cover: "photo:song-kul-yurts",
    gallery: ["photo:song-kul", "photo:song-kul-horse", "photo:song-kul-camp"],
    itinerary: [
      day(L("Bishkek – Kochkor – Song-Kul", "Бишкек – Кочкор – Сон-Куль"), L("Drive east, visit a felt workshop in Kochkor, cross the Kalmak-Ashuu pass (3,446 m) and reach the yurt camp by evening.", "Дорога на восток, мастерская войлока в Кочкоре, перевал Калмак-Ашуу (3446 м) и юрточный лагерь к вечеру.")),
      day(L("A day on the pastures", "День на пастбищах"), L("Optional horse ride along the shore, a visit to a herding family and kumys tasting. Free afternoon.", "Конная прогулка вдоль берега по желанию, в гостях у семьи чабанов, дегустация кымыза. Свободное время после обеда.")),
      day(L("Sunrise and return", "Рассвет и возвращение"), L("Sunrise over the lake, breakfast, and the drive back to Bishkek with a lunch stop in Kochkor.", "Рассвет над озером, завтрак и дорога в Бишкек с обедом в Кочкоре.")),
    ],
    included: withExtra(L(["Transport in a 4×4 or minivan", "English or Russian-speaking guide", "2 nights in a yurt camp"], ["Транспорт на внедорожнике или минивэне", "Гид со знанием английского или русского", "2 ночи в юрточном лагере"]), ["All meals from lunch on day 1 to lunch on day 3", "One hour of horse riding"], ["Питание с обеда 1-го дня до обеда 3-го дня", "Один час конной прогулки"]),
    excluded: EXCLUDED,
    bring: BRING_MULTI,
    accommodation: L("Shared yurts for 2–4 people with blankets and mattresses. Shared outdoor toilets; no showers at the camp.", "Юрты на 2–4 человека с одеялами и матрасами. Общие туалеты на улице, душа в лагере нет."),
    meals: L("Home-cooked meals at the camp: bread, soup, plov or beshbarmak, fresh dairy.", "Домашняя еда в лагере: хлеб, суп, плов или бешбармак, свежие молочные продукты."),
    transport: L("4×4 or minivan with an experienced mountain driver. About 6 hours of driving each way.", "Внедорожник или минивэн с опытным горным водителем. Около 6 часов в дороге в одну сторону."),
    meeting: L("Departure 08:00 from your hotel in Bishkek. Return to Bishkek around 19:00 on day 3.", "Выезд в 08:00 от вашей гостиницы в Бишкеке. Возвращение в Бишкек около 19:00 на 3-й день."),
  },
  {
    slug: "issyk-kul-lake-and-petroglyphs",
    featured: 1,
    destination: "issyk-kul",
    categories: ["lakes", "relaxation"],
    title: L("Issyk-Kul: lake days and the Cholpon-Ata petroglyphs", "Иссык-Куль: дни у озера и петроглифы Чолпон-Аты"),
    summary: L(
      "Four unhurried days on the north shore: swimming, an open-air museum of rock carvings and a sunset boat trip.",
      "Четыре неспешных дня на северном берегу: купание, музей наскальных рисунков под открытым небом и прогулка на катере на закате."
    ),
    description: L(
      "Issyk-Kul sits at 1,607 m and never freezes. In summer the water is warm enough to swim, and the snowy Kungey and Terskey ranges frame every view.\n\nThis is a relaxed trip with a comfortable hotel on the shore and short excursions.",
      "Иссык-Куль лежит на высоте 1607 м и не замерзает. Летом вода достаточно тёплая для купания, а снежные хребты Кунгей и Терскей обрамляют каждый вид.\n\nЭто спокойная поездка с комфортной гостиницей на берегу и короткими экскурсиями."
    ),
    duration_days: 4,
    base_price: 240,
    difficulty: "easy",
    group_size: 12,
    altitude: 1607,
    season: L("June – September", "июнь – сентябрь"),
    months: [6, 7, 8, 9],
    cover: "photo:issyk-kul",
    gallery: ["photo:issyk-kul-panorama", "photo:tien-shan"],
    itinerary: [
      day(L("Bishkek – Cholpon-Ata", "Бишкек – Чолпон-Ата"), L("Drive through the Boom gorge, check in at the hotel and spend the evening on the beach.", "Дорога через Боомское ущелье, заселение и вечер на пляже.")),
      day(L("Petroglyphs and Rukh Ordo", "Петроглифы и «Рух Ордо»"), L("Open-air museum of rock carvings, the Rukh Ordo cultural centre and a sunset boat trip.", "Музей петроглифов под открытым небом, культурный центр «Рух Ордо» и прогулка на катере на закате.")),
      day(L("Free day", "Свободный день"), L("Beach time, or an optional trip to the Grigoriev gorge (extra cost).", "Отдых на пляже или поездка в Григорьевское ущелье по желанию (за доплату).")),
      day(L("Return to Bishkek", "Возвращение в Бишкек"), L("Morning swim and drive back to Bishkek, arriving in the afternoon.", "Утреннее купание и дорога в Бишкек, прибытие после обеда.")),
    ],
    included: L(["Transport Bishkek – Cholpon-Ata – Bishkek", "Guide on excursion days", "3 nights in a lakeside hotel (twin rooms)", "Breakfasts", "Boat trip and museum tickets"], ["Трансфер Бишкек – Чолпон-Ата – Бишкек", "Гид в дни экскурсий", "3 ночи в гостинице на берегу (двухместные номера)", "Завтраки", "Прогулка на катере и билеты в музеи"]),
    excluded: withExtra(EXCLUDED, ["Lunches and dinners", "Grigoriev gorge trip"], ["Обеды и ужины", "Поездка в Григорьевское ущелье"]),
    bring: withExtra(BRING_DAY, ["Swimwear"], ["Купальник"]),
    accommodation: L("Lakeside hotel, twin rooms with private bathroom. Single room on request (extra cost).", "Гостиница на берегу, двухместные номера с удобствами. Одноместный номер по запросу (за доплату)."),
    meals: L("Breakfast at the hotel. Lunches and dinners at cafés of your choice.", "Завтрак в гостинице. Обеды и ужины в кафе на ваш выбор."),
    transport: L("Air-conditioned minivan. About 4 hours from Bishkek.", "Минивэн с кондиционером. Около 4 часов от Бишкека."),
    meeting: L("Departure 09:00 from your hotel in Bishkek. Return around 16:00 on day 4.", "Выезд в 09:00 от вашей гостиницы в Бишкеке. Возвращение около 16:00 на 4-й день."),
  },
  {
    slug: "karakol-ala-kul-trek",
    featured: 1,
    destination: "karakol",
    categories: ["adventure", "lakes"],
    title: L("Karakol and the Ala-Kul trek", "Каракол и поход к озеру Ала-Куль"),
    summary: L(
      "Five days on one of the best treks in Central Asia: over the 3,860 m Ala-Kul pass and down to the Altyn-Arashan hot springs.",
      "Пять дней на одном из лучших маршрутов Центральной Азии: через перевал Ала-Куль (3860 м) к горячим источникам Алтын-Арашан."
    ),
    description: L(
      "Start in Karakol with its wooden Dungan mosque and Holy Trinity Cathedral, then walk up the Karakol valley to the turquoise Ala-Kul lake.\n\nThis is a real mountain trek with long ascents. Porters carry the camp equipment; you carry a day pack.",
      "Начало в Караколе с деревянной дунганской мечетью и Свято-Троицким собором, затем подъём по Каракольскому ущелью к бирюзовому озеру Ала-Куль.\n\nЭто настоящий горный поход с долгими подъёмами. Снаряжение лагеря несут носильщики, у вас только рюкзак на день."
    ),
    duration_days: 5,
    base_price: 320,
    difficulty: "challenging",
    group_size: 8,
    altitude: 3860,
    season: L("July – September", "июль – сентябрь"),
    months: [7, 8, 9],
    cover: "photo:ala-kul",
    gallery: ["photo:karakol-mosque", "photo:karakol-cathedral", "photo:altyn-arashan"],
    itinerary: [
      day(L("Karakol", "Каракол"), L("Walk through Karakol: the Dungan mosque, the Holy Trinity Cathedral and ashlyan-fu noodles for lunch. Equipment check.", "Прогулка по Караколу: дунганская мечеть, Свято-Троицкий собор и ашлян-фу на обед. Проверка снаряжения.")),
      day(L("Karakol valley to Sirota camp", "Каракольское ущелье, лагерь Сирота"), L("About 6 hours of walking through spruce forest along the river.", "Около 6 часов пешком по еловому лесу вдоль реки.")),
      day(L("Ala-Kul lake", "Озеро Ала-Куль"), L("A steep climb past waterfalls to the lake at 3,532 m. Camp near the shore.", "Крутой подъём мимо водопадов к озеру на высоте 3532 м. Лагерь у берега.")),
      day(L("Ala-Kul pass and Altyn-Arashan", "Перевал Ала-Куль и Алтын-Арашан"), L("Over the 3,860 m pass and down to the hot springs of Altyn-Arashan. Night in a guesthouse.", "Через перевал 3860 м и спуск к горячим источникам Алтын-Арашан. Ночёвка в гостевом доме.")),
      day(L("Back to Karakol", "Возвращение в Каракол"), L("Descent to Ak-Suu village and transfer to Karakol by early afternoon.", "Спуск в село Ак-Суу и трансфер в Каракол к обеду.")),
    ],
    included: L(["Certified mountain guide", "Porters for group equipment", "Tents, mats and kitchen equipment", "1 night in a Karakol guesthouse, 1 night in Altyn-Arashan", "All meals on the trek", "National park fees", "Transfers to and from the trailhead"], ["Сертифицированный горный гид", "Носильщики для общего снаряжения", "Палатки, коврики и кухонное снаряжение", "1 ночь в гостевом доме в Караколе, 1 ночь в Алтын-Арашане", "Всё питание на маршруте", "Сборы национального парка", "Трансферы до начала и с конца маршрута"]),
    excluded: withExtra(EXCLUDED, ["Transport Bishkek – Karakol", "Sleeping bag (rental available)"], ["Дорога Бишкек – Каракол", "Спальный мешок (можно взять в аренду)"]),
    bring: withExtra(BRING_MULTI, ["Trekking boots", "Sleeping bag rated to −5 °C", "Trekking poles", "Head torch"], ["Треккинговые ботинки", "Спальный мешок до −5 °C", "Треккинговые палки", "Налобный фонарь"]),
    accommodation: L("2 nights in tents (2 people per tent), 2 nights in guesthouses with shared bathrooms.", "2 ночи в палатках (по 2 человека), 2 ночи в гостевых домах с общими удобствами."),
    meals: L("Breakfast, packed lunch and hot dinner every day, cooked by the team.", "Каждый день завтрак, перекус в дорогу и горячий ужин, которые готовит команда."),
    transport: L("Transfers in Karakol by minivan; the rest is on foot.", "Трансферы по Караколу на минивэне, остальное пешком."),
    meeting: L("Meet at 09:00 at the guesthouse in Karakol. The trek ends in Karakol around 14:00 on day 5.", "Встреча в 09:00 в гостевом доме в Караколе. Поход заканчивается в Караколе около 14:00 на 5-й день."),
  },
  {
    slug: "ala-archa-day-hike",
    featured: 1,
    destination: "chuy",
    categories: ["adventure"],
    title: L("Ala-Archa: day hike to the Ak-Sai waterfall", "Ала-Арча: поход к водопаду Ак-Сай"),
    summary: L(
      "A granite gorge with juniper forest and glaciers 40 km from Bishkek. A full mountain day without an overnight stay.",
      "Гранитное ущелье с арчовым лесом и ледниками в 40 км от Бишкека. Полноценный горный день без ночёвки."
    ),
    description: L(
      "The trail climbs about 800 m to the Ak-Sai waterfall with views of the Ala-Archa glaciers. Good fitness is enough; no technical sections.",
      "Тропа поднимается примерно на 800 м к водопаду Ак-Сай с видом на ледники Ала-Арчи. Достаточно хорошей физической формы, технических участков нет."
    ),
    duration_days: 1,
    base_price: 45,
    difficulty: "moderate",
    group_size: 12,
    altitude: 3300,
    season: L("May – October", "май – октябрь"),
    months: [5, 6, 7, 8, 9, 10],
    cover: "photo:ala-archa",
    gallery: ["photo:tien-shan"],
    itinerary: [day(L("Ak-Sai waterfall", "Водопад Ак-Сай"), L("Pick-up at 08:00, 5–6 hours of hiking with a picnic lunch, back in Bishkek by 19:00.", "Выезд в 08:00, 5–6 часов похода с обедом-пикником, возвращение в Бишкек к 19:00."))],
    included: L(["Transport from and to Bishkek", "Hiking guide", "Picnic lunch", "National park entrance fee"], ["Трансфер из Бишкека и обратно", "Гид по маршруту", "Обед-пикник", "Вход в национальный парк"]),
    excluded: EXCLUDED,
    bring: withExtra(BRING_DAY, ["Hiking shoes with good grip", "Warm layer"], ["Обувь для походов с хорошим протектором", "Тёплая кофта"]),
    accommodation: L("No overnight stay.", "Без ночёвки."),
    meals: L("Picnic lunch on the trail.", "Обед-пикник на маршруте."),
    transport: L("Minivan, about 1 hour from Bishkek.", "Минивэн, около 1 часа от Бишкека."),
    meeting: L("Pick-up 08:00 from hotels in central Bishkek.", "Сбор в 08:00 у гостиниц в центре Бишкека."),
  },
  {
    slug: "jeti-oguz-and-skazka-canyon",
    destination: "issyk-kul",
    categories: ["adventure"],
    title: L("Jeti-Oguz red rocks and Skazka canyon", "Красные скалы Джеты-Огуз и каньон Сказка"),
    summary: L(
      "Two days among red sandstone: the Seven Bulls rocks, the Broken Heart cliff and the wind-carved ridges of Skazka.",
      "Два дня среди красного песчаника: скалы «Семь быков», «Разбитое сердце» и выветренные гряды каньона Сказка."
    ),
    description: L(
      "Easy walks and big colours on the south shore of Issyk-Kul. The night is spent in a guesthouse in Jeti-Oguz village.",
      "Лёгкие прогулки и яркие краски южного берега Иссык-Куля. Ночёвка в гостевом доме в селе Джеты-Огуз."
    ),
    duration_days: 2,
    base_price: 130,
    difficulty: "easy",
    group_size: 12,
    altitude: 2200,
    season: L("May – October", "май – октябрь"),
    months: [5, 6, 7, 8, 9, 10],
    cover: "photo:jeti-oguz",
    gallery: ["photo:skazka"],
    itinerary: [
      day(L("Karakol – Jeti-Oguz", "Каракол – Джеты-Огуз"), L("Walk to the Seven Bulls rocks and the Broken Heart cliff, then up the valley of flowers.", "Прогулка к скалам «Семь быков» и «Разбитое сердце», затем по долине цветов.")),
      day(L("Skazka canyon", "Каньон Сказка"), L("Late-morning walk through Skazka canyon, swim at Tosor beach, return to Karakol.", "Прогулка по каньону Сказка, купание на пляже Тосор, возвращение в Каракол.")),
    ],
    included: L(["Transport from and to Karakol", "Guide", "1 night in a guesthouse", "Dinner and breakfast"], ["Трансфер из Каракола и обратно", "Гид", "1 ночь в гостевом доме", "Ужин и завтрак"]),
    excluded: withExtra(EXCLUDED, ["Lunches"], ["Обеды"]),
    bring: withExtra(BRING_DAY, ["Swimwear"], ["Купальник"]),
    accommodation: L("Family guesthouse, twin rooms, shared bathroom.", "Семейный гостевой дом, двухместные комнаты, удобства на этаже."),
    meals: L("Dinner and breakfast at the guesthouse.", "Ужин и завтрак в гостевом доме."),
    transport: L("Minivan.", "Минивэн."),
    meeting: L("Departure 09:00 from Karakol. Return around 18:00 on day 2.", "Выезд в 09:00 из Каракола. Возвращение около 18:00 на 2-й день."),
  },
  {
    slug: "tash-rabat-caravanserai",
    destination: "naryn",
    categories: ["culture"],
    title: L("Tash Rabat: a stone caravanserai on the Silk Road", "Таш-Рабат: каменный караван-сарай на Шёлковом пути"),
    summary: L(
      "A 15th-century stone caravanserai in a quiet valley near the Chinese border. Overnight in a yurt camp beside it.",
      "Каменный караван-сарай XV века в тихой долине у границы с Китаем. Ночёвка в юрточном лагере рядом."
    ),
    description: L(
      "Tash Rabat stands at 3,200 m on an old route between the Fergana valley and Kashgar. Walk inside its 31 rooms, then climb the ridge above for views to the Chatyr-Kul basin.",
      "Таш-Рабат стоит на высоте 3200 м на старом пути между Ферганской долиной и Кашгаром. Можно пройти по его 31 комнате, а затем подняться на хребет с видом на котловину Чатыр-Куля."
    ),
    duration_days: 2,
    base_price: 160,
    difficulty: "easy",
    group_size: 8,
    altitude: 3200,
    season: L("June – September", "июнь – сентябрь"),
    months: [6, 7, 8, 9],
    cover: "photo:tash-rabat",
    gallery: ["photo:tien-shan"],
    itinerary: [
      day(L("Naryn – Tash Rabat", "Нарын – Таш-Рабат"), L("Drive south through At-Bashy, settle in the yurt camp and visit the caravanserai at golden hour.", "Дорога на юг через Ат-Башы, заселение в юрточный лагерь и осмотр караван-сарая в вечернем свете.")),
      day(L("Ridge walk and return", "Прогулка по хребту и возвращение"), L("Morning walk to the ridge viewpoint, lunch and return to Naryn.", "Утренний подъём на смотровую точку, обед и возвращение в Нарын.")),
    ],
    included: L(["Transport from and to Naryn", "Guide", "1 night in a yurt camp", "Dinner, breakfast and lunch", "Caravanserai entrance"], ["Трансфер из Нарына и обратно", "Гид", "1 ночь в юрточном лагере", "Ужин, завтрак и обед", "Вход в караван-сарай"]),
    excluded: withExtra(EXCLUDED, ["Transport Bishkek – Naryn"], ["Дорога Бишкек – Нарын"]),
    bring: BRING_MULTI,
    accommodation: L("Yurt camp, 2–4 people per yurt.", "Юрточный лагерь, по 2–4 человека в юрте."),
    meals: L("Home-cooked meals at the camp.", "Домашняя еда в лагере."),
    transport: L("4×4, about 3 hours each way from Naryn.", "Внедорожник, около 3 часов в одну сторону от Нарына."),
    meeting: L("Departure 09:00 from Naryn.", "Выезд в 09:00 из Нарына."),
  },
  {
    slug: "kel-suu-lake-expedition",
    destination: "naryn",
    categories: ["adventure", "lakes"],
    title: L("Kel-Suu: the hidden lake near the Chinese border", "Кель-Суу: скрытое озеро у границы с Китаем"),
    summary: L(
      "A four-day 4×4 expedition to a turquoise lake between sheer cliffs. Border-zone permit arranged by us.",
      "Четырёхдневная экспедиция на внедорожниках к бирюзовому озеру среди отвесных скал. Пропуск в погранзону оформляем мы."
    ),
    description: L(
      "Kel-Suu lies at about 3,500 m in the Kok-Kiya valley. The road is rough and the last part is a walk of about 3 hours. The lake level and access change from year to year.",
      "Кель-Суу лежит на высоте около 3500 м в долине Кок-Кия. Дорога тяжёлая, последний участок — пешком около 3 часов. Уровень воды и подъезд меняются из года в год."
    ),
    duration_days: 4,
    base_price: 380,
    difficulty: "moderate",
    group_size: 8,
    altitude: 3500,
    season: L("July – September", "июль – сентябрь"),
    months: [7, 8, 9],
    cover: "photo:kel-suu",
    gallery: ["photo:kel-suu-gorge", "photo:tien-shan"],
    itinerary: [
      day(L("Bishkek – Naryn", "Бишкек – Нарын"), L("Long drive south to Naryn, night in a guesthouse.", "Долгая дорога на юг до Нарына, ночёвка в гостевом доме.")),
      day(L("Naryn – Kok-Kiya valley", "Нарын – долина Кок-Кия"), L("Border checkpoint and drive to the yurt camp in the Kok-Kiya valley.", "Пограничный пост и дорога до юрточного лагеря в долине Кок-Кия.")),
      day(L("Kel-Suu lake", "Озеро Кель-Суу"), L("Walk to the lake (about 3 hours each way), optional boat ride on the lake.", "Пеший путь к озеру (около 3 часов в одну сторону), катание на лодке по желанию.")),
      day(L("Return to Bishkek", "Возвращение в Бишкек"), L("Drive back to Bishkek, arriving late evening.", "Дорога в Бишкек, прибытие поздно вечером.")),
    ],
    included: L(["4×4 transport with driver", "Guide", "Border-zone permit", "1 night in a guesthouse, 2 nights in a yurt camp", "All meals from day 2"], ["Внедорожник с водителем", "Гид", "Пропуск в погранзону", "1 ночь в гостевом доме, 2 ночи в юрточном лагере", "Всё питание со 2-го дня"]),
    excluded: withExtra(EXCLUDED, ["Boat ride on the lake", "Meals on day 1"], ["Лодка на озере", "Питание в 1-й день"]),
    bring: withExtra(BRING_MULTI, ["Passport copy for the permit (sent 14 days before)"], ["Копия паспорта для пропуска (за 14 дней)"]),
    accommodation: L("Guesthouse in Naryn, yurt camp in the Kok-Kiya valley.", "Гостевой дом в Нарыне, юрточный лагерь в долине Кок-Кия."),
    meals: L("Home-cooked meals at the guesthouse and camp.", "Домашняя еда в гостевом доме и лагере."),
    transport: L("4×4 vehicles only; about 8 hours of driving on days 1 and 4.", "Только внедорожники; около 8 часов в дороге в 1-й и 4-й день."),
    meeting: L("Departure 07:00 from your hotel in Bishkek.", "Выезд в 07:00 от вашей гостиницы в Бишкеке."),
  },
  {
    slug: "altyn-arashan-hot-springs",
    destination: "karakol",
    categories: ["adventure", "relaxation"],
    title: L("Altyn-Arashan: hike to the hot springs", "Алтын-Арашан: поход к горячим источникам"),
    summary: L(
      "Walk up a pine valley to natural hot pools beneath Palatka Peak, or ride up by 4×4. Two nights in a mountain guesthouse.",
      "Подъём по хвойной долине к природным горячим источникам под пиком Палатка — пешком или на внедорожнике. Две ночи в горном гостевом доме."
    ),
    description: L(
      "Altyn-Arashan is a high valley at 2,600 m with radon hot springs. The walk up is about 14 km; luggage goes by car.",
      "Алтын-Арашан — высокогорная долина на 2600 м с радоновыми горячими источниками. Подъём около 14 км, багаж едет на машине."
    ),
    duration_days: 3,
    base_price: 210,
    difficulty: "moderate",
    group_size: 10,
    altitude: 2600,
    season: L("June – September", "июнь – сентябрь"),
    months: [6, 7, 8, 9],
    cover: "photo:altyn-arashan",
    gallery: ["photo:karakol-cathedral"],
    itinerary: [
      day(L("Ak-Suu to Altyn-Arashan", "Ак-Суу – Алтын-Арашан"), L("Hike 14 km up the valley; evening in the hot springs.", "Подъём 14 км по долине, вечер в горячих источниках.")),
      day(L("Palatka viewpoint", "Вид на пик Палатка"), L("Walk up the valley towards Palatka Peak, afternoon at the springs.", "Прогулка по долине к пику Палатка, после обеда отдых на источниках.")),
      day(L("Back to Karakol", "Возвращение в Каракол"), L("Descent and transfer to Karakol.", "Спуск и трансфер в Каракол.")),
    ],
    included: L(["Transfers from and to Karakol", "Guide", "2 nights in a mountain guesthouse", "All meals in the valley", "Hot spring fees", "Luggage transport by 4×4"], ["Трансферы из Каракола и обратно", "Гид", "2 ночи в горном гостевом доме", "Всё питание в долине", "Оплата источников", "Доставка багажа на внедорожнике"]),
    excluded: withExtra(EXCLUDED, ["4×4 ride up instead of walking (extra cost)"], ["Подъём на внедорожнике вместо пешего (за доплату)"]),
    bring: withExtra(BRING_MULTI, ["Swimwear for the springs", "Hiking shoes"], ["Купальник для источников", "Обувь для походов"]),
    accommodation: L("Mountain guesthouse, rooms for 2–4 people, shared bathrooms.", "Горный гостевой дом, комнаты на 2–4 человека, общие удобства."),
    meals: L("Breakfast, lunch and dinner at the guesthouse.", "Завтрак, обед и ужин в гостевом доме."),
    transport: L("Minivan to Ak-Suu village, then on foot.", "Минивэн до села Ак-Суу, дальше пешком."),
    meeting: L("Departure 09:00 from Karakol.", "Выезд в 09:00 из Каракола."),
  },
  {
    slug: "burana-tower-chuy-valley",
    destination: "chuy",
    categories: ["culture"],
    title: L("Burana Tower and the Chuy valley", "Башня Бурана и Чуйская долина"),
    summary: L(
      "Half a day from Bishkek to the 11th-century minaret of the city of Balasagun and its field of stone balbals.",
      "Полдня из Бишкека к минарету XI века древнего Баласагуна и полю каменных балбалов."
    ),
    description: L(
      "Burana is all that stands of Balasagun, a Karakhanid capital on the Silk Road. A small museum and the balbal stone figures complete the visit.",
      "Бурана — всё, что осталось от Баласагуна, столицы Караханидов на Шёлковом пути. Небольшой музей и каменные балбалы дополняют поездку."
    ),
    duration_days: 1,
    base_price: 40,
    difficulty: "easy",
    group_size: 15,
    altitude: 1500,
    season: L("April – October", "апрель – октябрь"),
    months: [4, 5, 6, 7, 8, 9, 10],
    cover: "photo:burana",
    gallery: [],
    itinerary: [day(L("Burana", "Бурана"), L("Drive 80 km east, guided visit of the tower, museum and balbals, lunch in Tokmok, back by 16:00.", "Дорога 80 км на восток, экскурсия по башне, музею и полю балбалов, обед в Токмоке, возвращение к 16:00."))],
    included: L(["Transport", "Guide", "Entrance tickets"], ["Транспорт", "Гид", "Входные билеты"]),
    excluded: withExtra(EXCLUDED, ["Lunch"], ["Обед"]),
    bring: BRING_DAY,
    accommodation: L("No overnight stay.", "Без ночёвки."),
    meals: L("Lunch stop in Tokmok (not included).", "Остановка на обед в Токмоке (не включён)."),
    transport: L("Minivan, about 1.5 hours each way.", "Минивэн, около 1,5 часа в одну сторону."),
    meeting: L("Pick-up 09:00 in central Bishkek.", "Сбор в 09:00 в центре Бишкека."),
  },
  {
    slug: "osh-sulaiman-too",
    destination: "osh",
    categories: ["culture"],
    title: L("Osh: Sulaiman-Too and the old bazaar", "Ош: Сулайман-Тоо и старый базар"),
    summary: L(
      "Climb the UNESCO-listed sacred mountain in the heart of Osh, then explore one of the oldest bazaars in Central Asia.",
      "Подъём на священную гору Сулайман-Тоо из списка ЮНЕСКО в центре Оша и прогулка по одному из старейших базаров Центральной Азии."
    ),
    description: L(
      "Sulaiman-Too has been a place of pilgrimage for more than a thousand years. The cave museum inside the mountain tells its story.",
      "Сулайман-Тоо больше тысячи лет остаётся местом паломничества. Пещерный музей внутри горы рассказывает её историю."
    ),
    duration_days: 1,
    base_price: 35,
    difficulty: "easy",
    group_size: 15,
    altitude: 1175,
    season: L("April – October", "апрель – октябрь"),
    months: [4, 5, 6, 9, 10],
    cover: "photo:sulaiman-too",
    gallery: [],
    itinerary: [day(L("Sulaiman-Too and the bazaar", "Сулайман-Тоо и базар"), L("Morning climb to the top, the cave museum, lunch and a walk through the Jayma bazaar.", "Утренний подъём на вершину, пещерный музей, обед и прогулка по базару Жайма."))],
    included: L(["Guide", "Museum tickets", "Lunch"], ["Гид", "Билеты в музей", "Обед"]),
    excluded: withExtra(EXCLUDED, ["Transport to Osh"], ["Дорога до Оша"]),
    bring: withExtra(BRING_DAY, ["Clothes covering shoulders and knees"], ["Одежда, закрывающая плечи и колени"]),
    accommodation: L("No overnight stay.", "Без ночёвки."),
    meals: L("Lunch in a local café.", "Обед в местном кафе."),
    transport: L("On foot in the city centre.", "Пешком по центру города."),
    meeting: L("Meet at 08:30 at the foot of the mountain (exact point in your confirmation).", "Встреча в 08:30 у подножия горы (точное место — в подтверждении)."),
  },
];

const FAQS = [
  [L("How do I book a tour?", "Как забронировать тур?"), L("Open a tour, choose a departure date and the number of travellers, enter your contacts and choose how you want to pay. You get a booking number and a link to your booking page right away.", "Откройте тур, выберите дату и число участников, укажите контакты и способ оплаты. Номер бронирования и ссылка на страницу брони появятся сразу.")],
  [L("When is my booking confirmed?", "Когда бронирование подтверждается?"), L("Your seats are reserved as soon as you book. The booking is confirmed when a manager confirms it or when the required payment is received. You will see the status on your booking page and get an email.", "Места закрепляются сразу при бронировании. Бронь подтверждается, когда её подтвердит менеджер или поступит необходимая оплата. Статус виден на странице брони, также придёт письмо.")],
  [L("How do I pay?", "Как оплатить?"), L("You can pay in full, pay a deposit to secure your seats, or ask a manager to call you. Online card payment is not connected yet, so the manager sends payment details after confirming your seats.", "Можно оплатить полностью, внести предоплату за места или попросить менеджера перезвонить. Онлайн-оплата картой пока не подключена, поэтому менеджер присылает реквизиты после подтверждения мест.")],
  [L("Can I cancel?", "Можно ли отменить бронь?"), L("Yes, from your booking page or by contacting us. The refund depends on how many days are left before departure; see the cancellation policy.", "Да, на странице брони или связавшись с нами. Размер возврата зависит от того, сколько дней осталось до выезда; см. правила отмены.")],
  [L("What if a date is full?", "Что делать, если на дату нет мест?"), L("Choose another date or join the waitlist. If someone cancels, a manager will offer you the seat.", "Выберите другую дату или встаньте в лист ожидания. Если кто-то отменит бронь, менеджер предложит место вам.")],
  [L("Do I need a visa?", "Нужна ли виза?"), L("Citizens of many countries can visit Kyrgyzstan visa-free for a limited time. Entry rules change, so check the official requirements for your nationality before you travel.", "Граждане многих стран могут находиться в Кыргызстане без визы ограниченное время. Правила въезда меняются, поэтому перед поездкой проверьте официальные требования для своего гражданства.")],
  [L("How hard are the tours?", "Насколько сложны туры?"), L("Each tour shows a difficulty level. Easy tours need no special fitness. Moderate tours include hikes of 5–6 hours. Challenging tours are multi-day treks above 3,000 m.", "У каждого тура указан уровень сложности. Лёгкие туры не требуют подготовки. Средние включают походы по 5–6 часов. Сложные — многодневные походы выше 3000 м.")],
  [L("Can you organise a private tour?", "Можно ли заказать индивидуальный тур?"), L("Yes. Write to us on WhatsApp or Telegram with your dates and interests, and a manager will suggest a route and price.", "Да. Напишите нам в WhatsApp или Telegram, укажите даты и интересы, и менеджер предложит маршрут и цену.")],
];

const EXAMPLE_REVIEWS = [
  ["song-kul-yurt-camp", "Traveller name", "Country", L("This is an example review. Replace it with a real one in the admin panel.", "Это пример отзыва. Замените его настоящим отзывом в админ-панели.")],
  ["karakol-ala-kul-trek", "Traveller name", "Country", L("Example text: describe what a real traveller liked about the trek.", "Пример текста: опишите, что понравилось настоящему путешественнику в походе.")],
  ["issyk-kul-lake-and-petroglyphs", "Traveller name", "Country", L("Example text. Example reviews are labelled on the site until you replace them.", "Пример текста. Примеры отзывов помечаются на сайте, пока вы их не замените.")],
];

// Weekly departures across next season's months; peak months July–August cost about 10% more.
function departuresFor(t) {
  const today = todayIso();
  let year = Number(today.slice(0, 4));
  const dates = [];
  for (let pass = 0; pass < 2 && dates.length < 6; pass++, year++) {
    for (const m of t.months) {
      for (const dom of [3, 10, 17, 24]) {
        const d = new Date(Date.UTC(year, m - 1, dom + (t.slug.length % 3)));
        const iso = d.toISOString().slice(0, 10);
        if (iso > today) dates.push(iso);
      }
    }
  }
  return dates.slice(0, 14).map((start) => {
    const s = new Date(start + "T00:00:00Z");
    const e = new Date(s);
    e.setUTCDate(e.getUTCDate() + t.duration_days - 1);
    const dl = new Date(s);
    dl.setUTCDate(dl.getUTCDate() - 3);
    const peak = [7, 8].includes(s.getUTCMonth() + 1);
    return {
      start_date: start,
      end_date: e.toISOString().slice(0, 10),
      price: peak ? Math.round((t.base_price * 1.1) / 5) * 5 : t.base_price,
      total_seats: t.group_size,
      booking_deadline: dl.toISOString().slice(0, 10),
    };
  });
}

export function seedIfEmpty() {
  if (db.prepare("SELECT COUNT(*) AS n FROM tours").get().n > 0) return false;
  tx(() => {
    const cat = {};
    CATEGORIES.forEach(([slug, name], i) => {
      cat[slug] = Number(db.prepare("INSERT INTO categories (slug, name, sort) VALUES (?, ?, ?)").run(slug, json.str(name), i).lastInsertRowid);
    });
    const dest = {};
    DESTINATIONS.forEach((d, i) => {
      dest[d.slug] = Number(
        db
          .prepare("INSERT INTO destinations (slug, name, region, description, image, sort) VALUES (?, ?, ?, ?, ?, ?)")
          .run(d.slug, json.str(d.name), json.str(d.region), json.str(d.description), d.image, i).lastInsertRowid
      );
    });
    const tourIds = {};
    TOURS.forEach((t, i) => {
      const id = Number(
        db
          .prepare(
            `INSERT INTO tours (slug, status, featured, destination_id, title, summary, description, duration_days, base_price, difficulty, group_size, languages,
              altitude, season, itinerary, included, excluded, what_to_bring, accommodation, meals, transport, meeting, cover_image, gallery, sort)
             VALUES (?, 'published', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .run(
            t.slug,
            t.featured ? 1 : 0,
            dest[t.destination],
            json.str(t.title),
            json.str(t.summary),
            json.str(t.description),
            t.duration_days,
            t.base_price,
            t.difficulty,
            t.group_size,
            json.str(["en", "ru"]),
            t.altitude,
            json.str(t.season),
            json.str(t.itinerary),
            json.str(t.included),
            json.str(t.excluded),
            json.str(t.bring),
            json.str(t.accommodation),
            json.str(t.meals),
            json.str(t.transport),
            json.str(t.meeting),
            t.cover,
            json.str(t.gallery),
            i
          ).lastInsertRowid
      );
      tourIds[t.slug] = id;
      for (const c of t.categories) db.prepare("INSERT INTO tour_categories (tour_id, category_id) VALUES (?, ?)").run(id, cat[c]);
      for (const d of departuresFor(t)) {
        db.prepare("INSERT INTO departures (tour_id, start_date, end_date, price, total_seats, booking_deadline) VALUES (?, ?, ?, ?, ?, ?)").run(
          id,
          d.start_date,
          d.end_date,
          d.price,
          d.total_seats,
          d.booking_deadline
        );
      }
    });
    FAQS.forEach(([q, a], i) => db.prepare("INSERT INTO faqs (question, answer, sort) VALUES (?, ?, ?)").run(json.str(q), json.str(a), i));
    EXAMPLE_REVIEWS.forEach(([slug, author, origin, text], i) =>
      db.prepare("INSERT INTO testimonials (author, origin, tour_id, text, rating, published, is_example, sort) VALUES (?, ?, ?, ?, 5, 1, 1, ?)").run(author, origin, tourIds[slug], json.str(text), i)
    );
  });
  return true;
}
