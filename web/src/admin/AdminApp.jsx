import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Link, Navigate, NavLink, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { CalendarRange, ExternalLink, FileText, HelpCircle, LayoutDashboard, Loader2, LogOut, Mail, MapPinned, Map, Menu, MessageSquareQuote, Settings, Tags, X } from "lucide-react";
import { api } from "../lib/api.js";
import { AdminUiProvider, Loading, SESSION_EXPIRED } from "./ui.jsx";
import Dashboard from "./Dashboard.jsx";
import { ToursList, TourEdit } from "./Tours.jsx";
import { BookingsList, BookingDetail } from "./Bookings.jsx";
import { Destinations, Categories, Testimonials, Faqs, Emails } from "./Catalog.jsx";
import Content from "./Content.jsx";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

function Login({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    document.title = "Вход — Админ-панель";
  }, []);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const out = await api("/admin/login", { method: "POST", body: { email, password } });
      onLogin(out.user);
    } catch (err) {
      setError(err.status === 400 ? "Введите email и пароль." : err.message === "network" ? "Нет соединения с сервером." : err.message);
      setBusy(false);
    }
  };
  return (
    <div className="flex min-h-screen items-center justify-center bg-mountain-950 px-4">
      <form onSubmit={submit} className="w-full max-w-sm rounded-xl bg-white p-7 shadow-xl" noValidate>
        <div className="flex items-center gap-2.5">
          <img src="/favicon.svg" alt="" width="36" height="36" />
          <div>
            <p className="font-display text-xl font-medium text-mountain-900">Travel Horizon</p>
            <p className="text-xs text-mountain-600">Панель менеджера</p>
          </div>
        </div>
        <h1 className="mt-6 text-xl font-bold text-mountain-900">Вход</h1>
        <div className="mt-5 space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-mountain-900">Email</span>
            <input type="email" className="field-input" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-mountain-900">Пароль</span>
            <input type="password" className="field-input" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </label>
        </div>
        {error && (
          <p className="mt-4 rounded-lg bg-clay-50 p-3 text-sm text-clay-700" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="btn-primary mt-6 w-full" disabled={busy}>
          {busy && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
          Войти
        </button>
        <p className="mt-5 text-center text-xs text-mountain-600">
          <Link to="/" className="underline">← На сайт</Link>
        </p>
      </form>
    </div>
  );
}

const NAV = [
  ["/admin", "Обзор", LayoutDashboard, true],
  ["/admin/bookings", "Бронирования", CalendarRange],
  ["/admin/tours", "Туры и даты", Map],
  ["/admin/destinations", "Направления", MapPinned],
  ["/admin/categories", "Категории", Tags],
  ["/admin/testimonials", "Отзывы", MessageSquareQuote],
  ["/admin/faq", "Вопросы (FAQ)", HelpCircle],
  ["/admin/content", "Контент и контакты", Settings],
  ["/admin/emails", "Журнал писем", Mail],
];

function Shell({ children }) {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  useEffect(() => setOpen(false), [loc.pathname]);
  const nav = (
    <nav aria-label="Разделы админ-панели" className="flex flex-1 flex-col">
      <ul className="space-y-0.5">
        {NAV.map(([to, label, Icon, end]) => (
          <li key={to}>
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${isActive ? "bg-white/10 text-white" : "text-mountain-200 hover:bg-white/5 hover:text-white"}`}
            >
              <Icon size={18} aria-hidden="true" />
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
      <div className="mt-auto space-y-1 border-t border-white/10 pt-4 text-sm">
        <a href="/" target="_blank" rel="noopener" className="flex items-center gap-3 rounded-lg px-3 py-2 text-mountain-200 hover:text-white">
          <ExternalLink size={17} aria-hidden="true" /> Открыть сайт
        </a>
        <p className="truncate px-3 pt-2 text-xs text-mountain-300" title={user.email}>{user.name} · {user.email}</p>
        <button type="button" onClick={logout} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-mountain-200 hover:text-white">
          <LogOut size={17} aria-hidden="true" /> Выйти
        </button>
      </div>
    </nav>
  );
  return (
    <div className="min-h-screen bg-sand-50 lg:flex">
      <a href="#admin-main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-white focus:px-4 focus:py-2">
        К содержимому
      </a>
      <aside className="hidden w-64 shrink-0 flex-col bg-mountain-950 p-4 lg:sticky lg:top-0 lg:flex lg:h-screen">
        <Link to="/admin" className="mb-6 flex items-center gap-2.5 px-3 py-2">
          <img src="/favicon.svg" alt="" width="30" height="30" />
          <span className="font-display text-lg text-ivory">Менеджер</span>
        </Link>
        {nav}
      </aside>
      <div className="sticky top-0 z-30 flex items-center justify-between bg-mountain-950 px-4 py-3 lg:hidden">
        <Link to="/admin" className="flex items-center gap-2 text-ivory">
          <img src="/favicon.svg" alt="" width="28" height="28" />
          <span className="font-display">Менеджер</span>
        </Link>
        <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-controls="admin-mobile-nav" aria-label={open ? "Закрыть меню" : "Меню"} className="rounded-md p-2 text-white">
          {open ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
        </button>
      </div>
      {open && (
        <div id="admin-mobile-nav" className="flex flex-col bg-mountain-950 p-4 lg:hidden">
          {nav}
        </div>
      )}
      <main id="admin-main" className="min-w-0 flex-1">
        {children}
      </main>
    </div>
  );
}

export default function AdminApp() {
  const [state, setState] = useState({ loading: true, user: null, integrations: null });
  const navigate = useNavigate();
  const loc = useLocation();

  useEffect(() => {
    document.documentElement.lang = "ru";
    api("/admin/me")
      .then((r) => setState({ loading: false, user: r.user, integrations: r.integrations || null }))
      .catch(() => setState({ loading: false, user: null, integrations: null }));
  }, []);

  const logout = useCallback(async () => {
    try {
      await api("/admin/logout", { method: "POST" });
    } finally {
      setState({ loading: false, user: null, integrations: null });
      navigate("/admin/login");
    }
  }, [navigate]);

  // An expired session (any 401 from an admin request) sends the manager back to the login page.
  useEffect(() => {
    const onExpired = () => setState({ loading: false, user: null, integrations: null });
    window.addEventListener(SESSION_EXPIRED, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED, onExpired);
  }, []);

  if (state.loading) return <Loading />;

  if (!state.user) {
    return (
      <Routes>
        <Route
          path="login"
          element={
            <Login
              onLogin={(user) => {
                api("/admin/me").then((r) => setState({ loading: false, user, integrations: r.integrations }));
                navigate(loc.state?.from || "/admin", { replace: true });
              }}
            />
          }
        />
        <Route path="*" element={<Navigate to="/admin/login" replace state={{ from: loc.pathname }} />} />
      </Routes>
    );
  }

  return (
    <AuthContext.Provider value={{ user: state.user, integrations: state.integrations, logout }}>
      <AdminUiProvider>
        <Shell>
          <Routes>
            <Route index element={<Dashboard />} />
            <Route path="login" element={<Navigate to="/admin" replace />} />
            <Route path="tours" element={<ToursList />} />
            <Route path="tours/new" element={<TourEdit />} />
            <Route path="tours/:id" element={<TourEdit />} />
            <Route path="bookings" element={<BookingsList />} />
            <Route path="bookings/:id" element={<BookingDetail />} />
            <Route path="destinations" element={<Destinations />} />
            <Route path="categories" element={<Categories />} />
            <Route path="testimonials" element={<Testimonials />} />
            <Route path="faq" element={<Faqs />} />
            <Route path="content" element={<Content />} />
            <Route path="emails" element={<Emails />} />
            <Route path="*" element={<div className="p-8"><FileText aria-hidden="true" /> Раздел не найден. <Link to="/admin" className="underline">Обзор</Link></div>} />
          </Routes>
        </Shell>
      </AdminUiProvider>
    </AuthContext.Provider>
  );
}
