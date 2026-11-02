import { db, json } from "../db.js";
import { todayIso } from "../lib/http.js";

const I18N_FIELDS = ["title", "summary", "description", "season", "accommodation", "meals", "transport", "meeting"];
const LIST_FIELDS = ["included", "excluded", "what_to_bring"];

export const ACTIVE_STATUSES = ["pending", "confirmed"];

export function mapTour(row) {
  if (!row) return null;
  const t = { ...row };
  for (const f of I18N_FIELDS) t[f] = json.parse(row[f], {});
  for (const f of LIST_FIELDS) t[f] = json.parse(row[f], { en: [], ru: [] });
  t.languages = json.parse(row.languages, []);
  t.itinerary = json.parse(row.itinerary, []);
  t.gallery = json.parse(row.gallery, []);
  t.featured = !!row.featured;
  t.categories = db
    .prepare("SELECT c.id, c.slug, c.name FROM tour_categories tc JOIN categories c ON c.id = tc.category_id WHERE tc.tour_id = ? ORDER BY c.sort")
    .all(row.id)
    .map(mapCategory);
  return t;
}

export const mapCategory = (c) => ({ ...c, name: json.parse(c.name, {}) });
export const mapDestination = (d) =>
  d && { ...d, name: json.parse(d.name, {}), region: json.parse(d.region, {}), description: json.parse(d.description, {}) };

const DEPARTURE_SELECT = `
  SELECT d.*,
    COALESCE((SELECT SUM(b.travelers) FROM bookings b WHERE b.departure_id = d.id AND b.status IN ('pending', 'confirmed')), 0) AS booked,
    (SELECT COUNT(*) FROM bookings b WHERE b.departure_id = d.id AND b.status = 'waitlist') AS waitlisted
  FROM departures d`;

/**
 * Adds availability fields. "state" tells the tourist what they can do:
 * available | full (waitlist possible) | closed (no new bookings) | cancelled | past.
 */
export function withAvailability(d, today = todayIso()) {
  const available = Math.max(0, d.total_seats - d.booked);
  let state;
  if (d.status === "cancelled") state = "cancelled";
  else if (d.start_date <= today) state = "past";
  else if (d.status === "closed" || (d.booking_deadline && today > d.booking_deadline)) state = "closed";
  else if (available === 0) state = "full";
  else state = "available";
  return { ...d, available, state };
}

export function getDeparture(id) {
  const row = db.prepare(`${DEPARTURE_SELECT} WHERE d.id = ?`).get(id);
  return row ? withAvailability(row) : null;
}

export function listDepartures(tourId, { upcomingOnly = false } = {}) {
  const today = todayIso();
  const rows = db
    .prepare(`${DEPARTURE_SELECT} WHERE d.tour_id = ? ${upcomingOnly ? "AND d.start_date > ?" : ""} ORDER BY d.start_date`)
    .all(...(upcomingOnly ? [tourId, today] : [tourId]));
  return rows.map((r) => withAvailability(r, today));
}

// Public departure view: no internal counters beyond what a tourist needs.
export const publicDeparture = (d) => ({
  id: d.id,
  start_date: d.start_date,
  end_date: d.end_date,
  price: d.price,
  total_seats: d.total_seats,
  available: d.available,
  state: d.state,
  booking_deadline: d.booking_deadline,
  note: d.note,
});

export function tourSummary(t) {
  const deps = listDepartures(t.id, { upcomingOnly: true }).filter((d) => d.state !== "cancelled");
  const open = deps.filter((d) => d.state === "available");
  const prices = open.map((d) => d.price);
  return {
    id: t.id,
    slug: t.slug,
    status: t.status,
    featured: t.featured,
    title: t.title,
    summary: t.summary,
    duration_days: t.duration_days,
    difficulty: t.difficulty,
    group_size: t.group_size,
    altitude: t.altitude,
    season: t.season,
    cover_image: t.cover_image,
    destination_id: t.destination_id,
    categories: t.categories,
    from_price: prices.length ? Math.min(...prices) : t.base_price,
    next_departure: open[0] ? { start_date: open[0].start_date, available: open[0].available } : null,
    upcoming_count: open.length,
  };
}

export function listTours({ publishedOnly = true } = {}) {
  const rows = db.prepare(`SELECT * FROM tours ${publishedOnly ? "WHERE status = 'published'" : ""} ORDER BY sort, id`).all();
  return rows.map(mapTour);
}

export function getTourBySlug(slug, { publishedOnly = true } = {}) {
  const row = db.prepare(`SELECT * FROM tours WHERE slug = ? ${publishedOnly ? "AND status = 'published'" : ""}`).get(slug);
  return mapTour(row);
}

export function getTour(id) {
  return mapTour(db.prepare("SELECT * FROM tours WHERE id = ?").get(id));
}

export function listCategories() {
  return db.prepare("SELECT * FROM categories ORDER BY sort, id").all().map(mapCategory);
}

export function listDestinations() {
  return db.prepare("SELECT * FROM destinations ORDER BY sort, id").all().map(mapDestination);
}

export function mapTestimonial(r) {
  return { ...r, text: json.parse(r.text, {}), origin: r.origin, published: !!r.published, is_example: !!r.is_example };
}

export function listTestimonials({ publishedOnly = true, tourId } = {}) {
  const where = [];
  const args = [];
  if (publishedOnly) where.push("t.published = 1");
  if (tourId) {
    where.push("t.tour_id = ?");
    args.push(tourId);
  }
  return db
    .prepare(
      `SELECT t.*, tr.title AS tour_title, tr.slug AS tour_slug FROM testimonials t LEFT JOIN tours tr ON tr.id = t.tour_id ${
        where.length ? "WHERE " + where.join(" AND ") : ""
      } ORDER BY t.sort, t.id DESC`
    )
    .all(...args)
    .map((r) => ({ ...mapTestimonial(r), tour_title: json.parse(r.tour_title, null) }));
}

export function listFaqs({ publishedOnly = true } = {}) {
  return db
    .prepare(`SELECT * FROM faqs ${publishedOnly ? "WHERE published = 1" : ""} ORDER BY sort, id`)
    .all()
    .map((f) => ({ ...f, question: json.parse(f.question, {}), answer: json.parse(f.answer, {}), published: !!f.published }));
}
