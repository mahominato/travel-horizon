import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { Info, Mail, Menu, MessageCircle, Phone, Send, X } from "lucide-react";
import { useSite } from "../lib/site.jsx";
import { ErrorState, Spinner } from "./ui.jsx";

const NAV = [
  ["/", "home"],
  ["/tours", "tours"],
  ["/destinations", "destinations"],
  ["/about", "about"],
  ["/faq", "faq"],
  ["/contacts", "contacts"],
];

export function Logo({ light = false }) {
  const { site } = useSite();
  const name = site?.settings.site.name || "Travel Horizon";
  return (
    <span className="flex items-center gap-2.5">
      <img src="/favicon.svg" alt="" width="32" height="32" className="h-8 w-8" />
      <span className={`whitespace-nowrap font-display text-xl font-medium tracking-tight ${light ? "text-ivory" : "text-mountain-900"}`}>{name}</span>
    </span>
  );
}

export function contactLinks(contact) {
  return {
    phone: contact.phone ? `tel:${contact.phone.replace(/[^\d+]/g, "")}` : null,
    whatsapp: contact.whatsapp ? `https://wa.me/${contact.whatsapp}` : null,
    telegram: contact.telegram ? `https://t.me/${contact.telegram}` : null,
    email: contact.email ? `mailto:${contact.email}` : null,
  };
}

export function MessengerButtons({ contact, className = "" }) {
  const { t } = useSite();
  const links = contactLinks(contact);
  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      {links.whatsapp && (
        <a href={links.whatsapp} target="_blank" rel="noopener noreferrer" className="btn border border-forest-200 bg-forest-50 text-forest-800 hover:bg-forest-100">
          <MessageCircle size={17} aria-hidden="true" />
          {t.common.whatsapp}
        </a>
      )}
      {links.telegram && (
        <a href={links.telegram} target="_blank" rel="noopener noreferrer" className="btn border border-mountain-200 bg-mountain-50 text-mountain-800 hover:bg-mountain-100">
          <Send size={17} aria-hidden="true" />
          {t.common.telegram}
        </a>
      )}
      {links.phone && (
        <a href={links.phone} className="btn-secondary">
          <Phone size={17} aria-hidden="true" />
          {contact.phone}
        </a>
      )}
    </div>
  );
}

function LangSwitch({ className = "" }) {
  const { lang, setLang, t } = useSite();
  return (
    <div role="group" aria-label={t.nav.language} className={`flex rounded-lg border border-sand-300 p-0.5 text-sm ${className}`}>
      {[
        ["en", "EN", "English"],
        ["ru", "RU", "Русский"],
      ].map(([code, short, full]) => (
        <button
          key={code}
          type="button"
          lang={code}
          aria-pressed={lang === code}
          onClick={() => setLang(code)}
          className={`rounded-md px-2.5 py-1 font-semibold transition-colors ${lang === code ? "bg-mountain-800 text-white" : "text-mountain-700 hover:text-mountain-900"}`}
        >
          <span aria-hidden="true">{short}</span>
          <span className="sr-only">{full}</span>
        </button>
      ))}
    </div>
  );
}

function Header() {
  const { t } = useSite();
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  const btn = useRef(null);

  useEffect(() => setOpen(false), [loc.pathname]);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        btn.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const linkCls = ({ isActive }) =>
    `whitespace-nowrap rounded-md px-2.5 py-2 text-sm font-medium transition-colors xl:px-3 ${isActive ? "text-mountain-900 underline decoration-clay-500 decoration-2 underline-offset-8" : "text-mountain-700 hover:text-mountain-900"}`;

  return (
    <header className="sticky top-0 z-40 border-b border-sand-200 bg-ivory/95 backdrop-blur supports-[backdrop-filter]:bg-ivory/85">
      <div className="container-site flex h-16 items-center gap-4">
        <Link to="/" className="shrink-0 rounded-md">
          <Logo />
        </Link>
        <nav aria-label={t.nav.main} className="ml-2 hidden lg:block xl:ml-6">
          <ul className="flex items-center gap-1">
            {NAV.map(([to, key]) => (
              <li key={to}>
                <NavLink to={to} end={to === "/"} className={linkCls}>
                  {t.nav[key]}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <Link to="/booking" className="hidden whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium text-mountain-700 hover:text-mountain-900 xl:block">
            {t.nav.myBooking}
          </Link>
          <LangSwitch className="hidden sm:flex" />
          <Link to="/tours" className="btn-primary hidden sm:inline-flex">
            {t.nav.book}
          </Link>
          <button
            ref={btn}
            type="button"
            className="grid h-11 w-11 place-items-center rounded-lg text-mountain-900 hover:bg-sand-100 lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? t.nav.close : t.nav.menu}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
          </button>
        </div>
      </div>
      {open && (
        <div id="mobile-nav" className="border-t border-sand-200 bg-ivory lg:hidden">
          <nav aria-label={t.nav.main} className="container-site py-3">
            <ul>
              {NAV.map(([to, key]) => (
                <li key={to}>
                  <NavLink to={to} end={to === "/"} className={({ isActive }) => `block rounded-md px-3 py-3 text-base font-medium ${isActive ? "bg-sand-100 text-mountain-900" : "text-mountain-800"}`}>
                    {t.nav[key]}
                  </NavLink>
                </li>
              ))}
              <li>
                <NavLink to="/booking" className="block rounded-md px-3 py-3 text-base font-medium text-mountain-800">
                  {t.nav.myBooking}
                </NavLink>
              </li>
            </ul>
            <div className="mt-3 flex items-center justify-between gap-3 border-t border-sand-200 pt-4">
              <LangSwitch />
              <Link to="/tours" className="btn-primary">
                {t.nav.book}
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}

function DemoBanner() {
  const { site, L } = useSite();
  const s = site.settings.site;
  if (!s.demoNotice) return null;
  return (
    <div className="border-b border-sand-300 bg-sand-100 text-sand-600">
      <p className="container-site flex items-start gap-2 py-2 text-xs leading-relaxed sm:items-center sm:text-sm">
        <Info size={15} className="mt-0.5 shrink-0 sm:mt-0" aria-hidden="true" />
        {L(s.demoText)}
      </p>
    </div>
  );
}

function Footer() {
  const { site, t, L } = useSite();
  const { contact, social } = site.settings;
  const links = contactLinks(contact);
  const year = new Date().getFullYear();
  const col = "space-y-2.5 text-sm";
  const a = "text-mountain-200 hover:text-white hover:underline";
  const socials = Object.entries(social).filter(([, url]) => /^https?:\/\//.test(url));
  return (
    <footer className="bg-mountain-950 text-mountain-100">
      <div className="container-site grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <Logo light />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-mountain-200">{L(site.settings.site.tagline)}</p>
          <ul className="mt-6 space-y-2 text-sm">
            {links.phone && (
              <li>
                <a href={links.phone} className={`${a} flex items-center gap-2`}>
                  <Phone size={15} aria-hidden="true" /> {contact.phone}
                </a>
              </li>
            )}
            {links.email && (
              <li>
                <a href={links.email} className={`${a} flex items-center gap-2`}>
                  <Mail size={15} aria-hidden="true" /> {contact.email}
                </a>
              </li>
            )}
            {links.whatsapp && (
              <li>
                <a href={links.whatsapp} target="_blank" rel="noopener noreferrer" className={`${a} flex items-center gap-2`}>
                  <MessageCircle size={15} aria-hidden="true" /> WhatsApp
                </a>
              </li>
            )}
            {links.telegram && (
              <li>
                <a href={links.telegram} target="_blank" rel="noopener noreferrer" className={`${a} flex items-center gap-2`}>
                  <Send size={15} aria-hidden="true" /> Telegram @{contact.telegram}
                </a>
              </li>
            )}
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-sand-200">{t.footer.explore}</h2>
          <ul className={`mt-4 ${col}`}>
            <li><Link className={a} to="/tours">{t.nav.tours}</Link></li>
            <li><Link className={a} to="/destinations">{t.nav.destinations}</Link></li>
            <li><Link className={a} to="/plan">{t.home.planTrip}</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-sand-200">{t.footer.help}</h2>
          <ul className={`mt-4 ${col}`}>
            <li><Link className={a} to="/booking">{t.nav.myBooking}</Link></li>
            <li><Link className={a} to="/faq">{t.nav.faq}</Link></li>
            <li><Link className={a} to="/contacts">{t.nav.contacts}</Link></li>
            <li><Link className={a} to="/about">{t.nav.about}</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-sand-200">{t.footer.policies}</h2>
          <ul className={`mt-4 ${col}`}>
            {["cancellation", "payment", "terms", "privacy"].map((k) => (
              <li key={k}><Link className={a} to={`/policies/${k}`}>{t.policy.titles[k]}</Link></li>
            ))}
            <li><Link className={a} to="/photo-credits">{t.footer.credits}</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-site flex flex-col gap-3 py-6 text-xs text-mountain-300 sm:flex-row sm:items-center sm:justify-between">
          <p>{t.footer.rights(year, site.settings.site.name)}</p>
          {socials.length > 0 && (
            <ul className="flex flex-wrap gap-4">
              {socials.map(([name, url]) => (
                <li key={name}>
                  <a href={url} target="_blank" rel="noopener noreferrer" className="capitalize hover:text-white">
                    {name}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </footer>
  );
}

export default function Layout() {
  const { site, siteError, reloadSite, t } = useSite();
  const loc = useLocation();
  useEffect(() => {
    if (!loc.hash) window.scrollTo(0, 0);
  }, [loc.pathname, loc.hash]);
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only z-50 rounded-md bg-mountain-900 px-4 py-2 text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        {t.nav.skip}
      </a>
      {site && <DemoBanner />}
      <Header />
      <main id="main" className="flex-1">
        {siteError ? <ErrorState error={siteError} onRetry={reloadSite} /> : site ? <Outlet /> : <Spinner />}
      </main>
      {site && <Footer />}
    </div>
  );
}
