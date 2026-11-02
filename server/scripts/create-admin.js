/**
 * Creates a manager account or resets its password.
 *   npm run admin:create -- --email manager@example.com --name "Aida"
 * The password is asked interactively (input hidden), or read from the ADMIN_PASSWORD environment variable.
 */
import readline from "node:readline";
import { db, migrate } from "../db.js";
import { hashPassword } from "../lib/auth.js";

function arg(name) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
}

function askHidden(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = (s) => rl.output.write(s.includes(question) ? s : "*");
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    });
  });
}

migrate();
const email = (arg("email") || "").trim().toLowerCase();
const name = (arg("name") || "Manager").trim();
if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
  console.error('Usage: npm run admin:create -- --email manager@example.com [--name "Name"]');
  process.exit(1);
}
const password = process.env.ADMIN_PASSWORD || (await askHidden("Password (at least 10 characters): "));
if (!password || password.length < 10) {
  console.error("The password must be at least 10 characters long.");
  process.exit(1);
}
const hash = hashPassword(password);
const existing = db.prepare("SELECT id FROM admin_users WHERE email = ?").get(email);
if (existing) {
  db.prepare("UPDATE admin_users SET password_hash = ?, name = ? WHERE id = ?").run(hash, name, existing.id);
  db.prepare("DELETE FROM sessions WHERE user_id = ?").run(existing.id);
  console.log(`Password updated for ${email}. Existing sessions were signed out.`);
} else {
  db.prepare("INSERT INTO admin_users (email, name, password_hash) VALUES (?, ?, ?)").run(email, name, hash);
  console.log(`Manager account created: ${email}. Sign in at /admin/login`);
}
