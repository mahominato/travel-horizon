import { Link } from "react-router-dom";
import { AlertTriangle, ChevronRight, Loader2, Minus, Plus, Star } from "lucide-react";
import { useSite } from "../lib/site.jsx";

export function Breadcrumbs({ items }) {
  const { t } = useSite();
  return (
    <nav aria-label={t.nav.breadcrumbs} className="text-sm text-mountain-600">
      <ol className="flex flex-wrap items-center gap-1">
        {items.map((it, i) => (
          <li key={i} className="flex items-center gap-1">
            {i > 0 && <ChevronRight size={14} className="text-sand-400" aria-hidden="true" />}
            {it.to ? (
              <Link to={it.to} className="rounded hover:text-mountain-900 hover:underline">
                {it.label}
              </Link>
            ) : (
              <span aria-current="page" className="text-mountain-900">
                {it.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function PageHeader({ eyebrow, title, sub, crumbs, children }) {
  return (
    <header className="border-b border-sand-200 bg-sand-50">
      <div className="container-site py-10 sm:py-14">
        {crumbs && <Breadcrumbs items={crumbs} />}
        {eyebrow && <p className="eyebrow mt-6">{eyebrow}</p>}
        <h1 className="h-display mt-3 max-w-3xl text-4xl sm:text-5xl">{title}</h1>
        {sub && <p className="mt-4 max-w-2xl text-lg leading-relaxed text-mountain-700">{sub}</p>}
        {children}
      </div>
    </header>
  );
}

export function SectionTitle({ eyebrow, title, sub, action, id }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-2xl">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h2 id={id} className="h-display mt-2 text-3xl sm:text-4xl">
          {title}
        </h2>
        {sub && <p className="mt-3 text-base leading-relaxed text-mountain-700 sm:text-lg">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function Spinner({ label }) {
  const { t } = useSite();
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-mountain-600" role="status">
      <Loader2 size={20} className="animate-spin" aria-hidden="true" />
      <span>{label || t.common.loading}</span>
    </div>
  );
}

export function ErrorState({ error, onRetry }) {
  const { t } = useSite();
  return (
    <div className="mx-auto my-12 max-w-md rounded-xl border border-clay-100 bg-clay-50 p-6 text-center" role="alert">
      <AlertTriangle size={24} className="mx-auto text-clay-600" aria-hidden="true" />
      <p className="mt-3 text-clay-700">{error?.message === "network" ? t.common.network : t.common.error}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-secondary mt-4">
          {t.common.retry}
        </button>
      )}
    </div>
  );
}

export function Stepper({ id, value, min, max, onChange, lessLabel, moreLabel }) {
  return (
    <div className="inline-flex items-center rounded-lg border border-sand-300 bg-white">
      <button type="button" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} aria-label={lessLabel} className="grid h-11 w-11 place-items-center rounded-l-lg text-mountain-800 hover:bg-sand-50 disabled:opacity-30">
        <Minus size={16} aria-hidden="true" />
      </button>
      <output id={id} aria-live="polite" className="num min-w-12 text-center text-lg font-semibold text-mountain-900">
        {value}
      </output>
      <button type="button" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label={moreLabel} className="grid h-11 w-11 place-items-center rounded-r-lg text-mountain-800 hover:bg-sand-50 disabled:opacity-30">
        <Plus size={16} aria-hidden="true" />
      </button>
    </div>
  );
}

export function FieldError({ id, children }) {
  if (!children) return null;
  return (
    <p id={id} className="mt-1.5 flex items-start gap-1.5 text-sm text-clay-700">
      <AlertTriangle size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
      {children}
    </p>
  );
}

export function Stars({ value, label }) {
  return (
    <span className="flex gap-0.5" role="img" aria-label={label}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star key={i} size={14} className={i < value ? "fill-sand-400 text-sand-400" : "text-sand-200"} aria-hidden="true" />
      ))}
    </span>
  );
}

const DIFF_TONE = { easy: "bg-forest-50 text-forest-700", moderate: "bg-sand-100 text-sand-600", challenging: "bg-clay-50 text-clay-700" };
export function DifficultyBadge({ level }) {
  const { t } = useSite();
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${DIFF_TONE[level]}`}>{t.common.difficulty[level]}</span>;
}

/** The refund table generated from the same rules the server uses. */
export function RefundTable({ tiers }) {
  const { t } = useSite();
  const sorted = [...tiers].sort((a, b) => b.minDays - a.minDays);
  return (
    <table className="w-full text-left text-sm">
      <tbody className="divide-y divide-sand-200">
        {sorted.map((tier, i) => (
          <tr key={i}>
            <th scope="row" className="py-2.5 pr-4 font-medium text-mountain-800">
              {t.policy.tierDays(tier.minDays, sorted[i - 1]?.minDays)}
            </th>
            <td className="num py-2.5 text-right text-mountain-700">{t.policy.tierRefund(tier.retainPercent)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function Paragraphs({ text, className = "" }) {
  if (!text) return null;
  return (
    <div className={`prose-text ${className}`}>
      {text.split(/\n\s*\n/).map((p, i) => (
        <p key={i}>{p}</p>
      ))}
    </div>
  );
}
