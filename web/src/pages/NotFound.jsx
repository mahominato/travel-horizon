import { Link } from "react-router-dom";
import { useSite, useSeo } from "../lib/site.jsx";

export default function NotFound() {
  const { t } = useSite();
  useSeo(t.notFound.title);
  return (
    <div className="container-site py-24 text-center">
      <p className="eyebrow">404</p>
      <h1 className="h-display mt-3 text-4xl">{t.notFound.title}</h1>
      <p className="mx-auto mt-4 max-w-md text-mountain-700">{t.notFound.body}</p>
      <div className="mt-8 flex justify-center gap-3">
        <Link to="/" className="btn-secondary">{t.notFound.home}</Link>
        <Link to="/tours" className="btn-primary">{t.nav.tours}</Link>
      </div>
    </div>
  );
}
