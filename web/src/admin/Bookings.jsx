import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Download, Mail, MessageCircle, Phone } from "lucide-react";
import { api, useApi } from "../lib/api.js";
import { bookingColumns } from "./Dashboard.jsx";
import {
  AdminPage,
  Badge,
  BOOKING_STATUS,
  DataTable,
  Dialog,
  LoadError,
  Loading,
  METHOD,
  OPTION,
  Panel,
  PAYMENT_STATUS,
  SelectInput,
  TextInput,
  translateError,
  ru,
  ruDate,
  ruDateTime,
  usd,
  useAction,
  useAdminUi,
} from "./ui.jsx";

const FILTER_KEYS = ["q", "status", "payment", "tour", "from", "to"];

export function BookingsList() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const [q, setQ] = useState(params.get("q") || "");
  const query = FILTER_KEYS.filter((k) => params.get(k)).map((k) => `${k}=${encodeURIComponent(params.get(k))}`).join("&");
  const { data, error, loading, reload } = useApi(`/admin/bookings${query ? `?${query}` : ""}`);
  const tours = useApi("/admin/tours");

  // Search is applied a moment after typing stops.
  useEffect(() => {
    const id = setTimeout(() => {
      if ((params.get("q") || "") !== q) setFilter("q", q);
    }, 350);
    return () => clearTimeout(id);
  }, [q]); // eslint-disable-line react-hooks/exhaustive-deps

  function setFilter(key, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }

  const sel = "field-input min-h-10 py-1.5 text-sm";
  return (
    <AdminPage
      title="Бронирования"
      sub="Нажмите на бронирование, чтобы подтвердить, отменить, записать оплату или возврат."
      actions={
        <a href={`/api/admin/bookings.csv${query ? `?${query}` : ""}`} className="btn-secondary">
          <Download size={16} aria-hidden="true" /> Экспорт в CSV (Excel)
        </a>
      }
    >
      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <div className="lg:col-span-2">
          <label htmlFor="bq" className="sr-only">Поиск</label>
          <input id="bq" type="search" className={sel} placeholder="Номер, имя, email, телефон…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div>
          <label htmlFor="bs" className="sr-only">Статус брони</label>
          <select id="bs" className={sel} value={params.get("status") || ""} onChange={(e) => setFilter("status", e.target.value)}>
            <option value="">Все статусы</option>
            {Object.entries(BOOKING_STATUS).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="bp" className="sr-only">Оплата</label>
          <select id="bp" className={sel} value={params.get("payment") || ""} onChange={(e) => setFilter("payment", e.target.value)}>
            <option value="">Любая оплата</option>
            {Object.entries(PAYMENT_STATUS).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="bt" className="sr-only">Тур</label>
          <select id="bt" className={sel} value={params.get("tour") || ""} onChange={(e) => setFilter("tour", e.target.value)}>
            <option value="">Все туры</option>
            {(tours.data || []).map((t) => <option key={t.id} value={t.id}>{ru(t.title)}</option>)}
          </select>
        </div>
        <div className="flex gap-2">
          <label className="sr-only" htmlFor="bf">Выезд с</label>
          <input id="bf" type="date" className={sel} value={params.get("from") || ""} onChange={(e) => setFilter("from", e.target.value)} title="Выезд с" />
          <label className="sr-only" htmlFor="bto">Выезд по</label>
          <input id="bto" type="date" className={sel} value={params.get("to") || ""} onChange={(e) => setFilter("to", e.target.value)} title="Выезд по" />
        </div>
      </div>
      {query && (
        <button type="button" className="mb-4 text-sm font-semibold text-mountain-700 underline" onClick={() => { setQ(""); setParams({}, { replace: true }); }}>
          Сбросить фильтры
        </button>
      )}
      {loading && !data ? (
        <Loading />
      ) : error ? (
        <LoadError error={error} onRetry={reload} />
      ) : (
        <>
          <p className="mb-2 text-sm text-mountain-600" aria-live="polite">Найдено: {data.length}</p>
          <DataTable columns={bookingColumns} rows={data} onRowClick={(b) => navigate(`/admin/bookings/${b.id}`)} empty="Бронирований с такими условиями нет." />
        </>
      )}
    </AdminPage>
  );
}

/* ------------------------------------------------------------------ */
/* Detail                                                              */
/* ------------------------------------------------------------------ */

const EVENT = {
  created: "Бронь создана, места закреплены",
  waitlisted: "Добавлена в лист ожидания",
  confirmed: "Подтверждена",
  payment_received: "Оплата получена",
  payment_failed: "Оплата не прошла",
  refund_pending: "Возврат поставлен в очередь",
  refunded: "Возврат выполнен",
  refund_failed: "Возврат не прошёл",
  cancelled: "Отменена",
  rejected: "Отклонена",
  seat_offered: "Предложено место из листа ожидания",
  admin_note: "Изменена заметка менеджера",
};

const actorLabel = (a) => (a === "customer" ? "клиент" : a === "system" ? "система" : "менеджер");

function PaymentForm({ booking, kind, onClose, onSaved }) {
  const max = booking.payment.net - booking.payment.refund_pending;
  const [f, setF] = useState({
    kind,
    amount: kind === "refund" ? max : booking.payment.paid === 0 && booking.payment.due_now ? booking.payment.due_now : booking.payment.balance,
    method: kind === "refund" ? "original" : "bank_transfer",
    status: "succeeded",
    reference: "",
    note: "",
  });
  const [errors, setErrors] = useState({});
  const [run, busy] = useAction();
  const submit = async (e) => {
    e.preventDefault();
    const r = await run(() => api(`/admin/bookings/${booking.id}/payments`, { method: "POST", body: f }), kind === "refund" ? "Возврат записан" : "Оплата записана");
    if (!r.ok) return setErrors(r.fields);
    onSaved(r.data);
  };
  const methods = kind === "refund" ? ["original", "bank_transfer", "cash", "other"] : booking.methods;
  return (
    <Dialog title={kind === "refund" ? "Записать возврат" : "Записать оплату"} onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <p className="rounded-lg bg-sand-50 p-3 text-sm text-mountain-700">
          {kind === "refund"
            ? `Оплачено ${usd(booking.payment.paid)}, уже возвращено ${usd(booking.payment.refunded)}. Можно вернуть не больше ${usd(max)}.`
            : "Запишите оплату, когда деньги действительно поступили (перевод на счёт, наличные в офисе, терминал). Бронь с полной оплатой или предоплатой подтвердится автоматически."}
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput label="Сумма, $" type="number" min={1} value={f.amount} error={translateError(errors.amount)} onChange={(v) => setF({ ...f, amount: v === "" ? "" : Number(v) })} />
          <SelectInput label="Способ" value={f.method} onChange={(v) => setF({ ...f, method: v })} options={methods.map((m) => [m, METHOD[m] || m])} />
          {kind === "refund" && (
            <SelectInput label="Статус" value={f.status} onChange={(v) => setF({ ...f, status: v })} options={[["succeeded", "Деньги уже возвращены"], ["pending", "Нужно вернуть (в очередь)"]]} />
          )}
          <TextInput label="Номер операции / чека" value={f.reference} onChange={(v) => setF({ ...f, reference: v })} />
        </div>
        <TextInput label="Комментарий" value={f.note} onChange={(v) => setF({ ...f, note: v })} />
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn-secondary" onClick={onClose}>Отмена</button>
          <button type="submit" className="btn-primary" disabled={busy}>{busy ? "Сохранение…" : "Записать"}</button>
        </div>
      </form>
    </Dialog>
  );
}

function CancelForm({ booking, onClose, onSaved }) {
  const [refund, setRefund] = useState(booking.payment.net);
  const [reason, setReason] = useState("");
  const [run, busy] = useAction();
  const submit = async (e) => {
    e.preventDefault();
    const r = await run(() => api(`/admin/bookings/${booking.id}/action`, { method: "POST", body: { action: "cancel", refundAmount: refund, reason: reason || undefined } }), "Бронь отменена");
    if (r.ok) onSaved(r.data);
  };
  return (
    <Dialog title={`Отменить бронь ${booking.ref}?`} onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <p className="text-sm text-mountain-700">Места вернутся в продажу, клиенту придёт письмо. Если указана сумма возврата, она будет поставлена в очередь на возврат — отметьте её выполненной, когда деньги будут отправлены.</p>
        <TextInput label={`Сумма возврата, $ (оплачено ${usd(booking.payment.net)})`} type="number" min={0} max={booking.payment.net} value={refund} onChange={(v) => setRefund(v === "" ? 0 : Number(v))} />
        <TextInput label="Причина (видна в истории)" value={reason} onChange={setReason} />
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn-secondary" onClick={onClose}>Не отменять</button>
          <button type="submit" className="btn bg-clay-600 text-white hover:bg-clay-700" disabled={busy}>Отменить бронь</button>
        </div>
      </form>
    </Dialog>
  );
}

export function BookingDetail() {
  const { id } = useParams();
  const { data, error, loading, reload, setData } = useApi(`/admin/bookings/${id}`);
  const [dialog, setDialog] = useState(null);
  const [note, setNote] = useState(null);
  const [run, busy] = useAction();
  const { confirm } = useAdminUi();

  if (loading && !data) return <AdminPage title="Бронирование"><Loading /></AdminPage>;
  if (error) return <AdminPage title="Бронирование"><LoadError error={error} onRetry={reload} /></AdminPage>;

  const b = data;
  const p = b.payment;
  const merge = (fresh) => setData((old) => ({ ...old, ...fresh }));
  const action = async (name, title, body, success, danger) => {
    if (!(await confirm({ title, body, confirmLabel: title, danger }))) return;
    const r = await run(() => api(`/admin/bookings/${b.id}/action`, { method: "POST", body: { action: name } }), success);
    if (r.ok) reload();
  };
  const setPayment = async (pay, status) => {
    const r = await run(() => api(`/admin/payments/${pay.id}`, { method: "PATCH", body: { status } }), status === "succeeded" ? "Отмечено как выполненное" : "Отмечено как неуспешное");
    if (r.ok) reload();
  };
  const saveNote = async () => {
    const r = await run(() => api(`/admin/bookings/${b.id}/note`, { method: "PATCH", body: { note } }), "Заметка сохранена");
    if (r.ok) {
      merge(r.data);
      setNote(null);
    }
  };
  const phoneDigits = b.customer_phone.replace(/\D/g, "");

  return (
    <AdminPage
      title={`Бронирование ${b.ref}`}
      sub={`Создано ${ruDateTime(b.created_at)}${b.source ? ` · источник: ${b.source}` : ""}`}
      actions={
        <>
          {b.status === "pending" && <button type="button" className="btn-primary" disabled={busy} onClick={() => action("confirm", "Подтвердить бронь", "Клиент получит письмо о подтверждении.", "Бронь подтверждена")}>Подтвердить</button>}
          {b.status === "waitlist" && (
            <button type="button" className="btn-primary" disabled={busy || b.departure.available < b.travelers} title={b.departure.available < b.travelers ? "Недостаточно свободных мест" : undefined} onClick={() => action("offer_seat", "Предложить место", "Места будут закреплены за клиентом, бронь перейдёт в «Ожидает подтверждения».", "Место предложено")}>
              Предложить место ({b.departure.available} своб.)
            </button>
          )}
          {["pending", "waitlist"].includes(b.status) && <button type="button" className="btn-secondary" disabled={busy} onClick={() => action("reject", "Отклонить бронь", "Места вернутся в продажу. Если были оплаты, они будут поставлены на полный возврат.", "Бронь отклонена", true)}>Отклонить</button>}
          {["pending", "confirmed", "waitlist"].includes(b.status) && <button type="button" className="btn-secondary text-clay-700" onClick={() => setDialog("cancel")}>Отменить бронь</button>}
        </>
      }
    >
      <p className="-mt-2 mb-5 text-sm"><Link to="/admin/bookings" className="text-mountain-700 hover:underline">← Все бронирования</Link></p>
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Panel title="Бронь">
            <div className="mb-4 flex flex-wrap gap-2">
              <Badge map={BOOKING_STATUS} value={b.status} />
              <Badge map={PAYMENT_STATUS} value={p.status} />
              {p.demo && <span className="rounded-full bg-sand-100 px-2.5 py-0.5 text-xs font-semibold text-sand-600">есть демо-оплата</span>}
            </div>
            <dl className="grid gap-x-6 gap-y-4 text-sm sm:grid-cols-2">
              <div><dt className="text-mountain-600">Тур</dt><dd className="font-semibold"><Link to={`/admin/tours/${b.tour_id}`} className="hover:underline">{ru(b.tour_title)}</Link></dd></div>
              <div><dt className="text-mountain-600">Даты</dt><dd className="font-semibold">{ruDate(b.start_date)} — {ruDate(b.end_date)}{b.departure_status === "cancelled" && " (выезд отменён)"}</dd></div>
              <div><dt className="text-mountain-600">Участники</dt><dd className="font-semibold">{b.travelers} × {usd(b.unit_price)}</dd></div>
              <div><dt className="text-mountain-600">Способ оплаты</dt><dd className="font-semibold">{OPTION[b.payment_option]}</dd></div>
              <div><dt className="text-mountain-600">Места на выезде</dt><dd className="font-semibold">занято {b.departure.booked} из {b.departure.total_seats}, свободно {b.departure.available}</dd></div>
              <div><dt className="text-mountain-600">Язык клиента</dt><dd className="font-semibold">{b.lang === "ru" ? "русский" : "английский"}</dd></div>
            </dl>
            {b.customer_note && <p className="mt-4 rounded-lg bg-sand-50 p-3 text-sm"><span className="font-semibold">Комментарий клиента:</span> {b.customer_note}</p>}
          </Panel>

          <Panel
            title="Оплаты и возвраты"
            actions={
              <div className="flex gap-2">
                {!["cancelled", "rejected"].includes(b.status) && <button type="button" className="btn-secondary min-h-9 px-3 py-1.5" onClick={() => setDialog("payment")}>Записать оплату</button>}
                {p.net - p.refund_pending > 0 && <button type="button" className="btn-secondary min-h-9 px-3 py-1.5" onClick={() => setDialog("refund")}>Записать возврат</button>}
              </div>
            }
          >
            <dl className="num mb-5 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
              <div><dt className="text-mountain-600">Итого</dt><dd className="text-lg font-bold">{usd(b.total_amount)}</dd></div>
              <div><dt className="text-mountain-600">Оплачено</dt><dd className="text-lg font-bold">{usd(p.paid)}</dd></div>
              <div><dt className="text-mountain-600">Возвращено</dt><dd className="text-lg font-bold">{usd(p.refunded)}{p.refund_pending > 0 && <span className="block text-xs font-normal text-clay-700">в очереди {usd(p.refund_pending)}</span>}</dd></div>
              <div><dt className="text-mountain-600">Остаток</dt><dd className="text-lg font-bold">{["cancelled", "rejected"].includes(b.status) ? "—" : usd(p.balance)}</dd></div>
            </dl>
            {b.payment_option !== "callback" && ["pending", "confirmed"].includes(b.status) && p.due_now_remaining > 0 && (
              <p className="mb-4 text-sm text-mountain-700">Для автоматического подтверждения нужно получить ещё {usd(p.due_now_remaining)} ({b.payment_option === "deposit" ? "предоплата" : "полная сумма"}).</p>
            )}
            {b.payments.length ? (
              <ul className="divide-y divide-sand-100 rounded-lg border border-sand-200">
                {b.payments.map((pay) => (
                  <li key={pay.id} className="flex flex-wrap items-center justify-between gap-3 p-3 text-sm">
                    <div>
                      <span className="font-semibold">{pay.kind === "refund" ? "Возврат" : "Оплата"} {usd(pay.amount)}</span>
                      <span className="text-mountain-600"> · {METHOD[pay.method] || pay.method}{pay.provider === "demo" ? " (симуляция, деньги не списывались)" : ""}</span>
                      <span className="block text-xs text-mountain-600">{ruDateTime(pay.created_at)}{pay.reference ? ` · ${pay.reference}` : ""}{pay.note ? ` · ${pay.note}` : ""}</span>
                    </div>
                    {pay.status === "pending" ? (
                      <div className="flex gap-2">
                        <button type="button" className="btn-primary min-h-9 px-3 py-1.5" onClick={() => setPayment(pay, "succeeded")}>{pay.kind === "refund" ? "Деньги возвращены" : "Получено"}</button>
                        <button type="button" className="btn-ghost min-h-9 px-3 py-1.5" onClick={() => setPayment(pay, "failed")}>Не прошло</button>
                      </div>
                    ) : (
                      <Badge map={{ succeeded: ["Выполнено", "bg-forest-100 text-forest-800"], failed: ["Не прошло", "bg-clay-50 text-clay-700"] }} value={pay.status} />
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-mountain-600">Оплат пока нет.</p>
            )}
          </Panel>

          <Panel title="История">
            <ol className="space-y-3 border-l-2 border-sand-200 pl-5 text-sm">
              {b.events.map((e) => (
                <li key={e.id} className="relative">
                  <span className="absolute -left-[27px] top-1.5 h-2.5 w-2.5 rounded-full bg-forest-600" aria-hidden="true" />
                  <span className="font-medium text-mountain-900">{EVENT[e.type] || e.type}</span>
                  {e.message && <span className="text-mountain-700"> — {e.message}</span>}
                  <span className="block text-xs text-mountain-600">{ruDateTime(e.created_at)} · {actorLabel(e.actor)}</span>
                </li>
              ))}
            </ol>
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Клиент">
            <p className="font-semibold text-mountain-900">{b.customer_name}</p>
            <ul className="mt-3 space-y-2 text-sm">
              <li><a href={`mailto:${b.customer_email}`} className="flex items-center gap-2 hover:underline"><Mail size={15} aria-hidden="true" />{b.customer_email}</a></li>
              <li><a href={`tel:${b.customer_phone.replace(/[^\d+]/g, "")}`} className="flex items-center gap-2 hover:underline"><Phone size={15} aria-hidden="true" />{b.customer_phone}</a></li>
              <li><a href={`https://wa.me/${phoneDigits}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:underline"><MessageCircle size={15} aria-hidden="true" />Написать в WhatsApp</a></li>
            </ul>
          </Panel>
          <Panel title="Заметка менеджера" actions={note === null && <button type="button" className="text-sm font-semibold text-mountain-700 hover:underline" onClick={() => setNote(b.admin_note || "")}>Изменить</button>}>
            {note === null ? (
              <p className="whitespace-pre-wrap text-sm text-mountain-700">{b.admin_note || "Нет заметок. Видна только менеджерам."}</p>
            ) : (
              <div className="space-y-3">
                <label htmlFor="adm-note" className="sr-only">Заметка</label>
                <textarea id="adm-note" className="field-input" rows={4} value={note} onChange={(e) => setNote(e.target.value)} />
                <div className="flex gap-2">
                  <button type="button" className="btn-primary min-h-9 px-3 py-1.5" onClick={saveNote} disabled={busy}>Сохранить</button>
                  <button type="button" className="btn-ghost min-h-9 px-3 py-1.5" onClick={() => setNote(null)}>Отмена</button>
                </div>
              </div>
            )}
          </Panel>
          <Panel title="Письма клиенту">
            {b.emails.length ? (
              <ul className="space-y-2 text-sm">
                {b.emails.map((e) => (
                  <li key={e.id}>
                    <span className="font-medium">{e.subject}</span>
                    <span className="block text-xs text-mountain-600">{ruDateTime(e.created_at)} · {e.to_addr} · {e.status === "sent" ? "отправлено" : e.status === "logged" ? "в журнале (SMTP не настроен)" : "ошибка"}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-mountain-600">Писем не было.</p>
            )}
            <Link to="/admin/emails" className="mt-3 inline-block text-sm font-semibold text-mountain-700 hover:underline">Журнал писем</Link>
          </Panel>
        </div>
      </div>

      {(dialog === "payment" || dialog === "refund") && <PaymentForm booking={b} kind={dialog} onClose={() => setDialog(null)} onSaved={() => { setDialog(null); reload(); }} />}
      {dialog === "cancel" && <CancelForm booking={b} onClose={() => setDialog(null)} onSaved={() => { setDialog(null); reload(); }} />}
    </AdminPage>
  );
}
