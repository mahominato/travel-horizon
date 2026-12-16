/**
 * OpenAPI 3.0 description of the Travel Horizon API.
 * Served as JSON at /api/openapi.json and as Swagger UI at /api/docs.
 * When you add or change a route in server/routes, update it here too.
 */
import { SETTING_KEYS } from "../services/settings.js";
import { PAYMENT_METHODS, PAYMENT_OPTIONS, SOURCES } from "../services/bookings.js";

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const ref = (name) => ({ $ref: `#/components/schemas/${name}` });
const arr = (items) => ({ type: "array", items });
const json = (schema, example) => ({ "application/json": { schema, ...(example !== undefined ? { example } : {}) } });
const ok = (description, schema, example) => ({ description, content: json(schema, example) });
const body = (schema, example, description) => ({ required: true, ...(description ? { description } : {}), content: json(schema, example) });

// Standard error responses: every error has the same body, { error, fields? }.
const err = (code) => ({ $ref: `#/components/responses/E${code}` });
const errors = (...codes) => Object.fromEntries(codes.map((c) => [c, err(c)]));

const idParam = (name = "id", what = "record") => ({ name, in: "path", required: true, description: `Numeric id of the ${what}.`, schema: { type: "integer", minimum: 1 }, example: 1 });

// Admin endpoints: GET needs the session cookie; other methods also need the X-Requested-With header.
const ADMIN_READ = [{ adminSession: [] }];
const ADMIN_WRITE = [{ adminSession: [], adminCsrf: [] }];
const adminRead = (op) => ({ security: ADMIN_READ, ...op, responses: { ...op.responses, ...errors(401) } });
const adminWrite = (op) => ({ security: ADMIN_WRITE, ...op, responses: { ...op.responses, ...errors(401, 403) } });

/* ------------------------------------------------------------------ */
/* Schemas                                                             */
/* ------------------------------------------------------------------ */

const I18n = {
  type: "object",
  description: "Text in two languages. An empty string means there is no translation for that language.",
  properties: { en: { type: "string" }, ru: { type: "string" } },
  example: { en: "Song-Kul Lake", ru: "Озеро Сон-Куль" },
};

const I18nList = {
  type: "object",
  description: "List of strings in two languages.",
  properties: { en: arr({ type: "string" }), ru: arr({ type: "string" }) },
  example: { en: ["Transport", "Guide"], ru: ["Транспорт", "Гид"] },
};

const Image = {
  type: "string",
  nullable: true,
  description:
    "Photo reference. Either `photo:<id>` (built-in library, see `photoCredits` in `GET /site`) or `/uploads/<file>` (uploaded via `POST /admin/uploads`).",
  example: "photo:kel-suu",
};

const DateStr = { type: "string", format: "date", example: "2027-06-14" };
const DateTime = { type: "string", description: "UTC timestamp, `YYYY-MM-DD HH:MM:SS` or ISO 8601.", example: "2026-11-25 09:12:44" };

const schemas = {
  Error: {
    type: "object",
    required: ["error"],
    properties: {
      error: { type: "string", description: "Human-readable message, safe to show to the user.", example: "Please check the highlighted fields." },
      fields: {
        type: "object",
        nullable: true,
        additionalProperties: true,
        description:
          "For validation errors (400): field name → problem, e.g. `{ \"email\": \"invalid email\" }`. Nested fields use dots: `title.en`, `itinerary.0.title`. " +
          "Some 409 errors put a machine-readable `code` here (`not_enough_seats`, `closed`, `cancelled`).",
        example: { email: "invalid email", consent: "required" },
      },
    },
  },
  I18n,
  I18nList,

  Category: {
    type: "object",
    properties: { id: { type: "integer" }, slug: { type: "string", example: "lakes" }, name: I18n, sort: { type: "integer" } },
  },
  CategoryInput: {
    type: "object",
    required: ["slug", "name"],
    properties: {
      slug: { type: "string", pattern: "^[a-z0-9]+(?:-[a-z0-9]+)*$", maxLength: 80, example: "horse-riding" },
      name: { ...I18n, description: "At least one language is required. Max 60 characters." },
      sort: { type: "integer", minimum: 0, maximum: 10000, default: 0 },
    },
  },
  Destination: {
    type: "object",
    properties: {
      id: { type: "integer" },
      slug: { type: "string", example: "song-kul" },
      name: I18n,
      region: I18n,
      description: I18n,
      image: Image,
      sort: { type: "integer" },
      created_at: DateTime,
      updated_at: DateTime,
    },
  },
  DestinationInput: {
    type: "object",
    required: ["slug", "name"],
    properties: {
      slug: { type: "string", pattern: "^[a-z0-9]+(?:-[a-z0-9]+)*$", maxLength: 80, example: "issyk-kul" },
      name: { ...I18n, description: "Required (at least one language). Max 120 characters." },
      region: { ...I18n, description: "Optional. Max 160 characters." },
      description: { ...I18n, description: "Optional. Max 2000 characters." },
      image: Image,
      sort: { type: "integer", minimum: 0, maximum: 10000, default: 0 },
    },
  },

  ItineraryDay: { type: "object", properties: { title: I18n, body: I18n } },

  TourSummary: {
    type: "object",
    description: "Short tour card used in lists.",
    properties: {
      id: { type: "integer", example: 1 },
      slug: { type: "string", example: "song-kul-yurt-camp" },
      status: { type: "string", enum: ["draft", "published"] },
      featured: { type: "boolean", description: "Shown on the home page." },
      title: I18n,
      summary: I18n,
      duration_days: { type: "integer", example: 3 },
      difficulty: { type: "string", enum: ["easy", "moderate", "challenging"] },
      group_size: { type: "integer", description: "Maximum travellers per booking/group.", example: 8 },
      altitude: { type: "integer", nullable: true, description: "Highest point, metres.", example: 3016 },
      season: I18n,
      cover_image: Image,
      destination_id: { type: "integer", nullable: true },
      categories: arr(ref("Category")),
      from_price: { type: "integer", description: "Lowest price (USD per person) among open departures, or the base price if there are none.", example: 290 },
      next_departure: {
        type: "object",
        nullable: true,
        properties: { start_date: DateStr, available: { type: "integer", example: 5 } },
      },
      upcoming_count: { type: "integer", description: "Number of departures that can be booked now." },
    },
  },
  AdminTourSummary: {
    allOf: [
      ref("TourSummary"),
      {
        type: "object",
        properties: {
          base_price: { type: "integer" },
          departures_upcoming: { type: "integer" },
          seats_booked: { type: "integer" },
          updated_at: DateTime,
        },
      },
    ],
  },
  Tour: {
    type: "object",
    description: "Full tour with all texts.",
    properties: {
      id: { type: "integer" },
      slug: { type: "string" },
      status: { type: "string", enum: ["draft", "published"] },
      featured: { type: "boolean" },
      destination_id: { type: "integer", nullable: true },
      title: I18n,
      summary: I18n,
      description: I18n,
      duration_days: { type: "integer" },
      base_price: { type: "integer", description: "USD per person; departures can override it." },
      difficulty: { type: "string", enum: ["easy", "moderate", "challenging"] },
      group_size: { type: "integer" },
      languages: arr({ type: "string", enum: ["en", "ru", "ky", "de", "fr", "zh"] }),
      altitude: { type: "integer", nullable: true },
      season: I18n,
      itinerary: arr(ref("ItineraryDay")),
      included: I18nList,
      excluded: I18nList,
      what_to_bring: I18nList,
      accommodation: I18n,
      meals: I18n,
      transport: I18n,
      meeting: I18n,
      cover_image: Image,
      gallery: arr({ type: "string" }),
      categories: arr(ref("Category")),
      sort: { type: "integer" },
      created_at: DateTime,
      updated_at: DateTime,
    },
  },
  TourInput: {
    type: "object",
    required: ["slug", "title", "summary", "duration_days", "base_price", "difficulty", "group_size"],
    properties: {
      slug: { type: "string", pattern: "^[a-z0-9]+(?:-[a-z0-9]+)*$", maxLength: 80, description: "URL part, must be unique." },
      status: { type: "string", enum: ["draft", "published"], default: "draft", description: "`published` requires `cover_image`." },
      featured: { type: "boolean", default: false },
      destination_id: { type: "integer", nullable: true },
      category_ids: arr({ type: "integer" }),
      title: { ...I18n, description: "Required. Max 160 characters." },
      summary: { ...I18n, description: "Required. Max 400 characters." },
      description: { ...I18n, description: "Optional. Max 5000 characters." },
      duration_days: { type: "integer", minimum: 1, maximum: 60 },
      base_price: { type: "integer", minimum: 0, maximum: 100000 },
      difficulty: { type: "string", enum: ["easy", "moderate", "challenging"] },
      group_size: { type: "integer", minimum: 1, maximum: 100 },
      languages: arr({ type: "string", enum: ["en", "ru", "ky", "de", "fr", "zh"] }),
      altitude: { type: "integer", minimum: 0, maximum: 8000, nullable: true },
      season: I18n,
      itinerary: { ...arr(ref("ItineraryDay")), maxItems: 60, description: "Day title required; body optional." },
      included: I18nList,
      excluded: I18nList,
      what_to_bring: I18nList,
      accommodation: I18n,
      meals: I18n,
      transport: I18n,
      meeting: I18n,
      cover_image: Image,
      gallery: { ...arr({ type: "string" }), maxItems: 12 },
      sort: { type: "integer", minimum: 0, maximum: 10000, default: 0 },
    },
    example: {
      slug: "ala-archa-day-hike",
      status: "draft",
      featured: false,
      destination_id: 1,
      category_ids: [1],
      title: { en: "Ala-Archa day hike", ru: "Однодневный поход в Ала-Арчу" },
      summary: { en: "An easy hike in a gorge near Bishkek.", ru: "Лёгкий поход в ущелье рядом с Бишкеком." },
      duration_days: 1,
      base_price: 60,
      difficulty: "easy",
      group_size: 10,
      languages: ["en", "ru"],
      itinerary: [{ title: { en: "Hike to the waterfall", ru: "Поход к водопаду" }, body: { en: "", ru: "" } }],
      included: { en: ["Transport", "Guide"], ru: ["Транспорт", "Гид"] },
      excluded: { en: [], ru: [] },
      what_to_bring: { en: ["Hiking shoes"], ru: ["Треккинговая обувь"] },
      cover_image: "photo:kel-suu",
      gallery: [],
    },
  },

  DepartureState: {
    type: "string",
    enum: ["available", "full", "closed", "cancelled", "past"],
    description:
      "What the tourist can do: `available` — book; `full` — only waitlist (`waitlist: true`); `closed` — sales closed or deadline passed; `cancelled`; `past`.",
  },
  PublicDeparture: {
    type: "object",
    properties: {
      id: { type: "integer", description: "Pass this as `departureId` to `POST /bookings`.", example: 12 },
      start_date: DateStr,
      end_date: DateStr,
      price: { type: "integer", description: "USD per person.", example: 290 },
      total_seats: { type: "integer", example: 8 },
      available: { type: "integer", example: 5 },
      state: ref("DepartureState"),
      booking_deadline: { ...DateStr, nullable: true },
      note: { type: "string", nullable: true },
      deposit_allowed: { type: "boolean", description: "Whether `paymentOption: deposit` is accepted for this date." },
    },
  },
  Departure: {
    type: "object",
    description: "Departure as the admin sees it.",
    properties: {
      id: { type: "integer" },
      tour_id: { type: "integer" },
      start_date: DateStr,
      end_date: DateStr,
      price: { type: "integer" },
      total_seats: { type: "integer" },
      status: { type: "string", enum: ["open", "closed", "cancelled"], description: "Stored status set by the manager." },
      booking_deadline: { ...DateStr, nullable: true },
      note: { type: "string", nullable: true },
      booked: { type: "integer", description: "Seats taken by pending and confirmed bookings." },
      waitlisted: { type: "integer", description: "Number of waitlist bookings." },
      available: { type: "integer" },
      state: ref("DepartureState"),
      created_at: DateTime,
      updated_at: DateTime,
    },
  },
  DepartureInput: {
    type: "object",
    required: ["start_date", "end_date", "price", "total_seats"],
    properties: {
      start_date: { ...DateStr, description: "Must be in the future when creating." },
      end_date: { ...DateStr, description: "On or after `start_date`." },
      price: { type: "integer", minimum: 0, maximum: 100000 },
      total_seats: { type: "integer", minimum: 0, maximum: 500, description: "Cannot be lower than seats already booked." },
      status: {
        type: "string",
        enum: ["open", "closed", "cancelled"],
        default: "open",
        description: "Setting `cancelled` cancels every active booking on this date with a full refund and emails the customers. A cancelled date cannot be reopened.",
      },
      booking_deadline: { ...DateStr, nullable: true, description: "Not after `start_date`." },
      note: { type: "string", maxLength: 300, nullable: true },
    },
    example: { start_date: "2027-07-01", end_date: "2027-07-03", price: 290, total_seats: 8, status: "open", booking_deadline: "2027-06-25", note: null },
  },

  Testimonial: {
    type: "object",
    properties: {
      id: { type: "integer" },
      author: { type: "string", example: "Anna" },
      origin: { type: "string", nullable: true, example: "Germany" },
      tour_id: { type: "integer", nullable: true },
      tour_title: { ...I18n, nullable: true },
      tour_slug: { type: "string", nullable: true },
      text: I18n,
      rating: { type: "integer", minimum: 1, maximum: 5 },
      travel_date: { type: "string", nullable: true, description: "`YYYY-MM`", example: "2026-08" },
      published: { type: "boolean" },
      is_example: { type: "boolean", description: "Sample review — show an “Example” label." },
      sort: { type: "integer" },
      created_at: DateTime,
    },
  },
  TestimonialInput: {
    type: "object",
    required: ["author", "text"],
    properties: {
      author: { type: "string", maxLength: 80 },
      origin: { type: "string", maxLength: 80, nullable: true },
      tour_id: { type: "integer", nullable: true },
      text: { ...I18n, description: "Required. Max 1500 characters." },
      rating: { type: "integer", minimum: 1, maximum: 5, default: 5 },
      travel_date: { type: "string", pattern: "^\\d{4}-\\d{2}$", nullable: true },
      published: { type: "boolean", default: false },
      is_example: { type: "boolean", default: false },
      sort: { type: "integer", minimum: 0, maximum: 10000, default: 0 },
    },
  },
  Faq: {
    type: "object",
    properties: { id: { type: "integer" }, question: I18n, answer: I18n, sort: { type: "integer" }, published: { type: "boolean" } },
  },
  FaqInput: {
    type: "object",
    required: ["question", "answer"],
    properties: {
      question: { ...I18n, description: "Max 300 characters." },
      answer: { ...I18n, description: "Max 3000 characters." },
      sort: { type: "integer", minimum: 0, maximum: 10000, default: 0 },
      published: { type: "boolean", default: false },
    },
  },

  Settings: {
    type: "object",
    description:
      "Editable site content. Keys: " +
      SETTING_KEYS.map((k) => `\`${k}\``).join(", ") +
      ". Call `GET /site` to see the full current shape with values.",
    properties: {
      site: { type: "object", description: "`name`, `tagline`, `demoNotice` (show demo banner), `demoText`." },
      hero: { type: "object", description: "Home page hero: `image`, `eyebrow`, `title`, `subtitle`." },
      contact: { type: "object", description: "`phone`, `whatsapp` (digits), `telegram` (username), `email`, `address`, `hours`, `emergency`." },
      social: { type: "object", description: "`instagram`, `facebook`, `tiktok`, `youtube` URLs." },
      about: { type: "object", description: "`title`, `body`, `company`." },
      home: { type: "object", description: "`why[]` and `experiences[]` blocks on the home page." },
      booking: {
        type: "object",
        properties: {
          depositPercent: { type: "integer", example: 30, description: "Deposit as % of total." },
          balanceDueDays: { type: "integer", example: 7, description: "The rest must be paid this many days before departure; deposits are not offered closer than that." },
        },
      },
      refundTiers: {
        type: "array",
        description: "Share of the price the company keeps when cancelled `minDays` or more days before departure.",
        items: { type: "object", properties: { minDays: { type: "integer" }, retainPercent: { type: "integer" } } },
        example: [
          { minDays: 14, retainPercent: 0 },
          { minDays: 7, retainPercent: 50 },
          { minDays: 0, retainPercent: 100 },
        ],
      },
      policies: { type: "object", description: "`cancellation`, `payment`, `privacy`, `terms` texts." },
    },
    additionalProperties: true,
  },

  PaymentSummary: {
    type: "object",
    description: "Calculated from succeeded payment records only.",
    properties: {
      status: { type: "string", enum: ["unpaid", "partially_paid", "paid", "refund_pending", "partially_refunded", "refunded"] },
      paid: { type: "integer", description: "Sum of succeeded payments, USD." },
      refunded: { type: "integer" },
      refund_pending: { type: "integer" },
      net: { type: "integer", description: "paid − refunded" },
      balance: { type: "integer", description: "Left to pay for the full price." },
      due_now: { type: "integer", description: "Amount required to confirm: total for `full`, deposit for `deposit`, 0 for `callback`." },
      due_now_remaining: { type: "integer" },
      demo: { type: "boolean", description: "A simulated (demo) payment was recorded." },
    },
  },
  RefundTerms: {
    type: "object",
    description: "What the customer gets back if they cancel now.",
    properties: {
      days: { type: "integer", description: "Days left before departure." },
      retainPercent: { type: "integer" },
      retain: { type: "integer", description: "USD kept by the company." },
      refund: { type: "integer", description: "USD returned." },
    },
  },
  PublicBooking: {
    type: "object",
    description: "Booking as the tourist sees it.",
    properties: {
      ref: { type: "string", example: "TH-7KQ2MZ" },
      status: ref("BookingStatus"),
      tour: { type: "object", properties: { title: I18n, slug: { type: "string" }, image: Image } },
      start_date: DateStr,
      end_date: DateStr,
      departure_status: { type: "string", enum: ["open", "closed", "cancelled"] },
      travelers: { type: "integer" },
      unit_price: { type: "integer" },
      total_amount: { type: "integer" },
      payment_option: { type: "string", enum: PAYMENT_OPTIONS },
      customer: { type: "object", properties: { name: { type: "string" }, email: { type: "string" }, phone: { type: "string" } } },
      payment: ref("PaymentSummary"),
      payments: arr({
        type: "object",
        properties: {
          kind: { type: "string", enum: ["payment", "refund"] },
          amount: { type: "integer" },
          status: { type: "string", enum: ["pending", "succeeded"] },
          method: { type: "string" },
          provider: { type: "string" },
          created_at: DateTime,
        },
      }),
      events: arr({ type: "object", properties: { type: { type: "string", example: "created" }, created_at: DateTime } }),
      created_at: DateTime,
      balance_due_date: { ...DateStr, description: "Date by which the rest must be paid." },
      can_cancel: { type: "boolean" },
      cancel_terms: { allOf: [ref("RefundTerms")], nullable: true },
      can_pay_demo: { type: "boolean", description: "Show the “simulate payment” button (`POST /bookings/{ref}/demo-pay`)." },
      demo_amount: { type: "integer" },
    },
  },
  BookingStatus: {
    type: "string",
    enum: ["pending", "confirmed", "waitlist", "cancelled", "rejected"],
    description: "Booking status. Independent from payment status (`payment.status`).",
  },
  BookingInput: {
    type: "object",
    required: ["departureId", "travelers", "name", "email", "phone", "paymentOption", "consent"],
    properties: {
      departureId: { type: "integer", description: "`id` from `departures[]` of `GET /tours/{slug}`." },
      travelers: { type: "integer", minimum: 1, maximum: 100, description: "Not more than the tour's `group_size`." },
      name: { type: "string", maxLength: 120 },
      email: { type: "string", format: "email", maxLength: 200 },
      phone: { type: "string", maxLength: 40, description: "9–15 digits; may contain spaces, `+`, `-`, `()`." },
      paymentOption: {
        type: "string",
        enum: PAYMENT_OPTIONS,
        description: "`full` — pay everything; `deposit` — pay a share now (only if `deposit_allowed`); `callback` — a manager calls to agree payment.",
      },
      consent: { type: "boolean", description: "Must be `true` (agreement with the terms)." },
      waitlist: { type: "boolean", default: false, description: "If there are not enough seats, put the booking on the waitlist instead of returning 409." },
      note: { type: "string", maxLength: 1000 },
      source: { type: "string", enum: SOURCES, description: "Where the customer came from (e.g. from `?utm_source=`). Unknown values are ignored." },
      lang: { type: "string", enum: ["en", "ru"], default: "en", description: "Language of the emails." },
    },
    example: {
      departureId: 1,
      travelers: 2,
      name: "Aida Test",
      email: "aida@example.com",
      phone: "+996 555 123 456",
      paymentOption: "full",
      consent: true,
      waitlist: false,
      source: "instagram",
      lang: "ru",
    },
  },
  BookingAccess: {
    type: "object",
    description: "Proof of access: either the private `token` (returned once by `POST /bookings`, also in the email link `?t=`) or the `email` used for booking.",
    properties: {
      token: { type: "string", example: "hY3k…" },
      email: { type: "string", format: "email", example: "aida@example.com" },
    },
    example: { email: "aida@example.com" },
  },

  Payment: {
    type: "object",
    properties: {
      id: { type: "integer" },
      booking_id: { type: "integer" },
      kind: { type: "string", enum: ["payment", "refund"] },
      amount: { type: "integer" },
      status: { type: "string", enum: ["pending", "succeeded", "failed"] },
      method: { type: "string", enum: [...PAYMENT_METHODS, "original"] },
      provider: { type: "string", enum: ["manual", "demo"] },
      reference: { type: "string", nullable: true },
      note: { type: "string", nullable: true },
      created_by: { type: "integer", nullable: true },
      created_at: DateTime,
      updated_at: DateTime,
    },
  },
  BookingEvent: {
    type: "object",
    properties: {
      id: { type: "integer" },
      booking_id: { type: "integer" },
      type: { type: "string", example: "confirmed" },
      message: { type: "string", nullable: true },
      actor: { type: "string", example: "admin:1", description: "`customer`, `system` or `admin:<id>`." },
      created_at: DateTime,
    },
  },
  AdminBooking: {
    type: "object",
    description: "Booking row as used in the admin list.",
    properties: {
      id: { type: "integer" },
      ref: { type: "string" },
      departure_id: { type: "integer" },
      customer_id: { type: "integer" },
      travelers: { type: "integer" },
      unit_price: { type: "integer" },
      total_amount: { type: "integer" },
      payment_option: { type: "string", enum: PAYMENT_OPTIONS },
      status: ref("BookingStatus"),
      source: { type: "string", nullable: true },
      lang: { type: "string", enum: ["en", "ru"] },
      customer_note: { type: "string", nullable: true },
      admin_note: { type: "string", nullable: true },
      customer_name: { type: "string" },
      customer_email: { type: "string" },
      customer_phone: { type: "string" },
      start_date: DateStr,
      end_date: DateStr,
      tour_id: { type: "integer" },
      departure_status: { type: "string" },
      tour_title: I18n,
      tour_slug: { type: "string" },
      tour_image: Image,
      payment: ref("PaymentSummary"),
      created_at: DateTime,
      updated_at: DateTime,
    },
  },
  AdminBookingFull: {
    allOf: [
      ref("AdminBooking"),
      { type: "object", properties: { payments: arr(ref("Payment")), events: arr(ref("BookingEvent")) } },
    ],
  },
  AdminBookingDetails: {
    allOf: [
      ref("AdminBookingFull"),
      {
        type: "object",
        properties: {
          emails: arr({
            type: "object",
            properties: { id: { type: "integer" }, to_addr: { type: "string" }, subject: { type: "string" }, status: { type: "string" }, created_at: DateTime },
          }),
          departure: ref("Departure"),
          methods: { ...arr({ type: "string" }), description: "Payment methods the manager can choose." },
        },
      },
    ],
  },
  AdminUser: {
    type: "object",
    properties: { id: { type: "integer" }, email: { type: "string" }, name: { type: "string" } },
  },
  Integrations: {
    type: "object",
    properties: { email: { type: "boolean" }, telegram: { type: "boolean" }, demoPayments: { type: "boolean" } },
  },
  Ok: { type: "object", properties: { ok: { type: "boolean", example: true } } },
};

/* ------------------------------------------------------------------ */
/* Paths                                                               */
/* ------------------------------------------------------------------ */

const crudPaths = (name, tag, schema, inputSchema, label, extra = {}) => ({
  [`/admin/${name}`]: {
    get: adminRead({ tags: [tag], summary: `List all ${label}`, description: "Includes unpublished items.", responses: { 200: ok("List", arr(ref(schema))) } }),
    post: adminWrite({
      tags: [tag],
      summary: `Create ${label.replace(/s$/, "")}`,
      requestBody: body(ref(inputSchema), extra.example),
      responses: { 201: ok("Created. Returns the whole updated list.", arr(ref(schema))), ...errors(400) },
    }),
  },
  [`/admin/${name}/{id}`]: {
    parameters: [idParam()],
    put: adminWrite({
      tags: [tag],
      summary: `Update ${label.replace(/s$/, "")}`,
      description: "Full replacement: send all fields.",
      requestBody: body(ref(inputSchema), extra.example),
      responses: { 200: ok("Updated. Returns the whole updated list.", arr(ref(schema))), ...errors(400, 404) },
    }),
    delete: adminWrite({
      tags: [tag],
      summary: `Delete ${label.replace(/s$/, "")}`,
      description: extra.deleteNote || "Deleting a missing id is not an error.",
      responses: { 200: ok("Deleted. Returns the whole updated list.", arr(ref(schema))) },
    }),
  },
});

const paths = {
  /* ----------------------------- Public ----------------------------- */
  "/site": {
    get: {
      tags: ["Public: site"],
      summary: "Site settings and reference data",
      description: "Load once when the app starts: content and contacts, categories and destinations for filters, enabled features, photo credits.",
      responses: {
        200: ok("OK", {
          type: "object",
          properties: {
            settings: ref("Settings"),
            categories: arr(ref("Category")),
            destinations: arr(ref("Destination")),
            features: { type: "object", properties: { demoPayments: { type: "boolean" }, email: { type: "boolean" } } },
            photoCredits: {
              type: "object",
              additionalProperties: { type: "object", properties: { title: { type: "string" }, author: { type: "string" }, license: { type: "string" } } },
              description: "Photo id → credit. Photo `photo:<id>` is served at `/photos/<id>-<size>.webp`.",
            },
          },
        }),
      },
    },
  },
  "/tours": {
    get: {
      tags: ["Public: tours"],
      summary: "List published tours",
      description: "Returns all published tours as short cards. Filtering by category/destination/difficulty is done on the client.",
      responses: { 200: ok("OK", arr(ref("TourSummary"))) },
    },
  },
  "/tours/{slug}": {
    get: {
      tags: ["Public: tours"],
      summary: "Tour page",
      description: "Full tour, its upcoming (not cancelled) departures, up to 3 related tours and its reviews.",
      parameters: [{ name: "slug", in: "path", required: true, schema: { type: "string" }, example: "song-kul-yurt-camp", description: "Tour `slug` from `GET /tours`." }],
      responses: {
        200: ok("OK", {
          type: "object",
          properties: { tour: ref("Tour"), departures: arr(ref("PublicDeparture")), related: arr(ref("TourSummary")), testimonials: arr(ref("Testimonial")) },
        }),
        ...errors(404),
      },
    },
  },
  "/testimonials": {
    get: { tags: ["Public: site"], summary: "Published reviews", responses: { 200: ok("OK", arr(ref("Testimonial"))) } },
  },
  "/faqs": {
    get: { tags: ["Public: site"], summary: "Published FAQ", responses: { 200: ok("OK", arr(ref("Faq"))) } },
  },
  "/photo-credits": {
    get: {
      tags: ["Public: site"],
      summary: "Photo authors and licenses",
      responses: { 200: ok("Photo id → credit", { type: "object", additionalProperties: { type: "object" } }) },
    },
  },
  "/bookings": {
    post: {
      tags: ["Public: bookings"],
      summary: "Create a booking",
      description:
        "Reserves seats in one transaction (no overbooking). Sends a confirmation email to the customer and notifies the manager.\n\n" +
        "**Save the returned `token`** — it is shown only once and gives access to the booking page (`/booking/{ref}?t={token}`). " +
        "Without it the customer can still find the booking by ref + email.\n\n" +
        "If there are fewer seats than `travelers`: with `waitlist: true` the booking is created with status `waitlist`, otherwise **409** with `fields.code = not_enough_seats` and `fields.available`.",
      requestBody: body(ref("BookingInput")),
      responses: {
        201: ok(
          "Created",
          { type: "object", properties: { booking: ref("PublicBooking"), token: { type: "string", description: "Private access token. Store it in the booking link." } } }
        ),
        400: {
          description:
            "Validation error (`fields` lists the bad fields), too many travellers for the group size, or a deposit is not allowed this close to departure.",
          content: json(ref("Error"), { error: "Please check the highlighted fields.", fields: { email: "invalid email", consent: "required" } }),
        },
        404: { description: "Departure does not exist or the tour is not published.", content: json(ref("Error")) },
        409: {
          description: "Cannot book this date: `not_enough_seats`, `closed` (sales closed / deadline / past) or `cancelled`. See `fields.code`.",
          content: json(ref("Error"), { error: "Only 1 seat(s) left on this date.", fields: { code: "not_enough_seats", available: 1 } }),
        },
      },
    },
  },
  "/bookings/{ref}/view": {
    post: {
      tags: ["Public: bookings"],
      summary: "Get a booking (customer)",
      description: "POST is used so that the token/email is not written to server logs. Send `token` **or** `email` (body or query).",
      parameters: [{ $ref: "#/components/parameters/BookingRef" }],
      requestBody: body(ref("BookingAccess")),
      responses: { 200: ok("OK", ref("PublicBooking")), ...errors(404) },
    },
  },
  "/bookings/{ref}/cancel": {
    post: {
      tags: ["Public: bookings"],
      summary: "Cancel a booking (customer)",
      description:
        "Allowed when `can_cancel` is true. The refund is calculated by the refund rules (`cancel_terms` in the booking shows it beforehand) and queued for the manager.",
      parameters: [{ $ref: "#/components/parameters/BookingRef" }],
      requestBody: body(ref("BookingAccess")),
      responses: {
        200: ok("Cancelled. Returns the updated booking.", ref("PublicBooking")),
        ...errors(404),
        409: { description: "The booking can no longer be cancelled online.", content: json(ref("Error")) },
      },
    },
  },
  "/bookings/{ref}/demo-pay": {
    post: {
      tags: ["Public: bookings"],
      summary: "Simulate a payment (demo mode)",
      description:
        "Records a clearly marked fake payment of `demo_amount`; no money is charged. Only when the server runs with `DEMO_PAYMENTS=true` and the booking has `can_pay_demo: true`. " +
        "If the required amount is covered, a `full`/`deposit` booking becomes `confirmed`.",
      parameters: [{ $ref: "#/components/parameters/BookingRef" }],
      requestBody: body(ref("BookingAccess")),
      responses: {
        200: ok("Paid. Returns the updated booking.", ref("PublicBooking")),
        403: { description: "Demo payments are disabled on this server.", content: json(ref("Error")) },
        ...errors(404),
        409: { description: "Nothing to pay right now.", content: json(ref("Error")) },
      },
    },
  },

  /* ----------------------------- Admin: auth ----------------------------- */
  "/admin/login": {
    post: {
      tags: ["Admin: session"],
      summary: "Sign in",
      description:
        "Sets the `nb_admin` session cookie (HttpOnly, SameSite=Strict, 12 hours). After 5 wrong attempts sign-in is blocked for 15 minutes.\n\n" +
        "**In Swagger:** call this first with Try it out — the browser keeps the cookie and the other admin requests will work. " +
        "Accounts are created with `npm run admin:create`.",
      requestBody: body(
        { type: "object", required: ["email", "password"], properties: { email: { type: "string", format: "email" }, password: { type: "string", format: "password" } } },
        { email: "manager@example.com", password: "your-password" }
      ),
      responses: {
        200: {
          description: "Signed in. `Set-Cookie: nb_admin=…`",
          headers: { "Set-Cookie": { schema: { type: "string" }, description: "Session cookie `nb_admin`." } },
          content: json({ type: "object", properties: { user: ref("AdminUser") } }),
        },
        ...errors(400),
        401: { description: "Wrong email or password (message says how many attempts are left).", content: json(ref("Error")) },
        429: { description: "Too many failed attempts; try again later.", content: json(ref("Error")) },
      },
    },
  },
  "/admin/logout": {
    post: { tags: ["Admin: session"], summary: "Sign out", description: "Deletes the session and clears the cookie. Works without a session too.", responses: { 200: ok("OK", ref("Ok")) } },
  },
  "/admin/me": {
    get: {
      tags: ["Admin: session"],
      summary: "Current manager",
      description: "Use on admin app start. Not signed in is **200** with `user: null`, not an error.",
      responses: {
        200: ok("OK", {
          type: "object",
          properties: { user: { allOf: [ref("AdminUser")], nullable: true }, integrations: ref("Integrations") },
        }),
      },
    },
  },

  /* ----------------------------- Admin: dashboard ----------------------------- */
  "/admin/stats": {
    get: adminRead({
      tags: ["Admin: dashboard"],
      summary: "Dashboard numbers",
      responses: {
        200: ok("OK", {
          type: "object",
          properties: {
            totals: {
              type: "object",
              properties: {
                bookings: { type: "integer" },
                active: { type: "integer" },
                pending: { type: "integer" },
                waitlist: { type: "integer" },
                refundsPending: { type: "integer" },
                toursPublished: { type: "integer" },
                toursTotal: { type: "integer" },
                upcomingDepartures: { type: "integer" },
                travelersUpcoming: { type: "integer" },
              },
            },
            revenue: {
              type: "object",
              properties: {
                total: { type: "integer" },
                demo: { type: "integer", description: "Part of the total that came from demo payments." },
                month: { type: "integer" },
                outstanding: { type: "integer" },
              },
            },
            recent: arr(ref("AdminBooking")),
            attention: { ...arr(ref("AdminBooking")), description: "Pending, waitlisted or with a refund to process." },
            upcoming: arr({
              type: "object",
              properties: {
                id: { type: "integer" },
                tour_id: { type: "integer" },
                tour_title: I18n,
                start_date: DateStr,
                total_seats: { type: "integer" },
                booked: { type: "integer" },
                available: { type: "integer" },
                state: ref("DepartureState"),
                waitlisted: { type: "integer" },
              },
            }),
          },
        }),
      },
    }),
  },

  /* ----------------------------- Admin: tours ----------------------------- */
  "/admin/tours": {
    get: adminRead({ tags: ["Admin: tours"], summary: "List all tours", description: "Including drafts.", responses: { 200: ok("OK", arr(ref("AdminTourSummary"))) } }),
    post: adminWrite({
      tags: ["Admin: tours"],
      summary: "Create a tour",
      requestBody: body(ref("TourInput")),
      responses: { 201: ok("Created", ref("Tour")), 400: { description: "Validation error, or the slug is already used.", content: json(ref("Error")) } },
    }),
  },
  "/admin/tours/{id}": {
    parameters: [idParam("id", "tour")],
    get: adminRead({
      tags: ["Admin: tours"],
      summary: "Get a tour with all its departures",
      responses: { 200: ok("OK", { type: "object", properties: { tour: ref("Tour"), departures: arr(ref("Departure")) } }), ...errors(404) },
    }),
    put: adminWrite({
      tags: ["Admin: tours"],
      summary: "Update a tour",
      description: "Full replacement: send all fields (same body as create).",
      requestBody: body(ref("TourInput")),
      responses: { 200: ok("Updated", ref("Tour")), ...errors(400, 404) },
    }),
    delete: adminWrite({
      tags: ["Admin: tours"],
      summary: "Delete a tour",
      responses: { 200: ok("Deleted", ref("Ok")), 409: { description: "The tour has bookings; unpublish it instead.", content: json(ref("Error")) } },
    }),
  },
  "/admin/tours/{id}/status": {
    parameters: [idParam("id", "tour")],
    patch: adminWrite({
      tags: ["Admin: tours"],
      summary: "Publish or unpublish",
      requestBody: body({ type: "object", properties: { status: { type: "string", enum: ["draft", "published"] } } }, { status: "published" }),
      responses: { 200: ok("Updated", ref("Tour")), 400: { description: "Cannot publish without a cover photo.", content: json(ref("Error")) }, ...errors(404) },
    }),
  },
  "/admin/tours/{id}/departures": {
    parameters: [idParam("id", "tour")],
    post: adminWrite({
      tags: ["Admin: departures"],
      summary: "Add a departure date",
      requestBody: body(ref("DepartureInput")),
      responses: { 201: ok("Created", ref("Departure")), ...errors(400, 404) },
    }),
  },
  "/admin/departures/{id}": {
    parameters: [idParam("id", "departure")],
    put: adminWrite({
      tags: ["Admin: departures"],
      summary: "Update a departure",
      description: "Full replacement. Setting `status: cancelled` cancels all active bookings on it with a full refund (`cancelledBookings` says how many).",
      requestBody: body(ref("DepartureInput")),
      responses: {
        200: ok("Updated", { type: "object", properties: { departure: ref("Departure"), cancelledBookings: { type: "integer" } } }),
        400: { description: "Validation error, e.g. seats lower than already booked.", content: json(ref("Error")) },
        ...errors(404),
        409: { description: "A cancelled departure cannot be reopened.", content: json(ref("Error")) },
      },
    }),
    delete: adminWrite({
      tags: ["Admin: departures"],
      summary: "Delete a departure",
      description: "Only for dates without bookings; otherwise set `status: cancelled`.",
      responses: { 200: ok("Deleted", ref("Ok")), 409: { description: "The date has bookings.", content: json(ref("Error")) } },
    }),
  },

  /* ----------------------------- Admin: bookings ----------------------------- */
  "/admin/bookings": {
    get: adminRead({
      tags: ["Admin: bookings"],
      summary: "Search bookings",
      description: "Newest first. All filters are optional and combine with AND.",
      parameters: [{ $ref: "#/components/parameters/BookingSearch" }, ...bookingFilterParams()],
      responses: { 200: ok("OK", arr(ref("AdminBooking"))) },
    }),
  },
  "/admin/bookings.csv": {
    get: adminRead({
      tags: ["Admin: bookings"],
      summary: "Export bookings to CSV",
      description: "Same filters as `GET /admin/bookings`. UTF-8 with BOM, opens in Excel. Sent as a file download.",
      parameters: [{ $ref: "#/components/parameters/BookingSearch" }, ...bookingFilterParams()],
      responses: { 200: { description: "CSV file", content: { "text/csv": { schema: { type: "string" } } } } },
    }),
  },
  "/admin/bookings/{id}": {
    parameters: [idParam("id", "booking")],
    get: adminRead({
      tags: ["Admin: bookings"],
      summary: "Booking card",
      description: "Booking with payments, history, sent emails and its departure.",
      responses: { 200: ok("OK", ref("AdminBookingDetails")), ...errors(404) },
    }),
  },
  "/admin/bookings/{id}/action": {
    parameters: [idParam("id", "booking")],
    post: adminWrite({
      tags: ["Admin: bookings"],
      summary: "Change booking status",
      description:
        "| action | allowed from | effect |\n|---|---|---|\n" +
        "| `confirm` | pending | → confirmed, email |\n" +
        "| `reject` | pending, waitlist | → rejected, everything paid is queued for refund, email. Optional `reason`. |\n" +
        "| `cancel` | pending, confirmed, waitlist | → cancelled, `refundAmount` (0…paid) queued for refund, email. Optional `reason`. |\n" +
        "| `offer_seat` | waitlist | → pending if enough seats, email |",
      requestBody: body(
        {
          type: "object",
          required: ["action"],
          properties: {
            action: { type: "string", enum: ["confirm", "reject", "cancel", "offer_seat"] },
            refundAmount: { type: "integer", minimum: 0, description: "Required for `cancel`." },
            reason: { type: "string" },
          },
        },
        { action: "confirm" }
      ),
      responses: {
        200: ok("Updated booking", ref("AdminBookingFull")),
        400: { description: "Unknown action or invalid `refundAmount`.", content: json(ref("Error")) },
        ...errors(404),
        409: { description: "The action is not allowed in the current status, or not enough seats for `offer_seat`.", content: json(ref("Error")) },
      },
    }),
  },
  "/admin/bookings/{id}/payments": {
    parameters: [idParam("id", "booking")],
    post: adminWrite({
      tags: ["Admin: bookings"],
      summary: "Record a payment or refund",
      description: "A succeeded payment that covers the amount due confirms a `full`/`deposit` booking automatically. The customer gets an email for succeeded records.",
      requestBody: body(
        {
          type: "object",
          required: ["kind", "amount", "method"],
          properties: {
            kind: { type: "string", enum: ["payment", "refund"] },
            amount: { type: "integer", minimum: 1, maximum: 1000000, description: "USD. A refund cannot exceed what was paid." },
            method: { type: "string", enum: [...PAYMENT_METHODS.filter((m) => m !== "demo"), "original"] },
            status: { type: "string", enum: ["pending", "succeeded"], default: "succeeded" },
            reference: { type: "string", maxLength: 120, description: "Bank operation number etc." },
            note: { type: "string", maxLength: 500 },
          },
        },
        { kind: "payment", amount: 100, method: "bank_transfer", status: "succeeded", reference: "OP-123" }
      ),
      responses: {
        200: ok("Updated booking", ref("AdminBookingFull")),
        ...errors(400, 404),
        409: { description: "Cannot record a payment for a cancelled/rejected booking.", content: json(ref("Error")) },
      },
    }),
  },
  "/admin/payments/{id}": {
    parameters: [idParam("id", "payment record")],
    patch: adminWrite({
      tags: ["Admin: bookings"],
      summary: "Mark a pending payment/refund as done or failed",
      description: "Used to mark a queued refund as completed.",
      requestBody: body({ type: "object", required: ["status"], properties: { status: { type: "string", enum: ["succeeded", "failed"] } } }, { status: "succeeded" }),
      responses: {
        200: ok("Updated booking", ref("AdminBookingFull")),
        400: { description: "Invalid status.", content: json(ref("Error")) },
        ...errors(404),
        409: { description: "Only pending records can be updated.", content: json(ref("Error")) },
      },
    }),
  },
  "/admin/bookings/{id}/note": {
    parameters: [idParam("id", "booking")],
    patch: adminWrite({
      tags: ["Admin: bookings"],
      summary: "Set the manager's private note",
      description: "Not visible to the customer. Empty string clears it.",
      requestBody: body({ type: "object", properties: { note: { type: "string", maxLength: 2000 } } }, { note: "Vegetarian meals for 1 traveller" }),
      responses: { 200: ok("Updated booking", ref("AdminBookingFull")), ...errors(400, 404) },
    }),
  },

  /* ----------------------------- Admin: content ----------------------------- */
  ...crudPaths("destinations", "Admin: content", "Destination", "DestinationInput", "destinations"),
  ...crudPaths("categories", "Admin: content", "Category", "CategoryInput", "categories"),
  ...crudPaths("testimonials", "Admin: content", "Testimonial", "TestimonialInput", "testimonials"),
  ...crudPaths("faqs", "Admin: content", "Faq", "FaqInput", "faqs"),

  "/admin/settings": {
    get: adminRead({ tags: ["Admin: content"], summary: "All site settings", responses: { 200: ok("OK", ref("Settings")) } }),
  },
  "/admin/settings/{key}": {
    put: adminWrite({
      tags: ["Admin: content"],
      summary: "Save one settings section",
      description:
        "Body is the whole section (same shape as in `GET /admin/settings`). Unknown fields are dropped, wrong types fall back to defaults, strings are cut to 5000 characters.\n\n" +
        "Rules: `booking.depositPercent` 1–100; `refundTiers` must contain a rule with `minDays: 0`.",
      parameters: [{ name: "key", in: "path", required: true, schema: { type: "string", enum: SETTING_KEYS }, example: "booking" }],
      requestBody: body({ type: "object", additionalProperties: true }, { depositPercent: 30, balanceDueDays: 7 }),
      responses: { 200: ok("Saved. Returns all settings.", ref("Settings")), ...errors(400, 404) },
    }),
  },

  /* ----------------------------- Admin: photos ----------------------------- */
  "/admin/uploads": {
    post: adminWrite({
      tags: ["Admin: photos"],
      summary: "Upload a photo",
      description: "JPEG, PNG or WebP up to 8 MB (file content is checked). Use the returned `url` as `cover_image`, `gallery[]` or `image`.",
      requestBody: {
        required: true,
        content: { "multipart/form-data": { schema: { type: "object", required: ["file"], properties: { file: { type: "string", format: "binary" } } } } },
      },
      responses: {
        201: ok("Uploaded", { type: "object", properties: { url: { type: "string", example: "/uploads/m3x1a2-9f8e7d6c5b4a.jpg" } } }),
        400: { description: "Not an image, wrong format or larger than 8 MB.", content: json(ref("Error")) },
      },
    }),
  },
  "/admin/photos": {
    get: adminRead({
      tags: ["Admin: photos"],
      summary: "Photo picker: uploads and built-in library",
      responses: {
        200: ok("OK", {
          type: "object",
          properties: {
            uploads: arr({ type: "object", properties: { id: { type: "string", example: "/uploads/x.jpg" }, kind: { type: "string", enum: ["upload"] }, mtime: { type: "number" } } }),
            library: arr({
              type: "object",
              properties: { id: { type: "string", example: "photo:kel-suu" }, kind: { type: "string", enum: ["library"] }, title: { type: "string" }, author: { type: "string" }, license: { type: "string" } },
            }),
          },
        }),
      },
    }),
  },
  "/admin/emails": {
    get: adminRead({
      tags: ["Admin: dashboard"],
      summary: "Email log (last 200)",
      description: "`status: logged` means SMTP is not configured and the email was only saved here.",
      responses: {
        200: ok(
          "OK",
          arr({
            type: "object",
            properties: {
              id: { type: "integer" },
              to_addr: { type: "string" },
              subject: { type: "string" },
              body: { type: "string" },
              status: { type: "string", enum: ["sent", "logged", "failed"] },
              error: { type: "string", nullable: true },
              booking_id: { type: "integer", nullable: true },
              ref: { type: "string", nullable: true },
              created_at: DateTime,
            },
          })
        ),
      },
    }),
  },
};

function bookingFilterParams() {
  return [
    { name: "status", in: "query", schema: ref("BookingStatus") },
    { name: "payment", in: "query", schema: { type: "string", enum: schemas.PaymentSummary.properties.status.enum }, description: "Payment status." },
    { name: "tour", in: "query", schema: { type: "integer" }, description: "Tour id." },
    { name: "from", in: "query", schema: { type: "string", format: "date" }, description: "Departure date from (inclusive)." },
    { name: "to", in: "query", schema: { type: "string", format: "date" }, description: "Departure date to (inclusive)." },
  ];
}

/* ------------------------------------------------------------------ */
/* Document                                                            */
/* ------------------------------------------------------------------ */

const errorResponse = (description) => ({ description, content: json(ref("Error")) });

export const openapi = {
  openapi: "3.0.3",
  info: {
    title: "Travel Horizon API",
    version: "2.0.0",
    description: [
      "Backend of the Travel Horizon tour booking site: public catalogue and booking for tourists, and the manager's admin panel.",
      "",
      "### Conventions",
      "- All bodies are JSON (`Content-Type: application/json`), except photo upload (`multipart/form-data`) and CSV export.",
      "- Prices and amounts are **whole US dollars** (integers). Dates are `YYYY-MM-DD`.",
      "- Translatable texts are objects `{ \"en\": \"…\", \"ru\": \"…\" }`. Show the user's language and fall back to the other one.",
      "- Every error returns `{ \"error\": \"message\", \"fields\": { … } }`. `error` can be shown to the user as is; `fields` maps form fields to problems for highlighting.",
      "",
      "### Admin authentication",
      "1. `POST /admin/login` — the server sets an **HttpOnly cookie** `nb_admin` (12 h). The browser sends it automatically; the frontend never reads it. Use `fetch(..., { credentials: \"same-origin\" })`.",
      "2. Every admin request that is **not GET** must also send the header `X-Requested-With: nomadbooking` (CSRF protection), otherwise **403**.",
      "3. No session or expired session → **401**. `GET /admin/me` tells whether the manager is signed in.",
      "",
      "In this Swagger page the header is added automatically, so: Try it out → `POST /admin/login` → then any admin endpoint.",
      "",
      "### Status codes used",
      "`200` OK · `201` created · `400` validation error · `401` not signed in / wrong password · `403` missing CSRF header or feature disabled · `404` not found · `409` conflict with the current state (no seats, wrong status, has bookings) · `429` too many login attempts · `500` server error.",
    ].join("\n"),
  },
  servers: [{ url: "/api", description: "This server" }],
  tags: [
    { name: "Public: site", description: "Content for the public website. No authentication." },
    { name: "Public: tours", description: "Tour catalogue." },
    { name: "Public: bookings", description: "Booking flow for tourists. Access to an existing booking needs its `ref` plus `token` or `email`." },
    { name: "Admin: session", description: "Manager sign-in." },
    { name: "Admin: dashboard" },
    { name: "Admin: tours" },
    { name: "Admin: departures", description: "Departure dates of a tour, each with its own price and seats." },
    { name: "Admin: bookings" },
    { name: "Admin: content", description: "Destinations, categories, reviews, FAQ, site texts." },
    { name: "Admin: photos" },
  ],
  paths,
  components: {
    schemas,
    parameters: {
      BookingRef: { name: "ref", in: "path", required: true, description: "Booking reference, e.g. `TH-7KQ2MZ` (case-insensitive).", schema: { type: "string" }, example: "TH-7KQ2MZ" },
      BookingSearch: { name: "q", in: "query", description: "Search in ref, customer name, email, phone.", schema: { type: "string", maxLength: 100 } },
    },
    securitySchemes: {
      adminSession: {
        type: "apiKey",
        in: "cookie",
        name: "nb_admin",
        description: "Session cookie set by `POST /admin/login`. The browser sends it automatically — nothing to enter here.",
      },
      adminCsrf: {
        type: "apiKey",
        in: "header",
        name: "X-Requested-With",
        description: "Must be `nomadbooking` on every non-GET admin request. Swagger UI on this page adds it automatically.",
      },
    },
    responses: {
      E400: errorResponse("Validation error. `fields` lists the invalid fields."),
      E401: errorResponse("Not signed in or the session expired (`Sign in required`)."),
      E403: errorResponse("Missing header `X-Requested-With: nomadbooking`."),
      E404: errorResponse("Not found."),
    },
  },
};
