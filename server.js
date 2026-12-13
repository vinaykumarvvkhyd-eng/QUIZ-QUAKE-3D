/* QuizQuake backend — zero-dependency Node.js server (REST API + static hosting).
   Auth: scrypt-hashed passwords + HS256 signed tokens. Storage: JSON file in server/data/. */
"use strict";
const http = require("http"), fs = require("fs"), path = require("path"), crypto = require("crypto");

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC = path.join(__dirname, "..");                       // front end lives in the project root
const BLOCKED = /^\/(server|node_modules|\.git)(\/|$)|^\/(package(-lock)?\.json|\.gitignore|README\.md)$/i;
const DATA = path.join(__dirname, "data");
const DB_FILE = path.join(DATA, "db.json");
fs.mkdirSync(DATA, { recursive: true });

const SECRET = process.env.JWT_SECRET || (() => {
  const f = path.join(DATA, "secret.key");
  if (!fs.existsSync(f)) fs.writeFileSync(f, crypto.randomBytes(48).toString("hex"));
  return fs.readFileSync(f, "utf8");
})();

/* ---------- tiny JSON database (atomic writes) ---------- */
let db = { users: [], results: [] };
try { if (fs.existsSync(DB_FILE)) db = JSON.parse(fs.readFileSync(DB_FILE, "utf8")); } catch (e) { console.error("Could not read db.json:", e.message); }
function persist() {
  const tmp = DB_FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(db));
  fs.renameSync(tmp, DB_FILE);
}

/* ---------- auth helpers ---------- */
const b64 = v => Buffer.from(v).toString("base64url");
function sign(payload) {
  const h = b64(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const p = b64(JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + 7 * 86400 }));
  return `${h}.${p}.${crypto.createHmac("sha256", SECRET).update(h + "." + p).digest("base64url")}`;
}
function verify(token) {
  const [h, p, s] = String(token || "").split(".");
  if (!s) return null;
  const e = crypto.createHmac("sha256", SECRET).update(h + "." + p).digest("base64url");
  if (e.length !== s.length || !crypto.timingSafeEqual(Buffer.from(e), Buffer.from(s))) return null;
  try { const d = JSON.parse(Buffer.from(p, "base64url").toString()); return d.exp > Date.now() / 1000 ? d : null; } catch { return null; }
}
function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  return salt.toString("hex") + ":" + crypto.scryptSync(pw, salt, 64).toString("hex");
}
function checkPassword(pw, stored) {
  const [s, h] = String(stored).split(":");
  const d = crypto.scryptSync(pw, Buffer.from(s, "hex"), 64), hb = Buffer.from(h, "hex");
  return hb.length === d.length && crypto.timingSafeEqual(d, hb);
}
const publicUser = u => ({ id: u.id, name: u.name, email: u.email });
const hits = new Map();
function limited(key, max, windowMs) {
  const now = Date.now(), h = hits.get(key) || { n: 0, t: now };
  if (now - h.t > windowMs) { h.n = 0; h.t = now; }
  h.n++; hits.set(key, h);
  return h.n > max;
}

/* ---------- validation ---------- */
const num = (v, min, max, d = 0) => { v = Number(v); return Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : d; };
const str = (v, n) => String(v == null ? "" : v).slice(0, n);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
function cleanReport(r) {
  const answers = (Array.isArray(r.answers) ? r.answers : []).slice(0, 100);
  if (JSON.stringify(answers).length > 250000) throw Object.assign(new Error("Report too large"), { status: 413 });
  const total = answers.length || num(r.total, 0, 100);
  const correct = answers.length ? answers.filter(a => a && a.isCorrect).length : num(r.correct, 0, total);
  const topicStats = {};
  answers.forEach(a => {
    const t = str(a && a.topic, 60); if (!t) return;
    topicStats[t] = topicStats[t] || { correct: 0, total: 0 };
    topicStats[t].total++; if (a.isCorrect) topicStats[t].correct++;
  });
  const when = new Date(r.date || Date.now());
  return {
    id: num(r.id, 0, 9e15, Date.now()), date: (isNaN(when) ? new Date() : when).toISOString(),
    topic: str(r.topic, 60), remedial: !!r.remedial, autoSubmitted: !!r.autoSubmitted, answers, correct, total,
    accuracy: total ? Math.round(correct / total * 100) : 0, elapsed: num(r.elapsed, 0, 86400), bonus: num(r.bonus, 0, 1000),
    highestDifficulty: str(r.highestDifficulty, 12),
    weakTopics: (Array.isArray(r.weakTopics) ? r.weakTopics : []).slice(0, 10).map(t => str(t, 60)),
    topicStats, percentile: num(r.percentile, 0, 100)
  };
}

/* ---------- http helpers ---------- */
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET,POST,DELETE,OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization" };
const send = (res, status, obj) => { res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", ...CORS }); res.end(JSON.stringify(obj)); };
function readBody(req) {
  return new Promise((ok, no) => {
    let b = "";
    req.on("data", c => { b += c; if (b.length > 400000) { no(Object.assign(new Error("Payload too large"), { status: 413 })); req.destroy(); } });
    req.on("end", () => { try { ok(b ? JSON.parse(b) : {}); } catch { no(Object.assign(new Error("Invalid JSON"), { status: 400 })); } });
    req.on("error", no);
  });
}

/* ---------- API ---------- */
async function api(req, res, url) {
  const route = req.method + " " + url.pathname.replace(/\/+$/, "");
  const ip = req.socket.remoteAddress || "?";
  const auth = () => {
    const t = (req.headers.authorization || "").replace(/^Bearer /, "");
    const d = verify(t), u = d && db.users.find(x => x.id === d.sub);
    if (!u) throw Object.assign(new Error("Please sign in again."), { status: 401 });
    return u;
  };

  if (route === "GET /api/health") return send(res, 200, { ok: true, users: db.users.length, results: db.results.length });

  if (route === "POST /api/auth/register") {
    if (limited("reg:" + ip, 10, 3600e3)) return send(res, 429, { error: "Too many sign-ups. Try again later." });
    const b = await readBody(req), name = str(b.name, 40).trim(), email = str(b.email, 120).trim().toLowerCase(), pw = String(b.password || "");
    if (name.length < 2) return send(res, 400, { error: "Please enter your name (at least 2 characters)." });
    if (!EMAIL.test(email)) return send(res, 400, { error: "Please enter a valid email address." });
    if (pw.length < 6 || pw.length > 100) return send(res, 400, { error: "Password must be 6–100 characters." });
    if (db.users.some(u => u.email === email)) return send(res, 409, { error: "An account with this email already exists. Sign in instead." });
    const user = { id: crypto.randomUUID(), name, email, passwordHash: hashPassword(pw), createdAt: new Date().toISOString() };
    db.users.push(user); persist();
    return send(res, 201, { token: sign({ sub: user.id }), user: publicUser(user) });
  }

  if (route === "POST /api/auth/login") {
    if (limited("login:" + ip, 15, 600e3)) return send(res, 429, { error: "Too many attempts. Please wait a few minutes." });
    const b = await readBody(req), email = str(b.email, 120).trim().toLowerCase(), pw = String(b.password || "");
    const user = db.users.find(u => u.email === email);
    if (!user || !checkPassword(pw, user.passwordHash)) return send(res, 401, { error: "Invalid email or password." });
    return send(res, 200, { token: sign({ sub: user.id }), user: publicUser(user) });
  }

  if (route === "GET /api/auth/me") return send(res, 200, { user: publicUser(auth()) });

  if (route === "POST /api/results") {
    const user = auth(), report = cleanReport(await readBody(req));
    db.results = db.results.filter(r => !(r.userId === user.id && r.id === report.id));
    db.results.push({ userId: user.id, ...report }); persist();
    return send(res, 201, { ok: true, id: report.id });
  }

  if (route === "GET /api/results") {
    const user = auth();
    const results = db.results.filter(r => r.userId === user.id).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 50)
      .map(({ userId, ...r }) => r);
    return send(res, 200, { results });
  }

  if (route === "DELETE /api/results") {
    const user = auth(); db.results = db.results.filter(r => r.userId !== user.id); persist();
    return send(res, 200, { ok: true });
  }

  if (route === "GET /api/leaderboard") {
    const topic = url.searchParams.get("topic");
    const agg = new Map();
    db.results.filter(r => !topic || r.topic === topic).forEach(r => {
      const a = agg.get(r.userId) || { attempts: 0, correct: 0, points: 0, best: 0, accSum: 0 };
      a.attempts++; a.correct += r.correct; a.points += r.correct * 10 + r.bonus; a.best = Math.max(a.best, r.accuracy); a.accSum += r.accuracy;
      agg.set(r.userId, a);
    });
    const board = [...agg.entries()].map(([id, a]) => {
      const u = db.users.find(x => x.id === id);
      return { name: u ? u.name : "Player", attempts: a.attempts, points: a.points, bestAccuracy: a.best, avgAccuracy: Math.round(a.accSum / a.attempts) };
    }).sort((x, y) => y.points - x.points).slice(0, 10);
    return send(res, 200, { leaderboard: board });
  }

  return send(res, 404, { error: "Not found" });
}

/* ---------- static files ---------- */
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".json": "application/json", ".woff2": "font/woff2", ".mp3": "audio/mpeg" };
function serveStatic(req, res, url) {
  let rel; try { rel = decodeURIComponent(url.pathname); } catch { rel = "/"; }
  if (BLOCKED.test(rel)) { res.writeHead(404, { "Content-Type": "text/plain" }); return res.end("Not found"); }
  const file = path.normalize(path.join(PUBLIC, rel === "/" ? "index.html" : rel));
  if (!file.startsWith(PUBLIC + path.sep) && file !== PUBLIC) { res.writeHead(403); return res.end("Forbidden"); }
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404, { "Content-Type": "text/plain" }); return res.end("Not found"); }
    res.writeHead(200, { "Content-Type": MIME[path.extname(file).toLowerCase()] || "application/octet-stream", "Cache-Control": "no-cache", "X-Content-Type-Options": "nosniff" });
    res.end(buf);
  });
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  if (req.method === "OPTIONS") { res.writeHead(204, CORS); return res.end(); }
  if (url.pathname.startsWith("/api/")) {
    try { await api(req, res, url); }
    catch (e) { if (!res.headersSent) send(res, e.status || 500, { error: e.status ? e.message : "Server error" }); if (!e.status) console.error(e); }
  } else if (req.method === "GET" || req.method === "HEAD") serveStatic(req, res, url);
  else { res.writeHead(405); res.end(); }
}).listen(PORT, () => console.log(`\n  QuizQuake is running ->  http://localhost:${PORT}\n  Database file        ->  ${DB_FILE}\n`));
