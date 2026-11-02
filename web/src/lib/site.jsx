import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api } from "./api.js";
import { DICT } from "./dictionary.js";
import { pick } from "./format.js";

const SiteContext = createContext(null);

function initialLang() {
  try {
    const q = new URLSearchParams(window.location.search).get("lang");
    if (q === "ru" || q === "en") return q;
    const saved = window.localStorage.getItem("nb-lang");
    if (saved === "ru" || saved === "en") return saved;
  } catch {
    /* storage blocked: fall through to the browser language */
  }
  return (navigator.language || "").toLowerCase().startsWith("ru") ? "ru" : "en";
}

// The ad source (utm_source) is remembered for the visit so it can be attached to a booking.
function rememberSource() {
  try {
    const s = new URLSearchParams(window.location.search).get("utm_source");
    if (s) window.sessionStorage.setItem("nb-source", s.toLowerCase());
  } catch {
    /* ignore */
  }
}

export function SiteProvider({ children }) {
  const [lang, setLangState] = useState(initialLang);
  const [site, setSite] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(() => {
    setError(null);
    api("/site")
      .then(setSite)
      .catch(setError);
  }, []);

  useEffect(() => {
    rememberSource();
    load();
  }, [load]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((l) => {
    setLangState(l);
    try {
      window.localStorage.setItem("nb-lang", l);
    } catch {
      /* the choice still applies to this visit */
    }
  }, []);

  const value = useMemo(
    () => ({ lang, setLang, t: DICT[lang], L: (obj) => pick(obj, lang), site, siteError: error, reloadSite: load, setSite }),
    [lang, setLang, site, error, load]
  );
  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
}

export const useSite = () => useContext(SiteContext);

export function bookingSource() {
  try {
    return window.sessionStorage.getItem("nb-source") || "";
  } catch {
    return "";
  }
}

/** Sets the document title and description for client-side navigation (the server sets them on first load). */
export function useSeo(title, description) {
  const { site } = useSite();
  const name = site?.settings.site.name || "Travel Horizon";
  useEffect(() => {
    document.title = title ? `${title} — ${name}` : name;
    if (description) {
      let m = document.querySelector('meta[name="description"]');
      if (!m) {
        m = document.createElement("meta");
        m.name = "description";
        document.head.appendChild(m);
      }
      m.content = description;
    }
  }, [title, description, name]);
}
