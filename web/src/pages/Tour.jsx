import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { BedDouble, Bus, Check, Clock, Languages, MapPin, Mountain, Sun, Users, Utensils, X as XIcon, Backpack, Signal } from "lucide-react";
import Photo, { photoCredit } from "../components/Photo.jsx";
import TourCard from "../components/TourCard.jsx";
import { Breadcrumbs, ErrorState, Paragraphs, RefundTable, Spinner } from "../components/ui.jsx";
import { MessengerButtons } from "../components/Layout.jsx";
import { Testimonials } from "./Home.jsx";
import NotFound from "./NotFound.jsx";
import { useApi } from "../lib/api.js";
import { useSite, useSeo } from "../lib/site.jsx";
import { dateRange, money, num, shortDate, date } from "../lib/format.js";

function Fact({ icon: Icon, label, children }) {
  return (
    <div className="flex gap-3">
      <Icon size={20} className="mt-0.5 shrink-0 text-forest-600" aria-hidden="true" />
      <div>
        <dt className="text-xs font-semibold uppercase tracking-wider text-mountain-500">{label}</dt>
        <dd className="mt-0.5 font-semibold text-mountain-900">{children}</dd>
      </div>
    </div>
  );
}

function DeparturePicker({ departures, selected, onSelect }) {
  const { t, lang } = useSite();
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? departures : departures.slice(0, 6);
  if (!departures.length) return <p className="text-sm text-mountain-700">{t.tour.noDates}</p>;
  return (
    <fieldset>
      <legend className="sr-only">{t.tour.chooseDate}</legend>
      <ul className="space-y-2">
        {visible.map((d) => {
          const bookable = d.state === "available" || d.state === "full";
          const active = selected === d.id;
          return (
            <li key={d.id}>
              <label
                className={`flex items-center gap-3 rounded-lg border p-3 transition-colors ${
                  !bookable ? "cursor-not-allowed border-sand-200 bg-sand-50 opacity-60" : active ? "cursor-pointer border-forest-600 bg-forest-50 ring-1 ring-forest-600" : "cursor-pointer border-sand-300 bg-white hover:border-mountain-400"
                }`}
              >
                <input type="radio" name="departure" value={d.id} checked={active} disabled={!bookable} onChange={() => onSelect(d.id)} className="h-4 w-4 shrink-0 accent-forest-700" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-mountain-900">{dateRange(d.start_date, d.end_date, lang)}</span>
                  <span className={`block text-xs ${d.state === "available" ? (d.available <= 3 ? "text-clay-700" : "text-forest-700") : "text-mountain-600"}`}>
                    {d.state === "available" ? t.tour.seats(d.available, d.total_seats) : d.state === "full" ? t.tour.waitlist : t.common.closed}
                  </span>
                </span>
                <span className="num text-right font-semibold text-mountain-900">{money(d.price, lang)}</span>
              </label>
            </li>
          );
        })}
      </ul>
      {departures.length > 6 && (
        <button type="button" onClick={() => setShowAll((v) => !v)} className="mt-3 text-sm font-semibold text-mountain-700 underline underline-offset-4 hover:text-mountain-900">
          {showAll ? t.tour.showLess : t.tour.showMore(departures.length - 6)}
        </button>
      )}
    </fieldset>
  );
}

function List({ items, icon: Icon, tone }) {
  return (
    <ul className="space-y-2.5">
      {items.map((it, i) => (
        <li key={i} className="flex gap-2.5 text-sm leading-relaxed text-mountain-800">
          <Icon size={17} className={`mt-0.5 shrink-0 ${tone}`} aria-hidden="true" />
          {it}
        </li>
      ))}
    </ul>
  );
}

function useIsDesktop() {
  const query = "(min-width: 1024px)";
  const [match, setMatch] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatch(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return match;
}

export default function Tour() {
  const { slug } = useParams();
  const { t, L, lang, site } = useSite();
  const navigate = useNavigate();
  const { data, error, loading, reload } = useApi(`/tours/${slug}`);
  const firstBookable = data?.departures.find((d) => d.state === "available") || data?.departures.find((d) => d.state === "full");
  const [picked, setPicked] = useState(null);
  const desktop = useIsDesktop();
  const selectedId = picked ?? firstBookable?.id ?? null;
  const selected = data?.departures.find((d) => d.id === selectedId);
  useSeo(data ? L(data.tour.title) : null, data ? L(data.tour.summary) : null);

  if (loading) return <Spinner />;
  if (error?.status === 404) return <NotFound />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const { tour, departures, related, testimonials } = data;
  const dest = site.destinations.find((d) => d.id === tour.destination_id);
  const photos = [tour.cover_image, ...tour.gallery].filter(Boolean);
  const credits = photos.map((p) => photoCredit(site.photoCredits, p)).filter(Boolean);
  const book = () => selected && navigate(`/tours/${tour.slug}/book?departure=${selected.id}`);
  const practical = [
    ["accommodation", BedDouble],
    ["meals", Utensils],
    ["transport", Bus],
    ["meeting", MapPin],
  ].filter(([k]) => L(tour[k]));

  const bookingCard = (
    <div className="rounded-xl border border-sand-200 bg-white p-5 shadow-[0_18px_40px_-30px_rgba(21,41,52,0.5)]">
      <p className="text-sm text-mountain-600">{t.tour.priceFrom}</p>
      <p className="num font-display text-3xl font-medium text-mountain-900">
        {money(Math.min(...(departures.length ? departures.map((d) => d.price) : [tour.base_price])), lang)}
        <span className="ml-1.5 font-sans text-sm font-normal text-mountain-600">{t.common.perPerson}</span>
      </p>
      <h2 id="dates" className="mt-5 text-sm font-semibold text-mountain-900">
        {t.tour.dates}
      </h2>
      <p className="mb-3 text-xs text-mountain-600">{t.tour.datesSub}</p>
      <DeparturePicker departures={departures} selected={selectedId} onSelect={setPicked} />
      {selected && (
        <>
          <button type="button" onClick={book} className="btn-primary mt-4 w-full">
            {selected.state === "full" ? t.book.joinWaitlist : t.tour.bookOn(shortDate(selected.start_date, lang))}
          </button>
          {selected.booking_deadline && <p className="mt-2 text-center text-xs text-mountain-600">{t.tour.deadline(date(selected.booking_deadline, lang))}</p>}
        </>
      )}
      <p className="mt-4 border-t border-sand-100 pt-4 text-xs leading-relaxed text-mountain-600">{t.tour.noHidden}</p>
    </div>
  );

  return (
    <article>
      <div className="container-site pt-6">
        <Breadcrumbs items={[{ to: "/", label: t.nav.home }, { to: "/tours", label: t.nav.tours }, { label: L(tour.title) }]} />
      </div>

      <header className="container-site pt-6">
        <div className="flex flex-wrap gap-2">
          {tour.categories.map((c) => (
            <Link key={c.id} to={`/tours?category=${c.slug}`} className="rounded-full bg-sand-100 px-3 py-1 text-xs font-semibold text-mountain-800 hover:bg-sand-200">
              {L(c.name)}
            </Link>
          ))}
        </div>
        <h1 className="h-display mt-4 max-w-4xl text-4xl leading-tight sm:text-5xl">{L(tour.title)}</h1>
        <p className="mt-4 max-w-3xl text-lg leading-relaxed text-mountain-700">{L(tour.summary)}</p>
      </header>

      <section aria-label={t.tour.gallery} className="container-site mt-8">
        <div className={`grid gap-2 overflow-hidden rounded-xl ${photos.length > 1 ? "md:grid-cols-3 md:grid-rows-2" : ""}`}>
          {photos.slice(0, 3).map((p, i) => (
            <Photo
              key={p}
              src={p}
              alt={i === 0 ? L(tour.title) : ""}
              priority={i === 0}
              sizes={i === 0 ? "(min-width:768px) 66vw, 100vw" : "33vw"}
              className={i === 0 ? `aspect-[16/10] w-full ${photos.length > 1 ? "md:col-span-2 md:row-span-2 md:aspect-auto md:h-full" : ""}` : "hidden aspect-[16/10] w-full md:block"}
            />
          ))}
        </div>
        {credits.length > 0 && (
          <p className="mt-2 text-xs text-mountain-500">
            {t.common.photo}: {credits.map((c) => `${c.author} (${c.license})`).join(" · ")}
          </p>
        )}
      </section>

      <div className="container-site grid gap-12 pb-24 pt-10 lg:grid-cols-3 lg:pb-20">
        <div className="min-w-0 lg:col-span-2">
          <dl className="grid grid-cols-2 gap-6 rounded-xl border border-sand-200 bg-white p-6 sm:grid-cols-3">
            <Fact icon={Clock} label={t.common.duration}>{t.common.days(tour.duration_days)}</Fact>
            <Fact icon={Signal} label={t.common.difficultyLabel}>
              {t.common.difficulty[tour.difficulty]}
              <span className="block text-xs font-normal text-mountain-600">{t.common.difficultyHelp[tour.difficulty]}</span>
            </Fact>
            <Fact icon={Users} label={t.common.group}>{t.common.groupUpTo(tour.group_size)}</Fact>
            {L(tour.season) && <Fact icon={Sun} label={t.common.season}>{L(tour.season)}</Fact>}
            {tour.altitude ? <Fact icon={Mountain} label={t.common.altitude}>{num(tour.altitude, lang)} {t.common.m}</Fact> : null}
            {tour.languages.length > 0 && <Fact icon={Languages} label={t.common.languages}>{tour.languages.map((l) => t.common.langNames[l] || l).join(", ")}</Fact>}
            {dest && <Fact icon={MapPin} label={t.tours.destination}><Link to={`/tours?destination=${dest.slug}`} className="hover:underline">{L(dest.name)}</Link></Fact>}
          </dl>

          {!desktop && <div className="mt-8">{bookingCard}</div>}

          {L(tour.description) && (
            <section className="mt-12" aria-labelledby="overview">
              <h2 id="overview" className="h-display text-2xl sm:text-3xl">{t.tour.overview}</h2>
              <Paragraphs text={L(tour.description)} className="mt-4 max-w-3xl text-base leading-relaxed text-mountain-800" />
            </section>
          )}

          {tour.itinerary.length > 0 && (
            <section className="mt-12" aria-labelledby="itinerary">
              <h2 id="itinerary" className="h-display text-2xl sm:text-3xl">{t.tour.itinerary}</h2>
              <ol className="mt-6 space-y-0">
                {tour.itinerary.map((d, i) => (
                  <li key={i} className="relative flex gap-5 pb-8 last:pb-0">
                    {i < tour.itinerary.length - 1 && <span className="absolute left-5 top-11 h-[calc(100%-2.75rem)] w-px bg-sand-300" aria-hidden="true" />}
                    <span className="num grid h-10 w-10 shrink-0 place-items-center rounded-full border border-sand-300 bg-white font-display text-base font-medium text-mountain-900">
                      {i + 1}
                    </span>
                    <div className="pt-1.5">
                      <h3 className="font-semibold text-mountain-900">
                        <span className="sr-only">{t.common.day(i + 1)}: </span>
                        {L(d.title)}
                      </h3>
                      {L(d.body) && <p className="mt-1.5 text-sm leading-relaxed text-mountain-700">{L(d.body)}</p>}
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          )}

          <section className="mt-12 grid gap-8 sm:grid-cols-2" aria-label={`${t.tour.included} / ${t.tour.excluded}`}>
            <div>
              <h2 className="text-lg font-semibold text-mountain-900">{t.tour.included}</h2>
              <div className="mt-4"><List items={L(tour.included) || []} icon={Check} tone="text-forest-600" /></div>
            </div>
            <div>
              <h2 className="text-lg font-semibold text-mountain-900">{t.tour.excluded}</h2>
              <div className="mt-4"><List items={L(tour.excluded) || []} icon={XIcon} tone="text-clay-500" /></div>
            </div>
          </section>

          {practical.length > 0 && (
            <section className="mt-12" aria-labelledby="practical">
              <h2 id="practical" className="h-display text-2xl sm:text-3xl">{t.tour.practical}</h2>
              <dl className="mt-6 grid gap-6 sm:grid-cols-2">
                {practical.map(([k, Icon]) => (
                  <div key={k} className="rounded-xl bg-sand-50 p-5">
                    <dt className="flex items-center gap-2 font-semibold text-mountain-900">
                      <Icon size={18} className="text-forest-600" aria-hidden="true" />
                      {t.tour[k]}
                    </dt>
                    <dd className="mt-2 text-sm leading-relaxed text-mountain-700">{L(tour[k])}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          {(L(tour.what_to_bring) || []).length > 0 && (
            <section className="mt-12" aria-labelledby="bring">
              <h2 id="bring" className="flex items-center gap-2 text-lg font-semibold text-mountain-900">
                <Backpack size={20} className="text-forest-600" aria-hidden="true" />
                {t.tour.bring}
              </h2>
              <ul className="mt-4 grid gap-x-8 gap-y-2 text-sm text-mountain-800 sm:grid-cols-2">
                {L(tour.what_to_bring).map((it, i) => (
                  <li key={i} className="flex gap-2"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-sand-400" aria-hidden="true" />{it}</li>
                ))}
              </ul>
            </section>
          )}

          <section className="mt-12 rounded-xl border border-sand-200 bg-white p-6" aria-labelledby="policy">
            <h2 id="policy" className="text-lg font-semibold text-mountain-900">{t.tour.policy}</h2>
            <div className="mt-3"><RefundTable tiers={site.settings.refundTiers} /></div>
            <Link to="/policies/cancellation" className="mt-4 inline-block text-sm font-semibold text-mountain-700 underline underline-offset-4 hover:text-mountain-900">
              {t.tour.policyMore}
            </Link>
          </section>

          <section className="mt-12" aria-labelledby="reviews">
            <h2 id="reviews" className="h-display text-2xl sm:text-3xl">{t.tour.reviews}</h2>
            <div className="mt-6">{testimonials.length ? <Testimonials items={testimonials} /> : <p className="text-sm text-mountain-600">{t.tour.noReviews}</p>}</div>
          </section>

          <section className="mt-12 rounded-xl bg-forest-50 p-6" aria-labelledby="ask">
            <h2 id="ask" className="font-semibold text-forest-800">{t.tour.askQuestion}</h2>
            <MessengerButtons contact={site.settings.contact} className="mt-4" />
          </section>
        </div>

        {desktop && (
          <aside aria-label={t.tour.dates}>
            <div className="sticky top-24">{bookingCard}</div>
          </aside>
        )}
      </div>

      {related.length > 0 && (
        <section className="border-t border-sand-200 bg-sand-50 py-16" aria-labelledby="related">
          <div className="container-site">
            <h2 id="related" className="h-display text-2xl sm:text-3xl">{t.tour.related}</h2>
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((r) => <TourCard key={r.id} tour={r} />)}
            </div>
          </div>
        </section>
      )}

      {selected && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-sand-200 bg-ivory/95 p-3 backdrop-blur lg:hidden">
          <div className="container-site flex items-center justify-between gap-3 px-0">
            <p className="text-sm">
              <span className="block font-semibold text-mountain-900">{shortDate(selected.start_date, lang)} · {money(selected.price, lang)}</span>
              <span className="text-xs text-mountain-600">{t.common.perPerson}</span>
            </p>
            <button type="button" onClick={book} className="btn-primary">
              {selected.state === "full" ? t.book.joinWaitlist : t.tour.bookCta}
            </button>
          </div>
        </div>
      )}
    </article>
  );
}
