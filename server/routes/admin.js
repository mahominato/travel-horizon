import express from "express";
import multer from "multer";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { db, tx, json } from "../db.js";
import { handle, HttpError, validator, todayIso } from "../lib/http.js";
import { login, logout, requireAdmin, sessionUser, cookieOptions, COOKIE } from "../lib/auth.js";
import { integrations } from "../lib/notify.js";
import { getSettings, saveSetting, DEFAULT_SETTINGS, SETTING_KEYS } from "../services/settings.js";
import {
  listTours,
  getTour,
  tourSummary,
  listDepartures,
  getDeparture,
  listCategories,
  listDestinations,
  listTestimonials,
  listFaqs,
  mapTestimonial,
} from "../services/catalog.js";
import {
  listBookings,
  loadBooking,
  adminAction,
  recordPayment,
  updatePaymentStatus,
  cancelDepartureBookings,
  setAdminNote,
  PAYMENT_METHODS,
} from "../services/bookings.js";
import { UPLOAD_DIR, photoCredits } from "../services/photos.js";

const router = express.Router();

/* ------------------------------------------------------------------ */
/* Session                                                             */
/* ------------------------------------------------------------------ */

router.post(
  "/login",
  handle((req, res) => {
    const v = validator();
    const email = v.email("email", req.body?.email);
    const password = v.str("password", req.body?.password, { max: 200 });
    v.done();
    const s = login(email, password, req.ip);
    res.cookie(COOKIE, s.token, cookieOptions(s.expires));
    res.json({ user: s.user });
  })
);

router.post(
  "/logout",
  handle((req, res) => {
    const s = sessionUser(req);
    if (s) logout(s.token);
    res.clearCookie(COOKIE, cookieOptions());
    res.json({ ok: true });
  })
);

router.get(
  "/me",
  handle((req, res) => {
    // Not signed in is a normal answer here, not an error.
    const s = sessionUser(req);
    res.json(s ? { user: s.user, integrations } : { user: null });
  })
);

router.use(requireAdmin);

/* ------------------------------------------------------------------ */
/* Dashboard                                                           */
/* ------------------------------------------------------------------ */

router.get(
  "/stats",
  handle((req, res) => {
    const today = todayIso();
    const count = (sql, ...a) => db.prepare(sql).get(...a).n;
    const monthStart = today.slice(0, 8) + "01";
    const bookings = listBookings();
    const upcoming = db
      .prepare("SELECT d.id FROM departures d JOIN tours t ON t.id = d.tour_id WHERE d.start_date > ? AND d.status != 'cancelled' ORDER BY d.start_date LIMIT 8")
      .all(today)
      .map((r) => {
        const d = getDeparture(r.id);
        return { ...d, tour: getTour(d.tour_id) };
      })
      .map((d) => ({ id: d.id, tour_id: d.tour_id, tour_title: d.tour.title, start_date: d.start_date, total_seats: d.total_seats, booked: d.booked, available: d.available, state: d.state, waitlisted: d.waitlisted }));
    res.json({
      totals: {
        bookings: bookings.length,
        active: bookings.filter((b) => ["pending", "confirmed"].includes(b.status)).length,
        pending: bookings.filter((b) => b.status === "pending").length,
        waitlist: bookings.filter((b) => b.status === "waitlist").length,
        refundsPending: bookings.filter((b) => b.payment.refund_pending > 0).length,
        toursPublished: count("SELECT COUNT(*) AS n FROM tours WHERE status = 'published'"),
        toursTotal: count("SELECT COUNT(*) AS n FROM tours"),
        upcomingDepartures: count("SELECT COUNT(*) AS n FROM departures WHERE start_date > ? AND status = 'open'", today),
        travelersUpcoming: bookings.filter((b) => ["pending", "confirmed"].includes(b.status) && b.start_date > today).reduce((s, b) => s + b.travelers, 0),
      },
      revenue: {
        total: bookings.reduce((s, b) => s + b.payment.net, 0),
        demo: db.prepare("SELECT COALESCE(SUM(amount), 0) AS n FROM payments WHERE provider = 'demo' AND kind = 'payment' AND status = 'succeeded'").get().n,
        month: db
          .prepare(
            "SELECT COALESCE(SUM(CASE WHEN kind = 'payment' THEN amount ELSE -amount END), 0) AS n FROM payments WHERE status = 'succeeded' AND created_at >= ?"
          )
          .get(monthStart).n,
        outstanding: bookings.filter((b) => ["pending", "confirmed"].includes(b.status)).reduce((s, b) => s + b.payment.balance, 0),
      },
      recent: bookings.slice(0, 8),
      attention: bookings.filter((b) => b.status === "pending" || b.status === "waitlist" || b.payment.refund_pending > 0).slice(0, 10),
      upcoming,
    });
  })
);

/* ------------------------------------------------------------------ */
/* Tours                                                               */
/* ------------------------------------------------------------------ */

function validateTour(body) {
  const v = validator();
  const out = {
    slug: v.slug("slug", body.slug),
    status: v.oneOf("status", body.status || "draft", ["draft", "published"]),
    featured: v.bool(body.featured) ? 1 : 0,
    destination_id: body.destination_id ? v.int("destination_id", body.destination_id, { min: 1 }) : null,
    title: v.i18n("title", body.title, { max: 160 }),
    summary: v.i18n("summary", body.summary, { max: 400 }),
    description: v.i18n("description", body.description, { required: false, max: 5000 }),
    duration_days: v.int("duration_days", body.duration_days, { min: 1, max: 60 }),
    base_price: v.int("base_price", body.base_price, { min: 0, max: 100000 }),
    difficulty: v.oneOf("difficulty", body.difficulty, ["easy", "moderate", "challenging"]),
    group_size: v.int("group_size", body.group_size, { min: 1, max: 100 }),
    languages: (Array.isArray(body.languages) ? body.languages : []).filter((l) => ["en", "ru", "ky", "de", "fr", "zh"].includes(l)),
    altitude: v.int("altitude", body.altitude, { min: 0, max: 8000, required: false }),
    season: v.i18n("season", body.season, { required: false, max: 120 }),
    itinerary: (Array.isArray(body.itinerary) ? body.itinerary : []).slice(0, 60).map((d, i) => ({
      title: v.i18n(`itinerary.${i}.title`, d?.title, { max: 200 }),
      body: v.i18n(`itinerary.${i}.body`, d?.body, { required: false, max: 2000 }),
    })),
    included: v.i18nList("included", body.included),
    excluded: v.i18nList("excluded", body.excluded),
    what_to_bring: v.i18nList("what_to_bring", body.what_to_bring),
    accommodation: v.i18n("accommodation", body.accommodation, { required: false, max: 1000 }),
    meals: v.i18n("meals", body.meals, { required: false, max: 1000 }),
    transport: v.i18n("transport", body.transport, { required: false, max: 1000 }),
    meeting: v.i18n("meeting", body.meeting, { required: false, max: 1000 }),
    cover_image: v.image("cover_image", body.cover_image),
    gallery: (Array.isArray(body.gallery) ? body.gallery : []).slice(0, 12).map((g, i) => v.image(`gallery.${i}`, g)).filter(Boolean),
    sort: v.int("sort", body.sort ?? 0, { min: 0, max: 10000 }),
  };
  const categoryIds = (Array.isArray(body.category_ids) ? body.category_ids : []).map(Number).filter(Number.isInteger);
  if (out.status === "published" && !out.cover_image) v.fail("cover_image", "a cover photo is required to publish");
  v.done();
  const dup = db.prepare("SELECT id FROM tours WHERE slug = ?").get(out.slug);
  return { out, categoryIds, dupId: dup?.id };
}

const TOUR_JSON = ["title", "summary", "description", "languages", "season", "itinerary", "included", "excluded", "what_to_bring", "accommodation", "meals", "transport", "meeting", "gallery"];

function writeTour(id, data, categoryIds) {
  const cols = Object.keys(data);
  const values = cols.map((c) => (TOUR_JSON.includes(c) ? json.str(data[c]) : data[c]));
  if (id) {
    db.prepare(`UPDATE tours SET ${cols.map((c) => `${c} = ?`).join(", ")}, updated_at = datetime('now') WHERE id = ?`).run(...values, id);
  } else {
    id = Number(db.prepare(`INSERT INTO tours (${cols.join(", ")}) VALUES (${cols.map(() => "?").join(", ")})`).run(...values).lastInsertRowid);
  }
  db.prepare("DELETE FROM tour_categories WHERE tour_id = ?").run(id);
  const valid = new Set(listCategories().map((c) => c.id));
  for (const cid of categoryIds) if (valid.has(cid)) db.prepare("INSERT INTO tour_categories (tour_id, category_id) VALUES (?, ?)").run(id, cid);
  return id;
}

router.get(
  "/tours",
  handle((req, res) => {
    res.json(
      listTours({ publishedOnly: false }).map((t) => {
        const deps = listDepartures(t.id, { upcomingOnly: true });
        return {
          ...tourSummary(t),
          base_price: t.base_price,
          departures_upcoming: deps.filter((d) => d.state !== "cancelled").length,
          seats_booked: deps.reduce((s, d) => s + (d.state !== "cancelled" ? d.booked : 0), 0),
          updated_at: t.updated_at,
        };
      })
    );
  })
);

router.get(
  "/tours/:id",
  handle((req, res) => {
    const tour = getTour(req.params.id);
    if (!tour) throw new HttpError(404, "Tour not found");
    res.json({ tour, departures: listDepartures(tour.id) });
  })
);

router.post(
  "/tours",
  handle((req, res) => {
    const { out, categoryIds, dupId } = validateTour(req.body || {});
    if (dupId) throw new HttpError(400, "Please check the highlighted fields.", { slug: "this address is already used by another tour" });
    const id = tx(() => writeTour(null, out, categoryIds));
    res.status(201).json(getTour(id));
  })
);

router.put(
  "/tours/:id",
  handle((req, res) => {
    const id = Number(req.params.id);
    if (!getTour(id)) throw new HttpError(404, "Tour not found");
    const { out, categoryIds, dupId } = validateTour(req.body || {});
    if (dupId && dupId !== id) throw new HttpError(400, "Please check the highlighted fields.", { slug: "this address is already used by another tour" });
    tx(() => writeTour(id, out, categoryIds));
    res.json(getTour(id));
  })
);

router.patch(
  "/tours/:id/status",
  handle((req, res) => {
    const t = getTour(req.params.id);
    if (!t) throw new HttpError(404, "Tour not found");
    const status = req.body?.status === "published" ? "published" : "draft";
    if (status === "published" && !t.cover_image) throw new HttpError(400, "Add a cover photo before publishing.");
    db.prepare("UPDATE tours SET status = ?, updated_at = datetime('now') WHERE id = ?").run(status, t.id);
    res.json(getTour(t.id));
  })
);

router.delete(
  "/tours/:id",
  handle((req, res) => {
    const id = Number(req.params.id);
    const n = db.prepare("SELECT COUNT(*) AS n FROM bookings b JOIN departures d ON d.id = b.departure_id WHERE d.tour_id = ?").get(id).n;
    if (n > 0) throw new HttpError(409, `This tour has ${n} booking(s) and cannot be deleted. Unpublish it instead.`);
    db.prepare("DELETE FROM tours WHERE id = ?").run(id);
    res.json({ ok: true });
  })
);

/* ------------------------------------------------------------------ */
/* Departures                                                          */
/* ------------------------------------------------------------------ */

function validateDeparture(body) {
  const v = validator();
  const out = {
    start_date: v.date("start_date", body.start_date),
    end_date: v.date("end_date", body.end_date),
    price: v.int("price", body.price, { min: 0, max: 100000 }),
    total_seats: v.int("total_seats", body.total_seats, { min: 0, max: 500 }),
    status: v.oneOf("status", body.status || "open", ["open", "closed", "cancelled"]),
    booking_deadline: v.date("booking_deadline", body.booking_deadline, { required: false }),
    note: v.str("note", body.note, { required: false, max: 300 }) || null,
  };
  if (out.start_date && out.end_date && out.end_date < out.start_date) v.fail("end_date", "must be on or after the start date");
  if (out.booking_deadline && out.start_date && out.booking_deadline > out.start_date) v.fail("booking_deadline", "must be before the start date");
  v.done();
  return out;
}

router.post(
  "/tours/:id/departures",
  handle((req, res) => {
    const tour = getTour(req.params.id);
    if (!tour) throw new HttpError(404, "Tour not found");
    const d = validateDeparture(req.body || {});
    if (d.start_date <= todayIso()) throw new HttpError(400, "Please check the highlighted fields.", { start_date: "must be in the future" });
    const id = db
      .prepare("INSERT INTO departures (tour_id, start_date, end_date, price, total_seats, status, booking_deadline, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
      .run(tour.id, d.start_date, d.end_date, d.price, d.total_seats, d.status, d.booking_deadline, d.note).lastInsertRowid;
    res.status(201).json(getDeparture(Number(id)));
  })
);

router.put(
  "/departures/:id",
  handle((req, res) => {
    const current = getDeparture(req.params.id);
    if (!current) throw new HttpError(404, "Departure not found");
    const d = validateDeparture(req.body || {});
    if (d.total_seats < current.booked)
      throw new HttpError(400, "Please check the highlighted fields.", { total_seats: `${current.booked} seats are already booked; capacity cannot be lower` });
    if (current.status === "cancelled" && d.status !== "cancelled") throw new HttpError(409, "A cancelled departure cannot be reopened. Create a new date instead.");
    db.prepare(
      "UPDATE departures SET start_date = ?, end_date = ?, price = ?, total_seats = ?, status = ?, booking_deadline = ?, note = ?, updated_at = datetime('now') WHERE id = ?"
    ).run(d.start_date, d.end_date, d.price, d.total_seats, d.status, d.booking_deadline, d.note, current.id);
    let cancelledBookings = 0;
    if (d.status === "cancelled" && current.status !== "cancelled") cancelledBookings = cancelDepartureBookings(current.id, req.admin.id);
    res.json({ departure: getDeparture(current.id), cancelledBookings });
  })
);

router.delete(
  "/departures/:id",
  handle((req, res) => {
    const n = db.prepare("SELECT COUNT(*) AS n FROM bookings WHERE departure_id = ?").get(req.params.id).n;
    if (n > 0) throw new HttpError(409, `This date has ${n} booking(s). Mark it as cancelled instead of deleting.`);
    db.prepare("DELETE FROM departures WHERE id = ?").run(req.params.id);
    res.json({ ok: true });
  })
);

/* ------------------------------------------------------------------ */
/* Bookings                                                            */
/* ------------------------------------------------------------------ */

function bookingFilters(q) {
  return {
    q: q.q ? String(q.q).slice(0, 100) : undefined,
    status: q.status || undefined,
    tourId: q.tour ? Number(q.tour) : undefined,
    from: q.from || undefined,
    to: q.to || undefined,
    payment: q.payment || undefined,
  };
}

router.get(
  "/bookings",
  handle((req, res) => res.json(listBookings(bookingFilters(req.query))))
);

router.get(
  "/bookings.csv",
  handle((req, res) => {
    const rows = listBookings(bookingFilters(req.query));
    const cols = [
      ["Reference", (b) => b.ref],
      ["Created", (b) => b.created_at],
      ["Tour", (b) => b.tour_title.ru || b.tour_title.en],
      ["Departure", (b) => b.start_date],
      ["Travelers", (b) => b.travelers],
      ["Customer", (b) => b.customer_name],
      ["Email", (b) => b.customer_email],
      ["Phone", (b) => b.customer_phone],
      ["Status", (b) => b.status],
      ["Payment option", (b) => b.payment_option],
      ["Payment status", (b) => b.payment.status],
      ["Total USD", (b) => b.total_amount],
      ["Paid USD", (b) => b.payment.paid],
      ["Refunded USD", (b) => b.payment.refunded],
      ["Source", (b) => b.source || ""],
    ];
    // Leading = + - @ would be run as formulas by spreadsheet apps.
    const cell = (v) => {
      let s = String(v ?? "");
      if (/^[=+\-@]/.test(s)) s = "'" + s;
      return `"${s.replace(/"/g, '""')}"`;
    };
    const csv = "﻿" + [cols.map((c) => cell(c[0])).join(","), ...rows.map((b) => cols.map((c) => cell(c[1](b))).join(","))].join("\r\n");
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="bookings-${todayIso()}.csv"`);
    res.send(csv);
  })
);

function bookingOr404(id) {
  const b = loadBooking("b.id = ?", Number(id));
  if (!b) throw new HttpError(404, "Booking not found");
  return b;
}

router.get(
  "/bookings/:id",
  handle((req, res) => {
    const b = bookingOr404(req.params.id);
    const emails = db.prepare("SELECT id, to_addr, subject, status, created_at FROM email_outbox WHERE booking_id = ? ORDER BY id").all(b.id);
    res.json({ ...b, emails, departure: getDeparture(b.departure_id), methods: PAYMENT_METHODS.filter((m) => m !== "demo") });
  })
);

router.post(
  "/bookings/:id/action",
  handle((req, res) => res.json(adminAction(bookingOr404(req.params.id), req.body?.action, req.body || {}, req.admin.id)))
);

router.post(
  "/bookings/:id/payments",
  handle((req, res) => res.json(recordPayment(bookingOr404(req.params.id), req.body || {}, req.admin.id)))
);

router.patch(
  "/payments/:id",
  handle((req, res) => res.json(updatePaymentStatus(Number(req.params.id), req.body?.status, req.admin.id)))
);

router.patch(
  "/bookings/:id/note",
  handle((req, res) => res.json(setAdminNote(bookingOr404(req.params.id), req.body?.note, req.admin.id)))
);

/* ------------------------------------------------------------------ */
/* Destinations, categories, testimonials, FAQ                         */
/* ------------------------------------------------------------------ */

function crud(name, { table, list, validate, jsonCols = [], beforeDelete }) {
  const write = (id, data) => {
    const cols = Object.keys(data);
    const values = cols.map((c) => (jsonCols.includes(c) ? json.str(data[c]) : data[c]));
    if (id) db.prepare(`UPDATE ${table} SET ${cols.map((c) => `${c} = ?`).join(", ")} WHERE id = ?`).run(...values, id);
    else id = Number(db.prepare(`INSERT INTO ${table} (${cols.join(", ")}) VALUES (${cols.map(() => "?").join(", ")})`).run(...values).lastInsertRowid);
    return id;
  };
  const translateUnique = (e) => {
    if (/UNIQUE constraint failed/.test(e.message)) throw new HttpError(400, "Please check the highlighted fields.", { slug: "this address is already used" });
    throw e;
  };
  router.get(`/${name}`, handle((req, res) => res.json(list())));
  router.post(
    `/${name}`,
    handle((req, res) => {
      try {
        write(null, validate(req.body || {}));
      } catch (e) {
        translateUnique(e);
      }
      res.status(201).json(list());
    })
  );
  router.put(
    `/${name}/:id`,
    handle((req, res) => {
      if (!db.prepare(`SELECT 1 FROM ${table} WHERE id = ?`).get(req.params.id)) throw new HttpError(404, "Not found");
      try {
        write(Number(req.params.id), validate(req.body || {}));
      } catch (e) {
        translateUnique(e);
      }
      res.json(list());
    })
  );
  router.delete(
    `/${name}/:id`,
    handle((req, res) => {
      if (beforeDelete) beforeDelete(Number(req.params.id));
      db.prepare(`DELETE FROM ${table} WHERE id = ?`).run(req.params.id);
      res.json(list());
    })
  );
}

crud("destinations", {
  table: "destinations",
  list: listDestinations,
  jsonCols: ["name", "region", "description"],
  validate(b) {
    const v = validator();
    const out = {
      slug: v.slug("slug", b.slug),
      name: v.i18n("name", b.name, { max: 120 }),
      region: v.i18n("region", b.region, { required: false, max: 160 }),
      description: v.i18n("description", b.description, { required: false, max: 2000 }),
      image: v.image("image", b.image),
      sort: v.int("sort", b.sort ?? 0, { min: 0, max: 10000 }),
    };
    v.done();
    return out;
  },
});

crud("categories", {
  table: "categories",
  list: listCategories,
  jsonCols: ["name"],
  validate(b) {
    const v = validator();
    const out = { slug: v.slug("slug", b.slug), name: v.i18n("name", b.name, { max: 60 }), sort: v.int("sort", b.sort ?? 0, { min: 0, max: 10000 }) };
    v.done();
    return out;
  },
});

crud("testimonials", {
  table: "testimonials",
  list: () => listTestimonials({ publishedOnly: false }),
  jsonCols: ["text"],
  validate(b) {
    const v = validator();
    const out = {
      author: v.str("author", b.author, { max: 80 }),
      origin: v.str("origin", b.origin, { required: false, max: 80 }) || null,
      tour_id: b.tour_id ? v.int("tour_id", b.tour_id, { min: 1 }) : null,
      text: v.i18n("text", b.text, { max: 1500 }),
      rating: v.int("rating", b.rating ?? 5, { min: 1, max: 5 }),
      travel_date: b.travel_date ? String(b.travel_date).slice(0, 7) : null,
      published: v.bool(b.published) ? 1 : 0,
      is_example: v.bool(b.is_example) ? 1 : 0,
      sort: v.int("sort", b.sort ?? 0, { min: 0, max: 10000 }),
    };
    if (out.travel_date && !/^\d{4}-\d{2}$/.test(out.travel_date)) v.fail("travel_date", "use YYYY-MM");
    v.done();
    return out;
  },
});

crud("faqs", {
  table: "faqs",
  list: () => listFaqs({ publishedOnly: false }),
  jsonCols: ["question", "answer"],
  validate(b) {
    const v = validator();
    const out = {
      question: v.i18n("question", b.question, { max: 300 }),
      answer: v.i18n("answer", b.answer, { max: 3000 }),
      sort: v.int("sort", b.sort ?? 0, { min: 0, max: 10000 }),
      published: v.bool(b.published) ? 1 : 0,
    };
    v.done();
    return out;
  },
});

/* ------------------------------------------------------------------ */
/* Site content (settings)                                             */
/* ------------------------------------------------------------------ */

// Keeps only fields that exist in the default shape, with the same types; strings are length-limited.
function sanitizeLike(shape, value, pathName = "") {
  if (Array.isArray(shape)) {
    if (!Array.isArray(value)) return shape;
    const item = shape[0];
    return value.slice(0, 20).map((v, i) => sanitizeLike(item, v, `${pathName}.${i}`));
  }
  if (shape && typeof shape === "object") {
    const out = {};
    const src = value && typeof value === "object" ? value : {};
    for (const k of Object.keys(shape)) out[k] = sanitizeLike(shape[k], src[k], `${pathName}.${k}`);
    return out;
  }
  if (typeof shape === "boolean") return value === true;
  if (typeof shape === "number") {
    const n = Number(value);
    return Number.isFinite(n) ? Math.max(0, Math.min(1000, Math.round(n))) : shape;
  }
  return typeof value === "string" ? value.trim().slice(0, 5000) : "";
}

router.get(
  "/settings",
  handle((req, res) => res.json(getSettings()))
);

router.put(
  "/settings/:key",
  handle((req, res) => {
    const key = req.params.key;
    if (!SETTING_KEYS.includes(key)) throw new HttpError(404, "Unknown setting");
    const clean = sanitizeLike(DEFAULT_SETTINGS[key], req.body);
    if (key === "booking" && (clean.depositPercent < 1 || clean.depositPercent > 100)) throw new HttpError(400, "Deposit must be between 1 and 100%.");
    if (key === "refundTiers") {
      clean.sort((a, b) => b.minDays - a.minDays);
      if (!clean.length || clean.some((t) => t.retainPercent > 100)) throw new HttpError(400, "Each rule needs days and a percentage between 0 and 100.");
      if (clean[clean.length - 1].minDays !== 0) throw new HttpError(400, "Add a rule for 0 days (the last days before departure).");
    }
    if (key === "contact") clean.whatsapp = clean.whatsapp.replace(/\D/g, "");
    if (key === "contact") clean.telegram = clean.telegram.replace(/^@/, "").replace(/[^\w]/g, "");
    saveSetting(key, clean);
    res.json(getSettings());
  })
);

/* ------------------------------------------------------------------ */
/* Photos                                                              */
/* ------------------------------------------------------------------ */

const TYPES = {
  "image/jpeg": { ext: "jpg", magic: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  "image/png": { ext: "png", magic: (b) => b.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  "image/webp": { ext: "webp", magic: (b) => b.slice(0, 4).toString() === "RIFF" && b.slice(8, 12).toString() === "WEBP" },
};

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 8 * 1024 * 1024, files: 1 } });

router.post("/uploads", (req, res, next) => {
  upload.single("file")(req, res, (err) => {
    if (err) return next(new HttpError(400, err.code === "LIMIT_FILE_SIZE" ? "The photo is larger than 8 MB." : "Upload failed."));
    const f = req.file;
    const type = f && TYPES[f.mimetype];
    if (!type || !type.magic(f.buffer)) return next(new HttpError(400, "Only JPEG, PNG or WebP photos are accepted."));
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    const name = `${Date.now().toString(36)}-${crypto.randomBytes(6).toString("hex")}.${type.ext}`;
    fs.writeFileSync(path.join(UPLOAD_DIR, name), f.buffer);
    res.status(201).json({ url: `/uploads/${name}` });
  });
});

router.get(
  "/photos",
  handle((req, res) => {
    const uploads = fs.existsSync(UPLOAD_DIR)
      ? fs
          .readdirSync(UPLOAD_DIR)
          .filter((f) => /\.(jpe?g|png|webp)$/i.test(f))
          .map((f) => ({ id: `/uploads/${f}`, kind: "upload", mtime: fs.statSync(path.join(UPLOAD_DIR, f)).mtimeMs }))
          .sort((a, b) => b.mtime - a.mtime)
      : [];
    const library = Object.entries(photoCredits()).map(([id, c]) => ({ id: `photo:${id}`, kind: "library", title: c.title, author: c.author, license: c.license }));
    res.json({ uploads, library });
  })
);

/* ------------------------------------------------------------------ */
/* Email log                                                           */
/* ------------------------------------------------------------------ */

router.get(
  "/emails",
  handle((req, res) => {
    res.json(
      db
        .prepare("SELECT e.*, b.ref FROM email_outbox e LEFT JOIN bookings b ON b.id = e.booking_id ORDER BY e.id DESC LIMIT 200")
        .all()
    );
  })
);

export default router;
