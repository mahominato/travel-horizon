import { Link } from "react-router-dom";
import { CalendarDays, Clock, Users } from "lucide-react";
import Photo from "./Photo.jsx";
import { DifficultyBadge } from "./ui.jsx";
import { useSite } from "../lib/site.jsx";
import { money, shortDate } from "../lib/format.js";

export default function TourCard({ tour, headingLevel = 3 }) {
  const { t, L, lang } = useSite();
  const H = `h${headingLevel}`;
  const next = tour.next_departure;
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-xl border border-sand-200 bg-white transition-shadow hover:shadow-[0_18px_40px_-24px_rgba(21,41,52,0.45)]">
      <div className="relative aspect-[4/3] overflow-hidden">
        <Photo src={tour.cover_image} alt={L(tour.title)} sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="h-full w-full" imgClassName="transition-transform duration-700 group-hover:scale-[1.03]" />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {tour.categories.slice(0, 2).map((c) => (
            <span key={c.id} className="rounded-full bg-ivory/95 px-2.5 py-1 text-xs font-semibold text-mountain-800">
              {L(c.name)}
            </span>
          ))}
        </div>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-mountain-600">
          <span className="flex items-center gap-1.5">
            <Clock size={15} aria-hidden="true" />
            {t.common.days(tour.duration_days)}
          </span>
          <span className="flex items-center gap-1.5">
            <Users size={15} aria-hidden="true" />
            {t.common.groupUpTo(tour.group_size)}
          </span>
          <DifficultyBadge level={tour.difficulty} />
        </div>
        <H className="mt-3 font-display text-xl font-medium leading-snug text-mountain-900">
          <Link to={`/tours/${tour.slug}`} className="after:absolute after:inset-0 focus-visible:outline-none">
            {L(tour.title)}
          </Link>
        </H>
        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-mountain-700">{L(tour.summary)}</p>
        <div className="mt-auto flex items-end justify-between gap-3 border-t border-sand-100 pt-4">
          <p className="text-sm text-mountain-600">
            <CalendarDays size={15} className="mr-1.5 inline -translate-y-px" aria-hidden="true" />
            {next ? (
              <>
                {shortDate(next.start_date, lang)}
                <span className="block text-xs text-forest-700">{t.common.seatsLeft(next.available)}</span>
              </>
            ) : (
              t.common.noDates
            )}
          </p>
          <p className="text-right">
            <span className="block text-xs text-mountain-600">{t.common.from}</span>
            <span className="num font-display text-2xl font-medium text-mountain-900">{money(tour.from_price, lang)}</span>
            <span className="block text-xs text-mountain-600">{t.common.perPerson}</span>
          </p>
        </div>
      </div>
    </article>
  );
}
