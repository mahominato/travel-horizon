import { Link, useNavigate } from "react-router-dom";
import { AlertTriangle, Plus } from "lucide-react";
import { useApi } from "../lib/api.js";
import { useAuth } from "./AdminApp.jsx";
import { AdminPage, Badge, BOOKING_STATUS, DataTable, DEPARTURE_STATE, LoadError, Loading, Panel, PAYMENT_STATUS, ru, ruDate, usd } from "./ui.jsx";

function Stat({ label, value, hint, to }) {
  const body = (
    <>
      <p className="text-sm text-mountain-600">{label}</p>
      <p className="num mt-1 text-3xl font-bold tracking-tight text-mountain-900">{value}</p>
      {hint && <p className="mt-1 text-xs text-mountain-600">{hint}</p>}
    </>
  );
  return to ? (
    <Link to={to} className="block rounded-xl border border-sand-200 bg-white p-5 hover:border-mountain-300">
      {body}
    </Link>
  ) : (
    <div className="rounded-xl border border-sand-200 bg-white p-5">{body}</div>
  );
}

export const bookingColumns = [
  { key: "ref", label: "Номер", sortValue: (b) => b.id, render: (b) => <Link to={`/admin/bookings/${b.id}`} className="font-semibold text-mountain-900 hover:underline" onClick={(e) => e.stopPropagation()}>{b.ref}</Link> },
  { key: "tour", label: "Тур и дата", sortValue: (b) => b.start_date, render: (b) => (<><span className="block font-medium text-mountain-900">{ru(b.tour_title)}</span><span className="text-xs text-mountain-600">{ruDate(b.start_date)} · {b.travelers} чел.</span></>) },
  { key: "customer", label: "Клиент", sortValue: (b) => b.customer_name.toLowerCase(), render: (b) => (<><span className="block">{b.customer_name}</span><span className="text-xs text-mountain-600">{b.customer_phone}</span></>) },
  { key: "status", label: "Статус", sortValue: (b) => b.status, render: (b) => <Badge map={BOOKING_STATUS} value={b.status} /> },
  { key: "payment", label: "Оплата", sortValue: (b) => b.payment.status, render: (b) => <Badge map={PAYMENT_STATUS} value={b.payment.status} /> },
  { key: "total", label: "Сумма", align: "right", sortValue: (b) => b.total_amount, render: (b) => (<><span className="block font-semibold">{usd(b.total_amount)}</span><span className="text-xs text-mountain-600">оплачено {usd(b.payment.paid)}</span></>) },
];

export default function Dashboard() {
  const { data, error, loading, reload } = useApi("/admin/stats");
  const { integrations } = useAuth();
  const navigate = useNavigate();

  return (
    <AdminPage
      title="Обзор"
      sub="Бронирования, ближайшие выезды и то, что требует внимания."
      actions={
        <Link to="/admin/tours/new" className="btn-primary">
          <Plus size={16} aria-hidden="true" /> Новый тур
        </Link>
      }
    >
      {integrations && (!integrations.email || integrations.demoPayments) && (
        <div className="mb-6 flex items-start gap-2 rounded-xl border border-sand-300 bg-sand-100 p-4 text-sm text-sand-600">
          <AlertTriangle size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
          <div>
            {integrations.demoPayments && <p>Включён демо-режим оплаты: туристы могут записать симулированный платёж (помечается как «демо»). Отключите DEMO_PAYMENTS в .env для реальной работы.</p>}
            {!integrations.email && <p>Почта не настроена (SMTP): письма не отправляются, а сохраняются в «Журнале писем».</p>}
            {!integrations.telegram && <p>Уведомления в Telegram не настроены.</p>}
          </div>
        </div>
      )}
      {loading && !data ? (
        <Loading />
      ) : error ? (
        <LoadError error={error} onRetry={reload} />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label="Всего бронирований" value={data.totals.bookings} hint={`активных: ${data.totals.active}`} to="/admin/bookings" />
            <Stat label="Ждут подтверждения" value={data.totals.pending} hint={`лист ожидания: ${data.totals.waitlist}`} to="/admin/bookings?status=pending" />
            <Stat label="Получено (за вычетом возвратов)" value={usd(data.revenue.total)} hint={`за этот месяц: ${usd(data.revenue.month)}${data.revenue.demo ? ` · демо-платежей всего: ${usd(data.revenue.demo)}, это не настоящие деньги` : ""}`} />
            <Stat label="Ожидается к оплате" value={usd(data.revenue.outstanding)} hint={`нужно вернуть по ${data.totals.refundsPending} брон.`} />
            <Stat label="Опубликовано туров" value={`${data.totals.toursPublished} / ${data.totals.toursTotal}`} to="/admin/tours" />
            <Stat label="Открытых выездов впереди" value={data.totals.upcomingDepartures} />
            <Stat label="Туристов на будущие выезды" value={data.totals.travelersUpcoming} />
          </div>

          <Panel title="Требует внимания" actions={<Link to="/admin/bookings" className="text-sm font-semibold text-mountain-700 hover:underline">Все бронирования</Link>}>
            {data.attention.length ? (
              <DataTable columns={bookingColumns} rows={data.attention} onRowClick={(b) => navigate(`/admin/bookings/${b.id}`)} />
            ) : (
              <p className="text-sm text-mountain-600">Нет заявок, ожидающих действий.</p>
            )}
          </Panel>

          <div className="grid gap-6 xl:grid-cols-2">
            <Panel title="Ближайшие выезды">
              {data.upcoming.length ? (
                <ul className="divide-y divide-sand-100">
                  {data.upcoming.map((d) => (
                    <li key={d.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                      <div className="min-w-0">
                        <Link to={`/admin/tours/${d.tour_id}#departures`} className="block truncate font-medium text-mountain-900 hover:underline">{ru(d.tour_title)}</Link>
                        <span className="text-xs text-mountain-600">{ruDate(d.start_date)}{d.waitlisted ? ` · ожидают: ${d.waitlisted}` : ""}</span>
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        <span className="num text-mountain-700">{d.booked}/{d.total_seats}</span>
                        <Badge map={DEPARTURE_STATE} value={d.state} />
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-mountain-600">Нет запланированных выездов.</p>
              )}
            </Panel>
            <Panel title="Последние бронирования">
              {data.recent.length ? (
                <ul className="divide-y divide-sand-100">
                  {data.recent.map((b) => (
                    <li key={b.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                      <div className="min-w-0">
                        <Link to={`/admin/bookings/${b.id}`} className="font-semibold text-mountain-900 hover:underline">{b.ref}</Link>
                        <span className="block truncate text-xs text-mountain-600">{b.customer_name} · {ru(b.tour_title)}</span>
                      </div>
                      <Badge map={BOOKING_STATUS} value={b.status} />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-mountain-600">Бронирований пока нет.</p>
              )}
            </Panel>
          </div>
        </div>
      )}
    </AdminPage>
  );
}
