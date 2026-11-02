import { useState } from "react";
import TourCard from "../components/TourCard.jsx";
import { PageHeader, Spinner, ErrorState } from "../components/ui.jsx";
import { MessengerButtons } from "../components/Layout.jsx";
import { LENGTHS } from "./Tours.jsx";
import { useApi } from "../lib/api.js";
import { useSite, useSeo } from "../lib/site.jsx";

export default function Plan() {
  const { t, L, site } = useSite();
  useSeo(t.plan.title, t.plan.sub);
  const { data, error, loading, reload } = useApi("/tours");
  const [length, setLength] = useState("medium");
  const [interest, setInterest] = useState("");
  const chip = (active) =>
    `rounded-full border px-4 py-2.5 text-sm font-semibold transition-colors ${active ? "border-forest-700 bg-forest-700 text-white" : "border-sand-300 bg-white text-mountain-800 hover:border-mountain-400"}`;
  const [min, max] = LENGTHS[length];
  const matches = (data || []).filter((x) => x.duration_days >= min && x.duration_days <= max && (!interest || x.categories.some((c) => c.slug === interest)));

  return (
    <>
      <PageHeader title={t.plan.title} sub={t.plan.sub} crumbs={[{ to: "/", label: t.nav.home }, { label: t.plan.title }]} />
      <div className="container-site py-12">
        <div className="grid gap-8 md:grid-cols-2">
          <fieldset>
            <legend className="field-label">{t.plan.howLong}</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {Object.keys(LENGTHS).map((k) => (
                <button key={k} type="button" aria-pressed={length === k} className={chip(length === k)} onClick={() => setLength(k)}>
                  {t.plan.lengths[k]}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="field-label">{t.plan.interest}</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" aria-pressed={!interest} className={chip(!interest)} onClick={() => setInterest("")}>
                {t.plan.any}
              </button>
              {site.categories.map((c) => (
                <button key={c.id} type="button" aria-pressed={interest === c.slug} className={chip(interest === c.slug)} onClick={() => setInterest(c.slug)}>
                  {L(c.name)}
                </button>
              ))}
            </div>
          </fieldset>
        </div>

        <section className="mt-12" aria-labelledby="plan-results" aria-live="polite">
          <h2 id="plan-results" className="h-display text-2xl">{t.plan.results}</h2>
          {loading ? (
            <Spinner />
          ) : error ? (
            <ErrorState error={error} onRetry={reload} />
          ) : matches.length ? (
            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {matches.map((tour) => <TourCard key={tour.id} tour={tour} />)}
            </div>
          ) : (
            <p className="mt-4 text-mountain-700">{t.plan.none}</p>
          )}
        </section>

        <section className="mt-14 rounded-xl bg-forest-50 p-6 sm:p-8">
          <h2 className="font-display text-2xl font-medium text-forest-800">{t.plan.custom}</h2>
          <MessengerButtons contact={site.settings.contact} className="mt-5" />
        </section>
      </div>
    </>
  );
}
