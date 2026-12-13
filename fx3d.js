/* QUIZQUAKE FX — 3D scene, smooth cursor, tilt, magnetic buttons, reveals */
(() => {
"use strict";
const $ = id => document.getElementById(id);
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const fine = matchMedia("(hover:hover) and (pointer:fine)").matches;
const m = { x: innerWidth / 2, y: innerHeight / 2, nx: 0, ny: 0 };
addEventListener("pointermove", e => {
  m.x = e.clientX; m.y = e.clientY;
  m.nx = e.clientX / innerWidth * 2 - 1; m.ny = e.clientY / innerHeight * 2 - 1;
}, { passive: true });

/* ---------- procedural 3D human brain: lit surface, gyri/sulci, cerebellum, brainstem ---------- */
function makeBrain(T) {
  const h3 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
  const L = (a, b, t) => a + (b - a) * t;
  const vn = (x, y, z) => {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
    return L(L(L(h3(xi, yi, zi), h3(xi + 1, yi, zi), u), L(h3(xi, yi + 1, zi), h3(xi + 1, yi + 1, zi), u), v),
             L(L(h3(xi, yi, zi + 1), h3(xi + 1, yi, zi + 1), u), L(h3(xi, yi + 1, zi + 1), h3(xi + 1, yi + 1, zi + 1), u), v), w);
  };
  const ridge = (x, y, z) => {            // winding, worm-like folds
    const wx = x + .5 * vn(x * 1.3 + 5, y * 1.3, z * 1.3), wy = y + .5 * vn(x * 1.3, y * 1.3 + 9, z * 1.3), wz = z + .5 * vn(x * 1.3, y * 1.3, z * 1.3 + 3);
    let t = 0, a = 1, f = 3.6;
    for (let o = 0; o < 3; o++) { const n = 1 - Math.abs(2 * vn(wx * f, wy * f, wz * f) - 1); t += a * n * n; a *= .45; f *= 2.1; }
    return t / 1.65;
  };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const base = new T.Color(0xe8a3a3), tint = new T.Color();
  const root = new T.Group(), brain = new T.Group();

  const cg = new T.SphereGeometry(1, 220, 160), P = cg.attributes.position, col = new Float32Array(P.count * 3), v = new T.Vector3();
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i).normalize();
    let x = v.x, y = v.y * .8, z = v.z * 1.18;
    x *= 1 - .1 * Math.max(0, -z);                                              // narrower toward the back
    if (y < 0) y -= .2 * Math.max(0, -v.y) * Math.exp(-Math.pow((Math.abs(x) - .72) / .3, 2)) * Math.exp(-Math.pow((z + .05) / .5, 2)); // temporal lobes
    if (y < -.45) y = -.45 + (y + .45) * .45;                                   // flat underside
    const rg = ridge(x, y, z);
    const sylv = Math.exp(-Math.pow((y - (-.12 + .3 * z)) / .06, 2)) * clamp((Math.abs(x) - .45) * 4, 0, 1); // lateral fissure
    const mid = Math.exp(-Math.pow(x / .05, 2)) * clamp((y + .15) / .45, 0, 1);                                  // longitudinal fissure
    const r = 1 + .08 * (rg - .5) - .07 * sylv - .2 * mid;
    P.setXYZ(i, x * r, y * r, z * r);
    const s = clamp(.42 + .62 * Math.pow(rg, .85) - .35 * sylv - .5 * mid, .2, 1.05);
    tint.copy(base).multiplyScalar(s); col.set([tint.r, tint.g, tint.b], i * 3);
  }
  cg.setAttribute("color", new T.BufferAttribute(col, 3)); cg.computeVertexNormals();
  const mat = () => new T.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .05, emissive: 0x2a1212 });
  const cerebrum = new T.Mesh(cg, mat());

  const bg = new T.SphereGeometry(1, 80, 60), BP = bg.attributes.position, bc = new Float32Array(BP.count * 3);
  for (let i = 0; i < BP.count; i++) {
    v.fromBufferAttribute(BP, i).normalize();
    const f = .5 + .5 * Math.sin(v.y * 46 + v.z * 3), r = 1 + .05 * f;
    BP.setXYZ(i, v.x * .52 * r, v.y * .3 * r, v.z * .42 * r);
    tint.copy(base).multiplyScalar(.5 + .45 * f).lerp(new T.Color(0xc98d8d), .25); bc.set([tint.r, tint.g, tint.b], i * 3);
  }
  bg.setAttribute("color", new T.BufferAttribute(bc, 3)); bg.computeVertexNormals();
  const cerebellum = new T.Mesh(bg, mat()); cerebellum.position.set(0, -.4, -.95);
  const stem = new T.Mesh(new T.CylinderGeometry(.13, .09, .75, 24), new T.MeshStandardMaterial({ color: 0xd9a5a0, roughness: .6 }));
  stem.position.set(0, -.78, -.4); stem.rotation.x = -.35;
  brain.add(cerebrum, cerebellum, stem); brain.rotation.y = -1.2;
  root.add(brain); root.scale.setScalar(3.1);
  return { root, brain, update() {} };
}

/* ---------- full-page 3D background + hero object ---------- */
function scene3d() {
  if (!window.THREE) return;
  const T = THREE, cv = $("bg3d");
  const r = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  const sc = new T.Scene(), cam = new T.PerspectiveCamera(60, 1, .1, 200);
  cam.position.z = 18;
  const cols = [0xe6ff00, 0xffffff, 0x8b6bff, 0xff8a00, 0x19e3ff];
  const geos = [
    () => new T.IcosahedronGeometry(1.6, 0), () => new T.TorusKnotGeometry(1, .3, 90, 12),
    () => new T.OctahedronGeometry(1.3), () => new T.TorusGeometry(1.2, .35, 10, 28),
    () => new T.TetrahedronGeometry(1.4), () => new T.BoxGeometry(1.7, 1.7, 1.7)
  ];
  const shapes = [];
  for (let i = 0; i < 9; i++) {
    const mesh = new T.Mesh(geos[i % 6](), new T.MeshBasicMaterial({ color: cols[i % 5], wireframe: true, transparent: true, opacity: .25 }));
    mesh.position.set(13 + Math.random() * 9, (Math.random() - .5) * 30, (Math.random() - .5) * 26 - 4);
    mesh.scale.setScalar(.6 + Math.random() * 1.3);
    mesh.userData = { s: .2 + Math.random() * .6, f: Math.random() * 6, b: mesh.position.y };
    sc.add(mesh); shapes.push(mesh);
  }
  const N = 1600, pos = new Float32Array(N * 3);
  for (let i = 0; i < N * 3; i++) pos[i] = (Math.random() - .5) * (i % 3 === 2 ? 60 : 70);
  const pg = new T.BufferGeometry();
  pg.setAttribute("position", new T.BufferAttribute(pos, 3));
  const pts = new T.Points(pg, new T.PointsMaterial({ size: .06, color: 0xf6ff9a, transparent: true, opacity: .8 }));
  sc.add(pts);

  // hero object: draggable 3D brain behind the card
  const hv = document.querySelector(".hero-visual");
  let hr, hs, hc, brain; const drag = { on: false, vx: 0, vy: 0 };
  if (hv) {
    const hcv = document.createElement("canvas"); hcv.id = "heroGl"; hv.appendChild(hcv);
    hr = new T.WebGLRenderer({ canvas: hcv, antialias: true, alpha: true });
    hr.setPixelRatio(Math.min(devicePixelRatio, 2));
    hs = new T.Scene(); hc = new T.PerspectiveCamera(45, 1, .1, 50); hc.position.z = 11;
    const B = makeBrain(T); brain = B.brain; hs.add(B.root);
    hs.add(new T.AmbientLight(0xffffff, .55));
    const kl = new T.DirectionalLight(0xffffff, .95); kl.position.set(3, 4, 6); hs.add(kl);
    const rl = new T.PointLight(0xe6ff00, 2.2, 40); rl.position.set(-6, 3, -4); hs.add(rl);
    const ol = new T.PointLight(0xff8a00, 1.6, 40); ol.position.set(6, -3, -3); hs.add(ol);
    hv.style.touchAction = "pan-y";
    const st = { d: false, x: 0, y: 0 };
    hv.addEventListener("pointerdown", e => { if (e.target.closest("button,a")) return; drag.on = true; st.x = e.clientX; st.y = e.clientY; hv.setPointerCapture(e.pointerId); hv.classList.add("grab"); });
    hv.addEventListener("pointermove", e => { if (!drag.on) return; drag.vx = (e.clientX - st.x) * .008; drag.vy = (e.clientY - st.y) * .008; brain.rotation.y += drag.vx; brain.rotation.x = Math.max(-1.1, Math.min(1.1, brain.rotation.x + drag.vy)); st.x = e.clientX; st.y = e.clientY; });
    const up = () => { drag.on = false; hv.classList.remove("grab"); };
    hv.addEventListener("pointerup", up); hv.addEventListener("pointercancel", up);
  }
  const size = () => { r.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); };
  size(); addEventListener("resize", size);
  let sy = 0, ty = 0;
  addEventListener("scroll", () => { ty = scrollY / Math.max(1, document.body.scrollHeight - innerHeight); }, { passive: true });
  const k = reduce ? 0 : 1;
  const loop = t => {
    requestAnimationFrame(loop);
    if (document.hidden) return;
    const time = t / 1000; sy += (ty - sy) * .05;
    shapes.forEach(s => { const d = s.userData; s.rotation.x += .003 * d.s * k; s.rotation.y += .005 * d.s * k; s.position.y = d.b + Math.sin(time * d.s + d.f) * 1.2 * k; });
    pts.rotation.y = time * .02 * k + m.nx * .1; pts.rotation.x = m.ny * .06;
    cam.position.x += (m.nx * 2.5 - cam.position.x) * .04;
    cam.position.y += (-m.ny * 1.8 - sy * 8 - cam.position.y) * .04;
    cam.position.z = 18 - sy * 6;
    cam.lookAt(0, -sy * 8, 0);
    r.render(sc, cam);
    if (hr && hv.offsetParent) {
      const w = hv.clientWidth * 1.24, h = hv.clientHeight * 1.24;
      if (hr.domElement.width !== Math.floor(w * hr.getPixelRatio())) { hr.setSize(w, h, false); hc.aspect = w / h; hc.updateProjectionMatrix(); }
      if (!drag.on) { drag.vx *= .94; drag.vy *= .94; brain.rotation.y += drag.vx + .006 * k; brain.rotation.x += (m.ny * .35 - brain.rotation.x) * .04 + drag.vy; }
      hr.render(hs, hc);
    }
  };
  requestAnimationFrame(loop);
}

/* ---------- super-smooth cursor: dot + stretchy ring + particle trail + click burst ---------- */
function cursor() {
  if (!fine || reduce) return;
  const dot = $("cursorDot"), ring = $("cursorRing"), tr = $("trail"), c = tr.getContext("2d");
  document.body.classList.add("cursor-ready");
  const fit = () => { tr.width = innerWidth; tr.height = innerHeight; };
  fit(); addEventListener("resize", fit);
  let dx = m.x, dy = m.y, rx = m.x, ry = m.y; const parts = [];
  addEventListener("pointerdown", e => {
    ring.classList.add("down");
    for (let i = 0; i < 22; i++) { const a = Math.random() * 6.28, s = 2 + Math.random() * 5; parts.push({ x: e.clientX, y: e.clientY, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: 1, h: 48 + Math.random() * 30 }); }
  });
  addEventListener("pointerup", () => ring.classList.remove("down"));
  addEventListener("pointerover", e => ring.classList.toggle("hover", !!e.target.closest("button,a,input,.zone-card")));
  const tick = () => {
    dx += (m.x - dx) * .45; dy += (m.y - dy) * .45;
    const ox = rx, oy = ry; rx += (m.x - rx) * .13; ry += (m.y - ry) * .13;
    const vx = rx - ox, vy = ry - oy, sp = Math.min(Math.hypot(vx, vy), 40), ang = Math.atan2(vy, vx);
    dot.style.transform = `translate(${dx}px,${dy}px) translate(-50%,-50%)`;
    ring.style.transform = `translate(${rx}px,${ry}px) translate(-50%,-50%) rotate(${ang}rad) scale(${1 + sp / 60},${1 - sp / 160})`;
    c.clearRect(0, 0, tr.width, tr.height);
    if (sp > .6) parts.push({ x: rx, y: ry, vx: Math.random() - .5, vy: Math.random() - .5, l: .8, h: 48 + Math.random() * 30 });
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.x += p.vx; p.y += p.vy; p.vx *= .96; p.vy *= .96; p.l -= .03;
      if (p.l <= 0) { parts.splice(i, 1); continue; }
      c.fillStyle = `hsla(${p.h},90%,70%,${p.l})`; c.beginPath(); c.arc(p.x, p.y, 3 * p.l + .5, 0, 6.28); c.fill();
    }
    requestAnimationFrame(tick);
  };
  tick();
}

/* ---------- 3D tilt cards + magnetic buttons ---------- */
function interactions() {
  if (!fine || reduce) return;
  let tEl = null, mEl = null;
  const TILT = ".zone-card,.how-card,.side-card,.stat,.core-card,.analysis-card";
  document.addEventListener("pointermove", e => {
    const el = e.target.closest(TILT);
    if (tEl && tEl !== el) tEl.style.transform = "";
    if (el) {
      const b = el.getBoundingClientRect(), x = (e.clientX - b.left) / b.width - .5, y = (e.clientY - b.top) / b.height - .5;
      el.style.setProperty("--mx", (e.clientX - b.left) + "px"); el.style.setProperty("--my", (e.clientY - b.top) + "px");
      el.style.transform = `perspective(900px) rotateX(${-y * 12}deg) rotateY(${x * 14}deg) translateZ(12px)`;
    }
    tEl = el;
    const bt = e.target.closest(".primary-btn,.secondary-btn,.nav-btn");
    if (mEl && mEl !== bt) mEl.style.transform = "";
    if (bt) { const b = bt.getBoundingClientRect(); bt.style.transform = `translate(${(e.clientX - b.left - b.width / 2) * .22}px,${(e.clientY - b.top - b.height / 2) * .3}px)`; }
    mEl = bt;
  });
  document.addEventListener("pointerleave", () => { if (tEl) tEl.style.transform = ""; if (mEl) mEl.style.transform = ""; });
}

/* ---------- scroll / screen reveals ---------- */
function reveal() {
  const sel = ".hero-copy>*,.stat,.zone-card,.how-card,.section-heading,.analysis-card,.history-overview>div,.score-card,.result-metrics>div,.review-panel,.quiz-side>*";
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: .1 });
  const arm = () => document.querySelectorAll(sel).forEach((el, i) => {
    if (el.dataset.rv) return;
    el.dataset.rv = 1; el.classList.add("rv"); el.style.setProperty("--d", (i % 8) * 70 + "ms"); io.observe(el);
  });
  arm();
  new MutationObserver(arm).observe(document.querySelector("main"), { subtree: true, childList: true, attributes: true, attributeFilter: ["class"] });
}

/* ---------- cinematic intro: 3D Rubik's cube -> twists -> explodes -> logo (+ synthesized sound) ---------- */
function introSound(ctx, from = 0) {
  const t0 = ctx.currentTime + .05;
  const master = ctx.createGain(); master.gain.value = .6;
  const comp = ctx.createDynamicsCompressor(); master.connect(comp); comp.connect(ctx.destination);
  const len = Math.floor(ctx.sampleRate * 1.8), ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
  const conv = ctx.createConvolver(); conv.buffer = ir;
  const wet = ctx.createGain(); wet.gain.value = .4; conv.connect(wet); wet.connect(master);
  const nbuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), nd = nbuf.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const noise = (t, dur, type, f0, f1, peak) => {
    if (t < from - .001) return; t -= from;
    const s = ctx.createBufferSource(); s.buffer = nbuf;
    const f = ctx.createBiquadFilter(); f.type = type;
    f.frequency.setValueAtTime(f0, t0 + t); f.frequency.exponentialRampToValueAtTime(f1, t0 + t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(.0001, t0 + t);
    g.gain.exponentialRampToValueAtTime(peak, t0 + t + dur * .4); g.gain.exponentialRampToValueAtTime(.0001, t0 + t + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t0 + t, 0, dur + .05);
  };
  const tone = (t, dur, type, f0, f1, peak, send) => {
    if (t < from - .001) return; t -= from;
    const o = ctx.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f0, t0 + t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t0 + t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(.0001, t0 + t);
    g.gain.exponentialRampToValueAtTime(peak, t0 + t + .02); g.gain.exponentialRampToValueAtTime(.0001, t0 + t + dur);
    o.connect(g); g.connect(master); if (send) g.connect(conv); o.start(t0 + t); o.stop(t0 + t + dur + .05);
  };
  noise(0, .9, "bandpass", 300, 3500, .5);                                   // whoosh: cube arrives
  [.9, 1.3, 1.7, 2.1].forEach((t, i) => {                                      // plastic clicks + thunk per twist
    noise(t, .09, "highpass", 3000, 6000, .55); tone(t, .08, "square", 1100 - i * 90, 500, .12); tone(t, .18, "sine", 160, 70, .5);
  });
  tone(1.0, 1.6, "sawtooth", 110, 1500, .09); noise(1.0, 1.6, "bandpass", 400, 5000, .25);   // tension riser
  tone(2.6, 1.3, "sine", 150, 32, .95); noise(2.6, .7, "lowpass", 3000, 200, .9);            // explosion boom
  [659.25, 987.77, 1318.51, 1661.22, 1975.53].forEach((fq, i) => tone(2.85 + i * .11, 1.8, "triangle", fq, fq, .16, true)); // glassy logo chime
  tone(2.75, 2.2, "sine", 82.41, 82.41, .35);                                 // sub pad
}

function introCube(canvas, onExplode) {
  const T = THREE;
  const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.setSize(innerWidth, innerHeight, false);
  const sc = new T.Scene(), cam = new T.PerspectiveCamera(38, innerWidth / innerHeight, .1, 100); cam.position.set(0, 0, 11);
  sc.add(new T.AmbientLight(0xffffff, .75));
  const dl = new T.DirectionalLight(0xffffff, 1); dl.position.set(4, 6, 8); sc.add(dl);
  const yl = new T.PointLight(0xe6ff00, 1.4, 40); yl.position.set(-6, 3, 4); sc.add(yl);
  const cube = new T.Group(); sc.add(cube);
  const cols = { px: 0xb71234, nx: 0xff5800, py: 0xffffff, ny: 0xffd500, pz: 0x009b48, nz: 0x0046ad };
  const faces = [["px", [1, 0, 0], [0, Math.PI / 2, 0]], ["nx", [-1, 0, 0], [0, -Math.PI / 2, 0]], ["py", [0, 1, 0], [-Math.PI / 2, 0, 0]],
                 ["ny", [0, -1, 0], [Math.PI / 2, 0, 0]], ["pz", [0, 0, 1], [0, 0, 0]], ["nz", [0, 0, -1], [0, Math.PI, 0]]];
  const bodyGeo = new T.BoxGeometry(.96, .96, .96), stGeo = new T.PlaneGeometry(.8, .8);
  const cubies = [];
  for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
    const c = new T.Group(), bm = new T.MeshStandardMaterial({ color: 0x0b0b0b, roughness: .5, metalness: .2, transparent: true });
    c.add(new T.Mesh(bodyGeo, bm)); c.userData.mats = [bm];
    faces.forEach(([k, n, rot]) => {
      if (n[0] ? n[0] !== x : n[1] ? n[1] !== y : n[2] !== z) return;      // sticker only on outer faces
      const m = new T.MeshStandardMaterial({ color: cols[k], roughness: .35, metalness: .05, emissive: cols[k], emissiveIntensity: .18, transparent: true });
      const s = new T.Mesh(stGeo, m); s.position.set(n[0] * .481, n[1] * .481, n[2] * .481); s.rotation.set(rot[0], rot[1], rot[2]);
      c.add(s); c.userData.mats.push(m);
    });
    c.position.set(x, y, z); cube.add(c); cubies.push(c);
  }
  // real layer twists
  const pivot = new T.Group(); cube.add(pivot);
  let twist = null;
  const moves = [[.9, "x", 1, 1], [1.3, "y", -1, -1], [1.7, "z", 1, -1], [2.1, "x", -1, 1]];
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const begin = (axis, layer, dir, t) => { const sel = cubies.filter(c => Math.round(c.position[axis]) === layer); sel.forEach(c => pivot.attach(c)); twist = { axis, dir, t0: t, sel }; };
  const step = t => {
    if (!twist) return;
    const p = Math.min(1, (t - twist.t0) / .38);
    pivot.rotation[twist.axis] = twist.dir * Math.PI / 2 * ease(p);
    if (p >= 1) { twist.sel.forEach(c => { cube.attach(c); c.position.set(Math.round(c.position.x), Math.round(c.position.y), Math.round(c.position.z)); }); pivot.rotation.set(0, 0, 0); twist = null; }
  };
  // spark burst
  const PN = 420, pg = new T.BufferGeometry(), pp = new Float32Array(PN * 3), pv = [];
  for (let i = 0; i < PN; i++) pv.push(new T.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize().multiplyScalar(3 + Math.random() * 9));
  pg.setAttribute("position", new T.BufferAttribute(pp, 3));
  const pm = new T.PointsMaterial({ color: 0xe6ff00, size: .09, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false });
  sc.add(new T.Points(pg, pm));

  const start = performance.now(); let exploded = false, last = 0, stopped = false; const E = 2.6;
  const loop = now => {
    if (stopped) return;
    requestAnimationFrame(loop);
    const t = (now - start) / 1000, dt = Math.min(.05, t - last); last = t;
    cube.rotation.y = .6 + t * 1.1; cube.rotation.x = .45 + Math.sin(t * 1.5) * .15;
    if (!exploded) {
      const a = Math.min(1, t / .9), s = 1 + 2.70158 * Math.pow(a - 1, 3) + 1.70158 * Math.pow(a - 1, 2);
      cube.scale.setScalar(Math.max(.001, s));
      moves.forEach(m => { if (!m.f && !twist && t >= m[0]) { m.f = 1; begin(m[1], m[2], m[3], t); } });
      step(t);
      if (t > 2.3) cube.position.set((Math.random() - .5) * .07, (Math.random() - .5) * .07, 0);   // tension shake
      if (t >= E) {
        exploded = true; cube.position.set(0, 0, 0);
        cubies.forEach(c => { c.userData.v = (c.position.lengthSq() ? c.position.clone().normalize() : new T.Vector3(0, 1, 0)).multiplyScalar(4 + Math.random() * 5).add(new T.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(3)); c.userData.s = new T.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(14); });
        onExplode && onExplode();
      }
    } else {
      const k = t - E, op = Math.max(0, 1 - k / 1.1);
      cubies.forEach(c => { c.position.addScaledVector(c.userData.v, dt); c.userData.v.multiplyScalar(.985); c.rotation.x += c.userData.s.x * dt; c.rotation.y += c.userData.s.y * dt; c.rotation.z += c.userData.s.z * dt; c.userData.mats.forEach(m => { m.opacity = op; }); });
      const pa = pg.attributes.position;
      for (let i = 0; i < PN; i++) pa.setXYZ(i, pv[i].x * k, pv[i].y * k, pv[i].z * k);
      pa.needsUpdate = true; pm.opacity = Math.max(0, 1 - k / 1.5);
      cam.position.x = (Math.random() - .5) * .3 * Math.max(0, 1 - k / .4);
      if (k > 2) stop();
    }
    r.render(sc, cam);
  };
  const stop = () => { if (stopped) return; stopped = true; r.dispose(); };
  requestAnimationFrame(loop);
  return stop;
}

function playIntro(d) {
  let finished = false, stopCube = null, ctx = null;
  const finish = () => {
    if (finished) return; finished = true;
    if (stopCube) stopCube(); if (ctx) try { ctx.close(); } catch (e) {}
    d.classList.add("out"); setTimeout(() => d.remove(), 900);
  };
  if (reduce || !window.THREE) { d.classList.add("reveal"); setTimeout(finish, 1500); return; }
  const cv = document.createElement("canvas"); cv.id = "introGl"; d.prepend(cv);
  const skip = document.createElement("button"); skip.className = "intro-skip"; skip.type = "button"; skip.textContent = "SKIP ▸"; skip.onclick = finish; d.appendChild(skip);
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {}
  // The intro starts immediately. Sound plays as soon as the browser allows it
  // (autoplay permitted, or on the visitor's first click / key press / tap).
  const t0 = performance.now();
  let audioOn = false;
  const startAudio = () => {
    if (audioOn || finished || !ctx || ctx.state !== "running") return;
    const at = (performance.now() - t0) / 1000;
    if (at > 3.4) return;                                  // too late to sync with the visuals
    audioOn = true;
    try { introSound(ctx, at < .15 ? 0 : at); } catch (e) {}
  };
  if (ctx) {
    const unlock = () => ctx.resume().then(startAudio, () => {});
    unlock();
    ["pointerdown", "keydown", "touchstart"].forEach(ev => document.addEventListener(ev, unlock, { once: true, passive: true }));
  }
  stopCube = introCube(cv, () => d.classList.add("boom"));
  setTimeout(() => d.classList.add("reveal"), 2750);
  setTimeout(finish, 5300);
}

/* ---------- splash intro, scroll progress, stat count-up ---------- */
function extras() {
  const sp = document.createElement("div"); sp.id = "sp"; document.body.appendChild(sp);
  addEventListener("scroll", () => { sp.style.transform = `scaleX(${scrollY / Math.max(1, document.body.scrollHeight - innerHeight)})`; }, { passive: true });
  const d = $("intro");
  if (d) playIntro(d);
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; io.unobserve(e.target);
    const el = e.target, txt = el.textContent, n = parseInt(txt, 10); if (isNaN(n) || reduce) return;
    const suf = txt.replace(/^\d+/, ""), pad = txt.match(/^\d+/)[0].length, t0 = performance.now();
    const step = t => { const p = Math.min(1, (t - t0) / 1200), v = Math.round(n * (1 - Math.pow(1 - p, 3))); el.textContent = String(v).padStart(pad, "0") + suf; if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }), { threshold: .6 });
  document.querySelectorAll(".stat strong, .hero-meta b").forEach(el => io.observe(el));
}

document.addEventListener("DOMContentLoaded", () => { extras(); scene3d(); cursor(); interactions(); reveal(); });
})();
