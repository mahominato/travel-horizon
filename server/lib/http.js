export class HttpError extends Error {
  constructor(status, message, fields) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

// Express 4 does not catch rejected promises from handlers.
export const handle = (fn) => (req, res, next) => {
  try {
    const out = fn(req, res, next);
    if (out && typeof out.catch === "function") out.catch(next);
  } catch (e) {
    next(e);
  }
};

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const LANGS = ["en", "ru"];

function isValidDate(s) {
  if (!DATE_RE.test(s)) return false;
  const d = new Date(s + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

/**
 * Collects field errors and throws one 400 with all of them.
 * Every method returns the cleaned value.
 */
export function validator() {
  const errors = {};
  const fail = (field, msg) => {
    if (!errors[field]) errors[field] = msg;
  };
  return {
    errors,
    fail,
    str(field, value, { required = true, max = 2000, min = 0 } = {}) {
      const s = typeof value === "string" ? value.trim() : value == null ? "" : String(value).trim();
      if (!s) {
        if (required) fail(field, "required");
        return "";
      }
      if (s.length < min) fail(field, `min ${min} characters`);
      if (s.length > max) fail(field, `max ${max} characters`);
      return s;
    },
    slug(field, value) {
      const s = this.str(field, value, { max: 80 });
      if (s && !SLUG_RE.test(s)) fail(field, "use lowercase latin letters, digits and hyphens");
      return s;
    },
    email(field, value, opts = {}) {
      const s = this.str(field, value, { max: 200, ...opts });
      if (s && !EMAIL_RE.test(s)) fail(field, "invalid email");
      return s.toLowerCase();
    },
    phone(field, value, opts = {}) {
      const s = this.str(field, value, { max: 40, ...opts });
      const digits = s.replace(/\D/g, "");
      if (s && (digits.length < 9 || digits.length > 15 || /[^\d\s()+-]/.test(s))) fail(field, "invalid phone");
      return s;
    },
    int(field, value, { min = -Infinity, max = Infinity, required = true } = {}) {
      if (value === "" || value == null) {
        if (required) fail(field, "required");
        return null;
      }
      const n = Number(value);
      if (!Number.isInteger(n)) {
        fail(field, "must be a whole number");
        return null;
      }
      if (n < min || n > max) fail(field, `must be between ${min} and ${max}`);
      return n;
    },
    bool: (value) => value === true || value === 1 || value === "1" || value === "true",
    oneOf(field, value, list) {
      if (!list.includes(value)) fail(field, `must be one of: ${list.join(", ")}`);
      return value;
    },
    date(field, value, { required = true } = {}) {
      if (!value) {
        if (required) fail(field, "required");
        return null;
      }
      if (!isValidDate(String(value))) fail(field, "invalid date (YYYY-MM-DD)");
      return String(value);
    },
    // {en, ru}; at least one language required unless optional.
    i18n(field, value, { required = true, max = 5000 } = {}) {
      const out = {};
      const obj = value && typeof value === "object" ? value : {};
      for (const l of LANGS) {
        const s = typeof obj[l] === "string" ? obj[l].trim() : "";
        if (s.length > max) fail(`${field}.${l}`, `max ${max} characters`);
        out[l] = s;
      }
      if (required && !out.en && !out.ru) fail(field, "required");
      return out;
    },
    // {en: [..], ru: [..]}
    i18nList(field, value, { maxItems = 40 } = {}) {
      const out = {};
      const obj = value && typeof value === "object" ? value : {};
      for (const l of LANGS) {
        const arr = Array.isArray(obj[l]) ? obj[l] : [];
        out[l] = arr.map((s) => String(s ?? "").trim()).filter(Boolean).slice(0, maxItems);
        if (out[l].some((s) => s.length > 500)) fail(`${field}.${l}`, "items max 500 characters");
      }
      return out;
    },
    image(field, value) {
      const s = this.str(field, value, { required: false, max: 300 });
      if (s && !/^\/(photos|uploads)\/[\w.-]+$/.test(s) && !/^photo:[\w-]+$/.test(s)) fail(field, "invalid image");
      return s || null;
    },
    done() {
      if (Object.keys(errors).length) throw new HttpError(400, "Please check the highlighted fields.", errors);
    },
  };
}

export function todayIso() {
  return new Date().toISOString().slice(0, 10);
}
