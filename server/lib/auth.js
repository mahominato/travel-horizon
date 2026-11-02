import crypto from "node:crypto";
import { db } from "../db.js";
import { HttpError } from "./http.js";

const SESSION_HOURS = 12;
const MAX_FAILURES = 5;
const LOCK_MINUTES = 15;
export const COOKIE = "nb_admin";

const SCRYPT = { N: 16384, r: 8, p: 1, keylen: 64 };

export function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, SCRYPT.keylen, { N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p });
  return `scrypt$${SCRYPT.N}$${SCRYPT.r}$${SCRYPT.p}$${salt.toString("base64")}$${hash.toString("base64")}`;
}

export function verifyPassword(password, stored) {
  const [scheme, N, r, p, salt, hash] = String(stored).split("$");
  if (scheme !== "scrypt") return false;
  const expected = Buffer.from(hash, "base64");
  const actual = crypto.scryptSync(password, Buffer.from(salt, "base64"), expected.length, { N: +N, r: +r, p: +p });
  return crypto.timingSafeEqual(expected, actual);
}

export const sha256 = (s) => crypto.createHash("sha256").update(s).digest("hex");
export const randomToken = (bytes = 32) => crypto.randomBytes(bytes).toString("base64url");

// Same work for unknown emails, so response time does not reveal which accounts exist.
const DUMMY_HASH = hashPassword(randomToken());

function attemptKey(email, ip) {
  return `${email.toLowerCase()}|${ip}`;
}

function lockedUntil(key) {
  const row = db.prepare("SELECT locked_until FROM login_attempts WHERE key = ?").get(key);
  if (row?.locked_until && new Date(row.locked_until) > new Date()) return row.locked_until;
  return null;
}

function recordFailure(key) {
  const row = db.prepare("SELECT failures, locked_until FROM login_attempts WHERE key = ?").get(key);
  const expired = row?.locked_until && new Date(row.locked_until) <= new Date();
  const failures = (expired ? 0 : row?.failures || 0) + 1;
  const lock = failures >= MAX_FAILURES ? new Date(Date.now() + LOCK_MINUTES * 60000).toISOString() : null;
  db.prepare(
    "INSERT INTO login_attempts (key, failures, locked_until) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET failures = excluded.failures, locked_until = excluded.locked_until"
  ).run(key, failures, lock);
  return { failures, lock };
}

export function login(email, password, ip) {
  const key = attemptKey(email, ip);
  const until = lockedUntil(key);
  if (until) throw new HttpError(429, `Too many failed attempts. Try again after ${new Date(until).toLocaleTimeString("ru-RU")}.`);

  const user = db.prepare("SELECT * FROM admin_users WHERE email = ?").get(email.toLowerCase());
  const ok = verifyPassword(password, user ? user.password_hash : DUMMY_HASH) && !!user;
  if (!ok) {
    const { failures, lock } = recordFailure(key);
    if (lock) throw new HttpError(429, `Too many failed attempts. Sign-in is blocked for ${LOCK_MINUTES} minutes.`);
    throw new HttpError(401, `Wrong email or password. Attempts left: ${MAX_FAILURES - failures}.`);
  }
  db.prepare("DELETE FROM login_attempts WHERE key = ?").run(key);

  const token = randomToken();
  const expires = new Date(Date.now() + SESSION_HOURS * 3600000).toISOString();
  db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)").run(sha256(token), user.id, expires);
  db.prepare("UPDATE admin_users SET last_login_at = datetime('now') WHERE id = ?").run(user.id);
  db.prepare("DELETE FROM sessions WHERE expires_at < ?").run(new Date().toISOString());
  return { token, expires, user: publicUser(user) };
}

export function logout(token) {
  if (token) db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(sha256(token));
}

export const publicUser = (u) => ({ id: u.id, email: u.email, name: u.name });

export function cookieOptions(expires) {
  return {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.COOKIE_SECURE === "true",
    path: "/",
    ...(expires ? { expires: new Date(expires) } : {}),
  };
}

function readCookie(req, name) {
  const header = req.headers.cookie || "";
  for (const part of header.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return decodeURIComponent(v.join("="));
  }
  return null;
}

export function sessionUser(req) {
  const token = readCookie(req, COOKIE);
  if (!token) return null;
  const row = db
    .prepare("SELECT u.* FROM sessions s JOIN admin_users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?")
    .get(sha256(token), new Date().toISOString());
  return row ? { user: publicUser(row), token } : null;
}

export function requireAdmin(req, res, next) {
  const s = sessionUser(req);
  if (!s) return next(new HttpError(401, "Sign in required"));
  // State-changing requests must come from our own pages (cookie is SameSite=Strict as well).
  if (req.method !== "GET" && req.get("X-Requested-With") !== "nomadbooking") return next(new HttpError(403, "Forbidden"));
  req.admin = s.user;
  next();
}

export { readCookie };
