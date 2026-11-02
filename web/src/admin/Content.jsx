import { useEffect, useState } from "react";
import { Plus, Save, Trash2 } from "lucide-react";
import { api, useApi } from "../lib/api.js";
import { useSite } from "../lib/site.jsx";
import { AdminPage, I18nInput, ImagePicker, LoadError, Loading, Panel, SelectInput, TextInput, Toggle, useAction } from "./ui.jsx";

const SECTIONS = [
  ["site", "Сайт"],
  ["hero", "Главный экран"],
  ["contact", "Контакты"],
  ["social", "Соцсети"],
  ["about", "О нас"],
  ["home", "Блоки главной"],
  ["booking", "Правила брони"],
  ["policies", "Тексты правил"],
];

const WHY_ICONS = [
  ["users", "Люди"],
  ["receipt", "Чек"],
  ["calendar", "Календарь"],
  ["phone", "Телефон"],
];

/** One settings block with its own Save button; saving reloads the public site data too. */
function useSection(all, key, onSaved) {
  const [value, setValue] = useState(all[key]);
  const [dirty, setDirty] = useState(false);
  const [run, busy] = useAction();
  const { reloadSite } = useSite();
  useEffect(() => {
    setValue(all[key]);
    setDirty(false);
  }, [all, key]);
  const set = (patch) => {
    setValue((v) => (Array.isArray(v) ? patch : { ...v, ...patch }));
    setDirty(true);
  };
  const save = async (k = key, body = value) => {
    const r = await run(() => api(`/admin/settings/${k}`, { method: "PUT", body }), "Сохранено. Изменения уже на сайте.");
    if (r.ok) {
      setDirty(false);
      onSaved(r.data);
      reloadSite();
    }
    return r;
  };
  return { value, set, save, busy, dirty };
}

function SaveBar({ onSave, busy, dirty }) {
  return (
    <div className="sticky bottom-0 -mx-5 -mb-5 mt-6 flex items-center justify-end gap-3 rounded-b-xl border-t border-sand-100 bg-white/95 px-5 py-3 backdrop-blur">
      {dirty && <span className="text-sm text-clay-700">Есть несохранённые изменения</span>}
      <button type="button" className="btn-primary" onClick={() => onSave()} disabled={busy}>
        <Save size={16} aria-hidden="true" /> {busy ? "Сохранение…" : "Сохранить"}
      </button>
    </div>
  );
}

function SiteSection({ all, onSaved }) {
  const s = useSection(all, "site", onSaved);
  return (
    <Panel title="Название и демо-режим">
      <div className="space-y-5">
        <TextInput label="Название компании" value={s.value.name} onChange={(v) => s.set({ name: v })} />
        <I18nInput label="Слоган" name="tagline" value={s.value.tagline} onChange={(v) => s.set({ tagline: v })} />
        <Toggle label="Показывать плашку «Демо-версия»" hint="Выключите, когда туры, цены и контакты станут настоящими." checked={s.value.demoNotice} onChange={(v) => s.set({ demoNotice: v })} />
        <I18nInput label="Текст плашки" name="demoText" value={s.value.demoText} onChange={(v) => s.set({ demoText: v })} multiline rows={2} />
      </div>
      <SaveBar onSave={s.save} busy={s.busy} dirty={s.dirty} />
    </Panel>
  );
}

function HeroSection({ all, onSaved }) {
  const s = useSection(all, "hero", onSaved);
  return (
    <Panel title="Главный экран">
      <div className="space-y-5">
        <ImagePicker label="Фото" value={s.value.image} onChange={(v) => s.set({ image: v })} />
        <I18nInput label="Надзаголовок" name="eyebrow" value={s.value.eyebrow} onChange={(v) => s.set({ eyebrow: v })} />
        <I18nInput label="Заголовок" name="title" value={s.value.title} onChange={(v) => s.set({ title: v })} multiline rows={2} />
        <I18nInput label="Описание" name="subtitle" value={s.value.subtitle} onChange={(v) => s.set({ subtitle: v })} multiline rows={3} />
      </div>
      <SaveBar onSave={s.save} busy={s.busy} dirty={s.dirty} />
    </Panel>
  );
}

function ContactSection({ all, onSaved }) {
  const s = useSection(all, "contact", onSaved);
  return (
    <Panel title="Контакты">
      <div className="grid gap-5 md:grid-cols-2">
        <TextInput label="Телефон" value={s.value.phone} onChange={(v) => s.set({ phone: v })} />
        <TextInput label="Email" type="email" value={s.value.email} onChange={(v) => s.set({ email: v })} />
        <TextInput label="WhatsApp" hint="Номер с кодом страны, только цифры: 996555123456" value={s.value.whatsapp} onChange={(v) => s.set({ whatsapp: v })} />
        <TextInput label="Telegram" hint="Имя пользователя без @" value={s.value.telegram} onChange={(v) => s.set({ telegram: v })} />
      </div>
      <div className="mt-5 space-y-5">
        <I18nInput label="Адрес офиса" name="address" value={s.value.address} onChange={(v) => s.set({ address: v })} />
        <I18nInput label="Часы работы" name="hours" value={s.value.hours} onChange={(v) => s.set({ hours: v })} />
        <I18nInput label="Экстренная связь во время тура" name="emergency" value={s.value.emergency} onChange={(v) => s.set({ emergency: v })} multiline rows={2} />
      </div>
      <SaveBar onSave={s.save} busy={s.busy} dirty={s.dirty} />
    </Panel>
  );
}

function SocialSection({ all, onSaved }) {
  const s = useSection(all, "social", onSaved);
  return (
    <Panel title="Соцсети">
      <p className="mb-4 text-sm text-mountain-600">Полные ссылки, начиная с https://. Пустые поля на сайте не показываются.</p>
      <div className="grid gap-5 md:grid-cols-2">
        {["instagram", "facebook", "tiktok", "youtube"].map((k) => (
          <TextInput key={k} label={k[0].toUpperCase() + k.slice(1)} type="url" placeholder="https://" value={s.value[k]} onChange={(v) => s.set({ [k]: v })} />
        ))}
      </div>
      <SaveBar onSave={s.save} busy={s.busy} dirty={s.dirty} />
    </Panel>
  );
}

function AboutSection({ all, onSaved }) {
  const s = useSection(all, "about", onSaved);
  return (
    <Panel title="О нас">
      <div className="space-y-5">
        <I18nInput label="Заголовок" name="title" value={s.value.title} onChange={(v) => s.set({ title: v })} />
        <I18nInput label="Текст" hint="Абзацы разделяйте пустой строкой." name="body" value={s.value.body} onChange={(v) => s.set({ body: v })} multiline rows={8} />
        <I18nInput label="Реквизиты компании" hint="Регистрационный номер, лицензия, юридический адрес." name="company" value={s.value.company} onChange={(v) => s.set({ company: v })} multiline rows={3} />
      </div>
      <SaveBar onSave={s.save} busy={s.busy} dirty={s.dirty} />
    </Panel>
  );
}

function HomeSection({ all, onSaved }) {
  const s = useSection(all, "home", onSaved);
  const why = s.value.why;
  const exp = s.value.experiences;
  const setWhy = (i, patch) => s.set({ why: why.map((w, j) => (j === i ? { ...w, ...patch } : w)) });
  const setExp = (i, patch) => s.set({ experiences: exp.map((w, j) => (j === i ? { ...w, ...patch } : w)) });
  return (
    <Panel title="Блоки главной страницы">
      <h3 className="font-semibold text-mountain-900">«Почему с нами»</h3>
      <ul className="mt-3 space-y-4">
        {why.map((w, i) => (
          <li key={i} className="rounded-lg border border-sand-200 p-4">
            <div className="mb-3 flex items-end justify-between gap-3">
              <div className="w-48"><SelectInput label="Иконка" value={w.icon} onChange={(v) => setWhy(i, { icon: v })} options={WHY_ICONS} /></div>
              <button type="button" className="rounded p-2 text-clay-700 hover:bg-clay-50" aria-label={`Удалить пункт ${i + 1}`} onClick={() => s.set({ why: why.filter((_, j) => j !== i) })}><Trash2 size={16} aria-hidden="true" /></button>
            </div>
            <div className="space-y-4">
              <I18nInput label="Заголовок" name={`why${i}t`} value={w.title} onChange={(v) => setWhy(i, { title: v })} />
              <I18nInput label="Текст" name={`why${i}b`} value={w.body} onChange={(v) => setWhy(i, { body: v })} multiline rows={2} />
            </div>
          </li>
        ))}
      </ul>
      {why.length < 8 && (
        <button type="button" className="btn-secondary mt-3 min-h-9 px-3 py-1.5" onClick={() => s.set({ why: [...why, { icon: "users", title: { en: "", ru: "" }, body: { en: "", ru: "" } }] })}>
          <Plus size={15} aria-hidden="true" /> Добавить пункт
        </button>
      )}

      <h3 className="mt-8 font-semibold text-mountain-900">«Больше, чем достопримечательности»</h3>
      <ul className="mt-3 space-y-4">
        {exp.map((w, i) => (
          <li key={i} className="rounded-lg border border-sand-200 p-4">
            <div className="mb-3 flex items-start justify-between gap-3">
              <ImagePicker label="Фото" value={w.image} onChange={(v) => setExp(i, { image: v })} />
              <button type="button" className="rounded p-2 text-clay-700 hover:bg-clay-50" aria-label={`Удалить блок ${i + 1}`} onClick={() => s.set({ experiences: exp.filter((_, j) => j !== i) })}><Trash2 size={16} aria-hidden="true" /></button>
            </div>
            <div className="space-y-4">
              <I18nInput label="Заголовок" name={`exp${i}t`} value={w.title} onChange={(v) => setExp(i, { title: v })} />
              <I18nInput label="Текст" name={`exp${i}b`} value={w.body} onChange={(v) => setExp(i, { body: v })} multiline rows={2} />
            </div>
          </li>
        ))}
      </ul>
      {exp.length < 6 && (
        <button type="button" className="btn-secondary mt-3 min-h-9 px-3 py-1.5" onClick={() => s.set({ experiences: [...exp, { image: null, title: { en: "", ru: "" }, body: { en: "", ru: "" } }] })}>
          <Plus size={15} aria-hidden="true" /> Добавить блок
        </button>
      )}
      <SaveBar onSave={s.save} busy={s.busy} dirty={s.dirty} />
    </Panel>
  );
}

function BookingSection({ all, onSaved }) {
  const b = useSection(all, "booking", onSaved);
  const r = useSection(all, "refundTiers", onSaved);
  const tiers = r.value;
  const setTier = (i, patch) => r.set(tiers.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const saveBoth = async () => {
    if (b.dirty) await b.save();
    if (r.dirty) await r.save();
  };
  return (
    <Panel title="Правила бронирования и возврата">
      <div className="grid gap-5 md:grid-cols-2">
        <TextInput label="Предоплата, %" type="number" min={1} max={100} value={b.value.depositPercent} onChange={(v) => b.set({ depositPercent: Number(v) })} />
        <TextInput label="Остаток оплачивается за … дней до выезда" hint="Предоплата недоступна, если до выезда меньше этого срока" type="number" min={0} value={b.value.balanceDueDays} onChange={(v) => b.set({ balanceDueDays: Number(v) })} />
      </div>
      <h3 className="mt-8 font-semibold text-mountain-900">Возврат при отмене клиентом</h3>
      <p className="mt-1 text-sm text-mountain-600">Сколько процентов стоимости компания удерживает, если до выезда осталось N или больше дней. Нужно правило для 0 дней.</p>
      <ul className="mt-4 space-y-3">
        {tiers.map((tier, i) => (
          <li key={i} className="flex flex-wrap items-end gap-3">
            <div className="w-40"><TextInput label="От, дней" type="number" min={0} value={tier.minDays} onChange={(v) => setTier(i, { minDays: Number(v) })} /></div>
            <div className="w-48"><TextInput label="Удерживается, %" type="number" min={0} max={100} value={tier.retainPercent} onChange={(v) => setTier(i, { retainPercent: Number(v) })} /></div>
            <p className="pb-3 text-sm text-mountain-700">→ возврат {100 - (tier.retainPercent || 0)}%</p>
            <button type="button" className="mb-1 rounded p-2 text-clay-700 hover:bg-clay-50" aria-label={`Удалить правило ${i + 1}`} onClick={() => r.set(tiers.filter((_, j) => j !== i))}><Trash2 size={16} aria-hidden="true" /></button>
          </li>
        ))}
      </ul>
      <button type="button" className="btn-secondary mt-3 min-h-9 px-3 py-1.5" onClick={() => r.set([...tiers, { minDays: 0, retainPercent: 100 }])}>
        <Plus size={15} aria-hidden="true" /> Добавить правило
      </button>
      <SaveBar onSave={saveBoth} busy={b.busy || r.busy} dirty={b.dirty || r.dirty} />
    </Panel>
  );
}

function PoliciesSection({ all, onSaved }) {
  const s = useSection(all, "policies", onSaved);
  const labels = { cancellation: "Отмена и возврат", payment: "Оплата", terms: "Условия бронирования", privacy: "Конфиденциальность" };
  return (
    <Panel title="Тексты правил">
      <div className="space-y-6">
        {Object.keys(labels).map((k) => (
          <I18nInput key={k} label={labels[k]} hint="Абзацы разделяйте пустой строкой." name={k} value={s.value[k]} onChange={(v) => s.set({ [k]: v })} multiline rows={7} />
        ))}
      </div>
      <SaveBar onSave={s.save} busy={s.busy} dirty={s.dirty} />
    </Panel>
  );
}

const VIEWS = { site: SiteSection, hero: HeroSection, contact: ContactSection, social: SocialSection, about: AboutSection, home: HomeSection, booking: BookingSection, policies: PoliciesSection };

export default function Content() {
  const { data, error, loading, reload, setData } = useApi("/admin/settings");
  const [section, setSection] = useState("site");
  const View = VIEWS[section];
  return (
    <AdminPage title="Контент и контакты" sub="Тексты сайта на двух языках. Изменения появляются на сайте сразу после сохранения.">
      <div className="grid gap-6 lg:grid-cols-[13rem_1fr]">
        <nav aria-label="Разделы контента">
          <ul className="flex gap-1 overflow-x-auto lg:flex-col">
            {SECTIONS.map(([k, label]) => (
              <li key={k}>
                <button type="button" aria-current={section === k ? "page" : undefined} onClick={() => setSection(k)} className={`w-full whitespace-nowrap rounded-lg px-3 py-2 text-left text-sm font-medium ${section === k ? "bg-white text-mountain-900 shadow-sm ring-1 ring-sand-200" : "text-mountain-700 hover:bg-white/60"}`}>
                  {label}
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <div className="min-w-0">{loading && !data ? <Loading /> : error ? <LoadError error={error} onRetry={reload} /> : <View key={section} all={data} onSaved={setData} />}</div>
      </div>
    </AdminPage>
  );
}
