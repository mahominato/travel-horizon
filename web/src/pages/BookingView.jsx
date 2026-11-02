import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { AlertTriangle, CheckCircle2, Clock, Info, Loader2, Printer, XCircle } from "lucide-react";
import Photo from "../components/Photo.jsx";
import { ErrorState, FieldError, PageHeader, RefundTable, Spinner } from "../components/ui.jsx";
import { MessengerButtons } from "../components/Layout.jsx";
import { api } from "../lib/api.js";
import { useSite, useSeo } from "../lib/site.jsx";
import { date, dateRange, dateTime, money } from "../lib/format.js";

const STATUS_TONE = {
  pending: "bg-sand-100 text-sand-600",
  confirmed: "bg-forest-100 text-forest-800",
  waitlist: "bg-mountain-100 text-mountain-800",
  cancelled: "bg-clay-50 text-clay-700",
  rejected: "bg-clay-50 text-clay-700",
};

export function BookingLookup() {
  const { t } = useSite();
  useSeo(t.booking.lookupTitle);
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [ref, setRef] = useState(params.get("ref") || "");
  const [email, setEmail] = useState("");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!ref.trim() || !email.trim()) return setError(t.book.errors.required);
    setBusy(true);
    setError(null);
    try {
      const r = ref.trim().toUpperCase();
      await api(`/bookings/${encodeURIComponent(r)}/view`, { method: "POST", body: { email } });
      navigate(`/booking/${r}`, { state: { email } });
    } catch (err) {
      setBusy(false);
      setError(err.status === 404 ? t.booking.notFound : err.message === "network" ? t.common.network : t.common.error);
    }
  };

  return (
    <>
      <PageHeader title={t.booking.lookupTitle} sub={t.booking.lookupSub} crumbs={[{ to: "/", label: t.nav.home }, { label: t.nav.myBooking }]} />
      <div className="container-site py-12">
        <form onSubmit={submit} noValidate className="max-w-md space-y-5">
          <div>
            <label htmlFor="l-ref" className="field-label">{t.booking.ref}</label>
            <input id="l-ref" className="field-input uppercase" placeholder={t.booking.refPh} value={ref} onChange={(e) => setRef(e.target.value)} autoComplete="off" />
          </div>
          <div>
            <label htmlFor="l-email" className="field-label">{t.booking.email}</label>
            <input id="l-email" type="email" className="field-input" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <FieldError>{error}</FieldError>
          <button type="submit" className="btn-primary" disabled={busy}>
            {busy && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
            {t.booking.find}
          </button>
        </form>
      </div>
    </>
  );
}

function CancelDialog({ booking, onClose, onConfirm, busy }) {
  const { t, lang, site } = useSite();
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    return () => d.open && d.close();
  }, []);
  const terms = booking.cancel_terms;
  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby="cancel-title" className="w-[calc(100%-2rem)] max-w-md rounded-xl p-0 backdrop:bg-mountain-950/60">
      <div className="p-6">
        <h2 id="cancel-title" className="font-display text-2xl font-medium text-mountain-900">{t.booking.cancelTitle}</h2>
        <p className="mt-2 text-sm text-mountain-700">{t.booking.cancelBody(terms.days)}</p>
        <div className="mt-4 rounded-lg bg-sand-50 p-4">
          <RefundTable tiers={site.settings.refundTiers} />
        </div>
        <p className="mt-4 font-semibold text-mountain-900">{booking.payment.net > 0 ? t.booking.cancelRefund(money(terms.refund, lang)) : t.booking.cancelNothing}</p>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" className="btn-secondary" onClick={onClose} autoFocus>{t.booking.cancelKeep}</button>
          <button type="button" className="btn bg-clay-600 text-white hover:bg-clay-700" onClick={onConfirm} disabled={busy}>
            {busy && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
            {t.booking.cancelConfirm}
          </button>
        </div>
      </div>
    </dialog>
  );
}

export default function BookingView() {
  const { ref } = useParams();
  const [params] = useSearchParams();
  const location = useLocation();
  const { t, L, lang, site } = useSite();
  useSeo(t.booking.title);
  const token = params.get("t");
  const email = location.state?.email;
  const isNew = params.get("new") === "1";
  const [booking, setBooking] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const cred = token ? { token } : { email };

  const load = useCallback(() => {
    setError(null);
    api(`/bookings/${encodeURIComponent(ref)}/view`, { method: "POST", body: token ? { token } : { email } })
      .then(setBooking)
      .catch(setError);
  }, [ref, token, email]);

  useEffect(() => {
    if (!token && !email) return;
    load();
  }, [load, token, email]);

  if (!token && !email) return <BookingLookup />;
  if (error?.status === 404)
    return (
      <div className="container-site py-16">
        <p className="text-mountain-800">{t.booking.notFound}</p>
        <Link to="/booking" className="btn-secondary mt-4">{t.booking.lookupTitle}</Link>
      </div>
    );
  if (error) return <ErrorState error={error} onRetry={load} />;
  if (!booking) return <Spinner />;

  const act = async (path) => {
    setBusy(path);
    setActionError(null);
    try {
      setBooking(await api(`/bookings/${encodeURIComponent(ref)}/${path}`, { method: "POST", body: cred }));
      setConfirmCancel(false);
    } catch (e) {
      setActionError(e.message === "network" ? t.common.network : e.message);
    } finally {
      setBusy(null);
    }
  };

  const b = booking;
  const p = b.payment;
  const StatusIcon = b.status === "confirmed" ? CheckCircle2 : ["cancelled", "rejected"].includes(b.status) ? XCircle : Clock;

  return (
    <div className="container-site py-10">
      {isNew && (
        <div className="mb-8 flex items-start gap-3 rounded-xl border border-forest-200 bg-forest-50 p-5" role="status">
          <CheckCircle2 size={24} className="shrink-0 text-forest-700" aria-hidden="true" />
          <div>
            <h2 className="font-display text-xl font-medium text-forest-800">{b.status === "waitlist" ? t.booking.waitlistTitle : t.booking.createdTitle}</h2>
            <p className="mt-1 text-sm text-forest-800">{b.status === "waitlist" ? t.booking.waitlistBody : t.booking.createdBody}</p>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">{t.booking.ref} {b.ref}</p>
          <h1 className="h-display mt-2 text-3xl sm:text-4xl">{t.booking.title}</h1>
        </div>
        <button type="button" onClick={() => window.print()} className="btn-ghost self-start print:hidden">
          <Printer size={16} aria-hidden="true" />
          {t.booking.printable}
        </button>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="rounded-xl border border-sand-200 bg-white p-6" aria-labelledby="st">
            <h2 id="st" className="sr-only">{t.booking.status}</h2>
            <div className="flex flex-wrap items-center gap-3">
              <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold ${STATUS_TONE[b.status]}`}>
                <StatusIcon size={16} aria-hidden="true" />
                {t.booking.statuses[b.status]}
              </span>
              <span className="rounded-full bg-mountain-50 px-3 py-1 text-sm font-semibold text-mountain-800">
                {t.booking.paymentStatus}: {t.booking.paymentStatuses[p.status]}
                {p.demo && ` (${t.booking.demoTag})`}
              </span>
            </div>
            <p className="mt-3 text-sm text-mountain-700">{t.booking.statusHelp[b.status]}</p>

            <dl className="mt-6 grid gap-x-8 gap-y-4 border-t border-sand-100 pt-6 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-mountain-600">{t.booking.tour}</dt>
                <dd className="mt-0.5 font-semibold text-mountain-900"><Link to={`/tours/${b.tour.slug}`} className="hover:underline">{L(b.tour.title)}</Link></dd>
              </div>
              <div>
                <dt className="text-mountain-600">{t.booking.dates}</dt>
                <dd className="mt-0.5 font-semibold text-mountain-900">{dateRange(b.start_date, b.end_date, lang)}</dd>
              </div>
              <div>
                <dt className="text-mountain-600">{t.booking.travelers}</dt>
                <dd className="mt-0.5 font-semibold text-mountain-900">{t.common.travelers(b.travelers)}</dd>
              </div>
              <div>
                <dt className="text-mountain-600">{t.booking.option}</dt>
                <dd className="mt-0.5 font-semibold text-mountain-900">{t.booking.options[b.payment_option]}</dd>
              </div>
            </dl>

            <dl className="num mt-6 space-y-2 border-t border-sand-100 pt-6 text-sm">
              <div className="flex justify-between"><dt className="text-mountain-600">{t.booking.total}</dt><dd className="font-semibold">{money(b.total_amount, lang)}</dd></div>
              <div className="flex justify-between"><dt className="text-mountain-600">{t.booking.paid}</dt><dd className="font-semibold">{money(p.paid, lang)}</dd></div>
              {p.refunded + p.refund_pending > 0 && (
                <div className="flex justify-between"><dt className="text-mountain-600">{t.booking.refund}</dt><dd className="font-semibold">{money(p.refunded + p.refund_pending, lang)}{p.refund_pending > 0 && ` · ${t.booking.paymentStatuses.refund_pending}`}</dd></div>
              )}
              {["pending", "confirmed"].includes(b.status) && p.balance > 0 && (
                <div className="flex justify-between border-t border-sand-100 pt-2"><dt className="font-semibold text-mountain-900">{t.booking.balance}</dt><dd className="font-semibold text-mountain-900">{money(p.balance, lang)} <span className="font-normal text-mountain-600">{t.booking.balanceBy(date(b.balance_due_date, lang))}</span></dd></div>
              )}
            </dl>
          </section>

          {["pending", "confirmed"].includes(b.status) && p.balance > 0 && (
            <section className="rounded-xl border border-mountain-100 bg-mountain-50 p-6" aria-labelledby="pay">
              <h2 id="pay" className="flex items-center gap-2 font-semibold text-mountain-900"><Info size={18} aria-hidden="true" />{t.booking.paymentStatus}</h2>
              <p className="mt-2 text-sm text-mountain-800">{t.booking.payInfo}</p>
              {b.can_pay_demo && (
                <div className="mt-5 rounded-lg border border-dashed border-sand-400 bg-white p-4">
                  <p className="text-sm font-semibold text-mountain-900">{t.booking.demoTitle}</p>
                  <p className="mt-1 text-sm text-mountain-700">{t.booking.demoBody(money(b.demo_amount, lang))}</p>
                  <button type="button" onClick={() => act("demo-pay")} disabled={!!busy} className="btn-secondary mt-3">
                    {busy === "demo-pay" && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
                    {t.booking.demoPay(money(b.demo_amount, lang))}
                  </button>
                </div>
              )}
            </section>
          )}

          {actionError && (
            <p className="flex items-start gap-2 rounded-lg bg-clay-50 p-4 text-sm text-clay-700" role="alert">
              <AlertTriangle size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
              {actionError}
            </p>
          )}

          <section className="rounded-xl border border-sand-200 bg-white p-6" aria-labelledby="hist">
            <h2 id="hist" className="font-semibold text-mountain-900">{t.booking.history}</h2>
            <ol className="mt-4 space-y-3 border-l-2 border-sand-200 pl-5">
              {b.events.map((e, i) => (
                <li key={i} className="relative text-sm">
                  <span className="absolute -left-[27px] top-1.5 h-2.5 w-2.5 rounded-full bg-forest-600" aria-hidden="true" />
                  <span className="text-mountain-900">{t.booking.events[e.type] || e.type}</span>
                  <span className="num block text-xs text-mountain-600">{dateTime(e.created_at, lang)}</span>
                </li>
              ))}
            </ol>
          </section>

          {b.can_cancel && (
            <div className="print:hidden">
              <button type="button" onClick={() => setConfirmCancel(true)} className="text-sm font-semibold text-clay-700 underline underline-offset-4 hover:text-clay-600">
                {t.booking.cancel}
              </button>
            </div>
          )}
        </div>

        <aside className="space-y-6 print:hidden">
          <div className="overflow-hidden rounded-xl border border-sand-200 bg-white">
            <Photo src={b.tour.image} alt="" sizes="400px" className="aspect-[16/9] w-full" />
            <p className="p-4 font-display text-lg font-medium text-mountain-900">{L(b.tour.title)}</p>
          </div>
          <div className="rounded-xl bg-forest-50 p-5">
            <h2 className="font-semibold text-forest-800">{t.booking.contact}</h2>
            <MessengerButtons contact={site.settings.contact} className="mt-4 flex-col [&>a]:w-full" />
          </div>
        </aside>
      </div>

      {confirmCancel && <CancelDialog booking={b} busy={busy === "cancel"} onClose={() => setConfirmCancel(false)} onConfirm={() => act("cancel")} />}
    </div>
  );
}
