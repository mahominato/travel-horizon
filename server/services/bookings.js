import { db, tx, json } from "../db.js";
import { HttpError, validator, todayIso } from "../lib/http.js";
import { randomToken, sha256 } from "../lib/auth.js";
import { getDeparture, getTour } from "./catalog.js";
import { getSettings } from "./settings.js";
import { sendEmail, notifyManager, background, integrations } from "../lib/notify.js";

export const SOURCES = ["instagram", "tiktok", "google", "friends", "other"];
export const PAYMENT_OPTIONS = ["full", "deposit", "callback"];
export const PAYMENT_METHODS = ["bank_transfer", "cash", "card_terminal", "payment_link", "demo", "other"];

function daysUntil(iso) {
  return Math.round((new Date(iso + "T00:00:00Z") - new Date(todayIso() + "T00:00:00Z")) / 86400000);
}

function makeRef() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  for (;;) {
    let s = "TH-";
    for (let i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * chars.length)];
    if (!db.prepare("SELECT 1 FROM bookings WHERE ref = ?").get(s)) return s;
  }
}

function addEvent(bookingId, type, actor, message = null) {
  db.prepare("INSERT INTO booking_events (booking_id, type, actor, message) VALUES (?, ?, ?, ?)").run(bookingId, type, actor, message);
}

export function depositAllowed(startDate, settings = getSettings()) {
  return daysUntil(startDate) > settings.booking.balanceDueDays;
}

export function amountDueNow(b, settings = getSettings()) {
  if (b.payment_option === "full") return b.total_amount;
  if (b.payment_option === "deposit") return Math.round((b.total_amount * settings.booking.depositPercent) / 100);
  return 0;
}

/** Payment status is derived from recorded payments only; nothing is "paid" without a succeeded payment record. */
export function paymentSummary(b, payments) {
  const sum = (kind, status) => payments.filter((p) => p.kind === kind && p.status === status).reduce((s, p) => s + p.amount, 0);
  const paid = sum("payment", "succeeded");
  const refunded = sum("refund", "succeeded");
  const refundPending = sum("refund", "pending");
  const net = paid - refunded;
  let status;
  if (refunded > 0 && net <= 0) status = "refunded";
  else if (refundPending > 0) status = "refund_pending";
  else if (refunded > 0) status = "partially_refunded";
  else if (paid === 0) status = "unpaid";
  else if (paid >= b.total_amount) status = "paid";
  else status = "partially_paid";
  const dueNow = amountDueNow(b);
  return {
    status,
    paid,
    refunded,
    refund_pending: refundPending,
    net,
    balance: Math.max(0, b.total_amount - paid),
    due_now: dueNow,
    due_now_remaining: Math.max(0, dueNow - paid),
    demo: payments.some((p) => p.provider === "demo" && p.status === "succeeded"),
  };
}

export function refundTerms(b, paid, settings = getSettings()) {
  const days = daysUntil(b.start_date);
  const tier = [...settings.refundTiers].sort((a, z) => z.minDays - a.minDays).find((t) => days >= t.minDays) || { retainPercent: 100, minDays: 0 };
  const retain = Math.min(paid, Math.round((b.total_amount * tier.retainPercent) / 100));
  return { days, retainPercent: tier.retainPercent, retain, refund: Math.max(0, paid - retain) };
}

const BOOKING_SELECT = `
  SELECT b.*, c.name AS customer_name, c.email AS customer_email, c.phone AS customer_phone,
    d.start_date, d.end_date, d.tour_id, d.status AS departure_status, t.title AS tour_title, t.slug AS tour_slug, t.cover_image AS tour_image
  FROM bookings b
  JOIN customers c ON c.id = b.customer_id
  JOIN departures d ON d.id = b.departure_id
  JOIN tours t ON t.id = d.tour_id`;

export function loadBooking(where, ...args) {
  const row = db.prepare(`${BOOKING_SELECT} WHERE ${where}`).get(...args);
  if (!row) return null;
  const payments = db.prepare("SELECT * FROM payments WHERE booking_id = ? ORDER BY id").all(row.id);
  const events = db.prepare("SELECT * FROM booking_events WHERE booking_id = ? ORDER BY id").all(row.id);
  const b = { ...row, tour_title: json.parse(row.tour_title, {}) };
  return { ...b, payments, events, payment: paymentSummary(b, payments) };
}

export function listBookings({ q, status, tourId, from, to, payment } = {}) {
  const where = ["1 = 1"];
  const args = [];
  if (q) {
    where.push("(b.ref LIKE ? OR c.name LIKE ? OR c.email LIKE ? OR c.phone LIKE ?)");
    const like = `%${q}%`;
    args.push(like, like, like, like);
  }
  if (status) {
    where.push("b.status = ?");
    args.push(status);
  }
  if (tourId) {
    where.push("d.tour_id = ?");
    args.push(tourId);
  }
  if (from) {
    where.push("d.start_date >= ?");
    args.push(from);
  }
  if (to) {
    where.push("d.start_date <= ?");
    args.push(to);
  }
  const rows = db.prepare(`${BOOKING_SELECT} WHERE ${where.join(" AND ")} ORDER BY b.id DESC`).all(...args);
  const pay = db.prepare("SELECT * FROM payments WHERE booking_id = ?");
  let list = rows.map((r) => {
    const b = { ...r, tour_title: json.parse(r.tour_title, {}) };
    return { ...b, payment: paymentSummary(b, pay.all(r.id)) };
  });
  if (payment) list = list.filter((b) => b.payment.status === payment);
  return list;
}

/** What the tourist may see about their booking. */
export function publicBooking(b) {
  const settings = getSettings();
  const canCancel = ["pending", "confirmed", "waitlist"].includes(b.status) && daysUntil(b.start_date) > 0;
  const canPayDemo =
    integrations.demoPayments && ["pending", "confirmed"].includes(b.status) && b.payment_option !== "callback" && b.payment.balance > 0 && b.payment.refund_pending === 0;
  return {
    ref: b.ref,
    status: b.status,
    tour: { title: b.tour_title, slug: b.tour_slug, image: b.tour_image },
    start_date: b.start_date,
    end_date: b.end_date,
    departure_status: b.departure_status,
    travelers: b.travelers,
    unit_price: b.unit_price,
    total_amount: b.total_amount,
    payment_option: b.payment_option,
    customer: { name: b.customer_name, email: b.customer_email, phone: b.customer_phone },
    payment: b.payment,
    payments: b.payments
      .filter((p) => p.status !== "failed")
      .map((p) => ({ kind: p.kind, amount: p.amount, status: p.status, method: p.method, provider: p.provider, created_at: p.created_at })),
    events: b.events.filter((e) => e.type !== "admin_note").map((e) => ({ type: e.type, created_at: e.created_at })),
    created_at: b.created_at,
    balance_due_date: shiftIso(b.start_date, -settings.booking.balanceDueDays),
    can_cancel: canCancel,
    cancel_terms: canCancel ? refundTerms(b, b.payment.net) : null,
    can_pay_demo: canPayDemo,
    demo_amount: canPayDemo ? (b.payment.paid === 0 && b.payment.due_now > 0 ? b.payment.due_now : b.payment.balance) : 0,
  };
}

function shiftIso(iso, days) {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function findByToken(ref, token) {
  if (!ref || !token) return null;
  return loadBooking("b.ref = ? AND b.token_hash = ?", String(ref).toUpperCase(), sha256(String(token)));
}

export function findByEmail(ref, email) {
  if (!ref || !email) return null;
  return loadBooking("b.ref = ? AND lower(c.email) = ?", String(ref).trim().toUpperCase(), String(email).trim().toLowerCase());
}

const baseUrl = () => (process.env.PUBLIC_URL || "http://localhost:5173").replace(/\/$/, "");
// Private link with the access token (known only right after booking); later emails link to the lookup page.
const bookingLink = (ref, token) => (token ? `${baseUrl()}/booking/${ref}?t=${token}` : `${baseUrl()}/booking?ref=${ref}`);

const money = (n) => `$${Number(n).toLocaleString("en-US")}`;

const EMAIL_TEXT = {
  created: {
    en: (b, link) => [
      `Hello ${b.customer_name},`,
      "",
      b.status === "waitlist"
        ? `You are on the waitlist for “${b.tour_title.en || b.tour_title.ru}” on ${b.start_date}. We will contact you if seats become available.`
        : `We have received your booking ${b.ref} for “${b.tour_title.en || b.tour_title.ru}” on ${b.start_date} (${b.travelers} traveller(s), total ${money(b.total_amount)}). Your seats are reserved.`,
      b.payment_option === "callback" || b.status === "waitlist" ? "A manager will call you within 30 minutes during working hours." : "A manager will confirm the booking and send payment details.",
      "",
      `Your booking page: ${link}`,
    ],
    ru: (b, link) => [
      `Здравствуйте, ${b.customer_name}!`,
      "",
      b.status === "waitlist"
        ? `Вы в листе ожидания на тур «${b.tour_title.ru || b.tour_title.en}» с ${b.start_date}. Мы свяжемся с вами, если освободятся места.`
        : `Мы получили бронирование ${b.ref}: тур «${b.tour_title.ru || b.tour_title.en}», выезд ${b.start_date}, участников: ${b.travelers}, итого ${money(b.total_amount)}. Места закреплены за вами.`,
      b.payment_option === "callback" || b.status === "waitlist" ? "Менеджер позвонит вам в течение 30 минут в рабочее время." : "Менеджер подтвердит бронирование и пришлёт реквизиты для оплаты.",
      "",
      `Страница бронирования: ${link}`,
    ],
  },
  status: {
    en: (b, label, link) => [`Hello ${b.customer_name},`, "", `Booking ${b.ref}: ${label}.`, "", `Details: ${link}`],
    ru: (b, label, link) => [`Здравствуйте, ${b.customer_name}!`, "", `Бронирование ${b.ref}: ${label}.`, "", `Подробности: ${link}`],
  },
};

const STATUS_LABEL = {
  confirmed: { en: "confirmed", ru: "подтверждено" },
  cancelled: { en: "cancelled", ru: "отменено" },
  rejected: { en: "declined", ru: "отклонено" },
  pending: { en: "a seat is now reserved for you", ru: "для вас зарезервировано место" },
  payment: { en: "payment received", ru: "оплата получена" },
  refund: { en: "refund processed", ru: "возврат выполнен" },
};

function emailCustomer(b, kind, extra) {
  const lang = b.lang === "ru" ? "ru" : "en";
  const link = bookingLink(b.ref);
  const lines = kind === "created" ? EMAIL_TEXT.created[lang](b, link) : EMAIL_TEXT.status[lang](b, STATUS_LABEL[kind][lang] + (extra ? ` (${extra})` : ""), link);
  const subject = lang === "ru" ? `Бронирование ${b.ref}` : `Booking ${b.ref}`;
  background(sendEmail({ to: b.customer_email, subject, text: lines.join("\n"), bookingId: b.id }));
}

/* ------------------------------------------------------------------ */
/* Public actions                                                      */
/* ------------------------------------------------------------------ */

export function createBooking(input) {
  const v = validator();
  const departureId = v.int("departureId", input.departureId, { min: 1 });
  const travelers = v.int("travelers", input.travelers, { min: 1, max: 100 });
  const name = v.str("name", input.name, { max: 120 });
  const email = v.email("email", input.email);
  const phone = v.phone("phone", input.phone);
  const option = v.oneOf("paymentOption", input.paymentOption, PAYMENT_OPTIONS);
  const note = v.str("note", input.note, { required: false, max: 1000 });
  const source = SOURCES.includes(input.source) ? input.source : null;
  const lang = input.lang === "ru" ? "ru" : "en";
  const waitlist = v.bool(input.waitlist);
  if (!v.bool(input.consent)) v.fail("consent", "required");
  v.done();

  const settings = getSettings();
  const token = randomToken(24);

  const id = tx(() => {
    const dep = getDeparture(departureId);
    const tour = dep && getTour(dep.tour_id);
    if (!dep || !tour || tour.status !== "published") throw new HttpError(404, "This departure does not exist.");
    if (dep.state === "cancelled") throw new HttpError(409, "This departure has been cancelled.", { code: "cancelled" });
    if (dep.state === "past" || dep.state === "closed") throw new HttpError(409, "Booking for this departure is closed.", { code: "closed" });
    if (travelers > tour.group_size) throw new HttpError(400, `The maximum group size is ${tour.group_size}.`, { travelers: "too many" });

    let status = "pending";
    if (dep.available < travelers) {
      if (!waitlist) throw new HttpError(409, `Only ${dep.available} seat(s) left on this date.`, { code: "not_enough_seats", available: dep.available });
      status = "waitlist";
    }
    if (option === "deposit" && !depositAllowed(dep.start_date, settings)) {
      throw new HttpError(400, "A deposit is not available this close to departure. Please choose full payment or a manager call.", { paymentOption: "deposit" });
    }

    const existing = db.prepare("SELECT id FROM customers WHERE lower(email) = ? ORDER BY id DESC LIMIT 1").get(email);
    let customerId;
    if (existing) {
      db.prepare("UPDATE customers SET name = ?, phone = ? WHERE id = ?").run(name, phone, existing.id);
      customerId = existing.id;
    } else {
      customerId = Number(db.prepare("INSERT INTO customers (name, email, phone) VALUES (?, ?, ?)").run(name, email, phone).lastInsertRowid);
    }

    const ref = makeRef();
    const r = db
      .prepare(
        `INSERT INTO bookings (ref, token_hash, departure_id, customer_id, travelers, unit_price, total_amount, payment_option, status, source, lang, customer_note)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(ref, sha256(token), dep.id, customerId, travelers, dep.price, dep.price * travelers, option, status, source, lang, note || null);
    const bookingId = Number(r.lastInsertRowid);
    addEvent(bookingId, status === "waitlist" ? "waitlisted" : "created", "customer");
    return bookingId;
  });

  const b = loadBooking("b.id = ?", id);
  const link = bookingLink(b.ref, token);
  background(sendEmail({ to: b.customer_email, subject: lang === "ru" ? `Бронирование ${b.ref}` : `Booking ${b.ref}`, text: EMAIL_TEXT.created[lang](b, link).join("\n"), bookingId: b.id }));
  background(
    notifyManager(
      [
        `${b.status === "waitlist" ? "Waitlist request" : "New booking"} ${b.ref}`,
        `${b.tour_title.ru || b.tour_title.en}, ${b.start_date}, ${b.travelers} pax, ${money(b.total_amount)}`,
        `Payment option: ${b.payment_option}`,
        `${b.customer_name}, ${b.customer_phone}, ${b.customer_email}`,
        b.source ? `Source: ${b.source}` : "",
      ]
        .filter(Boolean)
        .join("\n")
    )
  );
  return { booking: publicBooking(b), token };
}

/** Clearly simulated payment for demonstrations. Disabled with DEMO_PAYMENTS=false. */
export function demoPay(b) {
  if (!integrations.demoPayments) throw new HttpError(403, "Demo payments are disabled.");
  const view = publicBooking(b);
  if (!view.can_pay_demo) throw new HttpError(409, "Nothing to pay for this booking right now.");
  tx(() => {
    db.prepare("INSERT INTO payments (booking_id, kind, amount, status, method, provider, reference, note) VALUES (?, 'payment', ?, 'succeeded', 'demo', 'demo', ?, ?)").run(
      b.id,
      view.demo_amount,
      `DEMO-${Date.now().toString(36).toUpperCase()}`,
      "Simulated payment, no money was charged"
    );
    addEvent(b.id, "payment_received", "customer", `Demo payment ${money(view.demo_amount)}`);
    autoConfirm(b.id, "system");
  });
  const fresh = loadBooking("b.id = ?", b.id);
  emailCustomer(fresh, "payment", `${money(view.demo_amount)}, demo`);
  background(notifyManager(`Demo payment ${fresh.ref}: ${money(view.demo_amount)}`));
  return fresh;
}

// A booking with full/deposit option is confirmed once the amount due now is covered by succeeded payments.
function autoConfirm(bookingId, actor) {
  const b = loadBooking("b.id = ?", bookingId);
  if (b.status === "pending" && b.payment_option !== "callback" && b.payment.paid >= b.payment.due_now) {
    db.prepare("UPDATE bookings SET status = 'confirmed', updated_at = datetime('now') WHERE id = ?").run(bookingId);
    addEvent(bookingId, "confirmed", actor, "Required payment received");
    return true;
  }
  return false;
}

export function cancelByCustomer(b) {
  const view = publicBooking(b);
  if (!view.can_cancel) throw new HttpError(409, "This booking can no longer be cancelled online. Please contact us.");
  return cancelBooking(b, { actor: "customer", refundAmount: view.cancel_terms.refund });
}

/* ------------------------------------------------------------------ */
/* Admin actions                                                       */
/* ------------------------------------------------------------------ */

function setStatus(id, status) {
  db.prepare("UPDATE bookings SET status = ?, updated_at = datetime('now') WHERE id = ?").run(status, id);
}

function queueRefund(b, amount, actor, reason) {
  if (amount <= 0) return;
  db.prepare("INSERT INTO payments (booking_id, kind, amount, status, method, provider, note) VALUES (?, 'refund', ?, 'pending', 'original', 'manual', ?)").run(
    b.id,
    amount,
    reason
  );
  addEvent(b.id, "refund_pending", actor, `Refund ${money(amount)} to be processed`);
}

export function cancelBooking(b, { actor, refundAmount, reason = "Cancelled" }) {
  if (!["pending", "confirmed", "waitlist"].includes(b.status)) throw new HttpError(409, "Only active bookings can be cancelled.");
  const max = b.payment.net - b.payment.refund_pending;
  const refund = Math.max(0, Math.min(max, Math.round(refundAmount ?? 0)));
  tx(() => {
    setStatus(b.id, "cancelled");
    addEvent(b.id, "cancelled", actor, reason);
    queueRefund(b, refund, actor, reason);
  });
  const fresh = loadBooking("b.id = ?", b.id);
  emailCustomer(fresh, "cancelled", refund > 0 ? `refund ${money(refund)}` : null);
  if (actor === "customer") background(notifyManager(`Booking ${b.ref} cancelled by the customer. Refund to process: ${money(refund)}`));
  return fresh;
}

export function adminAction(b, action, body, adminId) {
  const actor = `admin:${adminId}`;
  if (action === "confirm") {
    if (b.status !== "pending") throw new HttpError(409, "Only pending bookings can be confirmed.");
    tx(() => {
      setStatus(b.id, "confirmed");
      addEvent(b.id, "confirmed", actor);
    });
    emailCustomer(loadBooking("b.id = ?", b.id), "confirmed");
  } else if (action === "reject") {
    if (!["pending", "waitlist"].includes(b.status)) throw new HttpError(409, "Only pending or waitlisted bookings can be declined.");
    tx(() => {
      setStatus(b.id, "rejected");
      addEvent(b.id, "rejected", actor, body.reason || null);
      queueRefund(b, b.payment.net - b.payment.refund_pending, actor, "Booking declined");
    });
    emailCustomer(loadBooking("b.id = ?", b.id), "rejected");
  } else if (action === "cancel") {
    const v = validator();
    const refund = v.int("refundAmount", body.refundAmount, { min: 0, max: b.payment.net });
    v.done();
    return cancelBooking(b, { actor, refundAmount: refund, reason: body.reason || "Cancelled by manager" });
  } else if (action === "offer_seat") {
    if (b.status !== "waitlist") throw new HttpError(409, "Only waitlisted bookings can be offered a seat.");
    tx(() => {
      const dep = getDeparture(b.departure_id);
      if (dep.available < b.travelers) throw new HttpError(409, `Only ${dep.available} seat(s) available on this departure.`);
      setStatus(b.id, "pending");
      addEvent(b.id, "seat_offered", actor);
    });
    emailCustomer(loadBooking("b.id = ?", b.id), "pending");
  } else {
    throw new HttpError(400, "Unknown action");
  }
  return loadBooking("b.id = ?", b.id);
}

export function recordPayment(b, body, adminId) {
  const v = validator();
  const kind = v.oneOf("kind", body.kind, ["payment", "refund"]);
  const amount = v.int("amount", body.amount, { min: 1, max: 1000000 });
  const method = v.oneOf("method", body.method, [...PAYMENT_METHODS, "original"]);
  const status = v.oneOf("status", body.status || "succeeded", ["pending", "succeeded"]);
  const reference = v.str("reference", body.reference, { required: false, max: 120 });
  const note = v.str("note", body.note, { required: false, max: 500 });
  v.done();
  if (kind === "payment" && method === "demo") throw new HttpError(400, "Use a real payment method for manual payments.");
  if (kind === "refund" && amount > b.payment.net - b.payment.refund_pending) throw new HttpError(400, "Refund is larger than the amount paid.");
  if (kind === "payment" && ["cancelled", "rejected"].includes(b.status)) throw new HttpError(409, "Cannot record a payment for a closed booking.");
  const actor = `admin:${adminId}`;
  tx(() => {
    db.prepare("INSERT INTO payments (booking_id, kind, amount, status, method, provider, reference, note, created_by) VALUES (?, ?, ?, ?, ?, 'manual', ?, ?, ?)").run(
      b.id,
      kind,
      amount,
      status,
      method,
      reference || null,
      note || null,
      adminId
    );
    addEvent(b.id, kind === "payment" ? "payment_received" : status === "succeeded" ? "refunded" : "refund_pending", actor, `${money(amount)} (${method})`);
    if (kind === "payment" && status === "succeeded") autoConfirm(b.id, actor);
  });
  const fresh = loadBooking("b.id = ?", b.id);
  if (status === "succeeded") emailCustomer(fresh, kind === "payment" ? "payment" : "refund", money(amount));
  return fresh;
}

export function updatePaymentStatus(paymentId, status, adminId) {
  const p = db.prepare("SELECT * FROM payments WHERE id = ?").get(paymentId);
  if (!p) throw new HttpError(404, "Payment not found");
  if (p.status !== "pending") throw new HttpError(409, "Only pending records can be updated.");
  if (!["succeeded", "failed"].includes(status)) throw new HttpError(400, "Invalid status");
  tx(() => {
    db.prepare("UPDATE payments SET status = ?, updated_at = datetime('now') WHERE id = ?").run(status, paymentId);
    addEvent(p.booking_id, p.kind === "refund" ? (status === "succeeded" ? "refunded" : "refund_failed") : status === "succeeded" ? "payment_received" : "payment_failed", `admin:${adminId}`, money(p.amount));
    if (p.kind === "payment" && status === "succeeded") autoConfirm(p.booking_id, `admin:${adminId}`);
  });
  const fresh = loadBooking("b.id = ?", p.booking_id);
  if (status === "succeeded") emailCustomer(fresh, p.kind === "refund" ? "refund" : "payment", money(p.amount));
  return fresh;
}

/** When a departure is cancelled, every active booking on it is cancelled with a full refund of what was paid. */
export function cancelDepartureBookings(departureId, adminId) {
  const ids = db.prepare("SELECT id FROM bookings WHERE departure_id = ? AND status IN ('pending', 'confirmed', 'waitlist')").all(departureId);
  for (const { id } of ids) {
    const b = loadBooking("b.id = ?", id);
    cancelBooking(b, { actor: `admin:${adminId}`, refundAmount: b.payment.net, reason: "Departure cancelled by the company" });
  }
  return ids.length;
}

export function setAdminNote(b, note, adminId) {
  const v = validator();
  const clean = v.str("note", note, { required: false, max: 2000 });
  v.done();
  db.prepare("UPDATE bookings SET admin_note = ?, updated_at = datetime('now') WHERE id = ?").run(clean || null, b.id);
  addEvent(b.id, "admin_note", `admin:${adminId}`);
  return loadBooking("b.id = ?", b.id);
}
