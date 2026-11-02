import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, ArrowDown, ArrowUp, CheckCircle2, ImagePlus, Loader2, Upload, X } from "lucide-react";
import Photo from "../components/Photo.jsx";
import { api } from "../lib/api.js";

/* ------------------------------------------------------------------ */
/* Notifications and confirmations                                     */
/* ------------------------------------------------------------------ */

const AdminUiContext = createContext(null);
export const useAdminUi = () => useContext(AdminUiContext);

export function AdminUiProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [confirmState, setConfirmState] = useState(null);

  const notify = useCallback((message, tone = "success") => {
    const id = Math.random().toString(36).slice(2);
    setToasts((list) => [...list, { id, message, tone }]);
    setTimeout(() => setToasts((list) => list.filter((x) => x.id !== id)), tone === "error" ? 7000 : 4000);
  }, []);

  const confirm = useCallback((opts) => new Promise((resolve) => setConfirmState({ ...opts, resolve })), []);

  const value = useMemo(() => ({ notify, confirm }), [notify, confirm]);
  return (
    <AdminUiContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-[min(24rem,calc(100%-2rem))] flex-col gap-2" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} role={t.tone === "error" ? "alert" : "status"} className={`pointer-events-auto flex items-start gap-2 rounded-lg px-4 py-3 text-sm shadow-lg ${t.tone === "error" ? "bg-clay-700 text-white" : "bg-mountain-900 text-white"}`}>
            {t.tone === "error" ? <AlertTriangle size={17} className="mt-0.5 shrink-0" aria-hidden="true" /> : <CheckCircle2 size={17} className="mt-0.5 shrink-0" aria-hidden="true" />}
            <span className="flex-1">{t.message}</span>
            <button type="button" aria-label="Закрыть" onClick={() => setToasts((l) => l.filter((x) => x.id !== t.id))} className="-mr-1 rounded p-0.5 hover:bg-white/10">
              <X size={15} aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
      {confirmState && (
        <ConfirmDialog
          {...confirmState}
          onClose={(ok) => {
            confirmState.resolve(ok);
            setConfirmState(null);
          }}
        />
      )}
    </AdminUiContext.Provider>
  );
}

export function Dialog({ title, children, onClose, wide = false }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    return () => d.open && d.close();
  }, []);
  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby="dlg-title" className={`w-[calc(100%-2rem)] rounded-xl p-0 backdrop:bg-mountain-950/60 ${wide ? "max-w-3xl" : "max-w-lg"}`}>
      <div className="flex items-center justify-between border-b border-sand-200 px-6 py-4">
        <h2 id="dlg-title" className="text-lg font-semibold text-mountain-900">{title}</h2>
        <button type="button" onClick={onClose} aria-label="Закрыть" className="rounded-md p-1.5 text-mountain-600 hover:bg-sand-100">
          <X size={18} aria-hidden="true" />
        </button>
      </div>
      <div className="max-h-[75vh] overflow-y-auto px-6 py-5">{children}</div>
    </dialog>
  );
}

function ConfirmDialog({ title, body, confirmLabel = "Подтвердить", danger = false, onClose }) {
  return (
    <Dialog title={title} onClose={() => onClose(false)}>
      {body && <div className="text-sm leading-relaxed text-mountain-700">{body}</div>}
      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button type="button" className="btn-secondary" onClick={() => onClose(false)} autoFocus>
          Отмена
        </button>
        <button type="button" className={danger ? "btn bg-clay-600 text-white hover:bg-clay-700" : "btn-primary"} onClick={() => onClose(true)}>
          {confirmLabel}
        </button>
      </div>
    </Dialog>
  );
}

export const SESSION_EXPIRED = "nb-admin-session-expired";

/**
 * Runs an API call and shows a toast for success or failure.
 * Resolves to { ok, data, fields } and never rejects, so callers only branch on ok.
 */
export function useAction() {
  const { notify } = useAdminUi();
  const [busy, setBusy] = useState(false);
  const run = useCallback(
    async (fn, success) => {
      setBusy(true);
      try {
        const data = await fn();
        if (success) notify(success);
        return { ok: true, data };
      } catch (e) {
        if (e.status === 401) window.dispatchEvent(new Event(SESSION_EXPIRED));
        notify(e.message === "network" ? "Нет соединения с сервером." : e.message || "Ошибка", "error");
        return { ok: false, fields: e.fields || {} };
      } finally {
        setBusy(false);
      }
    },
    [notify]
  );
  return [run, busy];
}

/* ------------------------------------------------------------------ */
/* Page structure                                                      */
/* ------------------------------------------------------------------ */

export function AdminPage({ title, sub, actions, children }) {
  useEffect(() => {
    document.title = `${title} — Админ-панель`;
  }, [title]);
  return (
    <div className="px-4 py-6 sm:px-8 sm:py-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-mountain-900">{title}</h1>
          {sub && <p className="mt-1 text-sm text-mountain-600">{sub}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      <div className="mt-6">{children}</div>
    </div>
  );
}

export function Panel({ title, actions, children, className = "" }) {
  return (
    <section className={`rounded-xl border border-sand-200 bg-white ${className}`}>
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sand-100 px-5 py-3.5">
          {title && <h2 className="font-semibold text-mountain-900">{title}</h2>}
          {actions}
        </div>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function Loading() {
  return (
    <div className="flex items-center gap-2 py-12 text-mountain-600" role="status">
      <Loader2 size={18} className="animate-spin" aria-hidden="true" /> Загрузка…
    </div>
  );
}

export function LoadError({ error, onRetry }) {
  useEffect(() => {
    if (error?.status === 401) window.dispatchEvent(new Event(SESSION_EXPIRED));
  }, [error]);
  return (
    <div className="rounded-lg border border-clay-100 bg-clay-50 p-5 text-sm text-clay-700" role="alert">
      {error?.message === "network" ? "Нет соединения с сервером." : error?.message || "Не удалось загрузить данные."}
      {onRetry && (
        <button type="button" onClick={onRetry} className="ml-3 font-semibold underline">
          Повторить
        </button>
      )}
    </div>
  );
}

export function Empty({ children, action }) {
  return (
    <div className="rounded-xl border border-dashed border-sand-300 px-6 py-10 text-center text-sm text-mountain-600">
      {children}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Statuses                                                            */
/* ------------------------------------------------------------------ */

export const BOOKING_STATUS = {
  pending: ["Ожидает подтверждения", "bg-sand-100 text-sand-600"],
  confirmed: ["Подтверждено", "bg-forest-100 text-forest-800"],
  waitlist: ["Лист ожидания", "bg-mountain-100 text-mountain-800"],
  cancelled: ["Отменено", "bg-slate-100 text-slate-600"],
  rejected: ["Отклонено", "bg-clay-50 text-clay-700"],
};
export const PAYMENT_STATUS = {
  unpaid: ["Не оплачено", "bg-slate-100 text-slate-600"],
  partially_paid: ["Частично оплачено", "bg-sand-100 text-sand-600"],
  paid: ["Оплачено", "bg-forest-100 text-forest-800"],
  refund_pending: ["Нужен возврат", "bg-clay-100 text-clay-700"],
  partially_refunded: ["Частичный возврат", "bg-mountain-100 text-mountain-800"],
  refunded: ["Возвращено", "bg-mountain-100 text-mountain-800"],
};
export const DEPARTURE_STATE = {
  available: ["Открыт", "bg-forest-100 text-forest-800"],
  full: ["Мест нет", "bg-sand-100 text-sand-600"],
  closed: ["Закрыт", "bg-slate-100 text-slate-600"],
  cancelled: ["Отменён", "bg-clay-50 text-clay-700"],
  past: ["Прошёл", "bg-slate-100 text-slate-500"],
};
export const OPTION = { full: "Полная оплата", deposit: "Предоплата", callback: "Звонок менеджера" };
export const METHOD = {
  bank_transfer: "Банковский перевод",
  cash: "Наличные",
  card_terminal: "Карта (терминал)",
  payment_link: "Ссылка на оплату",
  demo: "Демо-оплата",
  original: "Тем же способом",
  other: "Другое",
};

export function Badge({ map, value }) {
  const [label, tone] = map[value] || [value, "bg-slate-100 text-slate-600"];
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${tone}`}>{label}</span>;
}

/* ------------------------------------------------------------------ */
/* Form fields                                                         */
/* ------------------------------------------------------------------ */

let idSeq = 0;
const useFieldId = () => useRef(`f${++idSeq}`).current;

export function Field({ label, hint, error, children, id }) {
  return (
    <div>
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-mountain-900">
          {label}
        </label>
      )}
      {children}
      {error ? (
        <p className="mt-1 text-sm text-clay-700">{error}</p>
      ) : hint ? (
        <p className="mt-1 text-xs text-mountain-600">{hint}</p>
      ) : null}
    </div>
  );
}

export function TextInput({ label, hint, error, value, onChange, multiline, rows = 3, ...rest }) {
  const id = useFieldId();
  const Tag = multiline ? "textarea" : "input";
  return (
    <Field label={label} hint={hint} error={error} id={id}>
      <Tag id={id} className="field-input" value={value ?? ""} onChange={(e) => onChange(e.target.value)} aria-invalid={!!error} rows={multiline ? rows : undefined} {...rest} />
    </Field>
  );
}

export function SelectInput({ label, hint, error, value, onChange, options, ...rest }) {
  const id = useFieldId();
  return (
    <Field label={label} hint={hint} error={error} id={id}>
      <select id={id} className="field-input" value={value ?? ""} onChange={(e) => onChange(e.target.value)} aria-invalid={!!error} {...rest}>
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </Field>
  );
}

export function Toggle({ label, checked, onChange, hint }) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input type="checkbox" checked={!!checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-forest-700" />
      <span>
        <span className="block text-sm font-semibold text-mountain-900">{label}</span>
        {hint && <span className="block text-xs text-mountain-600">{hint}</span>}
      </span>
    </label>
  );
}

/** Text in English and Russian side by side. */
export function I18nInput({ label, hint, value, onChange, errors = {}, name, multiline, rows = 3 }) {
  const v = value || {};
  const err = errors[name];
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-semibold text-mountain-900">{label}</legend>
      <div className="grid gap-3 md:grid-cols-2">
        {["en", "ru"].map((l) => {
          const Tag = multiline ? "textarea" : "input";
          return (
            <label key={l} className="block">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-mountain-500">{l === "en" ? "English" : "Русский"}</span>
              <Tag
                className="field-input"
                lang={l}
                rows={multiline ? rows : undefined}
                value={v[l] || ""}
                onChange={(e) => onChange({ ...v, [l]: e.target.value })}
                aria-invalid={!!(err || errors[`${name}.${l}`])}
              />
            </label>
          );
        })}
      </div>
      {err || errors[`${name}.en`] || errors[`${name}.ru`] ? (
        <p className="mt-1 text-sm text-clay-700">{translateError(err || errors[`${name}.en`] || errors[`${name}.ru`])}</p>
      ) : hint ? (
        <p className="mt-1 text-xs text-mountain-600">{hint}</p>
      ) : null}
    </fieldset>
  );
}

/** Lists in two languages, one item per line. */
export function I18nList({ label, hint, value, onChange }) {
  const v = value || { en: [], ru: [] };
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-semibold text-mountain-900">{label}</legend>
      <div className="grid gap-3 md:grid-cols-2">
        {["en", "ru"].map((l) => (
          <label key={l} className="block">
            <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-mountain-500">{l === "en" ? "English" : "Русский"}</span>
            <textarea className="field-input" rows={6} lang={l} value={(v[l] || []).join("\n")} onChange={(e) => onChange({ ...v, [l]: e.target.value.split("\n") })} />
          </label>
        ))}
      </div>
      <p className="mt-1 text-xs text-mountain-600">{hint || "Один пункт на строку."}</p>
    </fieldset>
  );
}

export function translateError(e) {
  if (!e) return "";
  const map = {
    required: "Обязательное поле",
    "invalid email": "Неверный email",
    "invalid image": "Неверное изображение",
    "must be a whole number": "Введите целое число",
    "use lowercase latin letters, digits and hyphens": "Только строчные латинские буквы, цифры и дефисы",
    "a cover photo is required to publish": "Для публикации нужна обложка",
    "this address is already used by another tour": "Этот адрес уже занят другим туром",
    "this address is already used": "Этот адрес уже занят",
    "must be in the future": "Дата должна быть в будущем",
    "must be on or after the start date": "Не раньше даты начала",
    "must be before the start date": "Должна быть до даты начала",
  };
  if (map[e]) return map[e];
  const m = /^must be between (\S+) and (\S+)$/.exec(e);
  if (m) return `Значение от ${m[1]} до ${m[2]}`;
  const mx = /^max (\d+) characters$/.exec(e);
  if (mx) return `Не больше ${mx[1]} символов`;
  return e;
}

/* ------------------------------------------------------------------ */
/* Photos                                                              */
/* ------------------------------------------------------------------ */

export function ImagePicker({ label, value, onChange, error }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      {label && <p className="mb-1.5 text-sm font-semibold text-mountain-900">{label}</p>}
      <div className="flex items-center gap-3">
        <Photo src={value} alt="" sizes="160px" className="h-20 w-32 shrink-0 rounded-lg border border-sand-200" />
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-secondary min-h-9 px-3 py-1.5" onClick={() => setOpen(true)}>
            <ImagePlus size={16} aria-hidden="true" />
            {value ? "Заменить" : "Выбрать фото"}
          </button>
          {value && (
            <button type="button" className="btn-ghost min-h-9 px-3 py-1.5 text-clay-700" onClick={() => onChange(null)}>
              Убрать
            </button>
          )}
        </div>
      </div>
      {error && <p className="mt-1 text-sm text-clay-700">{translateError(error)}</p>}
      {open && (
        <PhotoLibrary
          onClose={() => setOpen(false)}
          onPick={(id) => {
            onChange(id);
            setOpen(false);
          }}
        />
      )}
    </div>
  );
}

export function PhotoLibrary({ onPick, onClose }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [uploading, setUploading] = useState(false);
  const { notify } = useAdminUi();
  const load = useCallback(() => {
    api("/admin/photos").then(setData).catch(setError);
  }, []);
  useEffect(load, [load]);

  const upload = async (file) => {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return notify("Только JPEG, PNG или WebP.", "error");
    if (file.size > 8 * 1024 * 1024) return notify("Файл больше 8 МБ.", "error");
    setUploading(true);
    const fd = new FormData();
    fd.append("file", file);
    try {
      const out = await api("/admin/uploads", { method: "POST", body: fd });
      notify("Фото загружено");
      onPick(out.url);
    } catch (e) {
      notify(e.message, "error");
    } finally {
      setUploading(false);
    }
  };

  return (
    <Dialog title="Фотографии" onClose={onClose} wide>
      <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-sand-300 px-4 py-6 text-sm font-semibold text-mountain-800 hover:border-mountain-400">
        {uploading ? <Loader2 size={18} className="animate-spin" aria-hidden="true" /> : <Upload size={18} aria-hidden="true" />}
        Загрузить своё фото (JPEG, PNG, WebP, до 8 МБ)
        <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => upload(e.target.files?.[0])} disabled={uploading} />
      </label>
      {error && <LoadError error={error} onRetry={load} />}
      {!data && !error && <Loading />}
      {data && (
        <>
          {data.uploads.length > 0 && (
            <>
              <h3 className="mt-6 text-sm font-semibold text-mountain-900">Загруженные</h3>
              <ul className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {data.uploads.map((p) => (
                  <li key={p.id}>
                    <button type="button" onClick={() => onPick(p.id)} className="block w-full overflow-hidden rounded-lg border border-sand-200 hover:ring-2 hover:ring-forest-600">
                      <Photo src={p.id} alt="" sizes="200px" className="aspect-[4/3] w-full" />
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
          <h3 className="mt-6 text-sm font-semibold text-mountain-900">Библиотека (Wikimedia Commons)</h3>
          <ul className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {data.library.map((p) => (
              <li key={p.id}>
                <button type="button" onClick={() => onPick(p.id)} className="block w-full overflow-hidden rounded-lg border border-sand-200 text-left hover:ring-2 hover:ring-forest-600">
                  <Photo src={p.id} alt="" sizes="200px" className="aspect-[4/3] w-full" />
                  <span className="block truncate px-2 py-1 text-xs text-mountain-700">{p.title}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </Dialog>
  );
}

/* ------------------------------------------------------------------ */
/* Sortable table                                                      */
/* ------------------------------------------------------------------ */

export function DataTable({ columns, rows, rowKey = (r) => r.id, onRowClick, initialSort, empty = "Нет данных" }) {
  const [sort, setSort] = useState(initialSort || null);
  const sorted = useMemo(() => {
    if (!sort) return rows;
    const col = columns.find((c) => c.key === sort.key);
    if (!col?.sortValue) return rows;
    return [...rows].sort((a, b) => {
      const x = col.sortValue(a);
      const y = col.sortValue(b);
      const r = x < y ? -1 : x > y ? 1 : 0;
      return sort.dir === "asc" ? r : -r;
    });
  }, [rows, sort, columns]);

  if (!rows.length) return <Empty>{empty}</Empty>;
  return (
    <div className="overflow-x-auto rounded-xl border border-sand-200 bg-white">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="border-b border-sand-200 bg-sand-50 text-xs uppercase tracking-wider text-mountain-600">
          <tr>
            {columns.map((c) => (
              <th key={c.key} scope="col" className={`px-4 py-3 font-semibold ${c.align === "right" ? "text-right" : ""}`} aria-sort={sort?.key === c.key ? (sort.dir === "asc" ? "ascending" : "descending") : undefined}>
                {c.sortValue ? (
                  <button
                    type="button"
                    onClick={() => setSort((s) => ({ key: c.key, dir: s?.key === c.key && s.dir === "asc" ? "desc" : "asc" }))}
                    className="inline-flex items-center gap-1 uppercase hover:text-mountain-900"
                  >
                    {c.label}
                    {sort?.key === c.key && (sort.dir === "asc" ? <ArrowUp size={13} aria-hidden="true" /> : <ArrowDown size={13} aria-hidden="true" />)}
                  </button>
                ) : (
                  c.label
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-sand-100">
          {sorted.map((r) => (
            <tr key={rowKey(r)} className={onRowClick ? "cursor-pointer hover:bg-sand-50" : ""} onClick={onRowClick ? () => onRowClick(r) : undefined}>
              {columns.map((c) => (
                <td key={c.key} className={`px-4 py-3 align-top ${c.align === "right" ? "num text-right" : ""}`}>
                  {c.render ? c.render(r) : r[c.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export const usd = (n) => `$${Number(n || 0).toLocaleString("ru-RU")}`;
export const ruDate = (iso) => (iso ? new Date(iso + "T00:00:00").toLocaleDateString("ru-RU", { day: "numeric", month: "short", year: "numeric" }) : "—");
export const ruDateTime = (s) => (s ? new Date(s.replace(" ", "T") + "Z").toLocaleString("ru-RU", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "—");
export const ru = (obj) => (obj && (obj.ru || obj.en)) || "";
