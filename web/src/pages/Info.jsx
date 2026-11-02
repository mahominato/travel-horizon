import { Link, useParams } from "react-router-dom";
import { Clock, Mail, MapPin, MessageCircle, Phone, Send, ShieldAlert } from "lucide-react";
import Photo from "../components/Photo.jsx";
import { PageHeader, Paragraphs, RefundTable } from "../components/ui.jsx";
import { MessengerButtons, contactLinks } from "../components/Layout.jsx";
import NotFound from "./NotFound.jsx";
import { useSite, useSeo } from "../lib/site.jsx";

export function About() {
  const { t, L, site } = useSite();
  const { about, home, contact } = site.settings;
  useSeo(t.nav.about, L(about.title));
  return (
    <>
      <PageHeader title={L(about.title)} crumbs={[{ to: "/", label: t.nav.home }, { label: t.nav.about }]} />
      <div className="container-site grid gap-12 py-14 lg:grid-cols-2">
        <Paragraphs text={L(about.body)} className="text-lg leading-relaxed text-mountain-800" />
        <Photo src="photo:song-kul-camp" alt="" sizes="(min-width:1024px) 50vw, 100vw" className="aspect-[4/3] w-full rounded-xl" />
      </div>
      <section className="bg-sand-50 py-16" aria-labelledby="values">
        <div className="container-site">
          <h2 id="values" className="h-display text-3xl">{t.about.values}</h2>
          <ul className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {home.why.map((w, i) => (
              <li key={i} className="border-t border-sand-300 pt-5">
                <h3 className="font-display text-xl font-medium text-mountain-900">{L(w.title)}</h3>
                <p className="mt-2 text-sm leading-relaxed text-mountain-700">{L(w.body)}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <div className="container-site grid gap-10 py-16 md:grid-cols-2">
        <section aria-labelledby="company">
          <h2 id="company" className="text-lg font-semibold text-mountain-900">{t.about.company}</h2>
          <Paragraphs text={L(about.company)} className="mt-3 text-sm leading-relaxed text-mountain-700" />
        </section>
        <section aria-labelledby="get">
          <h2 id="get" className="text-lg font-semibold text-mountain-900">{t.about.contact}</h2>
          <MessengerButtons contact={contact} className="mt-4" />
        </section>
      </div>
    </>
  );
}

export function Contacts() {
  const { t, L, site } = useSite();
  const { contact, social } = site.settings;
  useSeo(t.contacts.title, t.contacts.sub);
  const links = contactLinks(contact);
  const socials = Object.entries(social).filter(([, url]) => /^https?:\/\//.test(url));
  const Row = ({ icon: Icon, label, children }) => (
    <div className="flex gap-4 border-t border-sand-200 py-5">
      <Icon size={20} className="mt-0.5 shrink-0 text-forest-600" aria-hidden="true" />
      <div>
        <dt className="text-sm font-semibold text-mountain-600">{label}</dt>
        <dd className="mt-1 text-lg text-mountain-900">{children}</dd>
      </div>
    </div>
  );
  return (
    <>
      <PageHeader title={t.contacts.title} sub={t.contacts.sub} crumbs={[{ to: "/", label: t.nav.home }, { label: t.nav.contacts }]} />
      <div className="container-site grid gap-12 py-14 lg:grid-cols-2">
        <dl>
          {links.phone && <Row icon={Phone} label={t.contacts.phone}><a href={links.phone} className="hover:underline">{contact.phone}</a></Row>}
          {(links.whatsapp || links.telegram) && (
            <Row icon={MessageCircle} label={t.contacts.messengers}>
              <span className="flex flex-col gap-1">
                {links.whatsapp && <a href={links.whatsapp} target="_blank" rel="noopener noreferrer" className="hover:underline">WhatsApp</a>}
                {links.telegram && <a href={links.telegram} target="_blank" rel="noopener noreferrer" className="hover:underline"><Send size={14} className="mr-1 inline" aria-hidden="true" />@{contact.telegram}</a>}
              </span>
            </Row>
          )}
          {links.email && <Row icon={Mail} label={t.contacts.email}><a href={links.email} className="hover:underline">{contact.email}</a></Row>}
          {L(contact.address) && <Row icon={MapPin} label={t.contacts.address}>{L(contact.address)}</Row>}
          {L(contact.hours) && <Row icon={Clock} label={t.contacts.hours}>{L(contact.hours)}</Row>}
          {socials.length > 0 && (
            <Row icon={Send} label={t.contacts.social}>
              <span className="flex flex-wrap gap-4">
                {socials.map(([n, url]) => <a key={n} href={url} target="_blank" rel="noopener noreferrer" className="capitalize hover:underline">{n}</a>)}
              </span>
            </Row>
          )}
        </dl>
        <div className="space-y-6">
          <div className="rounded-xl bg-forest-800 p-6 text-forest-50">
            <h2 className="font-display text-2xl font-medium text-ivory">{t.home.contactTitle}</h2>
            <p className="mt-2 text-sm text-forest-100">{t.home.contactSub}</p>
            <MessengerButtons contact={contact} className="mt-5" />
          </div>
          {L(contact.emergency) && (
            <div className="flex gap-3 rounded-xl border border-clay-100 bg-clay-50 p-5">
              <ShieldAlert size={20} className="mt-0.5 shrink-0 text-clay-600" aria-hidden="true" />
              <div>
                <h2 className="font-semibold text-clay-700">{t.contacts.emergency}</h2>
                <p className="mt-1 text-sm text-clay-700">{L(contact.emergency)}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

const POLICY_KEYS = ["cancellation", "payment", "terms", "privacy"];

export function Policy() {
  const { key } = useParams();
  const { t, L, site } = useSite();
  const valid = POLICY_KEYS.includes(key);
  useSeo(valid ? t.policy.titles[key] : null);
  if (!valid) return <NotFound />;
  return (
    <>
      <PageHeader title={t.policy.titles[key]} crumbs={[{ to: "/", label: t.nav.home }, { label: t.policy.titles[key] }]} />
      <div className="container-site grid gap-12 py-14 lg:grid-cols-4">
        <nav aria-label={t.footer.policies} className="lg:order-2">
          <ul className="space-y-1 text-sm">
            {POLICY_KEYS.map((k) => (
              <li key={k}>
                <Link to={`/policies/${k}`} aria-current={k === key ? "page" : undefined} className={`block rounded-md px-3 py-2 ${k === key ? "bg-sand-100 font-semibold text-mountain-900" : "text-mountain-700 hover:bg-sand-50"}`}>
                  {t.policy.titles[k]}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="max-w-3xl lg:col-span-3">
          {key === "cancellation" && (
            <div className="mb-8 rounded-xl border border-sand-200 bg-white p-5">
              <RefundTable tiers={site.settings.refundTiers} />
            </div>
          )}
          <Paragraphs text={L(site.settings.policies[key])} className="text-base leading-relaxed text-mountain-800" />
        </div>
      </div>
    </>
  );
}

export function PhotoCredits() {
  const { t, site } = useSite();
  useSeo(t.credits.title, t.credits.sub);
  return (
    <>
      <PageHeader title={t.credits.title} sub={t.credits.sub} crumbs={[{ to: "/", label: t.nav.home }, { label: t.credits.title }]} />
      <div className="container-site py-12">
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Object.entries(site.photoCredits).map(([id, c]) => (
            <li key={id} className="overflow-hidden rounded-xl border border-sand-200 bg-white">
              <Photo src={`photo:${id}`} alt={c.title} sizes="(min-width:1024px) 33vw, 50vw" className="aspect-[3/2] w-full" />
              <div className="p-4 text-sm">
                <p className="font-semibold text-mountain-900">{c.title.replace(/\.(jpe?g)$/i, "")}</p>
                <p className="mt-1 text-mountain-700">{c.author}</p>
                <p className="mt-1">
                  <a href={c.licenseUrl} target="_blank" rel="noopener noreferrer license" className="text-mountain-700 underline underline-offset-2">{c.license}</a>
                  {" · "}
                  <a href={c.source} target="_blank" rel="noopener noreferrer" className="text-mountain-700 underline underline-offset-2">{t.credits.source}</a>
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
