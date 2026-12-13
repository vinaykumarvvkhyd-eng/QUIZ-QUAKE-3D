# QuizQuake — Brainstorm Arena (CSE · Data Science)

Adaptive quiz arena with a 3D animated front end and a backend (accounts, saved history, leaderboard).

## Run it with VS Code Live Server (no setup)
1. Open this folder in VS Code.
2. Right-click `index.html` → **Open with Live Server** (use the `127.0.0.1` / `localhost` address).

That's it. The backend runs inside the page (`api.js`): accounts use PBKDF2-hashed passwords, sessions are
random tokens, and results + leaderboard are stored per browser. Create an account on the machine you demo on.

## Optional: run the real Node.js server
```bash
npm start            # Node 16+, zero dependencies  ->  http://localhost:3000
```
If this server is running, the site detects it automatically (even from Live Server) and stores everything in
`server/data/db.json`, shared by every browser that connects. Stop the server and it falls back to the in-browser backend.

## Files
```
index.html, style.css, script.js   interface and quiz engine
fx3d.js                            3D scenes, intro, cursor, animations
api.js                             backend client (server mode + in-browser engine)
questions-ds.js                    CSE-DS question pack
server/server.js                   optional Node.js REST API
```

## API (server mode)
POST /api/auth/register · POST /api/auth/login · GET /api/auth/me · POST/GET/DELETE /api/results · GET /api/leaderboard · GET /api/health
