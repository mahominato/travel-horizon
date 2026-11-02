import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import TourCard from "../components/TourCard.jsx";
import { PageHeader, Spinner, ErrorState } from "../components/ui.jsx";
import { useApi } from "../lib/api.js";
import { useSite, useSeo } from "../lib/site.jsx";

export const LENGTHS = { short: [1, 2], medium: [3, 4], long: [5, 999] };

export default function Tours() {
  const { t, L, site } = useSite();
  useSeo(t.tours.title, t.tours.sub);
  const [params, setParams] = useSearchParams();
  const { data, error, loading, reload } = useApi("/tours");
  const category = params.get("category") || "";
  const destination = params.get("destination") || "";
  const length = params.get("length") || "";
  const difficulty = params.get("difficulty") || "";

  const set = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  const list = useMemo(() => {
    if (!data) return [];
    const dest = site.destinations.find((d) => d.slug === destination);
    return data.filter(
      (tour) =>
        (!category || tour.categories.some((c) => c.slug === category)) &&
        (!dest || tour.destination_id === dest.id) &&
        (!length || (tour.duration_days >= LENGTHS[length][0] && tour.duration_days <= LENGTHS[length][1])) &&
        (!difficulty || tour.difficulty === difficulty)
    );
  }, [data, category, destination, length, difficulty, site.destinations]);

  const chip = (active) =>
    `rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${active ? "border-mountain-800 bg-mountain-800 text-white" : "border-sand-300 bg-white text-mountain-800 hover:border-mountain-400"}`;
  const select = "field-input w-full sm:w-auto sm:min-w-48";

  return (
    <>
      <PageHeader title={t.tours.title} sub={t.tours.sub} crumbs={[{ to: "/", label: t.nav.home }, { label: t.nav.tours }]} />
      <div className="container-site py-10">
        <section aria-label={t.tours.filters} className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-2" role="group" aria-label={t.tours.filters}>
            <button type="button" className={chip(!category)} aria-pressed={!category} onClick={() => set("category", "")}>
              {t.tours.all}
            </button>
            {site.categories.map((c) => (
              <button key={c.id} type="button" className={chip(category === c.slug)} aria-pressed={category === c.slug} onClick={() => set("category", category === c.slug ? "" : c.slug)}>
                {L(c.name)}
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <label className="sr-only" htmlFor="f-dest">{t.tours.destination}</label>
            <select id="f-dest" className={select} value={destination} onChange={(e) => set("destination", e.target.value)}>
              <option value="">{t.tours.anyDest}</option>
              {site.destinations.map((d) => (
                <option key={d.id} value={d.slug}>{L(d.name)}</option>
              ))}
            </select>
            <label className="sr-only" htmlFor="f-len">{t.tours.duration}</label>
            <select id="f-len" className={select} value={length} onChange={(e) => set("length", e.target.value)}>
              <option value="">{t.tours.anyDuration}</option>
              {Object.keys(LENGTHS).map((k) => (
                <option key={k} value={k}>{t.tours.durations[k]}</option>
              ))}
            </select>
            <label className="sr-only" htmlFor="f-diff">{t.tours.difficulty}</label>
            <select id="f-diff" className={select} value={difficulty} onChange={(e) => set("difficulty", e.target.value)}>
              <option value="">{t.tours.anyDifficulty}</option>
              {["easy", "moderate", "challenging"].map((k) => (
                <option key={k} value={k}>{t.common.difficulty[k]}</option>
              ))}
            </select>
          </div>
        </section>

        {loading ? (
          <Spinner />
        ) : error ? (
          <ErrorState error={error} onRetry={reload} />
        ) : (
          <>
            <p className="mt-8 text-sm text-mountain-600" aria-live="polite">
              {t.tours.results(list.length)}
            </p>
            {list.length ? (
              <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {list.map((tour) => (
                  <TourCard key={tour.id} tour={tour} headingLevel={2} />
                ))}
              </div>
            ) : (
              <div className="mt-6 rounded-xl border border-dashed border-sand-300 p-10 text-center">
                <p className="text-mountain-700">{t.tours.empty}</p>
                <button type="button" className="btn-secondary mt-4" onClick={() => setParams({}, { replace: true })}>
                  {t.tours.reset}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
