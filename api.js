/* QuizQuake API client.
   Works in two modes, chosen automatically:
   1) "server": the Node backend in /server (npm start)  -> shared, persistent database
   2) "local" : a backend engine that runs inside the browser -> works with VS Code Live Server only */
const API = (() => {
  const devHost = ["localhost", "127.0.0.1"].includes(location.hostname) && location.port !== "3000" && location.port !== "";
  const base = devHost ? "http://localhost:3000" : "";
  const TOKEN_KEY = "quizquake_token_v1", USER_KEY = "quizquake_user_v1";
  const token = () => { try { return localStorage.getItem(TOKEN_KEY) || ""; } catch { return ""; } };
  const fail = (message, status) => Object.assign(new Error(message), { status });

  /* ---------- mode detection ---------- */
  let modeP = null;
  const detect = () => modeP || (modeP = (async () => {
    try {
      const c = new AbortController(), t = setTimeout(() => c.abort(), 800);
      const r = await fetch(base + "/api/health", { signal: c.signal });
      clearTimeout(t);
      const j = await r.json();
      return j && j.ok ? "server" : "local";
    } catch { return "local"; }
  })());

  /* ---------- real server ---------- */
  async function req(path, { method = "GET", body } = {}) {
    let res;
    try {
      res = await fetch(base + "/api" + path, {
        method,
        headers: { "Content-Type": "application/json", ...(token() ? { Authorization: "Bearer " + token() } : {}) },
        body: body ? JSON.stringify(body) : undefined
      });
    } catch { throw fail("Cannot reach the QuizQuake server. Is it still running?", 0); }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw fail(data.error || "Something went wrong. Please try again.", res.status);
    return data;
  }

  /* ---------- in-browser backend engine (accounts, sessions, results, leaderboard) ---------- */
  const store = {
    get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch { return d; } },
    set(k, v) { localStorage.setItem(k, JSON.stringify(v)); }
  };
  const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
  const unhex = s => new Uint8Array(s.match(/../g).map(h => parseInt(h, 16)));
  const rid = n => hex(crypto.getRandomValues(new Uint8Array(n)));
  async function pbkdf2(password, salt) {
    if (!(window.crypto && crypto.subtle)) throw fail("Please open the site at http://127.0.0.1 or http://localhost so secure login works.", 400);
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
    return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: 150000, hash: "SHA-256" }, key, 256));
  }
  const pub = u => ({ id: u.id, name: u.name, email: u.email });
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const num = (v, min, max, d = 0) => { v = Number(v); return Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : d; };
  const str = (v, n) => String(v == null ? "" : v).slice(0, n);

  function authUser() {
    const sessions = store.get("qq_sessions", {}), s = sessions[token()];
    const user = s && s.exp > Date.now() && store.get("qq_users", []).find(u => u.id === s.userId);
    if (!user) throw fail("Please sign in again.", 401);
    return user;
  }
  function newSession(user) {
    const sessions = store.get("qq_sessions", {}), now = Date.now();
    Object.keys(sessions).forEach(k => { if (sessions[k].exp < now) delete sessions[k]; });
    const t = "local." + rid(24);
    sessions[t] = { userId: user.id, exp: now + 7 * 86400e3 };
    store.set("qq_sessions", sessions);
    return { token: t, user: pub(user) };
  }
  function cleanReport(r) {
    const answers = (Array.isArray(r.answers) ? r.answers : []).slice(0, 100);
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

  const local = {
    async register({ name, email, password }) {
      name = str(name, 40).trim(); email = str(email, 120).trim().toLowerCase(); password = String(password || "");
      if (name.length < 2) throw fail("Please enter your name (at least 2 characters).", 400);
      if (!EMAIL.test(email)) throw fail("Please enter a valid email address.", 400);
      if (password.length < 6 || password.length > 100) throw fail("Password must be 6–100 characters.", 400);
      const users = store.get("qq_users", []);
      if (users.some(u => u.email === email)) throw fail("An account with this email already exists. Sign in instead.", 409);
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const user = { id: rid(16), name, email, salt: hex(salt), hash: await pbkdf2(password, salt), createdAt: new Date().toISOString() };
      users.push(user); store.set("qq_users", users);
      return newSession(user);
    },
    async login({ email, password }) {
      email = str(email, 120).trim().toLowerCase(); password = String(password || "");
      const f = store.get("qq_fail", { n: 0, t: Date.now() });
      if (Date.now() - f.t > 60e3) { f.n = 0; f.t = Date.now(); }
      if (f.n >= 8) throw fail("Too many attempts. Please wait a minute.", 429);
      const user = store.get("qq_users", []).find(u => u.email === email);
      const ok = user && (await pbkdf2(password, unhex(user.salt))) === user.hash;
      if (!ok) { f.n++; store.set("qq_fail", f); throw fail("Invalid email or password.", 401); }
      store.set("qq_fail", { n: 0, t: Date.now() });
      return newSession(user);
    },
    async me() { return { user: pub(authUser()) }; },
    async saveResult(report) {
      const user = authUser(), r = cleanReport(report || {});
      let all = store.get("qq_results", []).filter(x => !(x.userId === user.id && x.id === r.id));
      all.push({ userId: user.id, ...r });
      const mine = all.filter(x => x.userId === user.id).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 100);
      all = all.filter(x => x.userId !== user.id).concat(mine);
      store.set("qq_results", all);
      return { ok: true, id: r.id };
    },
    async results() {
      const user = authUser();
      return { results: store.get("qq_results", []).filter(x => x.userId === user.id).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 50).map(({ userId, ...r }) => r) };
    },
    async leaderboard(topic) {
      const users = store.get("qq_users", []), agg = new Map();
      store.get("qq_results", []).filter(r => !topic || r.topic === topic).forEach(r => {
        const a = agg.get(r.userId) || { attempts: 0, points: 0, best: 0, accSum: 0 };
        a.attempts++; a.points += r.correct * 10 + r.bonus; a.best = Math.max(a.best, r.accuracy); a.accSum += r.accuracy;
        agg.set(r.userId, a);
      });
      const board = [...agg.entries()].map(([id, a]) => {
        const u = users.find(x => x.id === id);
        return { name: u ? u.name : "Player", attempts: a.attempts, points: a.points, bestAccuracy: a.best, avgAccuracy: Math.round(a.accSum / a.attempts) };
      }).sort((x, y) => y.points - x.points).slice(0, 10);
      return { leaderboard: board };
    }
  };

  const call = async (name, args, serverCall) => (await detect()) === "server" ? serverCall() : local[name](...args);

  return {
    token,
    mode: detect,
    user() { try { return JSON.parse(localStorage.getItem(USER_KEY) || "null"); } catch { return null; } },
    setSession(t, u) { localStorage.setItem(TOKEN_KEY, t); localStorage.setItem(USER_KEY, JSON.stringify(u)); },
    clear() {
      try { const s = store.get("qq_sessions", {}); delete s[token()]; store.set("qq_sessions", s); } catch {}
      localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(USER_KEY);
    },
    register: b => call("register", [b], () => req("/auth/register", { method: "POST", body: b })),
    login: b => call("login", [b], () => req("/auth/login", { method: "POST", body: b })),
    me: () => call("me", [], () => req("/auth/me")),
    saveResult: r => call("saveResult", [r], () => req("/results", { method: "POST", body: r })),
    results: () => call("results", [], () => req("/results")),
    leaderboard: t => call("leaderboard", [t], () => req("/leaderboard" + (t ? "?topic=" + encodeURIComponent(t) : "")))
  };
})();
