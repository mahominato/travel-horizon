import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import Photo from "../components/Photo.jsx";
import TourCard from "../components/TourCard.jsx";
import { PageHeader } from "../components/ui.jsx";
import { useApi } from "../lib/api.js";
import { useSite, useSeo } from "../lib/site.jsx";

export default function Destinations() {
  const { t, L, site } = useSite();
  useSeo(t.dest.title, t.dest.sub);
  const tours = useApi("/tours");
  return (
    <>
      <PageHeader title={t.dest.title} sub={t.dest.sub} crumbs={[{ to: "/", label: t.nav.home }, { label: t.nav.destinations }]} />
      <div className="container-site space-y-20 py-14">
        {site.destinations.map((d, i) => {
          const list = (tours.data || []).filter((x) => x.destination_id === d.id);
          return (
            <section key={d.id} id={d.slug} aria-labelledby={`d-${d.id}`} className="scroll-mt-24">
              <div className={`grid items-center gap-8 lg:grid-cols-2 ${i % 2 ? "lg:[&>*:first-child]:order-2" : ""}`}>
                <Photo src={d.image} alt={L(d.name)} sizes="(min-width:1024px) 50vw, 100vw" className="aspect-[3/2] w-full rounded-xl" />
                <div>
                  <p className="eyebrow">{L(d.region)}</p>
                  <h2 id={`d-${d.id}`} className="h-display mt-2 text-3xl sm:text-4xl">{L(d.name)}</h2>
                  <p className="mt-4 text-lg leading-relaxed text-mountain-700">{L(d.description)}</p>
                  {list.length > 0 && (
                    <Link to={`/tours?destination=${d.slug}`} className="btn-secondary mt-6">
                      {t.dest.seeTours} · {t.dest.tours(list.length)}
                      <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                  )}
                </div>
              </div>
              {list.length > 0 && (
                <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {list.slice(0, 3).map((tour) => (
                    <TourCard key={tour.id} tour={tour} />
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}
