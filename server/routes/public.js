import express from "express";
import { handle, HttpError } from "../lib/http.js";
import { integrations } from "../lib/notify.js";
import { getSettings } from "../services/settings.js";
import {
  listTours,
  tourSummary,
  getTourBySlug,
  listDepartures,
  publicDeparture,
  listCategories,
  listDestinations,
  listTestimonials,
  listFaqs,
} from "../services/catalog.js";
import { createBooking, findByToken, findByEmail, publicBooking, cancelByCustomer, demoPay, depositAllowed } from "../services/bookings.js";
import { photoCredits } from "../services/photos.js";

const router = express.Router();

router.get(
  "/site",
  handle((req, res) => {
    const s = getSettings();
    res.json({
      settings: s,
      categories: listCategories(),
      destinations: listDestinations(),
      features: { demoPayments: integrations.demoPayments, email: integrations.email },
      photoCredits: photoCredits(),
    });
  })
);

router.get(
  "/tours",
  handle((req, res) => {
    res.json(listTours().map(tourSummary));
  })
);

router.get(
  "/tours/:slug",
  handle((req, res) => {
    const tour = getTourBySlug(req.params.slug);
    if (!tour) throw new HttpError(404, "Tour not found");
    const settings = getSettings();
    const departures = listDepartures(tour.id, { upcomingOnly: true })
      .filter((d) => d.state !== "cancelled")
      .map((d) => ({ ...publicDeparture(d), deposit_allowed: depositAllowed(d.start_date, settings) }));
    const all = listTours();
    const related = all
      .filter((t) => t.id !== tour.id)
      .map((t) => ({ t, score: (t.destination_id === tour.destination_id ? 2 : 0) + t.categories.filter((c) => tour.categories.some((x) => x.id === c.id)).length }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map(({ t }) => tourSummary(t));
    res.json({ tour, departures, related, testimonials: listTestimonials({ tourId: tour.id }) });
  })
);

router.get(
  "/testimonials",
  handle((req, res) => res.json(listTestimonials()))
);

router.get(
  "/faqs",
  handle((req, res) => res.json(listFaqs()))
);

router.get(
  "/photo-credits",
  handle((req, res) => res.json(photoCredits()))
);

router.post(
  "/bookings",
  handle((req, res) => {
    const out = createBooking(req.body || {});
    res.status(201).json(out);
  })
);

// Access to a booking needs either the private token from the booking link or the email used for booking.
function findBooking(req) {
  const { token, email } = { ...req.query, ...(req.body || {}) };
  const b = token ? findByToken(req.params.ref, token) : findByEmail(req.params.ref, email);
  if (!b) throw new HttpError(404, "We could not find a booking with these details.");
  return b;
}

router.post(
  "/bookings/:ref/view",
  handle((req, res) => res.json(publicBooking(findBooking(req))))
);

router.post(
  "/bookings/:ref/cancel",
  handle((req, res) => res.json(publicBooking(cancelByCustomer(findBooking(req)))))
);

router.post(
  "/bookings/:ref/demo-pay",
  handle((req, res) => res.json(publicBooking(demoPay(findBooking(req)))))
);

export default router;
