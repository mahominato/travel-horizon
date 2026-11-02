import { ChevronDown } from "lucide-react";
import { PageHeader, Spinner, ErrorState, Paragraphs } from "../components/ui.jsx";
import { MessengerButtons } from "../components/Layout.jsx";
import { useApi } from "../lib/api.js";
import { useSite, useSeo } from "../lib/site.jsx";

export function FaqList({ items }) {
  const { L } = useSite();
  return (
    <div className="divide-y divide-sand-200 border-y border-sand-200">
      {items.map((f) => (
        <details key={f.id} className="group py-1">
          <summary className="flex cursor-pointer list-none items-start justify-between gap-4 rounded-md py-4 text-left text-lg font-semibold text-mountain-900 [&::-webkit-details-marker]:hidden">
            {L(f.question)}
            <ChevronDown size={20} className="mt-1 shrink-0 text-mountain-500 transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          <Paragraphs text={L(f.answer)} className="pb-5 pr-8 leading-relaxed text-mountain-700" />
        </details>
      ))}
    </div>
  );
}

export default function Faq() {
  const { t, site } = useSite();
  useSeo(t.faq.title, t.faq.sub);
  const { data, error, loading, reload } = useApi("/faqs");
  return (
    <>
      <PageHeader title={t.faq.title} sub={t.faq.sub} crumbs={[{ to: "/", label: t.nav.home }, { label: t.nav.faq }]} />
      <div className="container-site grid gap-12 py-14 lg:grid-cols-3">
        <div className="lg:col-span-2">{loading ? <Spinner /> : error ? <ErrorState error={error} onRetry={reload} /> : <FaqList items={data} />}</div>
        <aside className="h-max rounded-xl bg-sand-50 p-6">
          <h2 className="font-display text-xl font-medium text-mountain-900">{t.faq.more}</h2>
          <p className="mt-2 text-sm text-mountain-700">{t.home.contactSub}</p>
          <MessengerButtons contact={site.settings.contact} className="mt-5 flex-col [&>a]:w-full" />
        </aside>
      </div>
    </>
  );
}
