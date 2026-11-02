import nodemailer from "nodemailer";
import { db } from "../db.js";

let transport = null;
if (process.env.SMTP_HOST) {
  transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === "true",
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
  });
}

export const integrations = {
  email: !!transport,
  telegram: !!(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID),
  demoPayments: process.env.DEMO_PAYMENTS !== "false",
};

/**
 * Sends an email when SMTP is configured; otherwise stores it in the outbox with status "logged",
 * so the manager can see in the admin panel exactly what would have been sent.
 */
export async function sendEmail({ to, subject, text, bookingId = null }) {
  if (!to) return;
  const insert = db.prepare("INSERT INTO email_outbox (to_addr, subject, body, status, error, booking_id) VALUES (?, ?, ?, ?, ?, ?)");
  if (!transport) {
    insert.run(to, subject, text, "logged", null, bookingId);
    return;
  }
  try {
    await transport.sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, to, subject, text });
    insert.run(to, subject, text, "sent", null, bookingId);
  } catch (e) {
    insert.run(to, subject, text, "failed", String(e.message || e).slice(0, 500), bookingId);
    console.error("Email failed:", e.message);
  }
}

export async function notifyManager(text) {
  if (process.env.MANAGER_EMAIL) await sendEmail({ to: process.env.MANAGER_EMAIL, subject: text.split("\n")[0], text });
  if (!integrations.telegram) return;
  try {
    const r = await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: process.env.TELEGRAM_CHAT_ID, text }),
    });
    if (!r.ok) console.error("Telegram failed:", r.status, await r.text());
  } catch (e) {
    console.error("Telegram failed:", e.message);
  }
}

// Fire-and-forget: a notification problem must never fail the booking itself.
export function background(promise) {
  Promise.resolve(promise).catch((e) => console.error("Background task failed:", e));
}
