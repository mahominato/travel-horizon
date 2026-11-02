import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { ArrowDown, ArrowUp, Copy, Eye, Pencil, Plus, Save, Trash2 } from "lucide-react";
import Photo from "../components/Photo.jsx";
import { api, useApi } from "../lib/api.js";
import {
  AdminPage,
  Badge,
  DataTable,
  DEPARTURE_STATE,
  Dialog,
  I18nInput,
  I18nList,
  ImagePicker,
  LoadError,
  Loading,
  Panel,
  SelectInput,
  TextInput,
  Toggle,
  translateError,
  ru,
  ruDate,
  usd,
  useAction,
  useAdminUi,
} from "./ui.jsx";

const DIFFICULTY = [
  ["easy", "Лёгкий"],
  ["moderate", "Средний"],
  ["challenging", "Сложный"],
];
const LANGS = [
  ["en", "Английский"],
  ["ru", "Русский"],
  ["ky", "Кыргызский"],
  ["de", "Немецкий"],
  ["fr", "Французский"],
  ["zh", "Китайский"],
];

/* ------------------------------------------------------------------ */
/* List                                                                */
/* ------------------------------------------------------------------ */

export function ToursList() {
  const { data, error, loading, reload, setData } = useApi("/admin/tours");
  const [q, setQ] = useState("");
  const [run] = useAction();
  const { confirm } = useAdminUi();
  const navigate = useNavigate();

  const rows = useMemo(() => (data || []).filter((t) => !q || `${t.title.ru} ${t.title.en} ${t.slug}`.toLowerCase().includes(q.toLowerCase())), [data, q]);

  const toggle = async (t) => {
    const next = t.status === "published" ? "draft" : "published";
    const r = await run(() => api(`/admin/tours/${t.id}/status`, { method: "PATCH", body: { status: next } }), next === "published" ? "Тур опубликован" : "Тур снят с публикации");
    if (r.ok) setData((list) => list.map((x) => (x.id === t.id ? { ...x, status: next } : x)));
  };

  const remove = async (t) => {
    const ok = await confirm({ title: "Удалить тур?", body: `«${ru(t.title)}» и все его даты будут удалены без возможности восстановления. Туры с бронированиями удалить нельзя — снимите их с публикации.`, confirmLabel: "Удалить", danger: true });
    if (!ok) return;
    const r = await run(() => api(`/admin/tours/${t.id}`, { method: "DELETE" }), "Тур удалён");
    if (r.ok) setData((list) => list.filter((x) => x.id !== t.id));
  };

  const columns = [
    {
      key: "title",
      label: "Тур",
      sortValue: (t) => ru(t.title).toLowerCase(),
      render: (t) => (
        <div className="flex items-center gap-3">
          <Photo src={t.cover_image} alt="" sizes="96px" className="h-12 w-16 shrink-0 rounded-md" />
          <div className="min-w-0">
            <Link to={`/admin/tours/${t.id}`} className="block font-semibold text-mountain-900 hover:underline" onClick={(e) => e.stopPropagation()}>
              {ru(t.title)}
            </Link>
            <span className="text-xs text-mountain-600">/{t.slug}{t.featured ? " · на главной" : ""}</span>
          </div>
        </div>
      ),
    },
    { key: "days", label: "Дней", align: "right", sortValue: (t) => t.duration_days, render: (t) => t.duration_days },
    { key: "price", label: "Цена от", align: "right", sortValue: (t) => t.from_price, render: (t) => usd(t.from_price) },
    { key: "deps", label: "Выезды", align: "right", sortValue: (t) => t.departures_upcoming, render: (t) => `${t.departures_upcoming} · занято ${t.seats_booked}` },
    { key: "status", label: "Статус", sortValue: (t) => t.status, render: (t) => <Badge map={{ published: ["Опубликован", "bg-forest-100 text-forest-800"], draft: ["Черновик", "bg-slate-100 text-slate-600"] }} value={t.status} /> },
    {
      key: "actions",
      label: "",
      align: "right",
      render: (t) => (
        <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
          <button type="button" className="btn-ghost min-h-9 px-2.5 py-1 text-xs" onClick={() => toggle(t)}>
            {t.status === "published" ? "Снять" : "Опубликовать"}
          </button>
          <Link to={`/admin/tours/${t.id}`} className="rounded-md p-2 text-mountain-700 hover:bg-sand-100" aria-label={`Редактировать: ${ru(t.title)}`}>
            <Pencil size={16} aria-hidden="true" />
          </Link>
          <button type="button" className="rounded-md p-2 text-clay-700 hover:bg-clay-50" aria-label={`Удалить: ${ru(t.title)}`} onClick={() => remove(t)}>
            <Trash2 size={16} aria-hidden="true" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <AdminPage
      title="Туры и даты"
      sub="Нажмите на тур, чтобы изменить описание, цены, фото и даты выездов."
      actions={
        <Link to="/admin/tours/new" className="btn-primary">
          <Plus size={16} aria-hidden="true" /> Новый тур
        </Link>
      }
    >
      <div className="mb-4 max-w-sm">
        <label htmlFor="tour-q" className="sr-only">Поиск тура</label>
        <input id="tour-q" type="search" className="field-input" placeholder="Поиск по названию…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {loading && !data ? <Loading /> : error ? <LoadError error={error} onRetry={reload} /> : <DataTable columns={columns} rows={rows} onRowClick={(t) => navigate(`/admin/tours/${t.id}`)} empty="Туров пока нет." />}
    </AdminPage>
  );
}

/* ------------------------------------------------------------------ */
/* Editor                                                              */
/* ------------------------------------------------------------------ */

const EMPTY_TOUR = {
  slug: "",
  status: "draft",
  featured: false,
  destination_id: "",
  title: { en: "", ru: "" },
  summary: { en: "", ru: "" },
  description: { en: "", ru: "" },
  duration_days: 1,
  base_price: 100,
  difficulty: "easy",
  group_size: 12,
  languages: ["en", "ru"],
  altitude: "",
  season: { en: "", ru: "" },
  itinerary: [{ title: { en: "", ru: "" }, body: { en: "", ru: "" } }],
  included: { en: [], ru: [] },
  excluded: { en: [], ru: [] },
  what_to_bring: { en: [], ru: [] },
  accommodation: { en: "", ru: "" },
  meals: { en: "", ru: "" },
  transport: { en: "", ru: "" },
  meeting: { en: "", ru: "" },
  cover_image: null,
  gallery: [],
  sort: 0,
  category_ids: [],
};

const TABS = [
  ["main", "Основное"],
  ["program", "Программа"],
  ["terms", "Условия и детали"],
  ["photos", "Фото"],
  ["departures", "Даты выезда"],
];

const slugify = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

export function TourEdit() {
  const { id } = useParams();
  const isNew = !id;
  const navigate = useNavigate();
  const loc = useLocation();
  const [tab, setTab] = useState(loc.hash === "#departures" && !isNew ? "departures" : "main");
  const { data, error, loading, reload } = useApi(isNew ? null : `/admin/tours/${id}`, { skip: isNew });
  const meta = useApi("/admin/destinations");
  const cats = useApi("/admin/categories");
  const [form, setForm] = useState(isNew ? EMPTY_TOUR : null);
  const [errors, setErrors] = useState({});
  const [dirty, setDirty] = useState(false);
  const [run, busy] = useAction();

  useEffect(() => {
    if (loc.hash === "#departures" && !isNew) setTab("departures");
  }, [loc.hash, isNew]);

  useEffect(() => {
    if (data?.tour) {
      const t = data.tour;
      setForm({ ...t, destination_id: t.destination_id || "", altitude: t.altitude ?? "", featured: !!t.featured, category_ids: t.categories.map((c) => c.id) });
      setDirty(false);
    }
  }, [data]);

  useEffect(() => {
    if (!dirty) return undefined;
    const onUnload = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onUnload);
    return () => window.removeEventListener("beforeunload", onUnload);
  }, [dirty]);

  if (!isNew && loading && !form) return <AdminPage title="Тур"><Loading /></AdminPage>;
  if (!isNew && error) return <AdminPage title="Тур"><LoadError error={error} onRetry={reload} /></AdminPage>;
  if (!form) return <AdminPage title="Тур"><Loading /></AdminPage>;

  const set = (patch) => {
    setForm((f) => ({ ...f, ...patch }));
    setDirty(true);
  };
  const err = (k) => translateError(errors[k]);

  const save = async (e) => {
    e?.preventDefault();
    const body = { ...form, destination_id: form.destination_id ? Number(form.destination_id) : null, altitude: form.altitude === "" ? null : Number(form.altitude) };
    const r = await run(() => api(isNew ? "/admin/tours" : `/admin/tours/${id}`, { method: isNew ? "POST" : "PUT", body }), "Изменения сохранены");
    if (!r.ok) {
      setErrors(r.fields);
      const first = Object.keys(r.fields)[0] || "";
      if (/^(itinerary)/.test(first)) setTab("program");
      else if (/^(included|excluded|what_to_bring|accommodation|meals|transport|meeting)/.test(first)) setTab("terms");
      else if (/^(cover_image|gallery)/.test(first)) setTab("photos");
      else setTab("main");
      return;
    }
    setErrors({});
    setDirty(false);
    if (isNew) navigate(`/admin/tours/${r.data.id}`, { replace: true });
    else reload();
  };

  const tourTitle = isNew ? "Новый тур" : ru(form.title) || "Тур";
  const days = form.itinerary;
  const setDay = (i, patch) => set({ itinerary: days.map((d, j) => (j === i ? { ...d, ...patch } : d)) });
  const moveDay = (i, dir) => {
    const next = [...days];
    [next[i], next[i + dir]] = [next[i + dir], next[i]];
    set({ itinerary: next });
  };

  return (
    <AdminPage
      title={tourTitle}
      sub={isNew ? "Заполните основное и сохраните, затем добавьте даты выезда." : `Адрес на сайте: /tours/${form.slug}`}
      actions={
        <>
          {!isNew && form.status === "published" && (
            <a href={`/tours/${form.slug}`} target="_blank" rel="noopener" className="btn-secondary">
              <Eye size={16} aria-hidden="true" /> На сайте
            </a>
          )}
          {tab !== "departures" && (
            <button type="button" onClick={save} className="btn-primary" disabled={busy}>
              <Save size={16} aria-hidden="true" /> {busy ? "Сохранение…" : "Сохранить"}
            </button>
          )}
        </>
      }
    >
      <p className="-mt-2 mb-4 text-sm">
        <Link to="/admin/tours" className="text-mountain-700 hover:underline">← Все туры</Link>
        {dirty && <span className="ml-3 text-clay-700">Есть несохранённые изменения</span>}
      </p>
      <div role="tablist" aria-label="Разделы тура" className="mb-6 flex gap-1 overflow-x-auto border-b border-sand-200">
        {TABS.filter(([k]) => !(isNew && k === "departures")).map(([k, label]) => (
          <button
            key={k}
            type="button"
            role="tab"
            id={`tab-${k}`}
            aria-selected={tab === k}
            aria-controls={`panel-${k}`}
            onClick={() => setTab(k)}
            className={`whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-semibold ${tab === k ? "border-forest-700 text-mountain-900" : "border-transparent text-mountain-600 hover:text-mountain-900"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "departures" ? (
        <div role="tabpanel" id="panel-departures" aria-labelledby="tab-departures">
          <Departures tour={data.tour} departures={data.departures} reload={reload} />
        </div>
      ) : (
        <form onSubmit={save} noValidate role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="space-y-6">
          {tab === "main" && (
            <>
              <Panel title="Название и описание">
                <div className="space-y-5">
                  <I18nInput label="Название" name="title" value={form.title} errors={errors} onChange={(v) => set({ title: v, ...(isNew && !form.slug_touched ? { slug: slugify(v.en || "") } : {}) })} />
                  <TextInput label="Адрес страницы (slug)" hint="Латиница, цифры и дефисы. Например: song-kul-yurt-camp" value={form.slug} error={err("slug")} onChange={(v) => set({ slug: v, slug_touched: true })} />
                  <I18nInput label="Краткое описание (для карточки)" name="summary" value={form.summary} errors={errors} onChange={(v) => set({ summary: v })} multiline rows={3} />
                  <I18nInput label="Подробное описание" hint="Абзацы разделяйте пустой строкой." name="description" value={form.description} errors={errors} onChange={(v) => set({ description: v })} multiline rows={7} />
                </div>
              </Panel>
              <Panel title="Параметры">
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  <TextInput label="Длительность, дней" type="number" min={1} max={60} value={form.duration_days} error={err("duration_days")} onChange={(v) => set({ duration_days: v === "" ? "" : Number(v) })} />
                  <TextInput label="Базовая цена, $" hint="Цена по умолчанию для новых дат" type="number" min={0} value={form.base_price} error={err("base_price")} onChange={(v) => set({ base_price: v === "" ? "" : Number(v) })} />
                  <TextInput label="Размер группы" type="number" min={1} max={100} value={form.group_size} error={err("group_size")} onChange={(v) => set({ group_size: v === "" ? "" : Number(v) })} />
                  <SelectInput label="Сложность" value={form.difficulty} onChange={(v) => set({ difficulty: v })} options={DIFFICULTY} />
                  <TextInput label="Макс. высота, м" type="number" min={0} value={form.altitude} error={err("altitude")} onChange={(v) => set({ altitude: v })} />
                  <SelectInput label="Направление" value={form.destination_id} onChange={(v) => set({ destination_id: v })} options={[["", "— не выбрано —"], ...(meta.data || []).map((d) => [d.id, ru(d.name)])]} />
                  <TextInput label="Порядок в списке" type="number" min={0} value={form.sort} onChange={(v) => set({ sort: v === "" ? 0 : Number(v) })} />
                </div>
                <div className="mt-5">
                  <I18nInput label="Сезон" name="season" value={form.season} errors={errors} onChange={(v) => set({ season: v })} />
                </div>
                <fieldset className="mt-5">
                  <legend className="mb-2 text-sm font-semibold text-mountain-900">Категории</legend>
                  <div className="flex flex-wrap gap-4">
                    {(cats.data || []).map((c) => (
                      <label key={c.id} className="flex items-center gap-2 text-sm">
                        <input type="checkbox" className="h-4 w-4 accent-forest-700" checked={form.category_ids.includes(c.id)} onChange={(e) => set({ category_ids: e.target.checked ? [...form.category_ids, c.id] : form.category_ids.filter((x) => x !== c.id) })} />
                        {ru(c.name)}
                      </label>
                    ))}
                  </div>
                </fieldset>
                <fieldset className="mt-5">
                  <legend className="mb-2 text-sm font-semibold text-mountain-900">Языки гида</legend>
                  <div className="flex flex-wrap gap-4">
                    {LANGS.map(([code, label]) => (
                      <label key={code} className="flex items-center gap-2 text-sm">
                        <input type="checkbox" className="h-4 w-4 accent-forest-700" checked={form.languages.includes(code)} onChange={(e) => set({ languages: e.target.checked ? [...form.languages, code] : form.languages.filter((x) => x !== code) })} />
                        {label}
                      </label>
                    ))}
                  </div>
                </fieldset>
              </Panel>
              <Panel title="Публикация">
                <div className="space-y-4">
                  <Toggle label="Опубликован на сайте" hint="Черновики видны только в админ-панели. Для публикации нужна обложка." checked={form.status === "published"} onChange={(v) => set({ status: v ? "published" : "draft" })} />
                  <Toggle label="Показывать на главной странице" checked={form.featured} onChange={(v) => set({ featured: v })} />
                </div>
              </Panel>
            </>
          )}

          {tab === "program" && (
            <Panel title="Программа по дням" actions={<button type="button" className="btn-secondary min-h-9 px-3 py-1.5" onClick={() => set({ itinerary: [...days, { title: { en: "", ru: "" }, body: { en: "", ru: "" } }] })}><Plus size={15} aria-hidden="true" /> Добавить день</button>}>
              <ol className="space-y-6">
                {days.map((d, i) => (
                  <li key={i} className="rounded-lg border border-sand-200 p-4">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <h3 className="font-semibold text-mountain-900">День {i + 1}</h3>
                      <div className="flex gap-1">
                        <button type="button" disabled={i === 0} onClick={() => moveDay(i, -1)} className="rounded p-1.5 hover:bg-sand-100 disabled:opacity-30" aria-label={`Переместить день ${i + 1} выше`}><ArrowUp size={16} aria-hidden="true" /></button>
                        <button type="button" disabled={i === days.length - 1} onClick={() => moveDay(i, 1)} className="rounded p-1.5 hover:bg-sand-100 disabled:opacity-30" aria-label={`Переместить день ${i + 1} ниже`}><ArrowDown size={16} aria-hidden="true" /></button>
                        <button type="button" onClick={() => set({ itinerary: days.filter((_, j) => j !== i) })} className="rounded p-1.5 text-clay-700 hover:bg-clay-50" aria-label={`Удалить день ${i + 1}`}><Trash2 size={16} aria-hidden="true" /></button>
                      </div>
                    </div>
                    <div className="space-y-4">
                      <I18nInput label="Заголовок дня" name={`itinerary.${i}.title`} value={d.title} errors={errors} onChange={(v) => setDay(i, { title: v })} />
                      <I18nInput label="Что происходит" name={`itinerary.${i}.body`} value={d.body} errors={errors} onChange={(v) => setDay(i, { body: v })} multiline rows={3} />
                    </div>
                  </li>
                ))}
              </ol>
            </Panel>
          )}

          {tab === "terms" && (
            <>
              <Panel title="Что входит и не входит">
                <div className="space-y-6">
                  <I18nList label="Входит в стоимость" value={form.included} onChange={(v) => set({ included: v })} />
                  <I18nList label="Не входит в стоимость" value={form.excluded} onChange={(v) => set({ excluded: v })} />
                  <I18nList label="Что взять с собой" value={form.what_to_bring} onChange={(v) => set({ what_to_bring: v })} />
                </div>
              </Panel>
              <Panel title="Практическая информация">
                <div className="space-y-5">
                  <I18nInput label="Проживание" name="accommodation" value={form.accommodation} errors={errors} onChange={(v) => set({ accommodation: v })} multiline rows={2} />
                  <I18nInput label="Питание" name="meals" value={form.meals} errors={errors} onChange={(v) => set({ meals: v })} multiline rows={2} />
                  <I18nInput label="Транспорт" name="transport" value={form.transport} errors={errors} onChange={(v) => set({ transport: v })} multiline rows={2} />
                  <I18nInput label="Выезд и возвращение" name="meeting" value={form.meeting} errors={errors} onChange={(v) => set({ meeting: v })} multiline rows={2} />
                </div>
              </Panel>
            </>
          )}

          {tab === "photos" && (
            <Panel title="Фотографии">
              <div className="space-y-6">
                <ImagePicker label="Обложка" value={form.cover_image} error={errors.cover_image} onChange={(v) => set({ cover_image: v })} />
                <div>
                  <p className="mb-2 text-sm font-semibold text-mountain-900">Галерея (до 12 фото)</p>
                  <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {form.gallery.map((g, i) => (
                      <li key={`${g}-${i}`} className="rounded-lg border border-sand-200 p-3">
                        <ImagePicker value={g} onChange={(v) => set({ gallery: v ? form.gallery.map((x, j) => (j === i ? v : x)) : form.gallery.filter((_, j) => j !== i) })} />
                      </li>
                    ))}
                  </ul>
                  {form.gallery.length < 12 && (
                    <div className="mt-4">
                      <ImagePicker label="" value={null} onChange={(v) => v && set({ gallery: [...form.gallery, v] })} />
                    </div>
                  )}
                </div>
              </div>
            </Panel>
          )}
        </form>
      )}
    </AdminPage>
  );
}

/* ------------------------------------------------------------------ */
/* Departures                                                          */
/* ------------------------------------------------------------------ */

function addDays(iso, n) {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function DepartureForm({ tour, initial, onClose, onSaved }) {
  const isNew = !initial?.id;
  const today = new Date().toISOString().slice(0, 10);
  const [f, setF] = useState(() =>
    initial
      ? { ...initial, booking_deadline: initial.booking_deadline || "", note: initial.note || "" }
      : { start_date: "", end_date: "", price: tour.base_price, total_seats: tour.group_size, status: "open", booking_deadline: "", note: "" }
  );
  const [errors, setErrors] = useState({});
  const [run, busy] = useAction();
  const { confirm } = useAdminUi();

  const setStart = (v) => {
    const patch = { start_date: v };
    if (v && (isNew || !f.end_date)) patch.end_date = addDays(v, tour.duration_days - 1);
    if (v && isNew) patch.booking_deadline = addDays(v, -3);
    setF((x) => ({ ...x, ...patch }));
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!isNew && f.status === "cancelled" && initial.status !== "cancelled") {
      const ok = await confirm({
        title: "Отменить выезд?",
        body: `Все активные брони на эту дату (${initial.booked} мест, ожидают: ${initial.waitlisted}) будут отменены, туристам придут письма, а оплаченные суммы будут поставлены на возврат. Это действие нельзя отменить.`,
        confirmLabel: "Отменить выезд",
        danger: true,
      });
      if (!ok) return;
    }
    const body = { ...f, booking_deadline: f.booking_deadline || null };
    const r = await run(() => api(isNew ? `/admin/tours/${tour.id}/departures` : `/admin/departures/${initial.id}`, { method: isNew ? "POST" : "PUT", body }), isNew ? "Дата добавлена" : "Дата обновлена");
    if (!r.ok) return setErrors(r.fields);
    onSaved(r.data);
  };

  const err = (k) => translateError(errors[k]);
  return (
    <Dialog title={isNew ? "Новая дата выезда" : "Изменить дату выезда"} onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput label="Дата начала" type="date" min={isNew ? addDays(today, 1) : undefined} value={f.start_date} error={err("start_date")} onChange={setStart} required />
          <TextInput label="Дата возвращения" type="date" value={f.end_date} error={err("end_date")} onChange={(v) => setF({ ...f, end_date: v })} required />
          <TextInput label="Цена за человека, $" type="number" min={0} value={f.price} error={err("price")} onChange={(v) => setF({ ...f, price: v === "" ? "" : Number(v) })} />
          <TextInput label="Всего мест" hint={!isNew ? `Уже занято: ${initial.booked}` : undefined} type="number" min={isNew ? 0 : initial.booked} value={f.total_seats} error={err("total_seats")} onChange={(v) => setF({ ...f, total_seats: v === "" ? "" : Number(v) })} />
          <TextInput label="Бронирование до" hint="Пусто — до дня выезда" type="date" value={f.booking_deadline} error={err("booking_deadline")} onChange={(v) => setF({ ...f, booking_deadline: v })} />
          <SelectInput
            label="Статус"
            value={f.status}
            onChange={(v) => setF({ ...f, status: v })}
            disabled={!isNew && initial.status === "cancelled"}
            options={[
              ["open", "Открыт для бронирования"],
              ["closed", "Закрыт (без новых броней)"],
              ["cancelled", "Отменён"],
            ]}
          />
        </div>
        <TextInput label="Заметка для туристов (необязательно)" value={f.note} error={err("note")} onChange={(v) => setF({ ...f, note: v })} />
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn-secondary" onClick={onClose}>Отмена</button>
          <button type="submit" className="btn-primary" disabled={busy}>{busy ? "Сохранение…" : "Сохранить"}</button>
        </div>
      </form>
    </Dialog>
  );
}

function Departures({ tour, departures, reload }) {
  const [editing, setEditing] = useState(null);
  const [showPast, setShowPast] = useState(false);
  const [run] = useAction();
  const { confirm, notify } = useAdminUi();
  const rows = departures.filter((d) => showPast || d.state !== "past");

  const quick = async (d, status) => {
    const r = await run(() => api(`/admin/departures/${d.id}`, { method: "PUT", body: { ...d, status } }), status === "closed" ? "Бронирование закрыто" : "Бронирование открыто");
    if (r.ok) reload();
  };
  const remove = async (d) => {
    if (!(await confirm({ title: "Удалить дату?", body: `Выезд ${ruDate(d.start_date)} будет удалён. Даты с бронированиями удалить нельзя — их можно отменить.`, confirmLabel: "Удалить", danger: true }))) return;
    const r = await run(() => api(`/admin/departures/${d.id}`, { method: "DELETE" }), "Дата удалена");
    if (r.ok) reload();
  };

  const columns = [
    { key: "date", label: "Даты", sortValue: (d) => d.start_date, render: (d) => (<><span className="block font-semibold text-mountain-900">{ruDate(d.start_date)}</span><span className="text-xs text-mountain-600">до {ruDate(d.end_date)}{d.booking_deadline ? ` · бронь до ${ruDate(d.booking_deadline)}` : ""}</span></>) },
    { key: "price", label: "Цена", align: "right", sortValue: (d) => d.price, render: (d) => usd(d.price) },
    { key: "seats", label: "Места", align: "right", sortValue: (d) => d.available, render: (d) => (<><span className="block">{d.booked} / {d.total_seats}</span><span className="text-xs text-mountain-600">свободно {d.available}{d.waitlisted ? ` · ожидают ${d.waitlisted}` : ""}</span></>) },
    { key: "state", label: "Статус", sortValue: (d) => d.state, render: (d) => <Badge map={DEPARTURE_STATE} value={d.state} /> },
    {
      key: "actions",
      label: "",
      align: "right",
      render: (d) => (
        <div className="flex flex-wrap justify-end gap-1">
          {d.state !== "cancelled" && d.state !== "past" && (
            <button type="button" className="btn-ghost min-h-9 px-2.5 py-1 text-xs" onClick={() => quick(d, d.status === "closed" ? "open" : "closed")}>
              {d.status === "closed" ? "Открыть" : "Закрыть"}
            </button>
          )}
          <Link to={`/admin/bookings?tour=${tour.id}&from=${d.start_date}&to=${d.start_date}`} className="btn-ghost min-h-9 px-2.5 py-1 text-xs">Брони</Link>
          <button type="button" className="rounded-md p-2 text-mountain-700 hover:bg-sand-100" aria-label={`Изменить выезд ${ruDate(d.start_date)}`} onClick={() => setEditing(d)}><Pencil size={16} aria-hidden="true" /></button>
          <button type="button" className="rounded-md p-2 text-mountain-700 hover:bg-sand-100" aria-label={`Копировать выезд ${ruDate(d.start_date)} на неделю позже`} onClick={() => setEditing({ ...d, id: undefined, start_date: addDays(d.start_date, 7), end_date: addDays(d.end_date, 7), booking_deadline: d.booking_deadline ? addDays(d.booking_deadline, 7) : "", status: "open" })}><Copy size={16} aria-hidden="true" /></button>
          {d.booked === 0 && d.waitlisted === 0 && (
            <button type="button" className="rounded-md p-2 text-clay-700 hover:bg-clay-50" aria-label={`Удалить выезд ${ruDate(d.start_date)}`} onClick={() => remove(d)}><Trash2 size={16} aria-hidden="true" /></button>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-sm text-mountain-700">
          <input type="checkbox" className="h-4 w-4 accent-forest-700" checked={showPast} onChange={(e) => setShowPast(e.target.checked)} /> Показывать прошедшие
        </label>
        <button type="button" className="btn-primary" onClick={() => setEditing({})}>
          <Plus size={16} aria-hidden="true" /> Добавить дату
        </button>
      </div>
      <DataTable columns={columns} rows={rows} initialSort={{ key: "date", dir: "asc" }} empty="Дат выезда пока нет. Добавьте первую, чтобы тур можно было забронировать." />
      <p className="mt-3 text-xs text-mountain-600">Цену и число мест можно менять для каждой даты отдельно. Изменения сразу видны на сайте.</p>
      {editing && (
        <DepartureForm
          tour={tour}
          initial={editing.start_date ? editing : null}
          onClose={() => setEditing(null)}
          onSaved={(res) => {
            setEditing(null);
            if (res?.cancelledBookings) notify(`Отменено бронирований: ${res.cancelledBookings}. Возвраты поставлены в очередь.`);
            reload();
          }}
        />
      )}
    </>
  );
}
