import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { AlertTriangle, ArrowLeft, ArrowRight, CalendarDays, Info, Loader2, Users } from "lucide-react";
import Photo from "../components/Photo.jsx";
import { Breadcrumbs, ErrorState, FieldError, Spinner, Stepper } from "../components/ui.jsx";
import NotFound from "./NotFound.jsx";
import { api, useApi } from "../lib/api.js";
import { bookingSource, useSite, useSeo } from "../lib/site.jsx";
import { date, dateRange, money } from "../lib/format.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SOURCES = ["instagram", "tiktok", "google", "friends", "other"];
const CONTACT_KEY = "th:contacts";

// Returning visitors get their contacts pre-filled; storage may be unavailable.
function loadContacts() {
  try {
    const c = JSON.parse(localStorage.getItem(CONTACT_KEY) || "{}");
    return { name: c.name || "", email: c.email || "", phone: c.phone || "" };
  } catch {
    return { name: "", email: "", phone: "" };
  }
}

function saveContacts({ name, email, phone }) {
  try {
    localStorage.setItem(CONTACT_KEY, JSON.stringify({ name, email, phone }));
  } catch {
    /* ignore */
  }
}

function shiftIso(iso, days) {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function StepsBar({ steps, current }) {
  const { t } = useSite();
  return (
    <ol aria-label={t.book.progress} className="grid grid-cols-2 gap-2">
      {steps.map((label, i) => (
        <li key={label} aria-current={i === current ? "step" : undefined} className="min-w-0">
          <span className={`block h-1 rounded-full ${i <= current ? "bg-forest-600" : "bg-sand-200"}`} aria-hidden="true" />
          <span className={`mt-2 block truncate text-xs font-semibold sm:text-sm ${i <= current ? "text-mountain-900" : "text-mountain-500"}`}>
            <span className="sr-only">{t.book.stepOf(i + 1, steps.length)}: </span>
            {label}
          </span>
        </li>
      ))}
    </ol>
  );
}

function validateDetails(f) {
  const e = {};
  if (!f.name.trim()) e.name = "required";
  if (!f.email.trim()) e.email = "required";
  else if (!EMAIL_RE.test(f.email.trim())) e.email = "email";
  const digits = f.phone.replace(/\D/g, "");
  if (!f.phone.trim()) e.phone = "required";
  else if (digits.length < 9 || digits.length > 15 || /[^\d\s()+-]/.test(f.phone)) e.phone = "phone";
  return e;
}

export default function Book() {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { t, L, lang, site } = useSite();
  const { data, error, loading, reload } = useApi(`/tours/${slug}`);
  const [step, setStep] = useState(0);
  const [form, setForm] = useState(() => {
    const src = bookingSource();
    return {
      departureId: Number(params.get("departure")) || null,
      travelers: 2,
      waitlist: false,
      ...loadContacts(),
      note: "",
      source: SOURCES.includes(src) ? src : "",
      paymentOption: "full",
      consent: false,
    };
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(null);
  const [sending, setSending] = useState(false);
  const headRef = useRef(null);
  const first = useRef(true);
  useSeo(t.book.title);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    headRef.current?.focus();
  }, [step]);

  if (loading) return <Spinner />;
  if (error?.status === 404) return <NotFound />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const { tour, departures } = data;
  const bookable = departures.filter((d) => d.state === "available" || d.state === "full");
  const dep = bookable.find((d) => d.id === form.departureId) || bookable.find((d) => d.state === "available") || bookable[0];
  if (!dep) {
    return (
      <div className="container-site py-16">
        <p className="text-mountain-700">{t.tour.noDates}</p>
        <Link to={`/tours/${tour.slug}`} className="btn-secondary mt-4">{t.common.back}</Link>
      </div>
    );
  }

  const settings = site.settings;
  const total = dep.price * form.travelers;
  const enough = dep.available >= form.travelers;
  const waitlist = !enough;
  const depositOk = dep.deposit_allowed;
  const option = form.paymentOption === "deposit" && !depositOk ? "full" : form.paymentOption;
  const depositAmount = Math.round((total * settings.booking.depositPercent) / 100);
  const balanceDate = date(shiftIso(dep.start_date, -settings.booking.balanceDueDays), lang);
  const set = (patch) => {
    setForm((f) => ({ ...f, ...patch }));
    setServerError(null);
  };
  const err = (k) => (errors[k] ? (k === "consent" ? t.book.errors.consent : t.book.errors[errors[k]]) : null);
  const focusFirst = (e) => {
    const k = ["name", "email", "phone", "consent"].find((x) => e[x]);
    if (k) document.getElementById(`b-${k}`)?.focus();
  };

  const next = () => {
    const e = validateDetails(form);
    setErrors(e);
    if (Object.keys(e).length) return focusFirst(e);
    setStep(1);
  };

  const submit = async (ev) => {
    ev.preventDefault();
    if (step === 0) return next();
    if (!form.consent) {
      setErrors({ consent: "required" });
      return document.getElementById("b-consent")?.focus();
    }
    setSending(true);
    setServerError(null);
    try {
      const out = await api("/bookings", {
        method: "POST",
        body: {
          departureId: dep.id,
          travelers: form.travelers,
          waitlist,
          name: form.name,
          email: form.email,
          phone: form.phone,
          note: form.note,
          source: form.source,
          paymentOption: waitlist ? "callback" : option,
          consent: form.consent,
          lang,
        },
      });
      saveContacts(form);
      navigate(`/booking/${out.booking.ref}?t=${encodeURIComponent(out.token)}&new=1`, { replace: true });
    } catch (e) {
      setSending(false);
      if (e.fields?.code === "not_enough_seats") {
        setServerError(t.book.errors.not_enough_seats(e.fields.available));
        setStep(0);
        reload();
      } else if (e.fields?.code === "closed" || e.fields?.code === "cancelled") {
        setServerError(t.book.errors.closed);
        setStep(0);
        reload();
      } else if (e.fields && ["name", "email", "phone"].some((k) => e.fields[k])) {
        setErrors(validateDetails(form));
        setStep(0);
        setServerError(t.book.fix);
      } else {
        setServerError(e.message === "network" ? t.common.network : e.message || t.common.error);
      }
    }
  };

  const optionCard = (id, title, body, disabled) => (
    <label
      key={id}
      className={`flex gap-3 rounded-xl border p-4 transition-colors ${
        disabled ? "cursor-not-allowed border-sand-200 bg-sand-50 opacity-60" : option === id ? "cursor-pointer border-forest-600 bg-forest-50 ring-1 ring-forest-600" : "cursor-pointer border-sand-300 bg-white hover:border-mountain-400"
      }`}
    >
      <input type="radio" name="paymentOption" value={id} checked={option === id} disabled={disabled} onChange={() => set({ paymentOption: id })} className="mt-1 h-4 w-4 shrink-0 accent-forest-700" />
      <span>
        <span className="block font-semibold text-mountain-900">{title}</span>
        <span className="mt-1 block text-sm text-mountain-700">{body}</span>
      </span>
    </label>
  );

  const heading = (text) => (
    <h2 ref={headRef} tabIndex={-1} className="font-display text-2xl font-medium text-mountain-900 outline-none">
      {text}
    </h2>
  );

  const summary = (
    <aside className="h-max rounded-xl border border-sand-200 bg-white lg:sticky lg:top-24" aria-label={t.book.summary}>
      <Photo src={tour.cover_image} alt="" sizes="400px" className="aspect-[16/9] w-full rounded-t-xl" />
      <div className="p-5">
        <p className="font-display text-lg font-medium leading-snug text-mountain-900">{L(tour.title)}</p>
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex items-center gap-2 text-mountain-700">
            <CalendarDays size={16} aria-hidden="true" />
            <dt className="sr-only">{t.book.date}</dt>
            <dd>{dateRange(dep.start_date, dep.end_date, lang)}</dd>
          </div>
          <div className="flex items-center gap-2 text-mountain-700">
            <Users size={16} aria-hidden="true" />
            <dt className="sr-only">{t.book.travelers}</dt>
            <dd>{t.common.travelers(form.travelers)}</dd>
          </div>
        </dl>
        <dl className="num mt-4 space-y-1.5 border-t border-sand-100 pt-4 text-sm">
          <div className="flex justify-between text-mountain-700">
            <dt>{t.book.priceLine(money(dep.price, lang), form.travelers)}</dt>
            <dd>{money(total, lang)}</dd>
          </div>
          {!waitlist && option === "deposit" && (
            <>
              <div className="flex justify-between text-mountain-700">
                <dt>{t.book.dueNow}</dt>
                <dd>{money(depositAmount, lang)}</dd>
              </div>
              <div className="flex justify-between text-mountain-700">
                <dt>{t.book.dueLater} ({balanceDate})</dt>
                <dd>{money(total - depositAmount, lang)}</dd>
              </div>
            </>
          )}
          <div className="flex items-baseline justify-between border-t border-sand-100 pt-2">
            <dt className="font-semibold text-mountain-900">{t.book.total}</dt>
            <dd className="font-display text-2xl font-medium text-mountain-900">{money(total, lang)}</dd>
          </div>
        </dl>
      </div>
    </aside>
  );

  return (
    <div className="container-site py-8">
      <Breadcrumbs items={[{ to: "/tours", label: t.nav.tours }, { to: `/tours/${tour.slug}`, label: L(tour.title) }, { label: t.book.title }]} />
      <h1 className="h-display mt-6 text-3xl sm:text-4xl">{t.book.title}</h1>
      <div className="mt-6 max-w-3xl">
        <StepsBar steps={t.book.steps} current={step} />
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-3">
        <form onSubmit={submit} noValidate className="min-w-0 lg:col-span-2">
          {serverError && (
            <p className="mb-6 flex items-start gap-2 rounded-lg border border-clay-100 bg-clay-50 p-4 text-sm text-clay-700" role="alert">
              <AlertTriangle size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
              {serverError}
            </p>
          )}

          {step === 0 && (
            <div className="space-y-6">
              {heading(t.book.steps[0])}
              <div>
                <label htmlFor="b-dep" className="field-label">{t.book.date}</label>
                <select id="b-dep" className="field-input" value={dep.id} onChange={(e) => set({ departureId: Number(e.target.value) })}>
                  {bookable.map((d) => (
                    <option key={d.id} value={d.id}>
                      {dateRange(d.start_date, d.end_date, lang)} · {money(d.price, lang)} · {d.state === "full" ? t.common.full : t.common.seatsLeft(d.available)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <span id="b-trav-label" className="field-label">{t.book.travelers}</span>
                <div role="group" aria-labelledby="b-trav-label">
                  <Stepper id="b-trav" value={form.travelers} min={1} max={tour.group_size} onChange={(v) => set({ travelers: v })} lessLabel={t.book.less} moreLabel={t.book.more} />
                </div>
              </div>
              <div className={`rounded-xl border p-4 text-sm ${enough ? "border-forest-200 bg-forest-50 text-forest-800" : "border-sand-300 bg-sand-50 text-mountain-800"}`} aria-live="polite">
                {enough ? (
                  t.book.available(dep.available)
                ) : (
                  <>
                    <p className="font-semibold">{dep.available === 0 ? t.book.full : t.book.notEnough(dep.available)}</p>
                    <p className="mt-1">{t.book.waitlistOffer}</p>
                    <p className="mt-2 font-semibold">{t.book.waitlistOn}</p>
                  </>
                )}
              </div>
              <h3 className="border-t border-sand-200 pt-6 font-semibold text-mountain-900">{t.book.contacts}</h3>
              <div>
                <label htmlFor="b-name" className="field-label">{t.book.name}</label>
                <input id="b-name" className="field-input" autoComplete="name" placeholder={t.book.namePh} value={form.name} onChange={(e) => set({ name: e.target.value })} aria-invalid={!!errors.name} aria-describedby={errors.name ? "b-name-err" : undefined} aria-required="true" />
                <FieldError id="b-name-err">{err("name")}</FieldError>
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="b-email" className="field-label">{t.book.email}</label>
                  <input id="b-email" type="email" className="field-input" autoComplete="email" value={form.email} onChange={(e) => set({ email: e.target.value })} aria-invalid={!!errors.email} aria-describedby={errors.email ? "b-email-err" : "b-email-hint"} aria-required="true" />
                  {errors.email ? <FieldError id="b-email-err">{err("email")}</FieldError> : <p id="b-email-hint" className="mt-1.5 text-xs text-mountain-600">{t.book.emailHint}</p>}
                </div>
                <div>
                  <label htmlFor="b-phone" className="field-label">{t.book.phone}</label>
                  <input id="b-phone" type="tel" className="field-input" autoComplete="tel" placeholder={t.book.phonePh} value={form.phone} onChange={(e) => set({ phone: e.target.value })} aria-invalid={!!errors.phone} aria-describedby={errors.phone ? "b-phone-err" : undefined} aria-required="true" />
                  <FieldError id="b-phone-err">{err("phone")}</FieldError>
                </div>
              </div>
              <details className="rounded-xl border border-sand-200 bg-white">
                <summary className="cursor-pointer select-none p-4 text-sm font-semibold text-mountain-800 hover:text-mountain-900">{t.book.extras}</summary>
                <div className="space-y-5 border-t border-sand-100 p-4">
                  <div>
                    <label htmlFor="b-note" className="field-label">{t.book.note}</label>
                    <textarea id="b-note" rows={3} className="field-input" placeholder={t.book.notePh} value={form.note} maxLength={1000} onChange={(e) => set({ note: e.target.value })} />
                  </div>
                  <div>
                    <label htmlFor="b-source" className="field-label">{t.book.source}</label>
                    <select id="b-source" className="field-input sm:max-w-xs" value={form.source} onChange={(e) => set({ source: e.target.value })}>
                      <option value="">—</option>
                      {SOURCES.map((s) => (
                        <option key={s} value={s}>{t.book.sources[s]}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </details>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-5">
              {heading(waitlist ? t.book.steps[1] : t.book.payTitle)}
              {waitlist ? (
                <p className="rounded-xl bg-sand-50 p-4 text-sm text-mountain-800">{t.book.waitlistOffer}</p>
              ) : (
                <fieldset>
                  <legend className="sr-only">{t.book.payTitle}</legend>
                  <div className="space-y-3">
                    {optionCard("full", t.book.options.full[0], t.book.options.full[1], false)}
                    {optionCard("deposit", t.book.options.deposit[0], depositOk ? t.book.options.deposit[1](settings.booking.depositPercent, balanceDate) : t.book.depositOff(settings.booking.balanceDueDays + 1), !depositOk)}
                    {optionCard("callback", t.book.options.callback[0], t.book.options.callback[1], false)}
                  </div>
                </fieldset>
              )}
              <p className="flex items-start gap-2 rounded-xl border border-mountain-100 bg-mountain-50 p-4 text-sm leading-relaxed text-mountain-800">
                <Info size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
                <span>
                  {t.book.honest}
                  {site.features.demoPayments && <span className="mt-1 block font-semibold">{t.book.demoNote}</span>}
                </span>
              </p>
              <div className="flex items-start justify-between gap-4 rounded-xl border border-sand-200 bg-white p-4 text-sm">
                <dl className="space-y-1">
                  <dt className="sr-only">{t.book.date}</dt>
                  <dd className="font-semibold text-mountain-900">
                    {dateRange(dep.start_date, dep.end_date, lang)} · {t.common.travelers(form.travelers)}
                    {waitlist && ` · ${t.booking.statuses.waitlist}`}
                  </dd>
                  <dt className="sr-only">{t.book.contacts}</dt>
                  <dd className="text-mountain-700">{form.name} · {form.email} · {form.phone}</dd>
                </dl>
                <button type="button" onClick={() => setStep(0)} className="shrink-0 text-sm font-semibold text-mountain-700 underline underline-offset-4 hover:text-mountain-900">
                  {t.book.edit}
                </button>
              </div>
              <div>
                <label className="flex cursor-pointer items-start gap-3 text-sm text-mountain-800">
                  <input id="b-consent" type="checkbox" checked={form.consent} onChange={(e) => set({ consent: e.target.checked })} aria-invalid={!!errors.consent} aria-describedby={errors.consent ? "b-consent-err" : undefined} className="mt-0.5 h-5 w-5 shrink-0 accent-forest-700" />
                  <span>
                    {t.book.consent}{" "}
                    <Link to="/policies/terms" target="_blank" className="underline underline-offset-2">{t.book.terms}</Link>
                  </span>
                </label>
                <FieldError id="b-consent-err">{err("consent")}</FieldError>
              </div>
            </div>
          )}

          <div className="mt-8 flex flex-col-reverse gap-3 border-t border-sand-200 pt-6 sm:flex-row sm:justify-between">
            {step > 0 ? (
              <button type="button" className="btn-secondary" onClick={() => setStep((s) => s - 1)}>
                <ArrowLeft size={16} aria-hidden="true" />
                {t.common.back}
              </button>
            ) : (
              <Link to={`/tours/${tour.slug}`} className="btn-secondary">
                <ArrowLeft size={16} aria-hidden="true" />
                {t.common.back}
              </Link>
            )}
            <button type="submit" className="btn-primary" disabled={sending}>
              {sending ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : null}
              {sending ? t.book.submitting : step === 0 ? t.common.next : waitlist ? t.book.submitWaitlist : t.book.submit}
              {!sending && step === 0 &&<ArrowRight size={16} aria-hidden="true" />}
            </button>
          </div>
        </form>
        {summary}
      </div>
    </div>
  );
}
