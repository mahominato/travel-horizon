import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import Photo from "../components/Photo.jsx";
import { api, useApi } from "../lib/api.js";
import { AdminPage, DataTable, Dialog, Empty, I18nInput, ImagePicker, LoadError, Loading, SelectInput, TextInput, Toggle, translateError, ru, ruDateTime, useAction, useAdminUi } from "./ui.jsx";

/**
 * List + create/edit dialog + delete with confirmation, shared by the simple directories.
 * `Form` renders the fields for one record; the server returns the full list after each change.
 */
function CrudPage({ title, sub, endpoint, columns, empty, blank, Form, noun, deleteHint }) {
  const { data, error, loading, reload, setData } = useApi(endpoint);
  const [editing, setEditing] = useState(null);
  const [errors, setErrors] = useState({});
  const [run, busy] = useAction();
  const { confirm } = useAdminUi();

  const save = async (e) => {
    e.preventDefault();
    const isNew = !editing.id;
    const r = await run(() => api(isNew ? endpoint : `${endpoint}/${editing.id}`, { method: isNew ? "POST" : "PUT", body: editing }), "Сохранено");
    if (!r.ok) return setErrors(r.fields);
    setData(r.data);
    setEditing(null);
    setErrors({});
  };

  const remove = async (row) => {
    if (!(await confirm({ title: `Удалить ${noun}?`, body: deleteHint, confirmLabel: "Удалить", danger: true }))) return;
    const r = await run(() => api(`${endpoint}/${row.id}`, { method: "DELETE" }), "Удалено");
    if (r.ok) setData(r.data);
  };

  const actions = {
    key: "actions",
    label: "",
    align: "right",
    render: (row) => (
      <div className="flex justify-end gap-1">
        <button type="button" className="rounded-md p-2 text-mountain-700 hover:bg-sand-100" aria-label="Редактировать" onClick={() => { setErrors({}); setEditing(structuredClone(row)); }}>
          <Pencil size={16} aria-hidden="true" />
        </button>
        <button type="button" className="rounded-md p-2 text-clay-700 hover:bg-clay-50" aria-label="Удалить" onClick={() => remove(row)}>
          <Trash2 size={16} aria-hidden="true" />
        </button>
      </div>
    ),
  };

  return (
    <AdminPage
      title={title}
      sub={sub}
      actions={
        <button type="button" className="btn-primary" onClick={() => { setErrors({}); setEditing(structuredClone(blank)); }}>
          <Plus size={16} aria-hidden="true" /> Добавить
        </button>
      }
    >
      {loading && !data ? <Loading /> : error ? <LoadError error={error} onRetry={reload} /> : data.length ? <DataTable columns={[...columns, actions]} rows={data} /> : <Empty>{empty}</Empty>}
      {editing && (
        <Dialog title={editing.id ? "Редактирование" : "Новая запись"} onClose={() => setEditing(null)} wide>
          <form onSubmit={save} noValidate className="space-y-5">
            {/* Called as a function, not mounted as a component, so the fields keep focus while typing. */}
            {Form({ value: editing, onChange: (patch) => setEditing((v) => ({ ...v, ...patch })), errors })}
            <div className="flex justify-end gap-2 border-t border-sand-100 pt-4">
              <button type="button" className="btn-secondary" onClick={() => setEditing(null)}>Отмена</button>
              <button type="submit" className="btn-primary" disabled={busy}>{busy ? "Сохранение…" : "Сохранить"}</button>
            </div>
          </form>
        </Dialog>
      )}
    </AdminPage>
  );
}

const sortField = (value, onChange) => <TextInput label="Порядок" hint="Меньше — выше в списке" type="number" min={0} value={value.sort ?? 0} onChange={(v) => onChange({ sort: v === "" ? 0 : Number(v) })} />;

export function Destinations() {
  return (
    <CrudPage
      title="Направления"
      sub="Регионы на страницах «Направления» и на главной. Туры привязываются к направлению в карточке тура."
      endpoint="/admin/destinations"
      noun="направление"
      deleteHint="Туры этого направления останутся, но будут без направления."
      empty="Направлений пока нет."
      blank={{ slug: "", name: { en: "", ru: "" }, region: { en: "", ru: "" }, description: { en: "", ru: "" }, image: null, sort: 0 }}
      columns={[
        { key: "name", label: "Направление", sortValue: (d) => ru(d.name), render: (d) => (<div className="flex items-center gap-3"><Photo src={d.image} alt="" sizes="96px" className="h-12 w-16 shrink-0 rounded-md" /><div><span className="block font-semibold">{ru(d.name)}</span><span className="text-xs text-mountain-600">{ru(d.region)}</span></div></div>) },
        { key: "slug", label: "Адрес", render: (d) => `/destinations#${d.slug}` },
        { key: "sort", label: "Порядок", align: "right", sortValue: (d) => d.sort },
      ]}
      Form={({ value, onChange, errors }) => (
        <>
          <I18nInput label="Название" name="name" value={value.name} errors={errors} onChange={(v) => onChange({ name: v })} />
          <TextInput label="Адрес (slug)" hint="Латиница, цифры и дефисы" value={value.slug} error={translateError(errors.slug)} onChange={(v) => onChange({ slug: v })} />
          <I18nInput label="Регион" name="region" value={value.region} errors={errors} onChange={(v) => onChange({ region: v })} />
          <I18nInput label="Описание" name="description" value={value.description} errors={errors} onChange={(v) => onChange({ description: v })} multiline rows={4} />
          <ImagePicker label="Фото" value={value.image} error={errors.image} onChange={(v) => onChange({ image: v })} />
          {sortField(value, onChange)}
        </>
      )}
    />
  );
}

export function Categories() {
  return (
    <CrudPage
      title="Категории туров"
      sub="Фильтры в каталоге туров (например: Приключения, Культура)."
      endpoint="/admin/categories"
      noun="категорию"
      deleteHint="Категория будет убрана у всех туров."
      empty="Категорий пока нет."
      blank={{ slug: "", name: { en: "", ru: "" }, sort: 0 }}
      columns={[
        { key: "name", label: "Название", sortValue: (c) => ru(c.name), render: (c) => (<><span className="block font-semibold">{ru(c.name)}</span><span className="text-xs text-mountain-600">{c.name.en}</span></>) },
        { key: "slug", label: "Код", render: (c) => c.slug },
        { key: "sort", label: "Порядок", align: "right", sortValue: (c) => c.sort },
      ]}
      Form={({ value, onChange, errors }) => (
        <>
          <I18nInput label="Название" name="name" value={value.name} errors={errors} onChange={(v) => onChange({ name: v })} />
          <TextInput label="Код (slug)" value={value.slug} error={translateError(errors.slug)} onChange={(v) => onChange({ slug: v })} />
          {sortField(value, onChange)}
        </>
      )}
    />
  );
}

export function Testimonials() {
  const tours = useApi("/admin/tours");
  const tourOptions = [["", "— без тура —"], ...(tours.data || []).map((t) => [t.id, ru(t.title)])];
  return (
    <CrudPage
      title="Отзывы"
      sub="Публикуйте только настоящие отзывы с согласия автора. Примеры отзывов помечаются на сайте как «Пример»."
      endpoint="/admin/testimonials"
      noun="отзыв"
      empty="Отзывов пока нет."
      blank={{ author: "", origin: "", tour_id: "", text: { en: "", ru: "" }, rating: 5, travel_date: "", published: true, is_example: false, sort: 0 }}
      columns={[
        { key: "author", label: "Автор", sortValue: (r) => r.author, render: (r) => (<><span className="block font-semibold">{r.author}</span><span className="text-xs text-mountain-600">{r.origin}</span></>) },
        { key: "text", label: "Текст", render: (r) => <span className="line-clamp-2 max-w-md">{ru(r.text)}</span> },
        { key: "tour", label: "Тур", render: (r) => ru(r.tour_title) || "—" },
        { key: "flags", label: "Статус", render: (r) => (<span className="text-xs">{r.published ? "Опубликован" : "Скрыт"}{r.is_example ? " · пример" : ""}</span>) },
      ]}
      Form={({ value, onChange, errors }) => (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextInput label="Имя автора" value={value.author} error={translateError(errors.author)} onChange={(v) => onChange({ author: v })} />
            <TextInput label="Откуда (город, страна)" value={value.origin || ""} onChange={(v) => onChange({ origin: v })} />
            <SelectInput label="Тур" value={value.tour_id || ""} onChange={(v) => onChange({ tour_id: v ? Number(v) : "" })} options={tourOptions} />
            <TextInput label="Месяц поездки" type="month" value={value.travel_date || ""} error={translateError(errors.travel_date)} onChange={(v) => onChange({ travel_date: v })} />
            <SelectInput label="Оценка" value={value.rating} onChange={(v) => onChange({ rating: Number(v) })} options={[5, 4, 3, 2, 1].map((n) => [n, `${n} из 5`])} />
            {sortField(value, onChange)}
          </div>
          <I18nInput label="Текст отзыва" name="text" value={value.text} errors={errors} onChange={(v) => onChange({ text: v })} multiline rows={4} />
          <Toggle label="Опубликован" checked={value.published} onChange={(v) => onChange({ published: v })} />
          <Toggle label="Это пример (не настоящий отзыв)" hint="На сайте вместо оценки будет метка «Пример отзыва»." checked={value.is_example} onChange={(v) => onChange({ is_example: v })} />
        </>
      )}
    />
  );
}

export function Faqs() {
  return (
    <CrudPage
      title="Вопросы и ответы"
      sub="Показываются на странице FAQ и первые пять — на главной."
      endpoint="/admin/faqs"
      noun="вопрос"
      empty="Вопросов пока нет."
      blank={{ question: { en: "", ru: "" }, answer: { en: "", ru: "" }, sort: 0, published: true }}
      columns={[
        { key: "q", label: "Вопрос", sortValue: (f) => f.sort, render: (f) => <span className="font-medium">{ru(f.question)}</span> },
        { key: "published", label: "Статус", render: (f) => (f.published ? "Опубликован" : "Скрыт") },
        { key: "sort", label: "Порядок", align: "right", sortValue: (f) => f.sort },
      ]}
      Form={({ value, onChange, errors }) => (
        <>
          <I18nInput label="Вопрос" name="question" value={value.question} errors={errors} onChange={(v) => onChange({ question: v })} />
          <I18nInput label="Ответ" hint="Абзацы разделяйте пустой строкой." name="answer" value={value.answer} errors={errors} onChange={(v) => onChange({ answer: v })} multiline rows={5} />
          <div className="grid gap-4 sm:grid-cols-2">
            {sortField(value, onChange)}
            <div className="pt-7"><Toggle label="Опубликован" checked={value.published} onChange={(v) => onChange({ published: v })} /></div>
          </div>
        </>
      )}
    />
  );
}

export function Emails() {
  const { data, error, loading, reload } = useApi("/admin/emails");
  const [open, setOpen] = useState(null);
  return (
    <AdminPage title="Журнал писем" sub="Все письма клиентам и менеджеру. Если SMTP не настроен, письма не отправляются и остаются здесь со статусом «в журнале».">
      {loading && !data ? (
        <Loading />
      ) : error ? (
        <LoadError error={error} onRetry={reload} />
      ) : (
        <DataTable
          rows={data}
          empty="Писем пока не было."
          onRowClick={setOpen}
          columns={[
            { key: "date", label: "Дата", sortValue: (e) => e.id, render: (e) => ruDateTime(e.created_at) },
            { key: "to", label: "Кому", render: (e) => e.to_addr },
            { key: "subject", label: "Тема", render: (e) => <span className="font-medium">{e.subject}</span> },
            { key: "status", label: "Статус", render: (e) => (e.status === "sent" ? "Отправлено" : e.status === "logged" ? "В журнале" : `Ошибка: ${e.error || ""}`) },
          ]}
        />
      )}
      {open && (
        <Dialog title={open.subject} onClose={() => setOpen(null)} wide>
          <p className="text-sm text-mountain-600">{open.to_addr} · {ruDateTime(open.created_at)}</p>
          <pre className="mt-4 whitespace-pre-wrap rounded-lg bg-sand-50 p-4 font-sans text-sm text-mountain-900">{open.body}</pre>
        </Dialog>
      )}
    </AdminPage>
  );
}
