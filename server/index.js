import express from "express";
import fs from "node:fs";
import path from "node:path";
import { ROOT, migrate, db } from "./db.js";
import { HttpError } from "./lib/http.js";
import { seedIfEmpty } from "./seed/seed.js";
import publicRoutes from "./routes/public.js";
import adminRoutes from "./routes/admin.js";
import { UPLOAD_DIR } from "./services/photos.js";
import { headFor, sitemapXml, robotsTxt } from "./services/seo.js";
import swaggerUi from "swagger-ui-express";
import { openapi } from "./docs/openapi.js";

const applied = migrate();
if (applied.length) console.log("Applied migrations:", applied.join(", "));
if (seedIfEmpty()) console.log("Database was empty: demo tours and content were added.");

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", "loopback");
app.use(express.json({ limit: "200kb" }));

app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  next();
});

app.use("/api", (req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});
// API documentation: Swagger UI at /api/docs, raw OpenAPI spec at /api/openapi.json.
app.get("/api/openapi.json", (req, res) => res.json(openapi));
app.use(
  "/api/docs",
  swaggerUi.serve,
  swaggerUi.setup(openapi, {
    customSiteTitle: "Travel Horizon API",
    swaggerOptions: {
      persistAuthorization: true,
      displayRequestDuration: true,
      // Admin write requests need this CSRF header; add it so "Try it out" works after POST /admin/login.
      requestInterceptor: (req) => {
        req.headers["X-Requested-With"] = "nomadbooking";
        return req;
      },
    },
  })
);
app.use("/api", publicRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api", (req, res, next) => next(new HttpError(404, "Not found")));

app.use("/uploads", express.static(UPLOAD_DIR, { maxAge: "30d", fallthrough: false }));
app.get("/sitemap.xml", (req, res) => res.type("application/xml").send(sitemapXml()));
app.get("/robots.txt", (req, res) => res.type("text/plain").send(robotsTxt()));

// Production: serve the built site with per-page <head> tags.
const dist = path.join(ROOT, "web", "dist");
const indexFile = path.join(dist, "index.html");
if (fs.existsSync(indexFile)) {
  const template = fs.readFileSync(indexFile, "utf8");
  app.use("/assets", express.static(path.join(dist, "assets"), { maxAge: "1y", immutable: true }));
  app.use(express.static(dist, { index: false, maxAge: "7d" }));
  app.get("*", (req, res) => {
    const lang = req.query.lang === "ru" ? "ru" : "en";
    const { head, status } = headFor(req.path, lang);
    const html = template.replace(/<title>.*?<\/title>/s, "").replace("<!--seo-->", head).replace('<html lang="en">', `<html lang="${lang}">`);
    res.status(status).type("html").send(html);
  });
} else {
  app.get("/", (req, res) =>
    res.type("text").send("API is running. Start the website with `npm run dev` (http://localhost:5173) or build it with `npm run build`.")
  );
}

app.use((err, req, res, next) => {
  void next;
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message, fields: err.fields });
  if (err?.type === "entity.parse.failed") return res.status(400).json({ error: "Invalid JSON" });
  if (err?.status === 404 || err?.statusCode === 404) return res.status(404).json({ error: "Not found" });
  console.error(err);
  res.status(500).json({ error: "Something went wrong on our side. Please try again." });
});

const port = Number(process.env.PORT || 4173);
const host = process.env.HOST || "127.0.0.1";
const server = app.listen(port, host, () => console.log(`Travel Horizon server: http://localhost:${port}`));
server.on("error", (e) => {
  if (e.code === "EADDRINUSE") {
    console.error(`Port ${port} is already in use: the site is probably already running in another terminal. Close it (Ctrl+C) or set another PORT in .env.`);
    process.exit(1);
  }
  throw e;
});

function shutdown() {
  server.close(() => {
    db.close();
    process.exit(0);
  });
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
