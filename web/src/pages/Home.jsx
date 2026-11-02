import { Link } from "react-router-dom";
import { ArrowRight, CalendarCheck, Phone, Receipt, Users } from "lucide-react";
import Photo, { photoCredit } from "../components/Photo.jsx";
import TourCard from "../components/TourCard.jsx";
import { SectionTitle, Stars } from "../components/ui.jsx";
import { MessengerButtons } from "../components/Layout.jsx";
import { FaqList } from "./Faq.jsx";
import { useApi } from "../lib/api.js";
import { useSite, useSeo } from "../lib/site.jsx";
import { monthYear } from "../lib/format.js";

const WHY_ICONS = { users: Users, receipt: Receipt, calendar: CalendarCheck, phone: Phone };

function Hero() {
  const { site, t, L } = useSite();
  const { hero } = site.settings;
  const credit = photoCredit(site.photoCredits, hero.image);
  return (
    <section className="relative isolate flex min-h-[min(88svh,820px)] items-end overflow-hidden bg-mountain-900" aria-labelledby="hero-title">
      <Photo src={hero.image} alt="" priority sizes="100vw" className="absolute inset-0 -z-10 h-full w-full" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-mountain-950/90 via-mountain-950/40 to-mountain-950/10" aria-hidden="true" />
      <div className="container-site pb-16 pt-32 sm:pb-20">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sand-200">{L(hero.eyebrow)}</p>
        <h1 id="hero-title" className="mt-4 max-w-4xl font-display text-4xl font-medium leading-[1.08] tracking-tight text-ivory sm:text-6xl lg:text-7xl">
          {L(hero.title)}
        </h1>
        <p className="mt-6 max-w-2xl text-base leading-relaxed text-mountain-100 sm:text-lg">{L(hero.subtitle)}</p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link to="/tours" className="btn-light px-6">
            {t.home.exploreTours}
            <ArrowRight size={17} aria-hidden="true" />
          </Link>
          <Link to="/plan" className="btn border border-ivory/40 px-6 text-ivory hover:bg-ivory/10">
            {t.home.planTrip}
          </Link>
        </div>
      </div>
      {credit && (
        <p className="absolute bottom-3 right-4 text-[11px] text-mountain-200/80">
          {t.home.photoBy}: {credit.author} · {credit.license}
        </p>
      )}
    </section>
  );
}

function Featured({ tours }) {
  const { t } = useSite();
  const list = (tours.filter((x) => x.featured).length ? tours.filter((x) => x.featured) : tours).slice(0, 3);
  return (
    <section className="container-site py-20 sm:py-24" aria-labelledby="featured-title">
      <SectionTitle
        id="featured-title"
        title={t.home.featuredTitle}
        sub={t.home.featuredSub}
        action={
          <Link to="/tours" className="btn-secondary self-start sm:self-auto">
            {t.home.allTours}
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        }
      />
      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((tour) => (
          <TourCard key={tour.id} tour={tour} />
        ))}
      </div>
    </section>
  );
}

function Destinations({ tours }) {
  const { site, t, L } = useSite();
  const dests = site.destinations;
  return (
    <section className="bg-sand-50 py-20 sm:py-24" aria-labelledby="dest-title">
      <div className="container-site">
        <SectionTitle
          id="dest-title"
          title={t.home.destTitle}
          sub={t.home.destSub}
          action={
            <Link to="/destinations" className="btn-secondary self-start sm:self-auto">
              {t.home.allDest}
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          }
        />
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:grid-rows-2">
          {dests.map((d, i) => {
            const n = tours.filter((x) => x.destination_id === d.id).length;
            return (
              <li key={d.id} className={`group relative overflow-hidden rounded-xl ${i === 0 ? "sm:col-span-2 lg:row-span-2" : ""}`}>
                <Photo src={d.image} alt="" sizes={i === 0 ? "(min-width:1024px) 50vw, 100vw" : "(min-width:1024px) 25vw, 50vw"} className={`h-full w-full ${i === 0 ? "aspect-[4/3] lg:aspect-auto" : "aspect-[4/3]"}`} imgClassName="transition-transform duration-700 group-hover:scale-[1.03]" />
                <div className="absolute inset-0 bg-gradient-to-t from-mountain-950/85 via-mountain-950/20 to-transparent" aria-hidden="true" />
                <div className="absolute inset-x-0 bottom-0 p-5">
                  <h3 className={`font-display font-medium text-ivory ${i === 0 ? "text-3xl" : "text-xl"}`}>
                    <Link to={`/tours?destination=${d.slug}`} className="after:absolute after:inset-0">
                      {L(d.name)}
                    </Link>
                  </h3>
                  <p className="mt-1 text-sm text-mountain-100">
                    {L(d.region)} · {t.dest.tours(n)}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

function Why() {
  const { site, t, L } = useSite();
  return (
    <section className="container-site py-20 sm:py-24" aria-labelledby="why-title">
      <SectionTitle id="why-title" title={t.home.whyTitle} />
      <ul className="mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
        {site.settings.home.why.map((w, i) => {
          const Icon = WHY_ICONS[w.icon] || CalendarCheck;
          return (
            <li key={i} className="border-t border-sand-300 pt-6">
              <Icon size={24} className="text-forest-600" aria-hidden="true" />
              <h3 className="mt-4 font-display text-xl font-medium text-mountain-900">{L(w.title)}</h3>
              <p className="mt-2 text-sm leading-relaxed text-mountain-700">{L(w.body)}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function HowItWorks() {
  const { t } = useSite();
  return (
    <section className="bg-mountain-900 py-20 text-mountain-100 sm:py-24" aria-labelledby="how-title">
      <div className="container-site">
        <div className="max-w-2xl">
          <h2 id="how-title" className="font-display text-3xl font-medium tracking-tight text-ivory sm:text-4xl">
            {t.home.howTitle}
          </h2>
          <p className="mt-3 text-base leading-relaxed text-mountain-200 sm:text-lg">{t.home.howSub}</p>
        </div>
        <ol className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {t.home.how.map(([title, body], i) => (
            <li key={title}>
              <span className="num font-display text-5xl font-medium text-sand-300" aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-3 text-lg font-semibold text-ivory">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-mountain-200">{body}</p>
            </li>
          ))}
        </ol>
        <p className="mt-12 text-sm">
          <Link to="/policies/cancellation" className="font-semibold text-sand-200 underline underline-offset-4 hover:text-white">
            {t.tour.policyMore}
          </Link>
        </p>
      </div>
    </section>
  );
}

export function Testimonials({ items }) {
  const { t, L, lang } = useSite();
  if (!items?.length) return null;
  return (
    <ul className="grid gap-6 md:grid-cols-3">
      {items.slice(0, 3).map((r) => (
        <li key={r.id} className="flex flex-col rounded-xl border border-sand-200 bg-white p-6">
          {r.is_example ? (
            <span className="self-start rounded-full bg-sand-100 px-2.5 py-0.5 text-xs font-semibold text-sand-600">{t.common.example}</span>
          ) : (
            <Stars value={r.rating} label={`${r.rating}/5`} />
          )}
          <blockquote className="mt-4 flex-1 font-display text-lg leading-relaxed text-mountain-900">“{L(r.text)}”</blockquote>
          <footer className="mt-5 text-sm text-mountain-600">
            <span className="font-semibold text-mountain-900">{r.author}</span>
            {r.origin && <>, {r.origin}</>}
            {(r.tour_title || r.travel_date) && (
              <span className="block">
                {r.tour_title && (r.tour_slug ? <Link to={`/tours/${r.tour_slug}`} className="hover:underline">{L(r.tour_title)}</Link> : L(r.tour_title))}
                {r.travel_date && ` · ${monthYear(r.travel_date, lang)}`}
              </span>
            )}
          </footer>
        </li>
      ))}
    </ul>
  );
}

function Experiences() {
  const { site, t, L } = useSite();
  return (
    <section className="container-site py-20 sm:py-24" aria-labelledby="exp-title">
      <SectionTitle id="exp-title" title={t.home.expTitle} />
      <ul className="mt-10 grid gap-8 md:grid-cols-3">
        {site.settings.home.experiences.map((e, i) => (
          <li key={i}>
            <Photo src={e.image} alt={L(e.title)} sizes="(min-width:768px) 33vw, 100vw" className="aspect-[4/5] w-full rounded-xl" />
            <h3 className="mt-5 font-display text-xl font-medium text-mountain-900">{L(e.title)}</h3>
            <p className="mt-2 text-sm leading-relaxed text-mountain-700">{L(e.body)}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ContactBand() {
  const { site, t } = useSite();
  return (
    <section className="bg-forest-800 py-16 text-forest-50" aria-labelledby="contact-title">
      <div className="container-site flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-xl">
          <h2 id="contact-title" className="font-display text-3xl font-medium text-ivory">
            {t.home.contactTitle}
          </h2>
          <p className="mt-3 leading-relaxed text-forest-100">{t.home.contactSub}</p>
        </div>
        <MessengerButtons contact={site.settings.contact} />
      </div>
    </section>
  );
}

export default function Home() {
  const { t, site, L } = useSite();
  useSeo(null, L(site.settings.hero.subtitle));
  const tours = useApi("/tours");
  const reviews = useApi("/testimonials");
  const faqs = useApi("/faqs");
  return (
    <>
      <Hero />
      {tours.data && <Featured tours={tours.data} />}
      {tours.data && <Destinations tours={tours.data} />}
      <Why />
      <HowItWorks />
      {reviews.data?.length > 0 && (
        <section className="bg-sand-50 py-20 sm:py-24" aria-labelledby="reviews-title">
          <div className="container-site">
            <SectionTitle id="reviews-title" title={t.home.reviewsTitle} />
            <div className="mt-10">
              <Testimonials items={reviews.data} />
            </div>
          </div>
        </section>
      )}
      <Experiences />
      {faqs.data?.length > 0 && (
        <section className="border-t border-sand-200 py-20 sm:py-24" aria-labelledby="faq-title">
          <div className="container-site grid gap-10 lg:grid-cols-3">
            <div>
              <h2 id="faq-title" className="h-display text-3xl sm:text-4xl">
                {t.home.faqTitle}
              </h2>
              <Link to="/faq" className="btn-secondary mt-6">
                {t.home.faqAll}
              </Link>
            </div>
            <div className="lg:col-span-2">
              <FaqList items={faqs.data.slice(0, 5)} />
            </div>
          </div>
        </section>
      )}
      <ContactBand />
    </>
  );
}
