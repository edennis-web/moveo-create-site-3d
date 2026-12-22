/**
 * main.js — moveo create, concept P "the path" (v3, the Eclipse logo).
 *   The line site's scroll and flat line + the circle site's colours.
 *   The logo is Eclipse: "moveo create" with a big circle behind the end of "create" — where the letters cross
 *   it, they flip. Scroll, and first the circle slides out from behind the word and settles below it at the
 *   line's width; only then does it become the line, which draws the story sideways like the line site.
 *   Captions (Instrument Sans + Instrument Serif Italic) slide in step with the line; some words are written on it; the three loops fill with
 *   colour on hover / tap and their words ride through them. The line flows down into a calm contact section.
 *
 *   initStory   the circle, the line (canvas), copy, words on the line, loops
 *   initEnd     contact: soft rise, gentle reveal, faint haze, form
 * Copy: SAYS (above the line), ONLINE (on the line), LOOPS (riding the loops). Path: PATH. Colour: COLOR.
 *
 * Lifecycle (for React): the whole site is started by MoveoCreate.mount(root?) and stopped by the function it
 * returns. Everything it starts (listeners, observers, timers, animation frames, layers it adds to the page) is
 * tracked and undone by that function, so it can be mounted and unmounted any number of times (React StrictMode
 * mounts twice in development). Set window.MOVEO_MANUAL_MOUNT = true before this script to stop the automatic mount.
 */
(() => {
const { ramp, inside, indexAt, compose, closedIn } = window.Ribbon;
let ROOT = document;
const $ = (s, el = ROOT) => el.querySelector(s);
const $$ = (s, el = ROOT) => [...el.querySelectorAll(s)];

/* ---------- lifecycle: every frame, timer, listener, observer and added layer belongs to the current mount ---------- */
let life = null;
const RAF = (fn) => { const L = life; if (!L || L.dead) return 0; return window.requestAnimationFrame((t) => { if (!L.dead) fn(t); }); };
const later = (fn, ms) => { const L = life; if (!L || L.dead) return 0; return window.setTimeout(() => { if (!L.dead) fn(); }, ms); };
const withSignal = (o) => (o && typeof o === 'object' ? { ...o, signal: life.signal } : { capture: !!o, signal: life.signal });
const on = (target, type, fn, o) => target.addEventListener(type, fn, withSignal(o));
const addEventListener = (type, fn, o) => on(window, type, fn, o); // the window listeners below
const watch = (obs) => { life.undo.push(() => obs.disconnect()); return obs; };
const keep = (...nodes) => { life.undo.push(() => nodes.forEach((n) => n.remove())); return nodes[0]; };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoother = (t) => t * t * t * (t * (t * 6 - 15) + 10);
// ?still renders every frame finished and in place (for stills of the site, e.g. the brand board) — same as reduced motion
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches || /[?&]still\b/.test(location.search);
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

/* The circle site's colours: aqua → blue → violet → pink → peach. (Keep in sync with :root in styles.css.) */
/* The line's own run of colors, all growing out of the blue: blue → a violet next to it → a cool pink (same family as the blue,
   no warm pink). HUE = the colors, TINT = the tint each one leans to over the curve of the body. The tags use them too. */
const FHUE = { a: '#2e70c8', v: '#93c3e8', b: '#93c3e8', c: '#93c3e8' }, FTINT = { a: '#6f9fe0', v: '#dcecf8', b: '#dcecf8', c: '#dcecf8' }; // (round 62: our blue + powder) // (round 61: yellow scribble, then the coral one that runs on down) // (round 56: two lines on the poster, red-orange and powder)
const HUE = { a: '#ea5534', v: '#1f3478', b: '#4a8ddb', c: '#4a8ddb' }, TINT = { a: '#f6a084', v: '#5266b0', b: '#a3cdf0', c: '#a3cdf0' } // round 39: her pick from the palette board (red-orange, navy → soft blue); // version B's colours
/* the palette, tuned for the airbrush: blue, violet, pink, orange (peach is now the orange; aqua became a pale lavender) */
const C = { ink: '#141414', paper: '#ece9e2', aqua: '#93c3e8', blue: '#2e70c8', violet: '#f2d993', pink: '#ee6650', peach: '#eba0a4' }; // (names kept: violet = yellow, pink = coral, peach = orange, aqua = powder)
const CREAM = '#f6f5f2';
const PAL = { '#9b6bff': C.violet, '#ff9e6e': C.peach, '#ff5fa8': C.pink, '#4f6bff': C.blue, '#3ddbd0': C.aqua, '#111111': C.ink };

/**
 * The living circle — like the circle site's dot, a little more: slow, low waves run around its edge and every
 * few seconds a soft bulge swells on one side and sinks back. It is never quite perfect, but always clearly a
 * circle, and every motion is slow and continuous (no jitter). amt scales it; dir / stretch let the end of the
 * line lean a little forward.
 */
function alive(ctx, x, y, R, T, { amt = 1, dir = 0, stretch = 0, seed = 0 } = {}) {
  const n = clamp(Math.round(R * 2.4), 40, 160);
  const p = ((T + seed * 1.9) % 4.6) / 4.6;
  const pulse = p < 0.65 ? Math.pow(Math.sin(Math.PI * p / 0.65), 2) : 0;
  const phi = -0.7 + 1.1 * Math.sin(T * 0.17 + seed);
  ctx.beginPath();
  for (let k = 0; k <= n; k++) {
    const a = (k / n) * Math.PI * 2;
    let da = Math.atan2(Math.sin(a - phi), Math.cos(a - phi));
    const wave = 0.032 * Math.sin(2 * a + T * 0.45 + seed) + 0.02 * Math.sin(3 * a - T * 0.33 + 1.3 + seed) + 0.012 * Math.sin(4 * a + T * 0.6 + 2);
    const bud = 0.07 * pulse * Math.exp(-(da / 0.6) * (da / 0.6));
    const f = Math.cos(a - dir);
    const r = R * (1 + 0.012 * Math.sin(T * 0.9 + seed) + amt * (wave + bud) + stretch * Math.max(0, f) * f);
    k ? ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r) : ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  ctx.closePath();
}

/* ------------------------------------------------------------------ the scribble
 * The logo's mark is the H4 "more growth" scribble from the logos-d board (variant m5): the Moveo square, standing
 * straight, dragged back and forth in five strokes. Same maths as logos-d/make_variants.py.
 * It is drawn top to bottom, as the hand drew it; the line then carries on from its last stroke.
 */
const tri = (t, n, k) => Math.asin(k * Math.sin(t * n * Math.PI)) / Math.asin(k);
const hand = (p1 = 1, p2 = 2, a1 = 0.18, a2 = 0.1, tilt = 0) => (t) => 1 + a1 * Math.sin(t * 17.3 + p1) + a2 * Math.sin(t * 41 + p2) + tilt * (t - 0.5);
function scribbleFn(n, h, spacing, angle = -30, k = 0.97, amp = null, wobble = 0, wphase = 0.7) {
  const L = spacing * n, th0 = (angle * Math.PI) / 180;
  let ax = -Math.sin(th0), ay = Math.cos(th0);
  if (ay < 0 || (ay === 0 && ax < 0)) { ax = -ax; ay = -ay; }
  return (t) => {
    const th = ((angle + wobble * Math.sin(t * 9.1 + wphase)) * Math.PI) / 180;
    const q = h * (amp ? amp(t) : 1) * tri(t, n, k), along = (t - 0.5) * L;
    return [ax * along + Math.cos(th) * q, ay * along + Math.sin(th) * q];
  };
}
/** evenly spaced points along f(t), t 0→1 */
function sampleFn(f, step, dense = 3000) {
  const d = []; for (let i = 0; i <= dense; i++) d.push(f(i / dense));
  const out = [d[0]]; let carry = 0;
  for (let i = 1; i < d.length; i++) {
    const [x0, y0] = d[i - 1], [x1, y1] = d[i], L = Math.hypot(x1 - x0, y1 - y0);
    let pos = step - carry;
    while (pos <= L) { const t = pos / L; out.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]); pos += step; }
    carry = L - (pos - step);
  }
  out.push(d[d.length - 1]);
  return out;
}
const NIB = 15, NIB_RC = 0.1;
// H4 "more growth" (logos-d m5), all five strokes: the last zigzag comes down, and from there the line goes out to
// the right — "H4 into a line" from the logo board (logos-r). tailLen = how far the line runs, in the mark's units.
function makeMark(tailLen) {
  const S = sampleFn(scribbleFn(5, 42, NIB * 1.02 * 1.1, -26, 0.94, hand(2.6, 1.2, 0.1, 0.06, 0.85), 8, 0.9), 0.6);
  const e = S[S.length - 1];
  const tail = sampleFn((u) => [e[0] + u * tailLen, e[1] - 4 * Math.sin(u * Math.PI) - 6 * u * (tailLen / 120)], 0.6).slice(1);
  const pts = S.concat(tail), pad = NIB / 2;
  const box = (P) => { const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]); return { l: Math.min(...xs) - pad, r: Math.max(...xs) + pad, t: Math.min(...ys) - pad, b: Math.max(...ys) + pad }; };
  return { pts, cut: S.length, bb: box(pts), sbb: box(S) };
}
const MARK = makeMark(120); // the opening (hero): the long run carries on as the line
const LOGO = makeMark(70);  // the logo itself (nav, contact, brand page): still runs right, but shorter
const LOGO_AR = (LOGO.bb.r - LOGO.bb.l) / (LOGO.bb.b - LOGO.bb.t);
const MARK_AR = (MARK.bb.r - MARK.bb.l) / (MARK.bb.b - MARK.bb.t); // width / height of the whole mark
const MARK_GAP = 0.16; // gap after "create", in em of create
const MARK_H = 1.0, MARK_TOP = -0.02; // height and top of the mark, in em of create (a touch taller than the letters)
/** convex hull (monotone chain) — the area an upright square sweeps between two points */
function hull(P) {
  P.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const p of P) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
const sweep2 = (x0, y0, a0, x1, y1, a1) => hull([[x0 - a0, y0 - a0], [x0 + a0, y0 - a0], [x0 + a0, y0 + a0], [x0 - a0, y0 + a0], [x1 - a1, y1 - a1], [x1 + a1, y1 - a1], [x1 + a1, y1 + a1], [x1 - a1, y1 + a1]]);
/**
 * The line's pen: a smooth marker with a square tip — a softly rounded square, held a little turned, as a hand
 * holds it. So the line is never quite even: a touch wider in one direction than the other (a few %), never more,
 * and every turn stays smooth (no corners catching on the curves).
 */
const TIP_N = 64, TIP_POW = 2.5, TIP_ASPECT = 0.95, TIP_ROT = (-28 * Math.PI) / 180;
const TIP_U = Array.from({ length: TIP_N }, (_, i) => {
  const t = (i / TIP_N) * Math.PI * 2, c = Math.cos(t), sn = Math.sin(t);
  const x = Math.sign(c) * Math.pow(Math.abs(c), 2 / TIP_POW), y = Math.sign(sn) * Math.pow(Math.abs(sn), 2 / TIP_POW) * TIP_ASPECT;
  return [x * Math.cos(TIP_ROT) - y * Math.sin(TIP_ROT), x * Math.sin(TIP_ROT) + y * Math.cos(TIP_ROT)];
});
const tip2_ = (x0, y0, a0, x1, y1, a1) => hull(TIP_U.map(([p, q]) => [x0 + p * a0, y0 + q * a0]).concat(TIP_U.map(([p, q]) => [x1 + p * a1, y1 + q * a1])));
/** half the width the tip leaves across a stroke whose normal is (nx, ny) — the same width the swept hulls have */
/**
 * The brush (her reference: the white script on yellow): a soft oval nib held at an angle — strokes going down-right
 * come out full, strokes going up-right a little lighter, and the width only ever changes gradually with the line's
 * direction, so it never trembles. Ends stay cut straight across.
 */
const NIB_OVAL = 1, NIB_ROT = (-32 * Math.PI) / 180, NIB_C = Math.cos(NIB_ROT), NIB_S = Math.sin(NIB_ROT);
const tipHalf = (a, nx, ny) => a * Math.hypot(nx * NIB_C + ny * NIB_S, (-nx * NIB_S + ny * NIB_C) * NIB_OVAL);
/** both edges of a stroke (points P, half-sizes A): left and right offset by the nib's width across it */
function edgesOf(P, A) {
  const L = [], R = [], n = P.length - 1;
  for (let k = 0; k <= n; k++) {
    const p = P[Math.max(0, k - 2)], q = P[Math.min(n, k + 2)];
    let tx = q.x - p.x, ty = q.y - p.y; const d = Math.hypot(tx, ty) || 1; tx /= d; ty /= d;
    const hw = tipHalf(A[k], -ty, tx);
    L.push([P[k].x - ty * hw, P[k].y + tx * hw]); R.push([P[k].x + ty * hw, P[k].y - tx * hw]);
  }
  return { L, R };
}
/** the stroke as small quads between its two edges (filled together, so loops and crossings stay solid) */
function quadsOf(P, A) {
  const { L, R } = edgesOf(P, A), Q = []; Q.L = L; Q.R = R;
  for (let k = 0; k < P.length - 1; k++) {
    const q = [L[k], L[k + 1], R[k + 1], R[k]];
    let ar = 0; for (let j = 0; j < 4; j++) { const a = q[j], b = q[(j + 1) % 4]; ar += a[0] * b[1] - b[0] * a[1]; }
    Q.push(ar < 0 ? q.reverse() : q);
  }
  return Q;
}
/** the whole stroke as one SVG outline */
function outlineD(P, A) {
  const { L, R } = edgesOf(P, A), f = (q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`;
  return 'M' + L.map(f).join('L') + 'L' + R.reverse().map(f).join('L') + 'Z';
}
/**
 * A smooth curve through a hand-placed set of points (a cubic B-spline: it follows them softly, its bend changes
 * continuously, so there is no kink, step or wobble anywhere), resampled to a point every `step` px. Each point
 * keeps `u`: where on the control polygon it came from (control k ≈ u = k + 1).
 */
function bspline(K, step = 3) {
  const Q = [K[0], K[0], ...K, K[K.length - 1], K[K.length - 1]], dense = [];
  for (let i = 0; i < Q.length - 3; i++) {
    const p0 = Q[i], p1 = Q[i + 1], p2 = Q[i + 2], p3 = Q[i + 3];
    for (let j = 0; j < 48; j++) {
      const t = j / 48, t2 = t * t, t3 = t2 * t;
      const b0 = (1 - t) ** 3 / 6, b1 = (3 * t3 - 6 * t2 + 4) / 6, b2 = (-3 * t3 + 3 * t2 + 3 * t + 1) / 6, b3 = t3 / 6;
      dense.push({ x: b0 * p0[0] + b1 * p1[0] + b2 * p2[0] + b3 * p3[0], y: b0 * p0[1] + b1 * p1[1] + b2 * p2[1] + b3 * p3[1], u: i + t });
    }
  }
  const e = K[K.length - 1]; dense.push({ x: e[0], y: e[1], u: Q.length - 3 });
  const out = [{ x: dense[0].x, y: dense[0].y, u: 0 }]; let acc = 0;
  for (let i = 1; i < dense.length; i++) {
    const a = dense[i - 1], b = dense[i], d = Math.hypot(b.x - a.x, b.y - a.y);
    if (d < 1e-6) continue;
    let rem = d, px = a.x, py = a.y;
    while (acc + rem >= step) { const f = (step - acc) / rem; px += (b.x - px) * f; py += (b.y - py) * f; rem -= step - acc; acc = 0; out.push({ x: px, y: py, u: a.u + (b.u - a.u) * (1 - rem / d) }); }
    acc += rem;
  }
  const lp = out[out.length - 1]; if (Math.hypot(e[0] - lp.x, e[1] - lp.y) > step * 0.3) out.push({ x: e[0], y: e[1], u: Q.length - 3 });
  return out;
}
/** control points for bspline() that make its curve pass exactly through every point of D (still one C2 curve:
 *  its bend changes continuously, so no kink, step or wobble anywhere). D[0] → u 0, D[i] → u i + 1, D[n] → u n + 2 */
function throughK(D) {
  const n = D.length - 1; if (n < 2) return D.map((p) => [...p]);
  const K = D.map((p) => [...p]), m = n - 1, c = new Float64Array(m), dx = new Float64Array(m), dy = new Float64Array(m);
  for (let i = 0; i < m; i++) { dx[i] = 6 * D[i + 1][0]; dy[i] = 6 * D[i + 1][1]; }
  dx[0] -= D[0][0]; dy[0] -= D[0][1]; dx[m - 1] -= D[n][0]; dy[m - 1] -= D[n][1];
  c[0] = 1 / 4; dx[0] /= 4; dy[0] /= 4;
  for (let i = 1; i < m; i++) { const den = 4 - c[i - 1]; c[i] = 1 / den; dx[i] = (dx[i] - dx[i - 1]) / den; dy[i] = (dy[i] - dy[i - 1]) / den; }
  for (let i = m - 2; i >= 0; i--) { dx[i] -= c[i] * dx[i + 1]; dy[i] -= c[i] * dy[i + 1]; }
  for (let i = 0; i < m; i++) K[i + 1] = [dx[i], dy[i]];
  return K;
}
/**
 * The brush pen (a Fudenosuke, a size up): full on the way down, lighter on the way up — the thick-thin of a real
 * hand. Read over a stretch about the line's width and eased over three times that, so it never trembles.
 * Returns a factor per point (lo … 1).
 */
function brushF(P, a0, lo = 0.78) {
  const n = P.length - 1, step = Math.hypot(P[1].x - P[0].x, P[1].y - P[0].y) || 3;
  const a = Math.max(2, Math.round((a0 * 0.9) / step)), f = new Float32Array(n + 1);
  for (let k = 0; k <= n; k++) {
    const p = P[Math.max(0, k - a)], q = P[Math.min(n, k + a)], d = Math.hypot(q.x - p.x, q.y - p.y) || 1;
    const s = 0.5 + (0.5 * (q.y - p.y)) / d; // 1 straight down, 0 straight up
    f[k] = lo + (1 - lo) * s * s * (3 - 2 * s);
  }
  const r = Math.max(3, Math.round((a0 * 6) / step)), g = new Float32Array(n + 1), wt = [];
  for (let j = -r; j <= r; j++) wt.push(Math.exp(-((j / r) ** 2) * 3));
  for (let k = 0; k <= n; k++) { let sm = 0, cn = 0; for (let j = -r; j <= r; j++) { const i = Math.min(n, Math.max(0, k + j)); sm += f[i] * wt[j + r]; cn += wt[j + r]; } g[k] = sm / cn; }
  return g;
}
/**
 * The line through the points D, as ONE smooth stroke a point every `step` px, never bending tighter than a marker
 * this wide can (rMin) — so no corner, notch or fold anywhere:
 * 1) a centripetal Catmull-Rom curve through D (no overshoot where the points are spaced unevenly), 2) eased with a
 * small Gaussian so its bend changes gradually, 3) any bend still tighter than rMin rounded off locally, 4) resampled
 * evenly. Every point keeps u: D[i] is at u = i.
 */
function smoothPath(D, w, step = 3, hCtl = Math.max(10, w * 0.32)) {
  const n = D.length - 1, raw = [];
  const get = (i) => (i < 0 ? [2 * D[0][0] - D[1][0], 2 * D[0][1] - D[1][1]] : i > n ? [2 * D[n][0] - D[n - 1][0], 2 * D[n][1] - D[n - 1][1]] : D[i]);
  for (let i = 0; i < n; i++) {
    const p0 = get(i - 1), p1 = D[i], p2 = D[i + 1], p3 = get(i + 2);
    const tj = (a, b) => Math.max(1e-4, Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1])));
    const t1 = tj(p0, p1), t2 = t1 + tj(p1, p2), t3 = t2 + tj(p2, p3);
    const m = Math.max(4, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 1.5));
    for (let j = 0; j < m; j++) {
      const t = t1 + ((t2 - t1) * j) / m, L = (a, b, ta, tb) => [((tb - t) * a[0] + (t - ta) * b[0]) / (tb - ta), ((tb - t) * a[1] + (t - ta) * b[1]) / (tb - ta)];
      const A1 = L(p0, p1, 0, t1), A2 = L(p1, p2, t1, t2), A3 = L(p2, p3, t2, t3), B1 = L(A1, A2, 0, t2), B2 = L(A2, A3, t1, t3), C0 = L(B1, B2, t1, t2);
      raw.push({ x: C0[0], y: C0[1], u: i + j / m });
    }
  }
  raw.push({ x: D[n][0], y: D[n][1], u: n });
  const even = (Q) => {
    const out = [{ ...Q[0] }]; let acc = 0;
    for (let i = 1; i < Q.length; i++) {
      const a = Q[i - 1], b = Q[i], d = Math.hypot(b.x - a.x, b.y - a.y); if (d < 1e-6) continue;
      let rem = d;
      while (acc + rem >= step) { const f = 1 - (rem - (step - acc)) / d; rem -= step - acc; acc = 0; out.push({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, u: a.u + (b.u - a.u) * f }); }
      acc += rem;
    }
    const e = Q[Q.length - 1], l = out[out.length - 1]; if (Math.hypot(e.x - l.x, e.y - l.y) > step * 0.3) out.push({ ...e });
    return out;
  };
  const blur = (Q, sig, mask) => {
    const N = Q.length, r = Math.ceil(sig * 2.5), wt = []; for (let j = -r; j <= r; j++) wt.push(Math.exp(-(j * j) / (2 * sig * sig)));
    return Q.map((q, k) => {
      const m = mask ? mask[k] : 1; if (m <= 0 || k === 0 || k === N - 1) return q;
      const rr = Math.min(r, k, N - 1 - k); let sx = 0, sy = 0, c = 0; // (symmetric near the ends, so they stay put)
      for (let j = -rr; j <= rr; j++) { const p = Q[k + j], g = wt[j + r]; sx += p.x * g; sy += p.y * g; c += g; }
      return { x: q.x + (sx / c - q.x) * m, y: q.y + (sy / c - q.y) * m, u: q.u };
    });
  };
  // the shape (through every point), then ONE cubic B-spline on evenly spaced controls along it: its bend changes
  // continuously everywhere, so the edges never ripple, and no turn is tighter than the controls' spacing allows
  // even controls along the shape, then FAIRED: a bi-Laplacian flow (the way type designers fair a curve) irons out
  // every small lump and uneven bend, while big forms — loops, waves, the bowl — keep their shape. Ends stay put.
  const h = hCtl, ev = even(raw), ctl = [ev[0]];
  { let acc = 0;
    for (let i = 1; i < ev.length; i++) { acc += Math.hypot(ev[i].x - ev[i - 1].x, ev[i].y - ev[i - 1].y); if (acc >= h) { ctl.push({ ...ev[i] }); acc = 0; } }
    if (acc < h * 0.5 && ctl.length > 2) ctl.pop();
    ctl.push({ ...ev[ev.length - 1] }); }
  { const N = ctl.length, X0 = Float64Array.from(ctl, (q) => q.x), Y0 = Float64Array.from(ctl, (q) => q.y);
    let X = X0.slice(), Y = Y0.slice(); const LX = new Float64Array(N), LY = new Float64Array(N);
    for (let it = 0; it < 260; it++) {
      for (let i = 1; i < N - 1; i++) { LX[i] = X[i - 1] + X[i + 1] - 2 * X[i]; LY[i] = Y[i - 1] + Y[i + 1] - 2 * Y[i]; }
      LX[0] = LX[N - 1] = LY[0] = LY[N - 1] = 0;
      for (let i = 2; i < N - 2; i++) {
        X[i] -= 0.1 * (LX[i - 1] + LX[i + 1] - 2 * LX[i]) - 0.0025 * (X0[i] - X[i]);
        Y[i] -= 0.1 * (LY[i - 1] + LY[i + 1] - 2 * LY[i]) - 0.0025 * (Y0[i] - Y[i]);
      }
    }
    ctl.forEach((q, i) => { q.x = X[i]; q.y = Y[i]; }); }
  const S = bspline(ctl.map((q) => [q.x, q.y]), step), m = ctl.length - 1;
  return S.map((q) => { const j = clamp(q.u - 1, 0, m), k = Math.floor(j), f = j - k, b = ctl[Math.min(m, k + 1)]; return { x: q.x, y: q.y, u: ctl[k].u + (b.u - ctl[k].u) * f }; });
}
/** a handwritten loop, as control points (x along the way the line goes, y up), for a unit size: like an "l" or an
 *  "e" — up the right side, over the top, down the left, across itself and on */
const LOOP_K = [[-0.6, 0.0], [0.1, 0.18], [0.5, 0.7], [0.3, 1.1], [-0.15, 1.05], [-0.3, 0.55], [-0.05, 0.02], [0.5, -0.03], [0.95, 0.0]];
/** the loop placed at (cx, cy), the line going along angle ang; dir -1 = to the left of the way it goes (above, going
 *  right), 1 = to the right (below) */
const loopK = (cx, cy, ang, h, wd, dir = -1) => {
  const ax = Math.cos(ang), ay = Math.sin(ang), nx = -ay * -dir, ny = ax * -dir;
  return LOOP_K.map(([x, y]) => [cx + ax * x * wd - nx * y * h, cy + ay * x * wd - ny * y * h]);
};
/** a smooth (Gaussian) read of a list: sig in points, or one per point */
function gauss(F, sig) {
  const n = F.length, out = new Float64Array(n);
  for (let k = 0; k < n; k++) {
    const s = typeof sig === 'number' ? sig : sig[k]; if (s < 0.3) { out[k] = F[k]; continue; }
    const r = Math.ceil(s * 3), q = 1 / (2 * s * s); let sm = 0, c = 0;
    for (let j = -r; j <= r; j++) { const g = Math.exp(-j * j * q); sm += F[k + j < 0 ? 0 : k + j >= n ? n - 1 : k + j] * g; c += g; }
    out[k] = sm / c;
  }
  return out;
}
/** add the stroke's quads from point a up to `to` (may lie between two points) to the path: the last one is cut
 *  straight across exactly there, so the tip moves and turns continuously. One path for body and tip, nothing to flicker */
function quadsTo(c, P, H, a, to, cam, lo = -Infinity, hi = Infinity) {
  const n = P.length - 1, end = Math.min(n, Math.floor(to)), f = to - end;
  for (let k = a; k < end; k++) {
    const p = P[k], q = P[k + 1]; if (Math.max(p.x, q.x) < lo || Math.min(p.x, q.x) > hi) continue;
    const h = H[k]; c.moveTo(h[0][0] - cam, h[0][1]); for (let j = 1; j < 4; j++) c.lineTo(h[j][0] - cam, h[j][1]); c.closePath();
  }
  if (f > 1e-4 && end < n && end >= a) {
    const { L, R } = H, l = [lerp(L[end][0], L[end + 1][0], f), lerp(L[end][1], L[end + 1][1], f)], g = [lerp(R[end][0], R[end + 1][0], f), lerp(R[end][1], R[end + 1][1], f)];
    const q = [L[end], l, g, R[end]]; let ar = 0; for (let j = 0; j < 4; j++) { const u = q[j], v = q[(j + 1) % 4]; ar += u[0] * v[1] - v[0] * u[1]; }
    if (ar < 0) q.reverse();
    c.moveTo(q[0][0] - cam, q[0][1]); for (let j = 1; j < 4; j++) c.lineTo(q[j][0] - cam, q[j][1]); c.closePath();
  }
}
const sweep = (x0, y0, x1, y1, a) => hull([[x0 - a, y0 - a], [x0 + a, y0 - a], [x0 + a, y0 + a], [x0 - a, y0 + a], [x1 - a, y1 - a], [x1 + a, y1 - a], [x1 + a, y1 + a], [x1 - a, y1 + a]]);
/** draw the mark up to `upto` (0–1 of its length). The square is inset by its corner radius, and the whole shape is
 *  stroked with that radius, round-joined — so every corner comes out softly rounded, like the Moveo square. */
function drawMark(c, m, upto, cam) {
  const n = m.pts.length - 1, at = clamp(upto, 0, 1) * n, i = Math.floor(at), f = at - i;
  c.beginPath();
  const poly = (P) => { c.moveTo(P[0][0] - cam, P[0][1]); for (let k = 1; k < P.length; k++) c.lineTo(P[k][0] - cam, P[k][1]); c.closePath(); };
  for (let k = 0; k < Math.min(i, m.hulls.length); k++) poly(m.hulls[k]);
  const p = m.pts[Math.min(i, n)], q = m.pts[Math.min(i + 1, n)];
  poly(sweep(p[0], p[1], lerp(p[0], q[0], f), lerp(p[1], q[1], f), m.a));
  c.fill();
  c.lineWidth = m.rc * 2; c.lineJoin = 'round'; c.stroke();
}

/* ------------------------------------------------------------------ the pen
 * The line is drawn as a calm, steady hand draws it: the pen's direction only ever changes smoothly — how fast it
 * turns rises and falls softly, it never jumps — so every loop, wave and turn is one continuous gesture, with no
 * kink, no step and no tremble anywhere. A move is a length and how the heading turns along it (y is down, so a
 * positive turn is clockwise).
 */
const ease0 = (t) => t - Math.sin(2 * Math.PI * t) / (2 * Math.PI); // 0 → 1, flat at both ends: turning starts and stops softly
function Pen(x, y, th = 0, step = 3) {
  const pts = [{ x, y }];
  const self = {
    x, y, th, pts,
    go(len, f = () => 0) {
      const n = Math.max(1, Math.round(len / step)), ds = len / n, base = self.th, from = pts.length - 1;
      for (let i = 1; i <= n; i++) { const a = base + f((i - 0.5) / n); self.x += Math.cos(a) * ds; self.y += Math.sin(a) * ds; pts.push({ x: self.x, y: self.y }); }
      self.th = base + f(1);
      return { from, to: pts.length - 1 };
    },
    line: (len) => self.go(len),
    /** a smooth bend to a new direction */
    turn: (len, ang) => self.go(len, (t) => ang * ease0(t)),
    /** out and back: the line ends shifted sideways (to the pen's right for ang > 0), going the same way again */
    bump: (len, ang) => self.go(len, (t) => ang * Math.sin(Math.PI * t) ** 2),
    /** one full loop (dir -1 anticlockwise: above the line when it runs right), like a handwritten "e": the turning
     *  swells and fades over the whole loop (never sudden), so it opens wide and round; lean > 0 tips it forward */
    loop: (len, dir = -1, lean = 0.3) => self.go(len, (t) => dir * Math.PI * (1 - Math.cos(Math.PI * (t + lean * t * (1 - t))))),
    /** a smooth curve through K (absolute points; it starts where the pen is) — returns its range and a way to find
     *  the point that came from control k */
    spline(K) {
      const from = pts.length - 1, S = bspline([[self.x, self.y], ...K], step);
      for (let i = 1; i < S.length; i++) pts.push({ x: S[i].x, y: S[i].y });
      const a = S[S.length - 2], b = S[S.length - 1];
      self.x = b.x; self.y = b.y; self.th = Math.atan2(b.y - a.y, b.x - a.x);
      // control k of K is control k + 1 of the curve, at u ≈ k + 2
      const at = (k) => { const uu = k + 2; let i = 0; while (i < S.length - 1 && S[i].u < uu) i++; return from + i; };
      return { from, to: pts.length - 1, at };
    },
    save: () => ({ x: self.x, y: self.y, th: self.th, n: pts.length }),
    restore: (k) => { self.x = k.x; self.y = k.y; self.th = k.th; pts.length = k.n; },
  };
  return self;
}
/** a loop's size for its length: its height (across the way it goes) and how far it gets along */
const loopShape = (() => {
  const memo = {};
  return (dir, lean) => {
    const key = `${dir}|${lean}`;
    if (!memo[key]) { const q = Pen(0, 0, 0, 1); q.loop(1000, dir, lean); let lo = 0, hi = 0; q.pts.forEach((p) => { lo = Math.min(lo, p.y); hi = Math.max(hi, p.y); }); memo[key] = { h: (hi - lo) / 1000, adv: q.x / 1000 }; }
    return memo[key];
  };
})();
/** the bump that moves the line d sideways over len (and how far forward that gets it) */
function bumpFor(len, d) {
  const off = (a) => { let sn = 0, cs = 0; for (let i = 0; i < 48; i++) { const h = a * Math.sin((Math.PI * (i + 0.5)) / 48) ** 2; sn += Math.sin(h); cs += Math.cos(h); } return [(len * sn) / 48, (len * cs) / 48]; };
  let lo = -1.4, hi = 1.4;
  for (let k = 0; k < 40; k++) { const mid = (lo + hi) / 2; if (off(mid)[0] < d) lo = mid; else hi = mid; }
  const a = (lo + hi) / 2;
  return { a, fwd: off(a)[1] };
}
/** a box around part of a line (with the line's own width) */
function boxOf(P, from, to, pad = 0) {
  let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
  for (let i = from; i <= to; i++) { const p = P[i]; if (p.x < l) l = p.x; if (p.x > r) r = p.x; if (p.y < t) t = p.y; if (p.y > b) b = p.y; }
  l -= pad; t -= pad; r += pad; b += pad;
  return { l, t, r, b, w: r - l, h: b - t, cx: (l + r) / 2, cy: (t + b) / 2 };
}

/* ------------------------------------------------------------------ content */

/** stacked logo: "moveo" sized so both words are exactly the same width (measured on the letters' ink) */
const inkCtx = document.createElement('canvas').getContext('2d');
/** where a word's letters really start and end, from its own left edge (letter-spacing added by hand, so it works
 *  in every browser, also where canvas letterSpacing isn't supported) */
function inkOf(el) {
  const cs = getComputedStyle(el), text = el.textContent, ls = parseFloat(cs.letterSpacing) || 0;
  inkCtx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  if ('letterSpacing' in inkCtx) inkCtx.letterSpacing = '0px';
  const m = inkCtx.measureText(text);
  const left = -m.actualBoundingBoxLeft, right = m.actualBoundingBoxRight + (text.length - 1) * ls;
  return { left, width: right - left };
}
function evenStack(lk, on) {
  const mv = lk.querySelector('.moveo');
  mv.style.fontSize = ''; mv.style.marginLeft = '';
  if (!on) return;
  // stacked: "moveo" as wide as "create" (the outlines are cropped to the ink, so the edges meet exactly)
  mv.style.fontSize = `${(LOGO_W.c / LOGO_W.m).toFixed(4)}em`;
}
/* her final logo (logo/moveo-create-horizontal-*.svg), as outlines: 1000 units = 1em, so the lockup sizes with
   font-size like type did. Two pieces, so it can also stack; they share one baseline (LOGO_BASE of the height). */
const LOGO_GAP = 0.1760, LOGO_BASE = 0.97841, LOGO_W = { m: 3.0090, c: 3.6700 };
const LOCKUP_IN = '<span class="moveo"><svg viewBox="80 -652.5 3009 666.9" style="width:3.0090em;height:0.6669em" aria-hidden="true" focusable="false"><path fill="currentColor" d="M508.0 -295.0C508.0 -377.0 557.0 -423.0 622.0 -423.0C688.0 -423.0 736.0 -377.0 736.0 -295.0V0.0H836.0V-295.0C836.0 -436.0 746.0 -520.0 626.0 -520.0C553.0 -520.0 493.0 -488.0 458.0 -432.0C423.0 -488.0 363.0 -520.0 290.0 -520.0C171.0 -520.0 80.0 -436.0 80.0 -295.0V0.0H180.0V-295.0C180.0 -377.0 229.0 -423.0 294.0 -423.0C360.0 -423.0 408.0 -377.0 408.0 -295.0V0.0H508.0ZM1179.0 10.0C1334.0 10.0 1446.0 -100.0 1446.0 -255.0C1446.0 -409.0 1334.0 -520.0 1179.0 -520.0C1025.0 -520.0 912.0 -409.0 912.0 -255.0C912.0 -100.0 1025.0 10.0 1179.0 10.0ZM1179.0 -87.0C1083.0 -87.0 1014.0 -158.0 1014.0 -255.0C1014.0 -352.0 1083.0 -423.0 1179.0 -423.0C1276.0 -423.0 1344.0 -352.0 1344.0 -255.0C1344.0 -158.0 1276.0 -87.0 1179.0 -87.0ZM1804.0 -64.0 1978.0 -510.0H1872.0L1728.0 -112.0C1726.0 -107.0 1723.0 -104.0 1719.0 -104.0C1714.0 -104.0 1711.0 -107.0 1709.0 -112.0L1562.0 -510.0H1454.0L1630.0 -64.0C1650.0 -10.0 1678.0 5.0 1717.0 5.0C1755.0 5.0 1782.0 -7.0 1804.0 -64.0ZM2502.0 -154.0H2403.0C2376.0 -101.0 2315.0 -79.0 2254.0 -79.0C2158.0 -79.0 2091.0 -143.0 2091.0 -198.0C2091.0 -214.0 2100.0 -222.0 2118.0 -222.0H2501.0C2505.0 -240.0 2507.0 -258.0 2507.0 -279.0C2507.0 -419.0 2402.0 -520.0 2255.0 -520.0C2099.0 -520.0 1986.0 -411.0 1986.0 -255.0C1986.0 -100.0 2096.0 10.0 2250.0 10.0C2365.0 10.0 2464.0 -42.0 2502.0 -154.0ZM2256.0 -434.0C2348.0 -434.0 2408.0 -373.0 2408.0 -320.0C2408.0 -308.0 2400.0 -301.0 2388.0 -301.0H2088.0C2100.0 -382.0 2165.0 -434.0 2256.0 -434.0ZM2822.0 10.0C2977.0 10.0 3089.0 -100.0 3089.0 -255.0C3089.0 -409.0 2977.0 -520.0 2822.0 -520.0C2668.0 -520.0 2555.0 -409.0 2555.0 -255.0C2555.0 -100.0 2668.0 10.0 2822.0 10.0ZM2822.0 -87.0C2726.0 -87.0 2657.0 -158.0 2657.0 -255.0C2657.0 -352.0 2726.0 -423.0 2822.0 -423.0C2919.0 -423.0 2987.0 -352.0 2987.0 -255.0C2987.0 -158.0 2919.0 -87.0 2822.0 -87.0Z"/></svg></span><span class="wordmark"><span class="cr"><svg viewBox="3265 -652.5 3670 666.9" style="width:3.6700em;height:0.6669em" aria-hidden="true" focusable="false"><path fill="currentColor" d="M3903.3 -216.9Q3896.1 -147.6 3852.9 -95.4Q3809.7 -43.2 3740.8 -14.4Q3672.0 14.4 3586.5 14.4Q3492.0 14.4 3420.0 -19.8Q3348.0 -54.0 3307.5 -115.2Q3267.0 -176.4 3267.0 -256.5Q3267.0 -337.5 3307.5 -398.7Q3348.0 -459.9 3420.0 -494.6Q3492.0 -529.2 3586.5 -529.2Q3672.0 -529.2 3740.8 -500Q3809.7 -470.7 3852.9 -418.9Q3896.1 -367.2 3903.3 -297.0H3720.6Q3710.7 -342.9 3674.7 -367.7Q3638.7 -392.4 3586.5 -392.4Q3546.0 -392.4 3515.8 -376.7Q3485.7 -360.9 3469.1 -330.8Q3452.4 -300.6 3452.4 -256.5Q3452.4 -213.3 3469.1 -183.2Q3485.7 -153.0 3515.8 -137.2Q3546.0 -121.5 3586.5 -121.5Q3638.7 -121.5 3675.1 -147.6Q3711.6 -173.7 3720.6 -216.9ZM3941.8 -513.9H4129L4159.6 -330.3V0.0H3976V-341.1ZM4400.8 -522.0V-365.4Q4373.8 -370.8 4350 -373.1Q4326.1 -375.3 4306.3 -375.3Q4266.7 -375.3 4233.4 -359.6Q4200.1 -343.8 4179.9 -307.8Q4159.6 -271.8 4159.6 -211.5L4124.5 -254.7Q4131.7 -310.5 4146.1 -359.6Q4160.5 -408.6 4185.3 -446.9Q4210 -485.1 4246.9 -507.2Q4283.8 -529.2 4336.9 -529.2Q4352.2 -529.2 4368.4 -527.4Q4384.6 -525.6 4400.8 -522.0ZM4745.2 14.4Q4651.6 14.4 4578.2 -19.8Q4504.9 -54.0 4462.6 -115.7Q4420.3 -177.3 4420.3 -259.2Q4420.3 -339.3 4460.8 -400.1Q4501.3 -460.8 4571.9 -495.0Q4642.6 -529.2 4731.7 -529.2Q4824.4 -529.2 4889.6 -489.2Q4954.9 -449.1 4990.4 -376.2Q5026 -303.3 5026 -204.3H4568.8V-315.0H4922.5L4862.2 -276.3Q4858.6 -315.9 4842.4 -343.4Q4826.2 -370.8 4799.6 -385.2Q4773.1 -399.6 4736.2 -399.6Q4695.7 -399.6 4666.9 -383.4Q4638.1 -367.2 4621.9 -338.9Q4605.7 -310.5 4605.7 -272.7Q4605.7 -224.1 4627.7 -190.3Q4649.8 -156.6 4692.5 -138.6Q4735.3 -120.6 4797.4 -120.6Q4854.1 -120.6 4910.3 -135.5Q4966.6 -150.3 5012.5 -177.3V-60.3Q4959.4 -24.3 4891.4 -5Q4823.5 14.4 4745.2 14.4ZM5561.5 0.0 5538.1 -185.4 5562.4 -256.5 5538.1 -327.6 5561.5 -513.9H5752.3L5719.9 -257.4L5752.3 0.0ZM5604.7 -256.5Q5592.1 -175.5 5554.7 -114.3Q5517.4 -53.1 5460.2 -19.4Q5403.1 14.4 5330.2 14.4Q5254.6 14.4 5197.4 -19.4Q5140.3 -53.1 5107.9 -114.8Q5075.5 -176.4 5075.5 -256.5Q5075.5 -338.4 5107.9 -399.6Q5140.3 -460.8 5197.4 -495.0Q5254.6 -529.2 5330.2 -529.2Q5403.1 -529.2 5460.2 -495.5Q5517.4 -461.7 5555.2 -400.9Q5593 -340.2 5604.7 -256.5ZM5261.8 -256.5Q5261.8 -218.7 5277.5 -189.0Q5293.3 -159.3 5321.2 -142.7Q5349.1 -126.0 5385.1 -126.0Q5422.9 -126.0 5456.2 -142.7Q5489.5 -159.3 5514.7 -189.0Q5539.9 -218.7 5552.5 -256.5Q5539.9 -295.2 5514.7 -324.9Q5489.5 -354.6 5456.2 -371.7Q5422.9 -388.8 5385.1 -388.8Q5349.1 -388.8 5321.2 -371.7Q5293.3 -354.6 5277.5 -324.9Q5261.8 -295.2 5261.8 -256.5ZM5788.3 -378.0V-458.1L5892.7 -500.4L5971.9 -652.5H6076.3V-513.9H6292.3V-378.0H6076.3V-226.8Q6076.3 -171.0 6098.8 -148.5Q6121.3 -126.0 6180.7 -126.0Q6218.5 -126.0 6247.7 -132.8Q6277 -139.5 6301.3 -150.3V-11.7Q6274.3 -1.8 6230.2 6.3Q6186.1 14.4 6139.3 14.4Q6053.8 14.4 5999.3 -11.7Q5944.9 -37.8 5918.8 -86.9Q5892.7 -135.9 5892.7 -201.6V-378.0ZM6653.9 14.4Q6560.3 14.4 6486.9 -19.8Q6413.6 -54.0 6371.3 -115.7Q6329 -177.3 6329 -259.2Q6329 -339.3 6369.5 -400.1Q6410 -460.8 6480.6 -495.0Q6551.3 -529.2 6640.4 -529.2Q6733.1 -529.2 6798.3 -489.2Q6863.6 -449.1 6899.1 -376.2Q6934.7 -303.3 6934.7 -204.3H6477.5V-315.0H6831.2L6770.9 -276.3Q6767.3 -315.9 6751.1 -343.4Q6734.9 -370.8 6708.3 -385.2Q6681.8 -399.6 6644.9 -399.6Q6604.4 -399.6 6575.6 -383.4Q6546.8 -367.2 6530.6 -338.9Q6514.4 -310.5 6514.4 -272.7Q6514.4 -224.1 6536.4 -190.3Q6558.5 -156.6 6601.2 -138.6Q6644 -120.6 6706.1 -120.6Q6762.8 -120.6 6819 -135.5Q6875.3 -150.3 6921.2 -177.3V-60.3Q6868.1 -24.3 6800.1 -5Q6732.2 14.4 6653.9 14.4Z"/></svg></span></span><span class="sr">moveo create</span>';
const LOCKUP = `<span class="lk">${LOCKUP_IN}</span>`;

/** Above the line. x in screen heights (u) from where the line starts; y 0–1 (0.5 = middle). */
const SAYS = [
  { cue: true, html: 'scroll →', cls: 'say--small say--cue' },
  // what the client comes with — one at a time, each in its own place and size (k), the weights as they were
  // two lines, one size: the start light, the end bold (her pick "B" from the caption board)
  { x: 1.85, k: 1.7, at: 'left', v: 'top', html: '<span class="l1">A new product</span><span class="l2"><em>to launch.</em></span>' },
  { x: 3.6, k: 2.25, at: 'right', v: 'top', html: '<span class="l1">Sales that need</span><span class="l2"><em>a push.</em></span>' },
  { x: 5.2, k: 1.3, at: 'center', v: 'bottom', html: '<span class="l1">A brand everyone</span><span class="l2">scrolls past. <em>For now.</em></span>' },
  // and what we bring: it stays up through the three loops (the thinking · the craft · the doing) until the burst
  { x: 7.3, k: 1.9, at: 'left', v: 'top', html: '<span class="l1">We make it</span><span class="l2"><em>Shift</em></span>' },
];

/**
 * The capabilities. After the story's last loop the line turns down to the right, and the scroll follows it on the
 * diagonal: every screen on the way is one big scribble of the line with a group of what we do written along it
 * (DM Mono, a dot between them), sliding slowly along the line. Last: the buzzwords — and from there the line runs
 * straight down, out of the story, and on under the clients' box.
 * Each scribble is drawn by the pen in its own unit g; the build scales each one to fill its screen.
 */
const CAPS = [
  { c: C.violet, tx: C.ink, words: ['brand strategy', 'positioning', 'naming', 'messaging', 'branding', 'visual identity', 'logo design', 'tone of voice', 'brand books', 'storytelling', 'packaging', 'print', 'pitch decks', 'presentations', 'investor decks'] },
  { c: C.pink, tx: '#fff', words: ['product strategy', 'discovery', 'research', 'user interviews', 'workshops', 'UX', 'UI', 'product design', 'user flows', 'wireframes', 'prototyping', 'MVPs', 'design systems', 'usability testing', 'accessibility', 'web design', 'web development', 'landing pages', 'e-commerce', 'apps', 'SaaS', 'dashboards', 'no-code', 'CMS', 'vibe coding'] },
  { c: C.blue, tx: '#fff', words: ['go-to-market', 'launches', 'campaigns', 'performance marketing', 'paid social', 'PPC', 'content strategy', 'content', 'copywriting', 'social media', 'community', 'influencers', 'email marketing', 'newsletters', 'CRM', 'lead generation', 'funnels', 'CRO', 'A/B testing', 'analytics', 'data', 'growth', 'retention', 'sales enablement', 'events'] },
  { c: C.peach, tx: C.ink, words: ['AI strategy', 'AI agents', 'AI workflows', 'custom GPTs', 'chatbots', 'prompt design', 'AI content', 'AI video', 'AI images', 'voice AI', 'personalization at scale', 'automations', 'integrations', 'marketing automation', 'video', 'motion', 'animation', '3D', 'illustration', 'photography', 'sound'] },
];
/* one scribble per screen, each a different gesture (the pen starts and ends each one going down the diagonal) */
const CAP_SHAPES = [
  // two big loops, both hanging below the line
  (p, g) => { p.loop(4.4 * g, 1, 0.15); p.line(0.3 * g); p.loop(3.2 * g, 1, 0.2); },
  // up, one big loop, over a round hump and down
  (p, g) => { p.turn(0.8 * g, -1.3); p.loop(4.6 * g, 1, 0.2); p.turn(1.6 * g, 2.2); p.line(0.6 * g); p.turn(0.8 * g, -0.9); },
  // a loop, a long easy wave, and a loop the other way
  (p, g) => { p.loop(3.8 * g, 1, 0.25); p.bump(2.4 * g, -1.1); p.loop(3.2 * g, -1, 0.3); },
  // one wide loop under a calm wave
  (p, g) => { p.turn(1.2 * g, -1.0); p.loop(5.4 * g, 1, 0.05); p.turn(1.2 * g, 1.0); },
];
/* and on every screen, more lines cross it (as in "take the scenic route"): each comes in from outside the screen,
   writes a loop or two and leaves again, in another brand colour, with its own share of the words. Points are in
   screen fractions (x of the width, y of the height); a loop {at, h, wd, dir} sits where it is, turned along the way
   the line goes there (h and wd in screen fractions of the shorter side). */
const XTRA = [
  [[-0.15, 0.3], [0.08, 0.28], { at: [0.27, 0.34], h: 0.36, wd: 0.22 }, [0.5, 0.42], [0.74, 0.3], [1.15, 0.2]],
  [[0.12, 1.15], [0.2, 0.92], { at: [0.36, 0.68], h: 0.3, wd: 0.2 }, [0.58, 0.58], { at: [0.78, 0.42], h: 0.26, wd: 0.17, dir: 1 }, [1.15, 0.22]],
  [[0.64, -0.15], [0.68, 0.12], { at: [0.74, 0.55], h: 0.3, wd: 0.19, dir: 1 }, [0.55, 0.82], [0.3, 0.9], [-0.15, 0.78]],
  [[1.15, 0.86], [0.9, 0.84], { at: [0.62, 0.78], h: 0.3, wd: 0.18 }, [0.36, 0.7], [0.14, 0.52], [-0.15, 0.46]],
];
const XTRA_FOR = [[0, 2, 3], [3, 1, 0], [2, 0, 1], [1, 3, 2]]; // which crossing lines each screen gets (phones: the first two)
const BUZZ = 'all the other buzzwords';
/* the tags that fall into the basket (the last one lands last, on top) */
const PILLS = ['tone of voice', 'custom GPTs', 'storytelling', 'MVPs', 'AI strategy', 'design systems', 'apps', 'lead generation', 'content', 'pitch decks',
  'brand books', 'e-commerce', 'AI agents', 'social media', 'product strategy', 'AI workflows', 'CRO', 'UX / UI', 'positioning', 'CRM',
  'analytics', 'automations', 'go-to-market', 'influencers', 'chatbots', 'naming', 'logo design', 'visual identity', 'paid media', 'product design',
  'vibe coding', 'packaging', 'prototyping', 'web development', 'brand strategy', 'and all the other buzzwords'];
/* the basket, as she composed it (capabilities-brush.svg, 2000 × 1015): [centre x, centre y, angle, width, colour, tag],
   every tag 48 high, in the order they lie (the first at the bottom); the black one last, on top.
   */
const BASKET = [
  [1463.0, 447.8, 38.04, 188.4, '#9b6bff', 'tone of voice'],
  [1154.4, 873.7, 12.16, 192.2, '#ff9e6e', 'custom GPTs'],
  [1039.3, 807.5, 5.70, 169.8, '#9b6bff', 'AI strategy'],
  [1414.9, 804.9, -21.57, 245.2, '#ff5fa8', 'web development'],
  [1209.5, 835.6, 14.52, 171.8, '#4f6bff', 'storytelling'],
  [1174.0, 775.4, 15.63, 221.5, '#3ddbd0', 'design systems'],
  [1340.5, 787.0, -20.67, 106.9, '#9b6bff', 'MVPs'],
  [1220.2, 725.0, 15.31, 220.8, '#4f6bff', 'lead generation'],
  [1316.1, 703.5, 16.41, 172.8, '#ff9e6e', 'pitch decks'],
  [1446.2, 741.5, -21.83, 97.4, '#4f6bff', 'apps'],
  [1313.3, 653.8, 17.34, 131.0, '#ff5fa8', 'content'],
  [1400.9, 639.0, 37.52, 184.6, '#3ddbd0', 'brand books'],
  [930.7, 714.8, 32.07, 184.3, '#ff5fa8', 'social media'],
  [1249.5, 584.9, -57.68, 240.4, '#9b6bff', 'product strategy'],
  [1546.1, 683.9, 33.96, 183.6, '#ff9e6e', 'e-commerce'],
  [1177.5, 610.9, -56.25, 147.2, '#ff5fa8', 'analytics'],
  [1040.6, 736.8, -86.72, 94.2, '#ff9e6e', 'CRM'],
  [995.4, 665.0, 1.55, 149.8, '#4f6bff', 'AI agents'],
  [1395.2, 575.8, 37.38, 191.3, '#4f6bff', 'AI workflows'],
  [1090.2, 582.8, -25.70, 190.3, '#3ddbd0', 'automations'],
  [913.4, 617.0, 1.08, 168.5, '#9b6bff', 'influencers'],
  [993.2, 530.5, 78.53, 125.6, '#ff9e6e', 'naming'],
  [1077.2, 537.0, -25.63, 111.1, '#4f6bff', 'UX / UI'],
  [900.6, 569.6, 0.95, 147.2, '#ff5fa8', 'chatbots'],
  [1597.1, 660.1, 35.17, 201.9, '#3ddbd0', 'visual identity'],
  [905.5, 462.7, -88.78, 166.7, '#ff9e6e', 'paid media'],
  [1506.1, 574.4, -52.56, 89.4, '#ff5fa8', 'CRO'],
  [1630.6, 625.5, 35.12, 168.3, '#9b6bff', 'positioning'],
  [1206.6, 479.5, -21.27, 171.1, '#ff5fa8', 'logo design'],
  [1398.9, 518.1, 38.09, 192.0, '#ff9e6e', 'go-to-market'],
  [1158.8, 447.1, -21.23, 170.9, '#3ddbd0', 'vibe coding'],
  [999.8, 428.3, 49.14, 215.1, '#9b6bff', 'product design'],
  [1271.2, 395.1, 38.67, 161.3, '#4f6bff', 'packaging'],
  [1432.9, 484.6, 38.12, 178.1, '#3ddbd0', 'prototyping'],
  [1645.2, 524.3, 0.70, 216.2, '#ff9e6e', 'brand strategy'],
  // more of what we do, in the places still free in her heap
  [856, 476, -88, 102.0, '#4f6bff', 'SaaS'],
  [1498, 412, 36, 177.0, '#ff5fa8', 'dashboards'],
  [1576, 408, 36, 189.5, '#3ddbd0', 'newsletters'],
  [1690, 412, -88, 152.0, '#9b6bff', 'AI video'],
  [1738, 368, -88, 127.0, '#ff9e6e', 'motion'],
  [1666, 592, 36, 77.0, '#ff5fa8', '3D'],
  [1090, 416, -14, 89.5, '#9b6bff', 'CMS'],
  [1467.1, 830.0, -21.69, 369.6, '#111111', 'and all the other buzzwords'],
];
/* and her bowl: the line's middle, from the trough before its left rim (468, 637), over the rim, through the bowl, up the
   right wall and over its top */
const BASKET_LINE = '468,637 484,634 499,628 512,620 525,610 538,597 548,584 558,570 568,555 577,540 586,522 596,507 605,492 616,478 627,466 639,456 653,448 667,442 684,440 703,439 721,441 736,445 753,455 763,465 772,478 778,490 784,507 788,525 790,540 792,558 792,575 792,592 793,609 793,626 795,644 798,661 801,677 807,695 814,712 822,729 831,745 842,760 852,775 862,788 874,802 887,816 900,828 914,840 928,852 943,862 959,872 974,881 990,889 1007,897 1022,904 1040,910 1056,916 1073,921 1091,926 1109,930 1126,934 1144,937 1162,940 1178,942 1198,944 1215,945 1234,946 1251,947 1268,947 1287,947 1306,946 1323,945 1341,944 1360,942 1376,939 1394,936 1412,933 1430,929 1448,925 1465,920 1482,914 1499,908 1515,900 1531,892 1546,884 1562,875 1576,865 1590,855 1603,844 1617,832 1629,819 1641,806 1653,792 1663,779 1674,763 1684,748 1694,733 1703,718 1712,701 1720,686 1728,670 1735,652 1742,637 1749,621 1756,603 1762,586 1768,570 1775,552 1781,535 1787,518 1793,501 1800,482 1806,467 1814,450 1821,434 1829,418 1838,402 1847,386 1856,371 1866,356 1877,342 1888,327 1899,314 1910,302 1924,290 1937,281 1950,274 1967,269 1982,266 1996,266 2017,267 2038,273 2055,281 2072,292 2087,302 2102,314 2116,325 2130,337'.split(' ').map((q) => q.split(',').map(Number));
/* the last one: the line levels out and runs right (the words ride here), turns back in one wide round turn, runs
   back left under itself, and turns straight down — out of the screen, towards the clients */
function buzzShape(p, g, beta, narrow) {
  p.turn(1.2 * g, -beta);
  const a = p.pts.length - 1; p.line(2.4 * g); const b = p.pts.length - 1;
  // narrow screens (the clients' title sits above its box there): one round turn straight down at the right, so the
  // line runs on beside the title, not through it
  if (narrow) { p.turn(1.9 * g, Math.PI / 2); return { from: a, to: b }; }
  p.turn(2.3 * g, Math.PI);
  p.line(1.1 * g);
  p.turn(1.7 * g, -Math.PI / 2);
  return { from: a, to: b };
}
/**
 * Captions all sit in ONE place — top left — and cross-fade: each is shown from the moment the pen passes its x
 * (in u from where the line starts) until the next one takes over. The line is laid out to stay below that place.
 * STOPS: where each scroll gesture comes to rest (pen position in u), so every scene is complete when it stops;
 * every loop and the end are stops too.
 */
const STOPS = [3.35, 5.1, 7.2], STOPS_M = [2.85, 4.75, 7.1]; // (round 7: the launch is one gesture: it rests where its sentence on the line is written) // VERSION E: + a stop for the launch scene // (phones see less behind the pen: they stop on each flourish) // + one stop per sentence on the line, computed: as soon as it is fully written

/**
 * The story's line, as the points it passes through (x in u from where it starts, y 0–1 with 0.5 the middle), scene
 * by scene — each scene its own gesture, after her references: a tall loop, a curl below the line, a long fall and a
 * steep S that turns into an oval, then the three loops (up, down, wide and leaning back). One smooth curve passes
 * through all of them (see throughK). 'loop' marks a loop (it scrolls a little quicker), 'hot' one of the three
 * loops whose word rides out after it. b = the height the line starts at (just after "create").
 */
const STORY = (b) => {
  // a loop as a hand writes it: round (an ellipse rx × ry, turned by lean, drifting forward k per radian so it
  // crosses itself), entered from below-left and left going right. up = above the line (dir -1), else below it
  const ell = (cx, cy, rx, ry, k, lean, dir = -1) => {
    const out = [], c = Math.cos(lean), sn = Math.sin(lean);
    for (let f = 70; f >= -265; f -= 24) {
      const t = (f * Math.PI) / 180, x = rx * Math.cos(t), y = (dir < 0 ? 1 : -1) * ry * Math.sin(t), d = k * ((70 - f) * Math.PI) / 180;
      out.push([cx + x * c - y * sn * (dir < 0 ? 1 : -1) + d, cy + x * sn * (dir < 0 ? 1 : -1) + y * c]);
    }
    return out;
  };
  // a handwritten loop, like an ℓ (the shape of the logos loop): in rising gently, up and over, down steeply across
  // its own entry (a clear crossing, never two strokes running side by side), and out level on the base line.
  // base = the line's height there, wd × h its size; below = hangs under the line
  const LOOP_S = [[-0.6, 0.0], [0.1, 0.18], [0.5, 0.7], [0.3, 1.1], [-0.15, 1.05], [-0.33, 0.62], [-0.18, 0.2], [0.12, 0.02], [0.55, -0.015], [0.95, 0.0]];
  // a wide, lying "e" (her 'Drink well' poster): in level, a long swing forward and up, round back over the top, down
  // across its own entry and out level — one easy gesture
  const LOOP_E = [[-0.75, 0.0], [-0.35, 0.04], [0.05, 0.22], [0.38, 0.48], [0.44, 0.72], [0.15, 0.87], [-0.25, 0.8], [-0.45, 0.52], [-0.38, 0.2], [-0.1, 0.02], [0.45, -0.03], [1.05, 0.0]];
  const eLoop = (cx, base, wd, h, below = false) => LOOP_E.map(([x, y]) => [cx + x * wd, base + (below ? 1 : -1) * y * h]);
  const ell2 = (cx, base, wd, h, below = false) => LOOP_S.map(([x, y]) => [cx + x * wd, base + (below ? 1 : -1) * y * h]);
  return [
    [null, [[0.3, b], [0.65, b + 0.008], [1.0, b + 0.025], [1.35, 0.57], [1.7, 0.66], [2.0, 0.72]]], // it starts with a move · a long dip
    ['loop', ell2(2.5, 0.73, 0.36, 0.33)],                                                        // a new product to launch: one tall loop
    [null, [[3.1, 0.72], [3.35, 0.68], [3.6, 0.63], [3.82, 0.62], [3.98, 0.56], [4.1, 0.49]]],
    ['loop', [[4.22, 0.42], [4.36, 0.36], [4.5, 0.32], [4.66, 0.31], [4.8, 0.33], [4.94, 0.37], [5.08, 0.42]]], // (round 59) sales that need a push: the scribble rises over the word; the push happens under it
    [null, [[5.3, 0.5], [5.42, 0.74], [5.55, 0.95], [5.72, 1.0], [5.98, 0.975], [6.3, 0.905], [6.6, 0.835], [6.8, 0.8], [6.95, 0.83], [7.07, 0.9]]], // (round 58) For now.: one calm wave, no scribble
  ];
};
/**
 * "We make it all flow.": the three loops as ONE ribbon on one screen, after her FUN reference: in low from the left,
 * up into a round leaning loop, a long diagonal over a high arch, down into a loop that hangs, level across, and a
 * last smaller loop up and out. In px of a reference screen, then fitted to the real one. e = the height the line
 * comes in at (it goes on from the story's line exactly). 'hot' ends where its word begins, on the line itself;
 * 'next' is where the line turns into the next colour.
 */
const FLOW_X = 7.2; // where this screen's left edge is (x in u)
const FLOW = (e, tall) => (tall ? [ // phones, upright tablets: the same ribbon, winding down the screen (reference 375 x 580, under the caption)
  [null, [[24, e + 2]]],
  ['hot', [[92, 262], [158, 214], [178, 144], [146, 82], [88, 66], [40, 100], [40, 160], [84, 200]]],
  [null, [[146, 196], [206, 146]]],
  ['next', [[262, 84], [314, 76], [344, 124]]],
  ['hot', [[340, 204], [306, 276], [240, 306], [180, 282], [176, 232], [222, 208]]],
  [null, [[288, 226]]],
  ['next', [[322, 288], [286, 350], [204, 388]]],
  ['hot', [[128, 430], [112, 488], [160, 528], [236, 510], [278, 454], [254, 402], [198, 408], [180, 468], [216, 526]]],
  [null, [[286, 548], [364, 536], [440, 512]]],
] : [ // wide screens (reference 1280 x 800)
  [null, [[20, e + 8], [130, 628]]],
  ['hot', [[256, 628], [350, 556], [376, 450], [326, 358], [228, 322], [134, 362], [108, 452], [164, 530]]],
  [null, [[276, 556], [394, 516], [492, 416]]],
  ['next', [[592, 296], [704, 232], [806, 284], [856, 410]]],
  ['hot', [[850, 548], [786, 664], [690, 692], [618, 632], [640, 540], [730, 494]]],
  ['next', [[856, 482], [990, 466]]],
  ['hot', [[1100, 420], [1156, 336], [1126, 250], [1038, 224], [968, 282], [970, 388], [1030, 486]]],
  [null, [[1130, 548], [1240, 566], [1340, 562]]],
]);
/** VERSION E round 8 — the poster "We make it all flow.", after her ribbon posters (a ribbon through big type; many
 *  ribbons with text weaving through the letters), in our scribble's style. x in screen widths, y in units of the bold
 *  word's ink (0 = the ascenders' tops, 1 = its baseline; phones: both lines of all / flow.).
 *  MAIN: our 3D line. It runs through the word on up to the right corner and out; out of sight it turns back ('off' …
 *  'on') and comes in again from the left as a second 3D scribble, which loops through the word and leaves at the
 *  bottom right — that one goes on down to the clients.
 *  RIBBONS: flat scribbles in a few of our colours; on each one group of what we do slides along. */
/* round 53 — "We make it / Shift" (after her river page): the 3D line grows big and turns blue, comes up from the bottom left
 * through the S, turns right round on itself over the word — the shift — and goes down through the t and out; under the
 * word two hand-drawn bands, red and yellow, wobble and cross (the yellow comes in high on the left, over the line), with
 * what we do on them. Units as before: x in screen widths, y in the word's ink (0 its top, 1 its baseline). */
// (round 61, her pick "01+" from the Shift board) the words on the left, and on the right our own line as two flat marker
// scribbles carrying what we do: first a yellow one, looping; then, back in from the right, a coral one that runs on down
// to the clients. Units: x in screen widths from the poster's left edge, y in screen heights (scr). Phones: under the words.
const FLOW3 = (tall, phone) => (tall ? {
  scr: 1,
  main: [[-0.08, 0.5], [0.1, 0.47], [0.4, 0.45], [0.62, 0.47], [0.84, 0.56], [0.86, 0.64], [0.62, 0.68], [0.36, 0.7], [0.24, 0.77], [0.4, 0.83, 'next'], [0.75, 0.82], [1.05, 0.77], [1.3, 0.72, 'off'], [1.5, 0.66], [1.4, 0.56], [1.15, 0.56, 'on'],
    [0.9, 0.6], [0.7, 0.66], [0.52, 0.76], [0.58, 0.88], [0.48, 0.96, 'next'], [0.45, 1.03]],
  ribbons: [{ seg: 0, tx: '#fff', buz: 1 }, { seg: 1, tx: '#17243f' }],
} : {
  scr: 1,
  main: [[-0.05, 0.93], [0.14, 0.92], [0.34, 0.88], [0.5, 0.8], [0.56, 0.62], [0.62, 0.38], [0.72, 0.18], [0.86, 0.12], [0.94, 0.22], [0.9, 0.36], [0.76, 0.42], [0.62, 0.5], [0.64, 0.64], [0.78, 0.7, 'next'], [0.92, 0.64], [1.05, 0.52], [1.2, 0.3, 'off'], [1.42, 0.12], [1.38, 0.3], [1.14, 0.24, 'on'],
    [0.96, 0.3], [0.84, 0.4], [0.74, 0.54], [0.77, 0.72], [0.72, 0.86], [0.69, 0.96, 'next'], [0.68, 1.03]],
  ribbons: [{ seg: 0, tx: '#fff', buz: 1 }, { seg: 1, tx: '#17243f' }],
});
const MP = { th: 20, fs: 11, pad: 8 }; // phones: the basket's tags (height, DM Mono size, side padding)
const STORY_END_Y = 0.675; // the height her bowl (BASKET_LINE) begins at
/* the basket's right side (her reference "basket"): the wall climbs on into one tall loop over its top, then a second
   loop below, and the line goes on sideways — in her drawing's units, like BASKET_LINE */
const BASKET_LOOPS = [
  [[1905, 292], [1950, 225], [1992, 150], [2015, 85], [1998, 30], [1940, 5], [1872, 15], [1828, 62], [1825, 140], [1862, 220], [1940, 295]],
  [[2040, 360], [2140, 425], [2200, 510], [2185, 600], [2110, 640], [2040, 610], [2020, 535], [2060, 465], [2145, 420], [2250, 398]],
];
const BASKET_OUT = [[2370, 395], [2490, 405], [2610, 420], [2730, 440]]; // on to the right, off the screen
const BK = { top: 0, bot: 947, l: 560, r: 2270 }; // what the basket's view must hold (her units)

/** Written on the line: from / to in u (the line must run left → right there). */
const ONLINE = [
  { from: 0.05, to: 1.6, text: 'It starts with a move.' },
]

/** The three loops: they fill with their colour on hover / tap, and once drawn their words ride through them. */
const LOOPS = [
  { c: C.blue, text: 'the thinking' },
  { c: C.pink, text: 'the craft' },
  { c: C.peach, text: 'the execution' },
];

/* ------------------------------------------------------------------ story */

function initStory() {
  const section = $('.story');
  const sticky = $('.story__sticky');
  const cv = $('.story__canvas');
  // the line with real volume where it flows (lacquer.js); without WebGL2 the flat drawing below takes over
  const lac = window.Lacquer ? window.Lacquer.create(cv) : null;
  const ctx = lac ? null : cv.getContext('2d');
  if (lac) { document.body.classList.add('is-lacquer'); lac.ready.then(() => { lastDrawn = ''; document.body.classList.add('is-lit'); }, () => document.body.classList.remove('is-lacquer')); life.undo.push(() => { lac.destroy(); document.body.classList.remove('is-lacquer', 'is-lit'); }); }
  // the light: it follows the pointer, softly; until the pointer moves (and on touch screens) it crosses the wall by itself
  const wallLight = document.createElement('div'); wallLight.className = 'wall-light'; wallLight.setAttribute('aria-hidden', 'true'); document.body.prepend(keep(wallLight));
  const light = { x: -1, y: 0, hand: null, show: 0 };
  // the billboards: the wall suddenly changes — a blue field under the three loops, a poster of colour bands behind the contact
  const scenery = document.createElement('div'); scenery.className = 'scenery'; scenery.setAttribute('aria-hidden', 'true');
  scenery.innerHTML = '<i class="sc sc--flow"></i><i class="sc sc--end"><b></b><b></b><b></b></i>';
  document.body.prepend(keep(scenery));
  const [scFlow, scEnd] = scenery.children; let scKey = '', endY = 0;
  if (finePointer && !reduced) on(window, 'pointermove', (e) => { if (e.pointerType === 'mouse') light.hand = { x: e.clientX, y: e.clientY }; }, { passive: true });
  const moveLight = (dt) => {
    const k = smoother(clamp((intro - 0.2) / 2.6, 0, 1)); // the opening: the light comes in from the left and crosses the logo
    const rest = { x: W * (lerp(-0.25, 0.4, k) + 0.12 * Math.sin(cam / (W * 0.55))), y: H * (0.2 + 0.08 * Math.sin(camY / H + cam / (W * 0.8))) };
    const to = light.hand || rest;
    if (light.x === -1 || reduced) { light.x = to.x; light.y = to.y; } else { const e = 1 - Math.exp(-(light.hand ? 4.2 : 6) * dt); light.x += (to.x - light.x) * e; light.y += (to.y - light.y) * e; if (Math.hypot(to.x - light.x, to.y - light.y) < 0.2) { light.x = to.x; light.y = to.y; } }
    light.show += ((light.hand ? 1 : 0.45) - light.show) * (reduced ? 1 : 1 - Math.exp(-2.5 * dt)); if (Math.abs((light.hand ? 1 : 0.45) - light.show) < 0.002) light.show = light.hand ? 1 : 0.45;
    const sx = ((0.5 - light.x / W) * 10).toFixed(0), sy = (9 + (0.5 - light.y / H) * 8).toFixed(0), key = `${sx}|${sy}`;
    if (key !== light.key) { light.key = key; sticky.style.setProperty('--sx', sx); sticky.style.setProperty('--sy', sy); }
    wallLight.style.transform = `translate3d(${light.x.toFixed(1)}px,${light.y.toFixed(1)}px,0)`;
  };
  const off = document.createElement('canvas');
  const oc = off.getContext('2d');
  const track = $('.story__track');
  const words = $('.story__words');
  const clip = $('.story__clip');
  const screensEl = $('.story__screens'), scrCl = $('.clients', screensEl), scrEnd = $('.end', screensEl);
  // a box's place inside its screen (offsets, so the reveal's own movement doesn't count)
  const relRect = (el, scr) => { let x = 0, y = 0, n = el; while (n && n !== scr) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; } return { l: x, t: y, r: x + el.offsetWidth, b: y + el.offsetHeight }; };
  const NS = 'http://www.w3.org/2000/svg';
  let W, H, dpr, u, w, mob, tab, low, bm, pts = [], colors = [], loops = [], active = -1;
  let ecl = { x: 0, y: 0, r: 0 }, mark = null, heading = { x: 1, y: 0 }, hulls = [], hullsW = [], camX = null, camYs = null, nibA = [], iFull = 2, lineRc = 0, start = { x: 0, y: 0 }, follow = 0, flowX = 0, flow0 = 0, flow1 = 1, flowP = 0, flowL0 = 0, flowL1 = 1, flowC0 = 0, worldW = 0, cost = [], travel = 0, D = 0;

  // the opening logo, in its own layer above the canvas (its letters flip where they cross the circle)
  const logoLayer = document.createElement('div');
  logoLayer.className = 'story__logo';
  logoLayer.innerHTML = `<p class="say say--logo is-in">${LOCKUP}</p>`;
  sticky.append(keep(logoLayer));
  const logoEl = $('.say--logo', logoLayer), lk = $('.lk', logoLayer), crEl = $('.cr', logoLayer);
  // the opening: the logo comes in like the story's sentences — "moveo" (the light word) rises first, then after a short
  // beat "create" letter by letter, each rising into place (the same rhythm as "to launch.")
  const logoLt = { moveo: [], create: [] };
  { const E = (tag) => document.createElementNS('http://www.w3.org/2000/svg', tag);
    [['moveo', '.moveo svg'], ['create', '.wordmark svg']].forEach(([key, q]) => {
      const svg = lk.querySelector(q), path = svg && svg.querySelector('path'); if (!path) return;
      const subs = path.getAttribute('d').split(/(?=M)/).filter((x) => x.trim());
      const boxes = subs.map((d) => { const t = E('path'); t.setAttribute('d', d); svg.append(t); const b = t.getBBox(); t.remove(); return { d, l: b.x, r: b.x + b.width }; });
      boxes.sort((A, B) => A.l - B.l || B.r - A.r);
      const groups = []; boxes.forEach((B) => { const g = groups[groups.length - 1]; if (g && B.l < g.r - 1) { g.d += B.d; g.r = Math.max(g.r, B.r); } else groups.push({ ...B }); });
      if (groups.length < 2) return;
      path.remove();
      groups.forEach((g) => { const pe = E('path'); pe.setAttribute('d', g.d); pe.setAttribute('fill', 'currentColor'); svg.append(pe); logoLt[key].push(pe); });
    }); }
  let logoT0 = reduced ? -1 : 0;
  const moveLogoIn = (now) => {
    if (logoT0 < 0) return true;
    const t = (now - logoT0) / 1000;
    const tw = E3c(c01(t / 0.55)); // moveo, as one word
    logoLt.moveo.forEach((pe) => { pe.style.transform = tw < 1 ? `translateY(${((1 - tw) * 420).toFixed(1)}px)` : ''; pe.style.opacity = tw < 1 ? tw.toFixed(3) : ''; });
    let done = tw >= 1;
    logoLt.create.forEach((pe, i) => {
      const ti = c01((t - 0.42 - i * 0.055) / 0.42), e = E3c(ti);
      pe.style.transform = e < 1 ? `translateY(${((1 - e) * 470).toFixed(1)}px)` : ''; pe.style.opacity = ti < 1 ? Math.min(1, ti * 2.5).toFixed(3) : '';
      if (ti < 1) done = false;
    });
    if (done) logoT0 = -1;
    return done;
  };
  const E3c = (x) => 1 - (1 - x) ** 3;
  const playLogoIn = (delay = 250) => {
    if (reduced) return;
    const first = logoT0 === 0 || logoT0 === -1; logoT0 = performance.now() + delay;
    logoLt.moveo.concat(logoLt.create).forEach((pe) => { pe.style.opacity = '0'; pe.style.transform = ''; });
    if (!first) return; // (a tick is already running: it picks up the new start)
    const tick = (now) => { if (!life || life.dead) return; if (!moveLogoIn(now)) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  };
  playLogoIn();

  // captions live in their own layer: they don't travel with the line, they hold one place on the screen
  const capLayer = document.createElement('div');
  capLayer.className = 'story__captions';
  sticky.append(keep(capLayer));
  const says = SAYS.map((s) => {
    const el = document.createElement('p');
    el.className = 'say' + (s.cls ? ' ' + s.cls : s.center ? ' say--slide say--center' : ' say--slide');
    el.innerHTML = s.html;
    capLayer.append(el);
    if (s.x) el.classList.add('say--carded'); // VERSION E: shown full screen instead (the giants, and the flow poster)
    return { ...s, el };
  });
  /* VERSION E — the middle. Each of the three sentences fills the whole screen, poster size, and the line runs
     through it: the type sits above the line in "difference", so wherever the black line crosses a letter, that part
     of the letter turns white. Under each, one big flat shape in our colours (multiplied, so type and line stay black
     on it) that moves with what the sentence says: the sun rises (launch), the block pushes in (push), the orb blooms
     (nobody scrolls past… yet). */
  const giantBg = document.createElement('div'); giantBg.className = 'giants-bg'; sticky.prepend(keep(giantBg));
  const giantLayer = document.createElement('div'); giantLayer.className = 'giants'; giantLayer.setAttribute('aria-hidden', 'true');
  const accLayer = document.createElement('div'); accLayer.className = 'accents'; accLayer.setAttribute('aria-hidden', 'true');
  sticky.append(keep(giantLayer)); giantBg.after(keep(accLayer)); // (the colour fields under the line and the type)
  const letters = (s) => [...s].map((ch) => (ch === ' ' ? '<i class="sp">&nbsp;</i>' : ch === 'f' ? '<i class="kf">f</i>' : `<i>${ch}</i>`)).join(''); // (kf: the f gets a little air before the l)
  const GIANTS = [
    { kind: 'launch', l1: ['A new product'], l2: 'to launch.', acc: 'sun' },
    { kind: 'push', l1: ['Sales that need'], l2: 'a push.', acc: 'block' },
    { kind: 'yet', l1: ['A brand everyone', 'scrolls past.'], l2: 'For now.', acc: 'orb' },
  ];
  // thin white drawing in the fields (as in her grain-gradient posters): outlined rings over the sunrise, rays from the horizon
  const DECO = {
    sun: `<svg class="acc__deco" viewBox="0 0 100 100" preserveAspectRatio="xMidYMax slice"><g fill="none" stroke="#fff" stroke-width="1" vector-effect="non-scaling-stroke"><ellipse cx="50" cy="74" rx="21" ry="27" vector-effect="non-scaling-stroke"/><ellipse cx="50" cy="90" rx="25" ry="17" vector-effect="non-scaling-stroke"/></g></svg>`,
    orb: `<svg class="acc__deco" viewBox="0 0 100 100" preserveAspectRatio="none"><g stroke="#fff" stroke-width="1">${[12, 26, 40, 50, 60, 74, 88].map((x) => `<line x1="50" y1="100" x2="${x}" y2="${x === 50 ? 40 : 52 + Math.abs(50 - x) * 0.9}" vector-effect="non-scaling-stroke"/>`).join('')}<line x1="0" y1="99.6" x2="100" y2="99.6" vector-effect="non-scaling-stroke"/></g></svg>`,
  };
  const carded = says.filter((s) => s.x);
  const giants = GIANTS.map((g, i) => {
    const el = document.createElement('div'); el.className = `giant giant--${g.kind}`;
    el.innerHTML = `<div class="giant__l1">${g.l1.map((l) => `<span>${l.split(' ').map((w) => `<b>${w}</b>`).join(' ')}</span>`).join('')}</div><div class="giant__l2">${letters(g.l2)}</div>`;
    const acc = document.createElement('div'); acc.className = `acc acc--${g.acc}`; acc.innerHTML = '<b class="acc__bg"></b><i></i>' + (DECO[g.acc] || '');
    giantLayer.append(el); accLayer.append(acc);
    return { ...g, el, acc, shape: acc.querySelector('i'), deco: acc.querySelector('.acc__deco'), s: carded[i], l1: el.firstChild, l2: el.lastChild, ch: [...el.lastChild.children], ws: [...el.firstChild.querySelectorAll('b')], k: '', ck: '' };
  });
  /* the type turns white wherever the line runs under it: a white copy of each scene's type, masked to the line's own
     shape (drawn so far, as it is on the screen this frame) */
  const giantW = document.createElement('div'); giantW.className = 'giants giants--w'; giantW.setAttribute('aria-hidden', 'true');
  giantLayer.after(keep(giantW));
  giants.forEach((g) => { const c = g.el.cloneNode(true); giantW.append(c); const A = [g.el, ...g.el.querySelectorAll('*')], B = [c, ...c.querySelectorAll('*')]; g.pairs = A.map((a, i) => [a, B[i]]); });
  const twin = (g) => g.pairs.forEach(([a, b]) => { if (b.style.cssText !== a.style.cssText) b.style.cssText = a.style.cssText; if (b.className !== a.className) b.className = a.className; });
  let posterA = 0, posterE = 0, posterP = -1; // (round 62: both scribbles appear together — drawn whole, revealed by one sweep)
  let maskK = '', squeeze = null, cut = null; // (round 53: the push squeezes the word AND its stretch of line to the left, then lets go)
  const sqX = (x) => (!squeeze || x <= squeeze.x0 ? x : x < squeeze.x1 ? squeeze.x0 + (x - squeeze.x0) * squeeze.k : x - (squeeze.x1 - squeeze.x0) * (1 - squeeze.k));
  function lineMask(head) {
    const n = Math.min(pts.length - 1, Math.floor(head)), m = w * 3; let d = '', run = [];
    const flush = () => { if (run.length > 1) { const L = [], R = []; run.forEach((i) => { const a = pts[Math.max(0, i - 2)], b = pts[Math.min(pts.length - 1, i + 2)], tx = b.x - a.x, ty = b.y - a.y, tl = Math.hypot(tx, ty) || 1, r = nibA[i] || w / 2, nx = -ty / tl * r, ny = tx / tl * r, x = pts[i].x - cam, y = pts[i].y - camY; L.push(`${sqX(x + nx).toFixed(1)} ${(y + ny).toFixed(1)}`); R.push(`${sqX(x - nx).toFixed(1)} ${(y - ny).toFixed(1)}`); }); d += 'M' + L.join('L') + 'L' + R.reverse().join('L') + 'Z'; } run = []; };
    for (let i = 0; i <= n; i += (i + 3 > n && i < n ? n - i : 3)) { const x = pts[i].x - cam, y = pts[i].y - camY; if (x > -m && x < W + m && y > -m && y < H + m) run.push(i); else flush(); if (i === n) break; }
    flush();
    // (round 44: a clip path, not a mask image — it applies in the same frame as the line, so nothing shakes on phones)
    giantW.style.clipPath = d ? `path('${d}')` : 'inset(50%)'; fhWrap.style.clipPath = giantW.style.clipPath;
  }
  /* the sunrise: drawn once per size, pixel by pixel, so its edge is sprayed (grain where it melts away), never a clean blur */
  function dawnImg(cw, ch) {
    const sc = 0.5, Wd = Math.max(8, Math.round(cw * sc)), Hd = Math.max(8, Math.round(ch * sc)), c = document.createElement('canvas'); c.width = Wd; c.height = Hd;
    const cx = c.getContext('2d'), im = cx.createImageData(Wd, Hd), d = im.data, Y = [255, 238, 190], Yl = [242, 210, 120], Co = [244, 150, 70];
    const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    for (let y = 0; y < Hd; y++) for (let x = 0; x < Wd; x++) {
      const nx = (x / Wd - 0.5) * 2, ny = (y / Hd - 0.5) * 2, r = Math.hypot(nx, ny * 1.02);
      let al = Math.max(0, 1 - r); al = al ** 1.25;
      const g = Math.random() - 0.5; al = clamp(al + g * 0.9 * al * (1 - al) * 1.6, 0, 1); // (the spray: grain only where it melts)
      const t1 = sm(0.05, 0.45, r + g * 0.08), t2 = sm(0.45, 0.85, r + g * 0.1), o = (y * Wd + x) * 4;
      for (let j = 0; j < 3; j++) { const v = Y[j] + (Yl[j] - Y[j]) * t1; d[o + j] = v + (Co[j] - v) * t2 * 0.85; }
      d[o + 3] = al * 255;
    }
    cx.putImageData(im, 0, 0); return c.toDataURL();
  }
  const navTop = () => (mob ? 84 : 110); // (just under the nav bar)
  const metr = (wt, f) => { const c = metr.c || (metr.c = document.createElement('canvas').getContext('2d')); c.font = `${wt} ${f.toFixed(1)}px Unbounded`;
    const m = c.measureText('Hxa'), A = m.fontBoundingBoxAscent || f * 0.97, D = m.fontBoundingBoxDescent || f * 0.24;
    return { A, D, cap: c.measureText('H').actualBoundingBoxAscent || f * 0.7, xh: c.measureText('x').actualBoundingBoxAscent || f * 0.52 }; };
  function layGiants(gut) {
    const fit = (node, width, max) => { node.style.fontSize = '100px'; return Math.min(max || 1e9, (100 * width) / node.scrollWidth); };
    giants.forEach((g) => {
      const big = g.kind === 'yet';
      // the bold word: across the screen (yet.: as tall as it can be, on the right)
      const two = mob && W < 600; // (round 52: 'For now.' too, on two lines) // (phones: the bold words on two lines, poster size, so the line runs through them as on the desktop)
      g.l2.classList.toggle('is-two', two); g.l2.style.textIndent = '';
      const room = big ? (mob ? W - gut * 2 : W * 0.74) /* (round 52: 'For now.' is wider than 'yet.') */ : W - gut * 2 - (g.kind === 'push' ? W * (mob ? (two ? 0.02 : 0.06) : 0.1) : 0);
      const f2 = fit(g.l2, room, big ? H * (mob ? 0.42 : 0.66) : H * (two ? 0.19 : 0.4));
      g.l2.style.fontSize = `${f2.toFixed(1)}px`;
      const ph = mob && W < 600, f1 = fit(g.l1, mob ? (ph ? W - gut * 2 : W * 0.72) : W * (big ? 0.4 : 0.36)) * (g.l1.children.length > 1 ? 1 : 1);
      if (ph && g.kind === 'yet') { // (round 50: yet keeps round 47's look — the light line big and stacked)
        g.l1.classList.remove('is-ph'); g.l1.classList.add('is-wrap'); g.l1.style.width = ''; g.l1.style.fontSize = '100px';
        const longest = Math.max(...g.ws.map((b) => b.offsetWidth)); const fw = Math.min(W * 0.115, (100 * (W - gut * 2)) / longest); // (round 51: the same size as the other scenes' light line)
        g.l1.style.fontSize = `${fw.toFixed(1)}px`; g.l1.style.width = `${Math.round(W - gut * 2)}px`;
      } else if (ph) { // (round 49, phones, after her references: the light line on two lines, the second set in a little; the bold word on two lines, the first set in)
        g.l1.classList.remove('is-wrap'); g.l1.classList.add('is-ph'); g.l1.style.width = '';
        const sp = [...g.l1.children]; (sp.length > 1 ? sp[1] : sp[0].lastElementChild).classList.add('l2nd');
        g.l1.style.fontSize = '100px'; const fw = Math.min(W * 0.115, (100 * (W - gut * 2)) / g.l1.scrollWidth);
        g.l1.style.fontSize = `${fw.toFixed(1)}px`;
      } else { g.l1.classList.remove('is-wrap', 'is-ph'); g.l1.style.width = ''; g.l1.style.fontSize = `${Math.min(f1, f2 * 0.42).toFixed(1)}px`; }
      const top1 = mob ? Math.max(96, H * 0.15) : Math.max(110, H * 0.17);
      const w1 = g.l1.offsetWidth, w2 = g.l2.offsetWidth, h2 = g.l2.offsetHeight;
      const right = (g.kind === 'push' || big) && !mob;
      g.l1.style.left = `${Math.round(right ? W - gut - w1 : gut)}px`; g.l1.style.top = `${Math.round(top1)}px`;
      g.l2.style.left = `${Math.round(gut)}px`;
      g.l2.style.top = `${Math.round(two ? H * 0.625 - h2 * 0.32 : big && mob && W < 600 ? H * 0.64 - h2 * 0.42 : (big ? H * (mob ? 0.86 : 0.93) : H * (mob ? 0.74 : 0.84)) - h2)}px`;
      if (ph && g.kind === 'yet') { // (round 47's group for yet)
        const gap = parseFloat(g.l2.style.fontSize) * 0.22, room = H - navTop() - 40;
        if (g.l1.offsetHeight + gap + h2 > room) g.l1.style.fontSize = `${(parseFloat(g.l1.style.fontSize) * (room - gap - h2) / g.l1.offsetHeight).toFixed(1)}px`;
        const h1 = g.l1.offsetHeight, t1 = Math.round(Math.max(navTop() + 8, navTop() + (H - navTop() - (h1 + gap + h2)) / 2 + H * 0.01));
        g.l1.style.top = `${t1}px`; g.l2.style.top = `${Math.round(t1 + h1 + gap)}px`; g.ph = null;
      } else if (ph) { // (round 49, phones: placed by the type's own lines — her references, in her proportions)
        const f1 = parseFloat(g.l1.style.fontSize), f2p = parseFloat(g.l2.style.fontSize), M1 = metr(300, f1), M2 = metr(700, f2p);
        const L1 = f1 * 1.02, o1 = (L1 - M1.A - M1.D) / 2 + M1.A, L2 = f2p * 0.86, o2 = f2p * 0.04 + (L2 - M2.A - M2.D) / 2 + M2.A;
        if (two) g.l2.style.textIndent = `${Math.round(W * (g.kind === 'push' ? 0.153 : 0.164) - f2p * 0.151)}px`;
        const gapR = { launch: 0.264, push: 0.223, yet: 0.2 }[g.kind] * W, nB = two ? 2 : 1;
        // the group: from the light line's cap height to the bold word's last baseline, its middle at about half the screen
        const capT = o1 - M1.cap, b12 = L1 + o1, xt = b12 + gapR, bb1 = xt + M2.xh, bbL = bb1 + (nB - 1) * L2, span = bbL - capT;
        const t1 = Math.round(Math.max(navTop() + 8, H * 0.515 - span / 2 - capT));
        g.l1.style.top = `${t1}px`; g.l2.style.top = `${Math.round(t1 + bb1 - o2)}px`;
        g.ph = { capT: t1 + capT, b12: t1 + b12, xt: t1 + xt, bb: t1 + bbL };
      }
      if (false) { const t2 = parseFloat(g.l2.style.top), av = t2 - H * 0.22 - navTop(); if (g.l1.offsetHeight > av) g.l1.style.fontSize = `${(parseFloat(g.l1.style.fontSize) * av / g.l1.offsetHeight).toFixed(1)}px`; const h1 = g.l1.offsetHeight; g.l1.style.top = `${Math.round(Math.max(navTop(), Math.min(t2 - H * 0.2 - h1, H * 0.15)))}px`; } // (round 45, phones: the light line comes down to its word — one group, centred on the screen, clear of the loop)
      g.room = room - w2; g.w2 = w2; // (the push: how far its letters can be pushed apart)
      const a = g.shape, D = (n) => `${Math.round(n)}px`;
      if (g.acc.classList.contains('acc--sun')) { const d = mob ? W * 0.9 : H * 0.66; Object.assign(a.style, { width: D(d), height: D(d), left: D(W - d * (mob ? 0.75 : 0.95) - (mob ? 0 : W * 0.04)), top: D(H * (mob ? 0.42 : 0.3)) }); }
      if (!FIELDS && g.kind === 'launch') { // (round 52: a soft sunrise behind "to launch.", sprayed like the line — yellow at its heart, a coral rim)
        const L2 = parseFloat(g.l2.style.left), T2 = parseFloat(g.l2.style.top), sp = g.ch.findIndex((c) => c.classList.contains('sp')), la = g.ch.slice(sp + 1).filter((c) => c.offsetWidth > 0);
        const lx0 = la[0].offsetLeft, lx1 = la[la.length - 1].offsetLeft + la[la.length - 1].offsetWidth, ly1 = la[0].offsetTop + la[0].offsetHeight, lw = lx1 - lx0; // (round 53: behind "launch." alone)
        const rx = Math.max(lw * 0.58, W * (mob ? 0.52 : 0.29)), ry = Math.min(H * 0.62, rx * (mob ? 1.1 : 0.85)); // (round 65: a little bigger again — she loves it)
        const cx = L2 + lx0 + lw * 0.5, cy = T2 + ly1 * 1.65, k = `${Math.round(rx)}|${Math.round(ry)}`;
        Object.assign(a.style, { left: D(cx - rx), top: D(cy - ry), width: D(rx * 2), height: D(ry * 2), borderRadius: '0' });
        if (g.dawnK !== k) { g.dawnK = k; a.style.setProperty('background', `url(${dawnImg(Math.round(rx * 2), Math.round(ry * 2))}) center / 100% 100% no-repeat`, 'important'); }
      }
      if (g.acc.classList.contains('acc--block')) Object.assign(a.style, { width: D(mob ? W * 0.62 : W * 0.42), height: D(H * 1.3), left: D(-W * 0.06), top: D(-H * 0.15) });
      if (g.acc.classList.contains('acc--orb')) { const d = mob ? W * 1.3 : H * 1.15; Object.assign(a.style, { width: D(d), height: D(d), left: D((mob ? W * 0.5 : gut + W * 0.28) - d / 2), top: D(H * (mob ? 0.62 : 0.58) - d / 2) }); }
      // the pixel grid the third field dissolves in by (square cells, the right side first, as the camera comes from there)
      const cols = mob ? 7 : 14, cs = W / cols, rows = Math.ceil(H / cs), rr = (() => { let q = 11 + g.kind.length; return () => ((q = (q * 16807) % 2147483647) / 2147483647); })();
      g.pix = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) g.pix.push({ x: c * cs, y: r * cs, s: cs, t: 0.62 * rr() + 0.38 * (1 - (c + 0.5) / cols) * 0.9 });
      g.ck = ''; g.k = ''; g.offL = null; g.offW = null;
    });
  }
  /* each scene is played by the scroll: as the camera comes, the words rise in one by one (the light line first, then
     the bold word letter by letter); as it leaves, the scene acts out what it says and clears the screen for the next:
     launch — the sun and the letters take off upwards; push — the blue block sweeps in and pushes the letters out to the
     right; yet — "scrolls past…" scrolls past, the orb blooms, the letters drop. Never two scenes on screen at once. */
  const E3 = (x) => 1 - (1 - x) ** 3, BACK = (x) => 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2, c01 = (x) => clamp(x, 0, 1);
  /* the fields change by their own transitions, played by the scroll (never a plain fade): the first rises from the
     bottom like a sunrise; the second opens out of the left like a beam of light; the third dissolves in square by
     square (a pixel grid); and the last folds shut into a thin horizon, which becomes the line again */
  const winOf = (g) => (g.s && g.s.c1 != null ? { a1: g.s.c1 - W * 0.12, a2: g.s.c2 + W * 0.12 } : null);
  const revOf = (i) => {
    const r = winOf(giants[i]); if (!r) return 0;
    if (i === 0) return smoother(c01((W * 0.8 - (r.a1 - cam)) / (W * 0.6)));
    const p = winOf(giants[i - 1]), m = (p.a2 + r.a1) / 2, T = W * 0.3;
    return c01((cam - (m - T)) / (2 * T));
  };
  const FIELDS = false; // VERSION E round 7: no colour fields for now: everything on our grey wall
  function moveGiants(head, dt) {
    let anyOn = false;
    giants.forEach((g, gi) => {
      const s = g.s; if (!s || s.c1 == null) return;
      const { a1, a2 } = winOf(g);
      const off = cam < a1 ? a1 - cam : cam > a2 ? a2 - cam : 0, span = W * 0.6;
      const vin = off > 0 ? c01(1 - off / span) : 1, out = off < 0 ? c01(-off / span) : 0;
      const on = det >= 0.98 && Math.abs(off) < span * 1.05; if (on) anyOn = true;
      // the field
      const rev = revOf(gi), nxt = gi + 1 < giants.length ? revOf(gi + 1) : 0, last = gi === giants.length - 1;
      const shut = last ? smoother(c01((-off - W * 0.18) / (W * 0.42))) : 0;
      const vis = det >= 0.98 && rev > 0 && nxt < 1 && shut < 1;
      const ck = `${vis}|${rev.toFixed(3)}|${shut.toFixed(3)}|${W}|${H}`;
      if (FIELDS && ck !== g.ck) {
        g.ck = ck; const A = g.acc.style;
        A.opacity = vis ? 1 : 0;
        if (vis) {
          if (g.acc.classList.contains('acc--sun')) { const r = smoother(rev) * Math.hypot(W / 2, H * 1.06) * 1.02; A.clipPath = `circle(${r.toFixed(1)}px at ${(W / 2).toFixed(0)}px ${(H * 1.06).toFixed(0)}px)`; }
          if (g.acc.classList.contains('acc--block')) { const e = smoother(rev), Lx = e * W * 1.6, h0 = w * 0.5; A.clipPath = `polygon(0px ${(H / 2 - h0 - e * H * 0.62).toFixed(1)}px, ${Lx.toFixed(1)}px ${(H / 2 - h0 - e * H * 1.15).toFixed(1)}px, ${Lx.toFixed(1)}px ${(H / 2 + h0 + e * H * 1.15).toFixed(1)}px, 0px ${(H / 2 + h0 + e * H * 0.62).toFixed(1)}px)`; }
          if (g.acc.classList.contains('acc--orb')) {
            if (rev < 1) {
              const rv = rev * 1.12; let rects = '';
              g.pix.forEach((q) => { const al = rv >= q.t + 0.1 ? 1 : rv >= q.t ? 0.45 : 0; if (al) rects += `<rect x='${q.x.toFixed(1)}' y='${q.y.toFixed(1)}' width='${(q.s + 0.6).toFixed(1)}' height='${(q.s + 0.6).toFixed(1)}' fill-opacity='${al}'/>`; });
              const url = `url("data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${W}' height='${H}'>${rects}</svg>`)}")`;
              A.webkitMaskImage = url; A.maskImage = url; A.webkitMaskSize = A.maskSize = `${W}px ${H}px`;
            } else { A.webkitMaskImage = 'none'; A.maskImage = 'none'; }
            const sh = smoother(shut), c = H / 2 * sh, hl = w * 0.5 * sh;
            A.clipPath = shut > 0 ? `inset(${Math.max(0, c - hl).toFixed(1)}px 0px ${Math.max(0, c - hl).toFixed(1)}px 0px)` : 'none';
          }
          if (g.deco) g.deco.style.opacity = (smoother(c01((rev - 0.55) / 0.45)) * (1 - shut)).toFixed(3);
        }
      }
      // round 7: the sentence enters by time once its scene is reached — the light line, a short pause, then the bold word
      g.tE = g.tE || (0.54 + g.ws.length * 0.08 + g.ch.length * 0.055 + 0.42 + 0.05 + (g.kind === 'launch' ? 1.4 : g.kind === 'yet' ? 1.6 : g.kind === 'push' ? 1.3 : 0));
      g.tt = reduced ? (vin > 0.6 ? g.tE : 0) : clamp((g.tt || 0) + (on && vin > 0.6 ? dt : -dt * 4), 0, g.tE);
      const key = `${off.toFixed(1)}|${camY.toFixed(1)}|${on}|${g.tt.toFixed(3)}`; if (key === g.k) return; g.k = key;
      const tr = `translate3d(${(off * 0.12).toFixed(1)}px,${(-camY).toFixed(1)}px,0)`;
      g.el.style.transform = tr; g.el.style.opacity = on ? 1 : 0;
      const setCut = (x) => { if (x == null) { if (cut) { cut = null; giantW.style.maskImage = giantW.style.webkitMaskImage = ''; } return; } cut = { x, s: 40 }; const m = `linear-gradient(90deg, #000 ${(x - 40).toFixed(1)}px, transparent ${x.toFixed(1)}px)`; giantW.style.maskImage = giantW.style.webkitMaskImage = m; };
      // (round 55: the line runs on as usual out of launch, and waits at the push screen's left edge until the word has been pushed open)
      if (!on) { if (g.kind === 'push') { squeeze = null; setCut(null); } twin(g); return; }
      const n = g.ch.length, a = g.shape, k = g.kind;
      // the light line: word by word
      g.ws.forEach((wd, j) => {
        const ti = E3(c01((g.tt - j * 0.08) / 0.5)), to = E3(c01(out * 2.4 - j * 0.08)); // (the light line first, word by word)
        const x = k === 'yet' ? -to * W * 0.9 : 0, y = (1 - ti) * 90 - (k === 'yet' ? 0 : to * 70);
        wd.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}%)`; wd.style.opacity = (ti * (1 - to)).toFixed(3); // (it scrolls past and is gone: never under the next scene's words)
      });
      // (round 53) push: the word comes in squeezed as tight as it goes against its left edge — and the stretch of line
      // through it with it — then both spring open to the right, a touch past, and settle: a shove
      if (k === 'push') {
        // (round 55: only the word is squeezed — to a sliver you can't read; the line waits, and opens after the word has)
        const t0 = 0.42 + g.ws.length * 0.08 + 0.12, rel = c01((g.tt - t0 - 0.12) / 0.4), K0 = 0.012;
        g.sqK = reduced ? 1 : K0 + (1 - K0) * BACK(rel);
        const x0 = parseFloat(g.l2.style.left) + off * 0.12, rv = reduced ? 1 : E3(c01((g.tt - t0 - 0.5 - 0.55 * 0.8) / 0.45));
        squeeze = null;
        setCut(null); void rv; // (round 58: the line comes in WITH the word — its tip rides the word's right edge as it opens)
      }
      // the bold word: letter by letter
      g.ch.forEach((c, i) => {
        const ti = c01((g.tt - (0.42 + g.ws.length * 0.08 + 0.12) - i * 0.055) / 0.42); // (after a short beat: the first line can be read)
        let tf = '', op = ti > 0 ? Math.min(1, ti * 2.5) : 0;
        if (k === 'launch') { const to = E3(c01(out * 2.2 - 0.25 - i * 0.07)); tf = `translateY(${((1 - E3(ti)) * 70 - to * 520).toFixed(1)}%) rotate(${(-to * 8).toFixed(2)}deg)`; }
        if (k === 'push') { // (round 52: shoved in — the whole word comes in from the line on its left as one block, the letters bump into each other and settle)
          if (!g.offL) g.offL = g.ch.map((q) => q.offsetLeft); if (!g.offW) g.offW = g.ch.map((q) => q.offsetWidth);
          const t0 = 0.42 + g.ws.length * 0.08 + 0.12, p0 = c01((g.tt - t0) / 0.3), kk = g.sqK == null ? 1 : g.sqK, cx = g.offL[i] + g.offW[i] / 2;
          const to = E3(c01(out * 2.6 - 0.35 - i * 0.09)); op = Math.min(1, p0 * 3);
          tf = `translateX(${(cx * (kk - 1) + to * W * 1.1).toFixed(1)}px) scaleX(${kk.toFixed(3)})`; }
        if (k === 'yet') { const to = E3(c01(out * 2.2 - 0.3 - i * 0.08)); const sp = g.ch.findIndex((q) => q.classList.contains('sp')), tN = 0.42 + g.ws.length * 0.08 + 0.12 + n * 0.055 + 0.45;
          const beat = c.classList.contains('sp') ? 0 : 0.16 * Math.sin(Math.PI * c01((g.tt - tN) / 0.8)); void sp; // (round 65: BOTH words, "For now.", grow and shrink back together, once)
          let dx = 0, dy = 0; if (beat) { if (!g.offL) g.offL = g.ch.map((q) => q.offsetLeft); if (!g.offW) g.offW = g.ch.map((q) => q.offsetWidth); if (!g.offT) g.offT = g.ch.map((q) => q.offsetTop); if (!g.offH) g.offH = g.ch.map((q) => q.offsetHeight);
            const vis = g.ch.map((q, j) => j).filter((j) => g.offW[j] > 0 && !g.ch[j].classList.contains('sp'));
            const x0 = Math.min(...vis.map((j) => g.offL[j])), x1 = Math.max(...vis.map((j) => g.offL[j] + g.offW[j])), y0 = Math.min(...vis.map((j) => g.offT[j])), y1 = Math.max(...vis.map((j) => g.offT[j] + g.offH[j]));
            dx = (g.offL[i] + g.offW[i] / 2 - (x0 + x1) / 2) * beat; dy = (g.offT[i] + g.offH[i] / 2 - (y0 + y1) / 2) * beat; }
          tf = `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) translate(0px,${(-(1 - BACK(ti)) * 60 + to * 180).toFixed(1)}%) scale(${((0.6 + 0.4 * BACK(ti)) * (1 + beat)).toFixed(3)})`; op *= 1 - to; }
        c.style.transform = tf; c.style.opacity = op.toFixed(3);
      });
      // the light in each field moves with what the sentence says
      if (k === 'launch' && !FIELDS) { // (round 53: it rises as "launch" comes in, swells up big for a moment, and settles to its size)
        const sp = g.ch.findIndex((c) => c.classList.contains('sp')), tL = 0.42 + g.ws.length * 0.08 + 0.12 + (sp + 1) * 0.055, p = c01((g.tt - tL) / 1.7), to = E3(c01(out * 1.8));
        const sc = 0.94 + 0.06 * E3(p); // (round 57: no rise — it simply fades up in place, low behind the word)
        a.style.transform = `translate(${(off * 0.12).toFixed(1)}px,${(-camY).toFixed(1)}px) scale(${sc.toFixed(3)})`; g.acc.style.opacity = (smoother(p) * (1 - smoother(c01(to * 1.6)))).toFixed(3); } // (round 57: on the way out it fades where it is — it never rises)
      else if (k === 'launch') { const ti = E3(c01(vin * 1.6 - 0.1)), to = E3(c01(out * 1.8)); a.style.transform = `translateY(${((1 - ti) * H * 0.9 - to * H * 1.4).toFixed(1)}px)`; if (g.deco) g.deco.style.transform = `translateY(${((1 - ti) * H * 0.3 - to * H * 0.5).toFixed(1)}px)`; }
      if (k === 'push') { const ti = E3(c01(vin * 1.6 - 0.2)), to = E3(c01(out * 2)); a.style.transform = `translateX(${((ti - 1) * W * 0.8 + to * W * 1.25).toFixed(1)}px) skewX(-12deg)`; }
      if (k === 'yet') { const ti = BACK(c01(vin * 1.5 - 0.3)), to = E3(c01(out * 1.6)); a.style.transform = `scale(${Math.max(0, 0.2 + 0.8 * ti + to * 0.9).toFixed(3)})`; a.style.opacity = (1 - to).toFixed(3); }
      twin(g);
    });
    if (anyOn || (cam > flowX - W * 1.05 && camY < H * 1.1)) { const hk = `${cam.toFixed(1)}|${camY.toFixed(1)}|${Math.floor(head)}|${W}|${squeeze ? squeeze.k.toFixed(3) : 1}`; if (hk !== maskK) { maskK = hk; lineMask(head); } }
  }


  /* VERSION E round 7 — "We make it all flow." as a poster: the words huge, in the world (they move with the line), and
     the line weaving through the bold word, like a ribbon through big letters: every other letter lies over the line
     (a second copy of the poster above the line, with only those letters), the rest under it. Out of the line come
     more lines (strands) on either side, and on each runs one group of what we do, sliding along. Under the poster:
     the thinking · the craft · the execution. */
  const FH = { l1: 'We make it', l2: 'SHIFT' }; // (round 61: in capitals, drawn by bendWord) // (round 53: her new line, instead of 'all flow.')
  const ON_TOP = [1, 3]; // (round 56: the h and the f lie over the lines) // a, l, l (of flow), w: these lie over the line; l, f, o, . under it
  const mkHead = (top) => {
    const el = document.createElement('div'); el.className = `fhead${top ? ' fhead--top' : ''}`; el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `<div class="fhead__l1">${FH.l1.split(' ').map((x) => `<b>${x}</b>`).join(' ')}</div><div class="fhead__l2">${letters(FH.l2)}</div><div class="fhead__items">${LOOPS.map((l) => `<span style="--c:${l.c}">${l.text}</span>`).join('')}</div>`;
    return el;
  };
  const fhB = mkHead(false), fhT = mkHead(true), fhW = mkHead(true), fhWrap = document.createElement('div');
  fhW.classList.add('fhead--w'); fhWrap.className = 'fhwrap'; fhWrap.setAttribute('aria-hidden', 'true'); fhWrap.append(fhW);
  cv.before(keep(fhB)); track.after(keep(fhT)); fhT.after(keep(fhWrap)); // (round 53: where the line runs behind Shift, the letters turn white on it)
  [...fhW.children[1].children].forEach((c, i) => { if (ON_TOP.includes(i)) c.classList.add('off'); });
  [...fhT.children[1].children].forEach((c, i) => { if (!ON_TOP.includes(i)) c.classList.add('off'); });
  fhT.style.display = 'none'; fhWrap.style.display = 'none'; fhB.children[1].style.visibility = 'hidden'; // (round 61: the lines no longer cross the word; SHIFT is drawn by bendWord)
  /* (round 61, her reference: Typo Berlin "Shift") SHIFT printed on a strip of paper that keeps bending, pleating, waving and
     twisting, fast — in our font, all black; drawn on a canvas at the screen's full resolution, in thin vertical slices */
  const bend = (() => {
    // (round 64) the word is ONE smooth surface now: a WebGL strip mesh carries a sharp, supersampled picture of SHIFT,
    // so it bends and folds without seams, steps or pixels (the old 2D path, slice by slice, stays as a fallback)
    const N = 140, cvb = document.createElement('canvas'), off = document.createElement('canvas'), oc = off.getContext('2d');
    const gl = cvb.getContext('webgl2', { premultipliedAlpha: true, antialias: true, alpha: true }), bx = gl ? null : cvb.getContext('2d');
    const M = 260; let glP = null, glB = null, glT = null, glU = null, vbuf = null, ss2 = 1;
    if (gl) {
      const sh = (t, src) => { const o = gl.createShader(t); gl.shaderSource(o, src); gl.compileShader(o); return o; };
      glP = gl.createProgram();
      gl.attachShader(glP, sh(gl.VERTEX_SHADER, '#version 300 es\nin vec4 a;uniform vec2 S;out vec2 v;void main(){v=a.zw;gl_Position=vec4(a.x/S.x*2.0-1.0,1.0-a.y/S.y*2.0,0.0,1.0);}'));
      gl.attachShader(glP, sh(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float;in vec2 v;uniform sampler2D T;uniform float A;out vec4 o;void main(){o=texture(T,v)*A;}'));
      gl.linkProgram(glP); glU = { S: gl.getUniformLocation(glP, 'S'), A: gl.getUniformLocation(glP, 'A') };
      vbuf = new Float32Array((M + 1) * 2 * 4); glB = gl.createBuffer(); glT = gl.createTexture();
      const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, glB); gl.bufferData(gl.ARRAY_BUFFER, vbuf.byteLength, gl.DYNAMIC_DRAW);
      const loc = gl.getAttribLocation(glP, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, 16, 0);
    }
    cvb.className = 'fhead__bend'; cvb.setAttribute('aria-hidden', 'true'); fhB.append(cvb);
    // (round 63) behind the poster: a soft light that changes each time the word does — our wall, lit differently each time
    const BGS = [
      'radial-gradient(circle at 22% 28%, rgba(255,255,255,.95), rgba(255,255,255,0) 55%), radial-gradient(ellipse at 90% 100%, rgba(147,195,232,.3), rgba(147,195,232,0) 55%), #e9e6df',
      'radial-gradient(circle at 78% 22%, rgba(147,195,232,.7), rgba(147,195,232,0) 60%), radial-gradient(circle at 20% 80%, rgba(255,255,255,.7), rgba(255,255,255,0) 50%), #e8e9ea',
      'radial-gradient(ellipse at 50% 112%, rgba(242,217,147,.75), rgba(242,217,147,0) 64%), radial-gradient(circle at 30% 20%, rgba(255,255,255,.8), rgba(255,255,255,0) 50%), #eeeae0',
      'linear-gradient(160deg, #f1f0ec 0%, #dfe7f1 55%, #c9dcef 100%)',
      'radial-gradient(circle at 70% 62%, rgba(255,255,255,.85), rgba(255,255,255,0) 50%), radial-gradient(circle at 12% 15%, rgba(46,112,200,.26), rgba(46,112,200,0) 48%), #e4e4e3',
      'radial-gradient(ellipse at 100% 0%, rgba(242,217,147,.6), rgba(242,217,147,0) 58%), radial-gradient(ellipse at 0% 100%, rgba(147,195,232,.45), rgba(147,195,232,0) 55%), #ebe8e1',
      'radial-gradient(circle at 50% 40%, rgba(255,255,255,.9), rgba(255,255,255,0) 60%), radial-gradient(ellipse at 50% 120%, rgba(46,112,200,.3), rgba(46,112,200,0) 62%), #e6e6e5',
    ];
    const bgs = [0, 1].map(() => { const d = document.createElement('div'); d.className = 'fhead__bg'; d.setAttribute('aria-hidden', 'true'); fhB.append(d); return d; });
    let bgK = -1, bgI = 0;
    const setBg = (k) => { if (k === bgK) return; bgK = k; bgI ^= 1; const on = bgs[bgI], offd = bgs[bgI ^ 1]; on.style.background = BGS[k % BGS.length]; on.style.opacity = '1'; offd.style.opacity = '0'; on.style.zIndex = '-1'; offd.style.zIndex = '-2'; };
    let wd = 0, fs = 0, dpr = 1, ox = 0, cy = 0, sw = 0, x0 = 0, y0 = 0;
    const font = (f) => `700 ${f}px Unbounded, system-ui, sans-serif`;
    const widthAt = (f) => { oc.font = font(f); if ('letterSpacing' in oc) oc.letterSpacing = `${(f * 0.02).toFixed(2)}px`; return oc.measureText(FH.l2).width; };
    let scrX = 0;
    const size = (f, left, top, sx) => { scrX = sx ?? 0;
      fs = f; dpr = Math.min(3, devicePixelRatio || 1); wd = widthAt(f); const asc = oc.measureText(FH.l2).actualBoundingBoxAscent || f * 0.72;
      ss2 = gl ? Math.min(dpr * 2, 4096 / (wd + 4), 4096 / f) : dpr;
      off.width = Math.ceil((wd + 4) * ss2); off.height = Math.ceil(f * ss2);
      oc.setTransform(ss2, 0, 0, ss2, 0, 0); oc.clearRect(0, 0, wd + 4, f); oc.font = font(f); if ('letterSpacing' in oc) oc.letterSpacing = `${(f * 0.02).toFixed(2)}px`;
      oc.fillStyle = C.ink; oc.textBaseline = 'alphabetic'; oc.fillText(FH.l2, 2, f / 2 + asc / 2);
      if (gl) { gl.bindTexture(gl.TEXTURE_2D, glT); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, off); gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
      ox = f * 0.3 - 2; const CW = wd * 1.25 + ox * 2, CH = f * 2.3; cy = CH / 2; sw = wd / N;
      cvb.width = Math.ceil(CW * dpr); cvb.height = Math.ceil(CH * dpr); cvb.style.width = `${CW.toFixed(1)}px`; cvb.style.height = `${CH.toFixed(1)}px`;
      x0 = left - ox; y0 = top + f * 0.36 - cy; cvb.style.left = `${Math.round(x0)}px`; cvb.style.top = `${Math.round(y0)}px`;
      bgs.forEach((d) => { d.style.top = '0px'; d.style.left = `${Math.round(scrX)}px`; d.style.width = `${W}px`; d.style.height = `${H}px`; });
    };
    const ss = (a, b, x) => { const t = c01((x - a) / (b - a)); return t * t * (3 - 2 * t); }; void ss;
    const POSES = [
      () => [0, 0, 1],                                                                       // flat
      (u) => [-0.16 + 0.9 * Math.pow(u, 1.5), 0, 1.04],                                       // bends down
      (u) => [0.1, 0.62 * Math.tanh(2.2 * Math.sin(5 * Math.PI * u + 0.4)), 1 - 0.16 * u],     // pleated (round 64: softer — every letter stays whole)
      () => [0, 0, 1],
      (u) => [0.42 * Math.sin(2 * Math.PI * u), 0.35 * Math.cos(2 * Math.PI * u), 1],         // wave
      (u) => [0.05, 0, 0.8 + 0.2 * Math.cos(2 * Math.PI * u)],                                // pinch (round 64: never flattens a letter)
      (u) => [0.2 - 0.6 * u, 0.25 * u, 0.88 + 0.3 * u],                                      // bends up
    ];
    const HOLD = 0.3, MOVE = 0.45;
    let alpha = 0, live = false, t0 = 0;
    const draw = (t) => {
      bgs.forEach((d) => { d.style.visibility = alpha > 0 ? 'visible' : 'hidden'; });
      if (gl) { gl.viewport(0, 0, cvb.width, cvb.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } else { bx.setTransform(1, 0, 0, 1, 0, 0); bx.clearRect(0, 0, cvb.width, cvb.height); }
      if (alpha <= 0 || !wd) return;
      if (!gl) { bx.globalAlpha = alpha; bx.imageSmoothingQuality = 'high'; }
      const per = HOLD + MOVE, k = Math.floor(t / per), e = reduced ? 0 : E3(E3(c01((t - k * per - HOLD) / MOVE)));
      setBg(reduced ? 0 : e > 0.5 ? k + 1 : k);
      const A = reduced ? POSES[0] : POSES[k % POSES.length], B = reduced ? POSES[0] : POSES[(k + 1) % POSES.length];
      if (gl) {
        // one continuous strip: the centre line walks along the word; each column stands on it, turned by its angle
        let x = 0, y = 0; const st = wd / M, TW = (wd + 4), half = fs / 2;
        for (let i = 0; i <= M; i++) {
          const q = i / M, pa = A(q), pb = B(q), a = lerp(pa[0], pb[0], e), f = lerp(pa[1], pb[1], e), h = lerp(pa[2], pb[2], e), c = Math.max(0.04, Math.cos(f));
          const nx = -Math.sin(a) * half * h, ny = Math.cos(a) * half * h, u = (2 + i * st) / TW, o = i * 8;
          vbuf[o] = ox + x - nx; vbuf[o + 1] = cy + y - ny; vbuf[o + 2] = u; vbuf[o + 3] = 0;
          vbuf[o + 4] = ox + x + nx; vbuf[o + 5] = cy + y + ny; vbuf[o + 6] = u; vbuf[o + 7] = 1;
          if (i < M) { const q2 = (i + 0.5) / M, a2 = lerp(A(q2)[0], B(q2)[0], e), c2 = Math.max(0.04, Math.cos(lerp(A(q2)[1], B(q2)[1], e))); x += st * Math.cos(a2) * c2; y += st * Math.sin(a2) * c2; void c; }
        }
        gl.useProgram(glP); gl.bindBuffer(gl.ARRAY_BUFFER, glB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, vbuf);
        gl.uniform2f(glU.S, cvb.width / dpr, cvb.height / dpr); gl.uniform1f(glU.A, alpha);
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindTexture(gl.TEXTURE_2D, glT);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, (M + 1) * 2);
        return;
      }
      let x = 0, y = 0;
      for (let i = 0; i < N; i++) {
        const q = (i + 0.5) / N, pa = A(q), pb = B(q), a = lerp(pa[0], pb[0], e), f = lerp(pa[1], pb[1], e), h = lerp(pa[2], pb[2], e), c = Math.cos(f);
        bx.setTransform(dpr, 0, 0, dpr, 0, 0); bx.translate(ox + x, cy + y); bx.rotate(a); bx.scale(Math.max(0.04, c), h);
        bx.drawImage(off, (2 + i * sw) * ss2, 0, (sw + 1.6) * ss2, off.height, -0.3, -fs / 2, sw + 1.6, fs);
        x += sw * Math.cos(a) * c; y += sw * Math.sin(a) * c;
      }
    };
    const loop = (now) => { if (live) draw((now - t0) / 1000); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
    return { widthAt, size, set(al, on) { alpha = al; if (on && !live) t0 = performance.now(); live = on; if (!on) draw(0); } };
  })();
  const fhParts = [fhB, fhT, fhW].map((el) => ({ el, l1: el.children[0], l2: el.children[1], it: el.children[2], ws: [...el.children[0].children], ch: [...el.children[1].children], its: [...el.children[2].children] }));
  let hb = null, fhK = '';
  function layHead(gut, fx, navB) {
    // (round 61) the words on the left, big SHIFT under "We make it", the credits under it; phones: all of it on top, the scribbles below
    const A = fhParts[0], ph = mob && W < 600, tall = W < H;
    fhParts.forEach((P) => { P.l2.classList.remove('is-two', 'is-ph'); });
    const gx = ph ? Math.max(gut, W * 0.07) : Math.max(gut, W * 0.06);
    const f2 = Math.min((100 * W * (tall ? 0.84 : 0.4)) / bend.widthAt(100), H * (tall ? 0.16 : 0.24));
    const f1 = ph ? W * 0.072 : f2 * (tall ? 0.36 : 0.3), fi = ph ? clamp(W * 0.04, 13, 16) : mob ? clamp(W * 0.03, 13, 17) : clamp(W * 0.0125, 14, 19);
    fhParts.forEach((P) => { P.l2.style.fontSize = `${f2.toFixed(1)}px`; P.l1.style.fontSize = `${f1.toFixed(1)}px`; P.it.style.fontSize = `${fi.toFixed(1)}px`; P.it.classList.toggle('is-col', ph); P.it.classList.toggle('is-row', !ph); P.it.classList.toggle('is-ctr', false); P.it.style.width = ''; });
    const h1 = A.l1.offsetHeight, hi = A.it.offsetHeight, h2 = f2 * 0.8;
    const g1 = f2 * 0.42, g2 = f2 * (ph ? 0.5 : 0.62), block = h1 + g1 + h2 + g2 + hi;
    const t1 = tall ? Math.max(navB + 28, H * 0.11) : Math.max(navB + 24, (H - block) / 2);
    const t2 = t1 + h1 + g1, tI = t2 + h2 + g2;
    fhParts.forEach((P) => {
      P.l1.style.left = `${Math.round(fx + gx)}px`; P.l2.style.left = `${Math.round(fx + gx)}px`;
      P.l1.style.top = `${Math.round(t1)}px`; P.l2.style.top = `${Math.round(t2)}px`;
      P.it.style.left = `${Math.round(fx + gx)}px`; P.it.style.top = `${Math.round(tI)}px`;
    });
    bend.size(f2, fx + gx, t2, fx);
    hb = { x0: gx, y0: t2, wd: bend.widthAt(f2), h: h2 };
    fhK = '';
  }

  /* round 8: a very soft cloud of spray colour under the pointer — over the button, and over the line */
  const glow = document.createElement('div'); // (round 11: no spray at all — the light alone answers the pointer)
  let overBtn = false, gx = -999, gy = -999, gNear = false, gK = '';
  { const cta = document.querySelector('.nav__cta'); if (cta) { on(cta, 'pointerenter', () => { overBtn = true; }); on(cta, 'pointerleave', () => { overBtn = false; }); } }
  function moveGlow(head, dt) {
    const h = light.hand; if (!h) return;
    const k = `${h.x}|${h.y}|${cam.toFixed(1)}|${camY.toFixed(1)}|${Math.floor(head)}|${overBtn}`;
    if (k !== gK) {
      gK = k; let near = overBtn;
      if (false && !near && det >= 0.98 && head > 1) { // (round 10: on the line the light shows the 3D instead — she preferred it; the spray is the button's only)
        const r2 = (w * 1.6) ** 2, n = Math.min(pts.length - 1, Math.floor(head));
        for (let i = 0; i <= n; i += 2) { const dx = pts[i].x - cam - h.x; if (dx > W || dx < -W) continue; const dy = pts[i].y - camY - h.y; if (dx * dx + dy * dy < r2) { near = true; break; } }
      }
      if (near !== gNear) { gNear = near; glow.classList.toggle('is-on', near); }
    }
    if (gx === -999) { gx = h.x; gy = h.y; } else { const e = 1 - Math.exp(-9 * dt); gx += (h.x - gx) * e; gy += (h.y - gy) * e; }
    glow.style.transform = `translate3d(${gx.toFixed(1)}px,${gy.toFixed(1)}px,0)`;
  }
  let fhT0 = 0, fhV = 0, fhShift = 0, fhSh = null;
  function moveHead(dt) {
    const vin = c01(1 - (flowX - cam) / (W * 0.75)), far = cam < flowX - W * 1.05 || camY > H * 1.1;
    const fE = Math.max(1.45 + fhParts[0].its.length * 0.12 + 0.5, 3.3);
    const back = vin < fhV - 1e-4 && vin < 0.8; fhV = vin; // (the camera heading back, away from the poster: it clears at once)
    fhT0 = reduced ? (vin > 0.5 ? fE : 0) : clamp(fhT0 + (back || vin <= 0.5 || far ? -dt * 10 : dt), 0, fE); const tt = fhT0;
    const key = `${tt.toFixed(3)}|${vin.toFixed(3)}|${far}|${cam.toFixed(1)}|${camY.toFixed(1)}`; if (key === fhK) return; fhK = key;
    const fp = reduced ? (tt >= fE ? 1 : 0) : smoother(c01((tt - 1.85) / 1.15)), rot = reduced ? 0 : 360 * fp; fhShift = 0; // (round 58: the background stays as it is)
    fhParts.forEach((P) => {
      P.el.style.visibility = far ? 'hidden' : 'visible';
      P.el.style.transform = `translate3d(${(-cam).toFixed(1)}px,${(-camY).toFixed(1)}px,0)`;
      if (far) return;
      P.ws.forEach((x, j) => { const t = E3(c01((tt - j * 0.08) / 0.5)); x.style.transform = `translateY(${((1 - t) * 90).toFixed(1)}%)`; x.style.opacity = t.toFixed(3); });
      // (round 53) Shift: each letter comes in off its place, sideways — every other one from the other side — and snaps into line
      P.ch.forEach((c, i) => { const t = c01((tt - 0.78 - i * 0.07) / 0.5), b = BACK(t); c.style.transform = `translate(${((1 - b) * (i % 2 ? 55 : -55)).toFixed(1)}%,${((1 - E3(t)) * 18).toFixed(1)}%)`; c.style.opacity = Math.min(1, t * 2.5).toFixed(3); });
      P.its.forEach((x, k) => { const t = E3(c01((tt - 1.45 - k * 0.12) / 0.45)); x.style.transform = `translateY(${((1 - t) * 60).toFixed(1)}%)`; x.style.opacity = t.toFixed(3); });
    });
    // (round 56) the shift: once in, the word turns over once like a mirror, and as it turns the whole screen changes colour;
    // the word's own colour swaps while it is edge-on, so the swap is never seen
    void rot; { const t = E3(c01((tt - 0.6) / 0.45)); bend.set(far ? 0 : t, !far && t > 0.99); }
    const sh = false; if (sh !== fhSh) { fhSh = sh; document.body.classList.toggle('is-shifted', sh); }
  }
  /* the strands: offset copies of the line through the poster, each with one group of what we do sliding along it */
  const laneG = document.createElementNS(NS, 'g'); laneG.setAttribute('class', 'lanes'); words.append(keep(laneG));
  const laneDefs = document.createElementNS(NS, 'defs'); words.append(keep(laneDefs));
  let lanes = [], laneK = '';
  let ribbonsW = [];
  let laneLightG = null, laneLightR = null, laneLK = '', laneClipR = null;
  function layLanes(built, iEnd) {
    laneG.innerHTML = ''; laneDefs.innerHTML = ''; lanes = [];
    laneDefs.insertAdjacentHTML('beforeend', `<clipPath id="laneClip" clipPathUnits="userSpaceOnUse"><rect x="0" y="${-H}" width="${worldW}" height="${worldH + H * 2}"/></clipPath>`); laneClipR = laneDefs.querySelector('#laneClip rect'); laneG.setAttribute('clip-path', 'url(#laneClip)');
    { const R = Math.max(W, H) * 0.3;
      laneDefs.insertAdjacentHTML('beforeend', `<radialGradient id="laneLightG" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="${R.toFixed(0)}"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><mask id="laneLightM" maskUnits="userSpaceOnUse" x="${(-W).toFixed(0)}" y="${(-H * 2).toFixed(0)}" width="${(worldW + W * 2).toFixed(0)}" height="${(worldH + H * 4).toFixed(0)}"><rect x="${(-W).toFixed(0)}" y="${(-H * 2).toFixed(0)}" width="${(worldW + W * 2).toFixed(0)}" height="${(worldH + H * 4).toFixed(0)}" fill="url(#laneLightG)"/></mask>`);
      laneLightG = laneDefs.querySelector('#laneLightG'); laneLightR = laneDefs.querySelector('#laneLightM rect'); }
    const lh = mob ? (W < 600 ? clamp(W * 0.052, 15, 22) : clamp(W * 0.044, 14, 18)) : clamp(w * 0.95, 18, 30), fs = lh * (mob ? 0.56 : 0.5);
    const n = ribbonsW.length, groups = n >= 4 ? CAPS.map((g) => g.words) : n === 3 ? [CAPS[0].words, CAPS[1].words, CAPS[2].words.concat(CAPS[3].words)] : [CAPS[0].words.concat(CAPS[1].words), CAPS[2].words.concat(CAPS[3].words)];
    mctx.font = `400 ${fs.toFixed(1)}px "DM Mono", ui-monospace, monospace`;
    // they come in one after another while the second 3D scribble is written
    // (round 54: they come in with the line's first pass over the poster, one after the other)
    let a0 = built.fl; while (a0 < built.offA && pts[a0].x < flowX + W * 0.1) a0++; const span = Math.max(1, built.offA - a0) * 0.9;
    ribbonsW.forEach((r, k) => {
      let seg = null;
      if (r.seg != null) { // (round 61) on our own line: its first pass (yellow) or its second (coral), from where it is on the poster's screen
        let i0 = r.seg ? built.offB : built.fl, i1 = r.seg ? iEnd : built.offA;
        if (!r.seg) while (i0 < i1 && pts[i0].x < flowX + W * 0.01) i0++;
        if (r.seg) { i1 = i0; while (i1 < pts.length - 1 && pts[i1].y < H * 1.02) i1++; }
        seg = [i0, i1]; r.P = pts.slice(i0, i1 + 1).map((q) => ({ x: q.x, y: q.y }));
      }
      const Q = r.P, len = [0]; for (let j = 1; j < Q.length; j++) len.push(len[j - 1] + Math.hypot(Q[j].x - Q[j - 1].x, Q[j].y - Q[j - 1].y));
      const d = polyD(Q.filter((q, j) => j % 2 === 0 || j === Q.length - 1)), id = `lane${k}`, total = len[len.length - 1];
      const mask = document.createElementNS(NS, 'mask'); mask.id = `${id}m`; mask.setAttribute('maskUnits', 'userSpaceOnUse');
      [['x', 0], ['y', -H], ['width', worldW], ['height', worldH + H * 2]].forEach(([q, v]) => mask.setAttribute(q, v));
      mask.innerHTML = `<path d="${d}" fill="none" stroke="#fff" stroke-width="${(lh * 1.3 + 2).toFixed(1)}"/>`;
      laneDefs.append(mask);
      const path = document.createElementNS(NS, 'path'); path.id = id; path.setAttribute('d', d); path.setAttribute('class', 'lane');
      path.setAttribute('stroke-width', lh.toFixed(1)); path.setAttribute('stroke', 'none');
      if (!seg) { // (round 58: drawn like our marker — its width swells and thins a touch along the way)
        const Lt = [], Rt = []; Q.forEach((q, j) => { const a = Q[Math.max(0, j - 1)], b = Q[Math.min(Q.length - 1, j + 1)], tx = b.x - a.x, ty = b.y - a.y, tl = Math.hypot(tx, ty) || 1, nx = -ty / tl, ny = tx / tl;
          const hw = (lh / 2) * (1 + 0.1 * Math.sin(len[j] / (lh * 7) + k * 1.7) + 0.05 * Math.sin(len[j] / (lh * 2.6) + k)); Lt.push(`${(q.x + nx * hw).toFixed(1)},${(q.y + ny * hw).toFixed(1)}`); Rt.push(`${(q.x - nx * hw).toFixed(1)},${(q.y - ny * hw).toFixed(1)}`); });
        const band = document.createElementNS(NS, 'path'); band.setAttribute('class', 'laneband'); band.setAttribute('d', `M${Lt.join('L')}L${Rt.reverse().join('L')}Z`); band.setAttribute('fill', r.c); band.setAttribute('mask', `url(#${id}m)`); laneG.append(band); }
      const text = document.createElementNS(NS, 'text'); text.setAttribute('class', 'lanetext'); text.setAttribute('font-size', fs.toFixed(1)); text.setAttribute('dy', '0.36em'); text.setAttribute('mask', `url(#${id}m)`); text.style.fill = r.tx;
      const tp = document.createElementNS(NS, 'textPath'); tp.setAttribute('href', `#${id}`); text.append(tp);
      // (round 35: "and all the other buzzwords", in bold, is one of the words on the yellow ribbon — or on the first, where there is no yellow)
      const tgt = Math.max(0, ribbonsW.findIndex((q) => q.buz)), buzz = k === tgt;
      const one = groups[k % groups.length].join('  ·  ') + '  ·  ';
      let cyc = mctx.measureText(one.toLowerCase()).width + one.length * fs * 0.04;
      let fix = null;
      if (buzz) { // (round 48: this ribbon slides too — the bold phrase rides along it once per stretch, never twice on the screen)
        const bz = 'and all the other buzzwords', sep = '  ·  ', ws = groups[k % groups.length];
        const mw = (t) => { mctx.font = `400 ${fs.toFixed(1)}px "DM Mono", ui-monospace, monospace`; return mctx.measureText(t.toLowerCase()).width + t.length * fs * 0.04; };
        mctx.font = `700 ${(fs * 1.08).toFixed(1)}px "Unbounded", system-ui, sans-serif`; const bw = mctx.measureText(bz).width - bz.length * fs * 0.0108;
        let vis = 0, P = -1; for (let j = 1; j < Q.length; j++) { const x = Q[j].x - flowX; if (x >= 0 && x <= W && Q[j].y >= 0 && Q[j].y <= H) { vis += len[j] - len[j - 1]; if (P < 0 && x >= W * (mob ? 0.08 : 0.3)) P = len[j]; } }
        if (P < 0) P = 0;
        let A = '', wi = 0; while (mw(A) + bw < Math.max(vis, W) * 1.3 + 60) { A += ws[wi % ws.length] + sep; wi++; } // (one stretch = just longer than the ribbon on the screen)
        const unit = () => { const u = document.createElementNS(NS, 'tspan'); u.append(document.createTextNode(A)); const b = document.createElementNS(NS, 'tspan'); b.setAttribute('class', 'lanebuzz'); b.textContent = bz; u.append(b, document.createTextNode(sep)); return u; };
        cyc = mw(A) + bw + mw(sep);
        const nU = Math.ceil((total + cyc) / cyc) + 1; let first = null;
        for (let u = 0; u < nU; u++) { const e = unit(); if (!u) first = e; tp.append(e); }
        fix = { first, ph: (((P - mw(A)) % cyc) + cyc) % cyc }; // (phase: at rest, first arrival puts the phrase where it stood before)
      } else tp.textContent = one.repeat(Math.ceil((total + cyc) / cyc) + 1);
      // the light: around the pointer the flat ribbon turns into a tube, like the 3D line
      const tube = document.createElementNS(NS, 'g'); tube.setAttribute('mask', 'url(#laneLightM)'); tube.setAttribute('class', 'lanetube');
      tube.innerHTML = `<path d="${d}" stroke="#1d1446" stroke-opacity=".34" stroke-width="${lh.toFixed(1)}"/><path d="${d}" stroke="${r.c}" stroke-width="${(lh * 0.56).toFixed(1)}"/><path d="${d}" stroke="#fff" stroke-opacity=".6" stroke-width="${(lh * 0.14).toFixed(1)}" transform="translate(0 ${(-lh * 0.12).toFixed(1)})"/>`;
      laneG.append(path, text); // (round 12: the flat ribbons stay flat — only the 3D line answers the light)
      lanes.push({ path, tube: [...tube.children], mpath: mask.firstChild, tp, total, cyc, unit: fix && fix.first, sh: fix ? fix.ph / Math.max(1, cyc) : k * 0.37, v: (fix ? 20 : 24) + k * 5, s0: seg ? seg[0] : a0 + span * (0.04 + k * 0.2), s1: seg ? seg[1] : a0 + span * (0.55 + k * 0.16), lin: !!seg });
    });
    laneK = '';
  }
  function moveLanes(head) {
    if (!lanes.length) return;
    const on = cam > flowX - W * 1.05 && camY < H * 1.1;
    laneG.style.display = on ? '' : 'none'; if (!on) return;
    if (laneLightG) { const lx = (light.x + cam).toFixed(0), ly = (light.y + camY).toFixed(0), lk = `${lx}|${ly}|${light.show.toFixed(2)}`;
      if (lk !== laneLK) { laneLK = lk; laneLightG.setAttribute('cx', lx); laneLightG.setAttribute('cy', ly); laneLightR.setAttribute('opacity', light.show.toFixed(2)); } }
    lanes.forEach((L) => {
      const f0 = c01((head - L.s0) / (L.s1 - L.s0)), f = L.lin ? f0 : smoother(f0), k = (f * L.total).toFixed(1);
      if (L.dk !== k) { L.dk = k; const da = `${k} ${(L.total + 10).toFixed(0)}`; L.path.setAttribute('stroke-dasharray', da); L.mpath.setAttribute('stroke-dasharray', da); L.tube.forEach((t) => t.setAttribute('stroke-dasharray', da)); L.path.style.visibility = f > 0 ? 'visible' : 'hidden'; }
      // sliding along the ribbon, slowly, and a little faster while you scroll
      if (L.unit && !L.cm) { const m = L.unit.getComputedTextLength ? L.unit.getComputedTextLength() : 0; if (m > 20) { L.cyc = m; L.cm = 1; } } // (the real width once it is drawn)
      const o = ((T * L.v + curL * 0.35 + L.sh * L.cyc) % L.cyc) - L.cyc;
      L.tp.setAttribute('startOffset', o.toFixed(1));
    });
  }


  let capTop = 0;

  // after the story: the diagonal (see CAPS). camKeys = where the camera rests for each screen, by line length
  let E = 0, hazeV = 0, camKeys = [], worldH = 0;

  // words ON the line: an SVG textPath on the same curve, revealed only where the line has been drawn
  const svgText = (cls) => {
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('fill', 'none');
    path.id = `p${Math.random().toString(36).slice(2, 8)}`;
    const text = document.createElementNS(NS, 'text');
    text.setAttribute('class', cls);
    text.setAttribute('clip-path', 'url(#story-clip)');
    text.setAttribute('dy', '0.35em'); // centred on the line in every browser (= Chrome's "central" for DM Mono)
    const tp = document.createElementNS(NS, 'textPath');
    tp.setAttribute('href', `#${path.id}`);
    text.append(tp);
    words.append(path, text); keep(path, text);
    return { path, text, tp };
  };
  const online = ONLINE.map((o) => { const t = svgText('ontrack'); t.tp.textContent = o.text; return { ...o, ...t, on: false }; });
  const rides = LOOPS.map((l) => {
    const t = svgText('ride');
    t.tp.textContent = l.text;
    return { ...t, on: false };
  });
  // the capabilities, written along their screen's scribble; and the buzzwords
  // the capabilities' tags: one layer in the track, so they move with the camera
  const basketEl = document.createElement('div');
  basketEl.className = 'basket';
  track.append(keep(basketEl));
  let pills = [], pillT = 0, pillTrig = Infinity, pillShown = -1, pillV = null;
  /* lay the tags into the bowl, bottom row first: each row as wide as the bowl is at that height, tags a little
     tilted (now and then a steep one, as things land), the whole pile scaled down until it fits under the rims */
  function layPills(bk) {
    const P = pts, rnd = (() => { let a = 0x9e3779b9; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();
    if (!pills.length) {
      pills = BASKET.map(([, , , , col, t], i) => {
        const el = document.createElement('span');
        el.className = i === BASKET.length - 1 ? 'pill pill--buzz' : 'pill'; el.textContent = t; el.style.backgroundColor = PAL[col] || col;
        el.style.color = col === '#3ddbd0' || col === '#9b6bff' || col === '#ff9e6e' ? C.ink : '#fff';
        el.style.zIndex = i === BASKET.length - 1 ? 999 : i + 1; // her order is the order they lie in
        basketEl.append(el);
        return { el, t, ref: BASKET[i] };
      });
    }
    // her composition (capabilities-brush.svg), at the same place and size as her bowl (BASKET_LINE) in the line
    const k = bk.kb, [h0x, h0y] = BASKET_LINE[0], ox = bk.A0.x - h0x * k, oy = bk.A0.y - h0y * k;
    if (bm && bk.packM) {
      const at = new Map(bk.packM.map((m) => [m.i, m]));
      pills.forEach((q, i) => {
        const m = at.get(i), el = q.el;
        el.style.fontSize = `${MP.fs}px`; el.style.height = `${MP.th}px`; el.style.width = `${m ? m.wd.toFixed(1) : 0}px`; el.style.borderRadius = `${(MP.th * 0.19).toFixed(1)}px`;
        Object.assign(q, m ? { rx: bk.A0.x + m.x, ry: bk.A0.y + m.y, ra: m.a } : { rx: null, ry: null, ra: 0 });
      });
    } else
    pills.forEach((q) => {
      const [x, y, ang, wd] = q.ref, el = q.el, ww = wd * k, hh = 48 * k;
      el.style.width = `${ww.toFixed(1)}px`; el.style.height = `${hh.toFixed(1)}px`; el.style.borderRadius = `${(9 * k).toFixed(1)}px`;
      // her type size, unless the word is wider than its tag in our font: then just small enough to fit
      // (phones: the tags are small, so the word fills more of its tag: up to 35% larger, still fitting it)
      let f = 19 * k * 1.02 * (mob ? 1.35 : 1); el.style.fontSize = `${f.toFixed(2)}px`; el.style.width = 'auto';
      const tw = el.offsetWidth; el.style.width = `${ww.toFixed(1)}px`;
      const room = ww - hh * (mob ? 0.35 : 0.55);
      if (tw > room) { f *= room / tw; el.style.fontSize = `${f.toFixed(2)}px`; }
      Object.assign(q, { rx: ox + x * k, ry: oy + y * k, ra: ang });
    });
    // they fall in from the bottom up; the black one last, on top
    const order = pills.slice(0, -1).sort((m, n) => n.ry - m.ry).concat([pills[pills.length - 1]]);
    order.forEach((q, j) => Object.assign(q, { k: j, x0: q.rx + (rnd() - 0.5) * W * 0.12, a0: q.ra + (rnd() - 0.5) * 120, y0: -H * (0.15 + rnd() * 0.35) }));
    pills.forEach((q) => { q.el.style.left = `${q.rx}px`; q.el.style.top = `${q.ry}px`; });
    pillTrig = bm ? Math.round(lerp(bk.b, bk.wall, 0.35)) : bk.wall; /* phones: as soon as the bowl's floor is there, while the camera still rests on it */ pillShown = -1; pillV = bk.v;
  }
  // the tags fall in once the line has drawn the bowl: one after another, bottom row first (by time), each landing
  // with a small bounce; scrolling back lifts them out again
  function dropPills(head, dt) {
    if (!pills.length) return;
    const there = head >= pillTrig && (pillT > 0 || !pillV || (Math.abs(cam - pillV.x) < W * 0.04 && Math.abs(camY - pillV.y) < H * 0.04)); // you see them fall in
    pillT = reduced ? (head >= pillTrig ? 99 : 0) : clamp(pillT + (there ? dt : head >= pillTrig ? 0 : -dt * 3), 0, 99);
    moveBeam(head);
    if (pillT === pillShown && (pillT === 0 || pillT === 99)) return;
    pillShown = pillT;
    const g = H * 3.4, base0 = camY; // falling from above the screen
    pills.forEach((q) => {
      const tau = pillT - 0.1 - q.k * 0.05;
      if (tau <= 0 || q.rx == null) { q.el.style.opacity = '0'; return; }
      const from = base0 + q.y0, dist = q.ry - from, tf = Math.sqrt((2 * Math.max(1, dist)) / g);
      let x, y, a;
      if (tau < tf) { const f = tau / tf; y = from + 0.5 * g * tau * tau; x = q.x0 + (q.rx - q.x0) * f; a = q.a0 + (q.ra - q.a0) * f * f; }
      else { const e = tau - tf, d = Math.exp(-7 * e); y = q.ry - H * 0.022 * d * Math.abs(Math.sin(11 * e)); x = q.rx; a = q.ra + (q.a0 - q.ra) * 0.08 * d * Math.cos(12 * e); }
      q.el.style.opacity = '1';
      q.el.style.transform = `translate(${(x - q.rx).toFixed(1)}px,${(y - q.ry).toFixed(1)}px) rotate(${a.toFixed(1)}deg) translate(-50%,-50%)`;
    });
  }
  const polyD = (a) => 'M' + a.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L');
  /* VERSION E — the capabilities: the line opens into a wide beam of colour (a grainy gradient wedge, like a beam of
     light coming out of the line) and every capability is set inside it in white, in a few sizes, row by row, each row
     starting at the beam's edge. The beam opens with the pen: its front is where the pen is, so scrolling draws it out
     of the line (and back in). */
  const beam = document.createElement('div'); beam.className = 'beam'; beam.setAttribute('aria-hidden', 'true');
  beam.innerHTML = '<b class="beam__fill"></b><div class="beam__words"></div>';
  basketEl.append(beam);
  const beamFill = beam.firstChild, beamWordsEl = beam.lastChild;
  const bwords = BASKET.map(([, , , , , t], i) => { const el = document.createElement('span'); el.textContent = t; beamWordsEl.append(el); return { el, t, i, x: 0 }; });
  let BG = null, beamK = '';
  function layBeam(bk) {
    const B = bk.beam; if (!B) { beam.style.display = 'none'; BG = null; return; }
    beam.style.display = '';
    const L = B.bx - B.ax, hh = B.hh, h0 = w * 0.52;
    Object.assign(beam.style, { left: `${B.ax.toFixed(1)}px`, top: `${(B.ay - hh).toFixed(1)}px`, width: `${L.toFixed(1)}px`, height: `${(hh * 2).toFixed(1)}px` });
    beamFill.style.clipPath = `polygon(0px ${(hh - h0).toFixed(1)}px, ${L.toFixed(1)}px 0px, ${L.toFixed(1)}px ${(hh * 2).toFixed(1)}px, 0px ${(hh + h0).toFixed(1)}px)`;
    const edge = (d) => L * clamp((d - h0) / (hh - h0), 0, 1); // how far in the beam is d px tall (from its middle)
    const rnd = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
    const SZ = [1, 1, 1, 1, 1.28, 1.6], sizes = bwords.map(() => SZ[Math.floor(rnd() * SZ.length)]), bold = bwords.map((q, i) => sizes[i] >= 1.3);
    const ctx2 = mctx, rEnd = L * (bm ? 0.88 : 0.84);
    let base = clamp(Math.min(W, H) * (bm ? 0.036 : 0.028), 11, 24), placed = null;
    for (let tries = 0; tries < 30 && !placed; tries++, base *= 0.96) {
      const out = [], rowH = base * 1.62, gap = base * 0.7, padY = base * 0.6; let i = 0;
      for (let y = padY; y + rowH <= hh * 2 - padY && i < bwords.length; y += rowH) {
        const d = Math.max(Math.abs(y - hh), Math.abs(y + rowH - hh)), l = edge(d) + base * 1.1;
        if (rEnd - l < base * 3.2) continue;
        let x = l;
        while (i < bwords.length) {
          const f = base * sizes[i]; ctx2.font = `${bold[i] ? 700 : 300} ${f}px Unbounded, sans-serif`;
          const wd = ctx2.measureText(bwords[i].t).width * 0.97;
          if (x + wd > rEnd) break;
          out.push({ i, f, x, wd, b: bold[i], base: y + rowH * 0.78 }); x += wd + gap; i++;
        }
      }
      if (i >= bwords.length) placed = out;
    }
    (placed || []).forEach((q) => { const el = bwords[q.i].el; bwords[q.i].x = q.x; Object.assign(el.style, { left: `${q.x.toFixed(1)}px`, top: `${(q.base - q.f * 0.8).toFixed(1)}px`, fontSize: `${q.f.toFixed(1)}px`, fontWeight: q.b ? 700 : 300 }); });
    BG = { ...B, L, l: bk.l, wall: bk.wall }; beamK = '';
    { let k = Math.max(0, bk.l); while (k < pts.length - 1 && pts[k].x < B.ax) k++; beam.style.setProperty('--c0', colors[k] || C.ink); }
  }
  function moveBeam(head) {
    if (!BG) return;
    const i = Math.min(pts.length - 1, Math.floor(head));
    const front = head < 1 || i < BG.l ? 0 : i > BG.wall ? BG.L * 1.2 : clamp(pts[i].x - BG.ax, 0, BG.L * 1.2);
    const key = front.toFixed(1); if (key === beamK) return; beamK = key;
    beam.style.setProperty('--f', `${front.toFixed(1)}px`);
    beam.style.visibility = front > 0 ? 'visible' : 'hidden';
    const ramp = Math.max(60, W * 0.07);
    bwords.forEach((q) => { const on = c01((front - q.x - ramp * 0.2) / ramp); q.el.style.opacity = on.toFixed(3); q.el.style.transform = `translateX(${((1 - E3(on)) * -18).toFixed(1)}px)`; });
  }

  // scroll px needed per px of line (as on the line site): loops are cheaper than calm stretches
  const SCROLL = { calm: 0.32, loop: 0.24 };
  const lenAtCost = (c) => {
    let lo = 0, hi = cost.length - 1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (cost[m] <= c) lo = m; else hi = m - 1; }
    const n = Math.min(lo + 1, cost.length - 1);
    const f = cost[n] > cost[lo] ? (c - cost[lo]) / (cost[n] - cost[lo]) : 0;
    return pts[lo].len + (pts[n].len - pts[lo].len) * clamp(f, 0, 1);
  };
  const mctx = document.createElement('canvas').getContext('2d');

  function build() {
    lastDrawn = ''; // a new layout always draws
    dpr = Math.min(2, devicePixelRatio || 1);
    W = sticky.clientWidth; H = sticky.clientHeight;
    if (W < 50 || H < 50) return false; // not laid out yet (e.g. a frame still opening) — the size observer rebuilds
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    off.width = cv.width; off.height = cv.height;
    tab = innerWidth >= 760 && innerWidth <= 1100 && H > innerWidth * 1.1; // an upright tablet: the phones' upright layout, at a tablet's size
    mob = innerWidth < 760 || tab;
    low = !mob && H < 500; // a phone held sideways: the desktop's story, with the phones' packed basket (its tags stay readable)
    bm = mob || low;
    u = Math.min(H, W * 1.25); // on portrait phones the world follows the width, so shapes stay round
    const Y0 = (y) => H / 2 + (y - 0.5) * u;
    // the caption place: top left, a little below the nav; its depth is the tallest caption
    const gut = mob && !tab ? clamp(W * 0.088, 30, 40) : Math.max(24, W * 0.045); // (round 51, phones: more air at the sides)
    capTop = Math.round(mob ? Math.max(84, H * 0.14) : Math.max(104, H * 0.19));
    let capH = 0;
    says.forEach((s) => {
      if (s.cue || s.center) return;
      s.el.style.left = `${gut}px`; s.el.style.top = `${capTop}px`; s.el.style.setProperty('--k', s.k || 1);
      const room = W - gut * 2, wd = s.el.offsetWidth; if (wd > room) s.el.style.setProperty('--k', ((s.k || 1) * room / wd).toFixed(3)); // (always fits the screen)
      capH = Math.max(capH, s.el.offsetHeight);
    });
    // then each to its own spot in the caption band: left, right or centre; top or bottom of the band
    says.forEach((s) => {
      if (s.cue || s.center) return;
      const wd = s.el.offsetWidth, ht = s.el.offsetHeight;
      s.el.style.left = `${Math.round(s.at === 'right' ? W - gut - wd : s.at === 'center' ? (W - wd) / 2 : gut)}px`;
      s.el.style.top = `${Math.round(s.v === 'bottom' ? capTop + capH - ht : capTop)}px`;
    });
    const lineLimit = capTop + capH + Math.max(26, u * 0.04);   // nothing of the line may rise above this
    let shift = 0;
    const Y = (y) => Y0(y) + shift;
    w = lac ? clamp(Math.min(W, H) * 0.034, 16, 32) : clamp(Math.min(W, H) * 0.03, 15, 27); // thin, like her white ribbon (still wide enough to write in)

    // the opening logo: side by side (stacked on phones), a little left of centre
    track.style.transform = 'none'; logoLayer.style.transform = 'none'; screensEl.style.transform = 'none';
    lk.classList.toggle('lk--stack', mob);
    evenStack(lk, mob);
    lk.style.fontSize = '100px';
    // the logo is the two words only (no icon): fit them to the screen
    const fs = Math.min(mob ? 200 : 130, 100 * (W * (mob ? 0.5 : 0.56)) / lk.getBoundingClientRect().width); // (phones: stacked, half the screen wide)
    lk.style.fontSize = `${fs.toFixed(1)}px`;
    logoEl.style.left = '0px'; logoEl.style.top = '0px';
    const lw = logoEl.offsetWidth, lh = logoEl.offsetHeight;
    logoEl.style.left = `${Math.round((W - lw) / 2)}px`;
    logoEl.style.top = `${Math.round((H - lh) / 2)}px`;

    // the circle behind "create" — same geometry as the logo board (1.75 × cap height, .38em past the word)
    const sr = sticky.getBoundingClientRect(), cr = crEl.getBoundingClientRect();
    const ccs = getComputedStyle(crEl);
    const crS = crEl.querySelector('svg').getBoundingClientRect(); // (the logo's outlines: baseline, x-height, cap height in em)
    const cap = parseFloat(ccs.fontSize) * 0.6525;
    const base = crS.top + crS.height * LOGO_BASE;
    const xh = parseFloat(ccs.fontSize) * 0.52;
    ecl = { r: cap * 0.875, x: cr.right - sr.left + 0.38 * fs - cap * 0.875, y: base - sr.top - cap * 0.5, ey: base - sr.top - xh / 2 };
    // the logo is just "moveo create" (no icon), centred on the screen
    const cfs = parseFloat(ccs.fontSize), wr = crEl.querySelector('svg').getBoundingClientRect();
    const lr = lk.getBoundingClientRect();
    const dx = Math.round(W / 2 - (lr.left + lr.right) / 2 + sr.left), dy = Math.round(H / 2 - (lr.top + lr.bottom) / 2 + sr.top);
    logoEl.style.left = `${Math.round(parseFloat(logoEl.style.left) + dx)}px`;
    logoEl.style.top = `${Math.round(parseFloat(logoEl.style.top) + dy)}px`;
    ecl.x += dx; ecl.y += dy; ecl.ey += dy;
    // the pen: the same square nib as the scribble, starting about as thick as the letters' stems
    { const s = cfs * 0.15, rc = s * NIB_RC; mark = { s, rc, a: s / 2 - rc }; }
    // where the line starts: just after "create", sitting on its baseline — on the first scroll it sets off
    // straight to the right
    start = { x: wr.right - sr.left + dx + 0.2 * cfs, y: base - sr.top + dy - mark.s / 2 };
    heading = { x: 1, y: 0 };
    const cue = says.find((s) => s.cue);
    cue.el.style.left = `${Math.round((W - cue.el.offsetWidth) / 2 + (parseFloat(getComputedStyle(cue.el).marginLeft) ? -parseFloat(getComputedStyle(cue.el).marginLeft) : 0))}px`; cue.el.style.top = `${H - 86}px`; // centred (round 44: its negative margin had pulled it 14px left of the middle), a little up from the bottom
    const X = (x) => start.x + x * u;
    const PH = mob && !tab && W < 600, FX = PH ? 7.8 : FLOW_X; // (round 47, phones: more room between "yet." and the poster, so the line never turns back)
    follow = PH ? W + w * 1.5 : Math.max(W * 0.72, start.x + 2); // (phones: the pen runs just past the right edge — at every rest the scene is complete)
    layGiants(gut);
    layHead(gut, X(FX), mob && !tab ? 70 : 88);

    // the line, drawn by the pen: sideways through the story, then (after the last loop) down the diagonal through
    // one screen per group of capabilities, then the buzzwords, and straight down out of the story
    const mn = Math.min(W, H), navB = mob && !tab ? 70 : 88, mg = mob && !tab ? 16 : Math.max(28, W * 0.045);
    const beta = clamp(Math.atan2(H, W), 0.42, 0.95), Lc = Math.hypot(W, H) * 0.6;
    const aw = W - mg * 2, ah = H - navB - mg;
    // the two screens after the basket: one screen each (the contact may be taller on a small phone); their boxes'
    // places decide where the line writes its flourishes
    const narrow = (W < 1000 && !low) || tab;
    [scrCl, scrEnd].forEach((el) => { el.style.width = `${W}px`; el.style.minHeight = `${H}px`; });
    const layout = {
      cS: relRect($('.scene__side', scrCl), scrCl), cB: relRect($('.clients__box', scrCl), scrCl),
      eS: relRect($('.scene__side', scrEnd), scrEnd), eB: relRect($('.end__box', scrEnd), scrEnd),
      pad: Math.min(...['.clients__box', '.end__box'].map((q) => parseFloat(getComputedStyle($(q, screensEl)).paddingTop) || 24)),
      hC: Math.max(H, scrCl.offsetHeight), hE: Math.max(H, scrEnd.offsetHeight),
    };
    // the basket's size: her drawing (2000 × 1015) scaled so the bowl and its rims fill the screen
    // (phones: the whole bowl on screen, both walls in from the edges: rim to rim is ~1120 of her units)
    const kb = low ? Math.min(W - 120, H * 1.9) / 1120 : mob ? (W - (tab ? W * 0.12 : 24) - w) / 1120 : Math.min((H - navB - 24 - w * 1.2 - H * 0.08) / (BK.bot - BK.top), (W * 0.95) / (BK.r - BK.l));
    // phones: the bowl as deep as the tags need (kx = kb across, ky down), the tags packed bottom row first
    const mobPack = (kx, ky, some) => {
      const [h0x, h0y] = BASKET_LINE[0], apex = BASKET_LINE.findIndex(([x]) => x >= 703), cut = BASKET_LINE.findIndex(([x]) => x >= 1866);
      const B = BASKET_LINE.slice(apex, cut + 1).map(([x, y]) => [(x - h0x) * kx, (y - h0y) * ky]);
      const walls = (y) => { const xs = []; for (let i = 1; i < B.length; i++) { const [ax, ay] = B[i - 1], [bx, by] = B[i]; if ((ay - y) * (by - y) <= 0 && ay !== by) xs.push(ax + ((y - ay) / (by - ay)) * (bx - ax)); } return xs.length > 1 ? [Math.min(...xs), Math.max(...xs)] : null; };
      const inset = w / 2 + 4, bottom = (947 - h0y) * ky - inset, topLim = (439 - h0y) * ky + MP.th * 0.6;
      mctx.font = `400 ${MP.fs}px "DM Mono", ui-monospace, monospace`;
      const rnd = (() => { let a = 0x2545f491; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();
      // each tag lands a little tilted (now and then a steep one); its room in the row is its tilted width
      const left = BASKET.map(([, , , , col, t], i) => {
        const wd = mctx.measureText(t.toLowerCase()).width + t.length * MP.fs * 0.04 + MP.pad * 2;
        // (the tilt is kept small enough that a tag only just reaches into the rows beside it: no word is ever covered)
        const am = Math.min(15, (Math.asin(Math.min(1, (MP.th * 0.42) / wd)) * 180) / Math.PI), a = (rnd() < 0.5 ? -1 : 1) * am * (0.35 + rnd() * 0.65), ar = Math.abs(a) * Math.PI / 180;
        return { i, col, t, wd, a, eff: wd * Math.cos(ar) + MP.th * Math.sin(ar) };
      });
      const last = left.pop(); last.a = -4; last.eff = last.wd; // the black one lies on top
      const out = []; let y = bottom - MP.th / 2, row = 0;
      const queue = left.concat([last]);
      while (queue.length) {
        const a = walls(y - MP.th / 2), b = walls(y + MP.th / 2);
        if (!a || !b || y - MP.th / 2 < topLim) { if (!some) return null; if (queue.includes(last)) out.push({ i: last.i, x: (a ? (a[0] + a[1]) / 2 : out[out.length - 1].x), y, a: last.a, wd: last.wd }); return out; }
        const L = Math.max(a[0], b[0]) + inset, R = Math.min(a[1], b[1]) - inset, room = R - L;
        const pick = []; let used = 0;
        for (let j = 0; j < queue.length; j++) { const q = queue[j], g = pick.length ? 4 : 0; if (used + g + q.eff <= room) { pick.push(q); used += g + q.eff; queue.splice(j, 1); j--; } }
        if (!pick.length) return some ? out : null;
        let x = L + (room - used) * (0.25 + rnd() * 0.5);
        pick.forEach((q) => { out.push({ i: q.i, x: x + q.eff / 2, y: y + (rnd() - 0.5) * MP.th * 0.1, a: q.a, wd: q.wd }); x += q.eff + 4; });
        y -= MP.th * 1.06; row++;
      }
      return out;
    };
    let kyM = kb, packM = null;
    if (bm) {
      // (a short phone has less room: the tags get a little smaller until they all fit; if they still don't, as many as do)
      const kyMax = low ? (H - 60 - 22) / (947 - 356) : Math.max(kb, (H - navB - 40) / (947 - 300));
      const s0 = tab ? W / 440 : 1; // (tablets: the tags grow with the screen)
      for (const s of (low ? [1, 0.94, 0.88, 0.82, 0.76, 0.7] : [1, 0.94, 0.88, 0.82]).map((q) => q * s0)) {
        Object.assign(MP, { th: 20 * s, fs: 11 * s, pad: 8 * s });
        for (let ky = low ? kyMax : kb; ky <= kyMax + 1e-6; ky += 0.02) { packM = mobPack(kb, ky); kyM = ky; if (packM) break; }
        if (packM) break;
      }
      if (!packM) { kyM = kyMax; packM = mobPack(kb, kyMax, true) || []; }
    }
    const lineFor = () => {
      // every place the line passes through, in order (then ONE smooth curve through them all)
      const D = [[start.x, start.y]], marks = [], s0 = Math.min(W, H);
      const put = (q, kind) => { const a = D.length; q.forEach((p) => D.push(p)); if (kind) marks.push({ a, b: D.length - 1, kind }); };
      const b0 = (start.y - Y(0.5)) / u + 0.5;
      if (!PH) STORY(b0).forEach(([kind, q]) => put(q.map(([x, y]) => [X(x), Y(y)]), kind));
      else {
        // (round 47, phones: each sentence is one poster and the line is ONE gesture through it — in through the bold word,
        // a tall loop in the gap under the light line, down through the word's end and out at the right edge)
        put(STORY(b0)[0][1].filter(([x]) => x <= 1.6).map(([x, y]) => [X(x), Y(y)]));
        // (round 49: her drawings, 852 px wide; y is mapped through four of the type's lines: the light line's cap height and
        // its last baseline, the bold word's first x-height and its last baseline)
        const REF = {
          launch: { y: [605, 775, 1000, 1275], q: [[-60, 1000], [0, 985], [150, 950], [300, 937], [435, 935], [600, 935], [720, 925], [790, 880], [805, 780], [790, 690], [740, 640], [670, 632], [590, 665], [510, 740], [460, 830], [438, 920], [445, 990], [490, 1060], [560, 1130], [640, 1210], [730, 1280], [852, 1338], [960, 1365]] },
          push: { y: [605, 775, 965, 1290], q: [[-60, 1040], [0, 1015], [200, 955], [400, 862], [550, 770], [640, 712], [700, 688], [740, 700], [758, 745], [755, 810], [730, 890], [705, 970], [665, 1060], [615, 1150], [565, 1235], [530, 1300], [545, 1352], [600, 1372], [700, 1358], [852, 1310], [960, 1278]] },
          yet: { y: [605, 775, 1000, 1200], q: [[-60, 1150], [0, 1135], [200, 1098], [400, 1066], [560, 1052], [700, 1062], [852, 1098], [960, 1130]] }, // (round 58: one calm wave through "For now.", no loop) // (no drawing of hers: in her language)
        };
        const LS = [[-0.6, 0.0], [0.1, 0.18], [0.5, 0.7], [0.3, 1.1], [-0.15, 1.05], [-0.33, 0.62], [-0.18, 0.2], [0.12, 0.02], [0.55, -0.015], [0.95, 0.0]];
        giants.forEach((g, i) => {
          const cx0 = X(STOPS_M[i]) - follow;
          if (!g.ph) { // (yet: round 47's gesture — in through "ye", up into a round loop over "t.", down across it and out along the foot)
            const L = parseFloat(g.l2.style.left), T = parseFloat(g.l2.style.top);
            const ch = g.ch.filter((c) => c.offsetWidth > 0).map((c) => ({ y: T + c.offsetTop, h: c.offsetHeight }));
            const lh = ch[0].h, y1 = ch[0].y + lh * 0.58, zt = parseFloat(g.l1.style.top) + g.l1.offsetHeight * 0.22, S = (x, y) => [cx0 + x * W, y];
            const base = y1 - lh * 0.42, wd = W * 0.27, h = clamp((base - zt) / 1.1, W * 0.2, wd * 1.2), cx = 0.64 * W;
            put([S(-0.14, y1 + lh * 0.32), S(0.06, y1 + lh * 0.14), S(0.3, y1 - lh * 0.02), S(0.55, y1 + lh * 0.04), S(0.8, y1 + lh * 0.26), S(1.05, y1 + lh * 0.5), S(1.2, y1 + lh * 0.6)]); // (round 58: no loop over "now." — one calm wave through it, her call)
            return;
          }
          const R = REF[g.kind], A = g.ph, Y4 = [A.capT, A.b12, A.xt, A.bb];
          const my = (y) => { const r = R.y; if (y <= r[0] || y >= r[3]) { const k = (Y4[3] - Y4[0]) / (r[3] - r[0]); return y <= r[0] ? Y4[0] + (y - r[0]) * k : Y4[3] + (y - r[3]) * k; }
            const j = y < r[1] ? 0 : y < r[2] ? 1 : 2; return Y4[j] + (y - r[j]) * (Y4[j + 1] - Y4[j]) / (r[j + 1] - r[j]); };
          const q = R.q.map(([x, y]) => [cx0 + (x / 852) * W, my(y)]);
          put(q, 'loop');
        });
      }
      // the three loops, all on one screen: its left edge at flowX
      let offA = 0, offB = 0; const iF = D.length, tall = W < H, fy0 = tall ? lineLimit : 0, fsx = W / (tall ? 375 : 1280), fsy = tall ? (H - lineLimit - 24) / 580 : H / 800;
      flowX = X(FX);
      const FL3 = FLOW3(tall, mob && W < 600), fp = ([fx, fy]) => FL3.scr ? [flowX + fx * W, fy * H] : [flowX + fx * W, hb.y0 + (PH && fy > 1 ? hb.h + (fy - 1) * 520 * H / 1846 : fy * hb.h)]; // (round 49, phones: under the word, her poster's own spacing)
      if (!PH) { if (!FL3.scr) { const [x0, y0] = fp(FL3.main[0]), [x1, y1] = fp(FL3.main[1]); put([[x0 - (x1 - x0) * 0.9, y0 - (y1 - y0) * 0.9]]); } } else { const a = D[D.length - 1], [x0, y0] = fp(FL3.main[0]); put([[(a[0] + x0) / 2, (a[1] + y0) / 2 + H * 0.03]]); } // (round 45: the line comes in on the line of its first stretch, off the left edge — no curl where it turns into the poster)
      FL3.main.forEach((q) => { if (q[2] === 'off') offA = D.length; if (q[2] === 'on') offB = D.length; put([fp(q)], q[2] === 'next' ? 'next' : null); });
      ribbonsW = FL3.ribbons.map((r) => ({ ...r, P: r.seg != null ? null : smoothPath(r.p.map(fp), w, 3, Math.max(12, Math.min(W, H) * 0.02)) }));
      // VERSION E round 7 — no basket: the capabilities run on the strands through the poster; from there the line goes
      // straight on, down the diagonal, to the clients
      const iA0 = D.length - 1, iCut = iA0, iDone = iA0, bvX = flowX, bvY = 0, lv = null;
      const Ex = D[D.length - 1], Ep = D[D.length - 2];
      // the logos' screen: down and to the right of the basket's, so the camera (and the line) go on the diagonal
      const lay = layout;
      const off = (r, o) => ({ l: r.l + o.x, t: r.t + o.y, r: r.r + o.x, b: r.b + o.y });
      // where the line comes down beside the logos (desktop: the gap between title and box; narrow: the box's right edge)
      const gx1r = narrow ? lay.cB.r - lay.pad * 0.2 : (lay.cS.r + lay.cB.l) / 2;
      const lh = s0 * (narrow ? 0.2 : 0.15), lwd = s0 * (narrow ? 0.24 : 0.19);
      const c1y = bvY + H, entry = c1y + Math.max(lay.cB.t - lh * 2.2, navB * 0.6);
      const c1 = { x: Ex[0] + (entry - Ex[1]) * (narrow ? 0.55 : 0.8) - gx1r, y: c1y };
      const c2 = { x: c1.x, y: c1.y + layout.hC }; // the contact: straight below the logos
      const cB = off(lay.cB, c1), gx1 = c1.x + gx1r;
      // a small flourish on the box's corner (desktop: top-left, bulging right; narrow: top-right, bulging left): a loop
      // written going down, placed so the middle of its stroke just reaches over the corner, onto the box's margin
      const fitLoop = (cx, dir, depth, want, y0, ang) => {
        let lo = y0 - H, hi = y0 + H * 0.3;
        for (let k = 0; k < 28; k++) {
          const mid = (lo + hi) / 2, S = bspline(throughK(loopK(cx, mid, ang, lh, lwd, dir)), 4);
          let d = -Infinity; S.forEach((q) => { d = Math.max(d, depth(q)); });
          if (d > want) hi = mid; else lo = mid;
        }
        return lo;
      };
      const d1 = narrow ? (q) => Math.min(cB.r - q.x, q.y - cB.t) : (q) => Math.min(q.x - cB.l, q.y - cB.t);
      const dir1 = narrow ? 1 : -1, an1 = Math.PI / 2 - 0.12, ca = Math.cos(an1), sa = Math.sin(an1);
      const L1 = loopK(gx1, fitLoop(gx1, dir1, d1, lay.pad * 0.7, cB.t, an1), an1, lh, lwd, dir1);
      const cub = (p0, p1, p2, p3, step) => {
        const ln = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) + Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) + Math.hypot(p3[0] - p2[0], p3[1] - p2[1]);
        const n = Math.max(2, Math.round(ln / step));
        for (let k = 1; k <= n; k++) { const t = k / n, m = 1 - t; D.push([0, 1].map((j) => m * m * m * p0[j] + 3 * m * m * t * p1[j] + 3 * m * t * t * p2[j] + t * t * t * p3[j])); }
      };
      // from the basket (going right) ONE long soft curve that turns down into the loop
      const ap = [L1[0][0] - ca * lwd * 0.8, L1[0][1] - sa * lwd * 0.8], ex = Ex[0] - Ep[0], ey = Ex[1] - Ep[1], el = Math.hypot(ex, ey) || 1;
      const dl = Math.hypot(ap[0] - Ex[0], ap[1] - Ex[1]);
      cub(Ex, [Ex[0] + (ex / el) * dl * 0.4, Ex[1] + (ey / el) * dl * 0.4], [ap[0] - ca * dl * 0.4, ap[1] - sa * dl * 0.4], ap, u * 0.12);
      L1.forEach((q) => D.push(q));
      const le = L1[L1.length - 1], lq = L1[L1.length - 2], lx = le[0] - lq[0], ly = le[1] - lq[1], ll = Math.hypot(lx, ly) || 1;
      let iLog;
      if (!narrow) {
        // on down the gap in one calm curve, turning right under the box, then a zigzag (round turns, no letter) on down to
        // the right into the contact's top, ending off the right side of the screen above its title — never on the text
        const B1 = [gx1 + s0 * 0.035, cB.b + s0 * 0.07], bl = Math.hypot(B1[0] - le[0], B1[1] - le[1]);
        cub(le, [le[0] + (lx / ll) * bl * 0.3, le[1] + (ly / ll) * bl * 0.3], [B1[0] - s0 * 0.03, B1[1] - bl * 0.3], B1, u * 0.12);
        iLog = D.length - 1;
        // (it drops quickly into the contact's top, then runs right in the band above its form and title, in view)
        const A = s0 * 0.05, n = 5, top = Math.min(lay.eS.t, lay.eB.t);
        const y0 = clamp(navB + w * 0.9, 0, top - w * 1.2), y1 = clamp(lay.eS.t - w * 1.1 - A, y0, H * 0.5);
        const Z0 = [B1[0] + s0 * 0.07, c2.y + y0], Z1 = [c2.x + W + w * 4, c2.y + y1];
        const zx = Z1[0] - Z0[0], zz = Z1[1] - Z0[1], zl = Math.hypot(zx, zz), ux = zx / zl, uy = zz / zl;
        for (let k = 0; k <= n; k++) {
          const f = k / n, sg = k === 0 || k === n ? 0 : k % 2 ? 1 : -1;
          const am = A * Math.min(1, f * 3); // (calm where it passes over the form)
          D.push([Z0[0] + zx * f - uy * am * sg, Z0[1] + zz * f + ux * am * sg]);
        }
      } else {
        // narrow screens: no gap beside the box — after its loop the line sweeps out to the right, off the screen
        // (and on, out of sight, to the contact)
        const p1 = [le[0] + w * 1.2, le[1] + lwd * 0.6], p2 = [c1.x + W + w * 3, le[1] + lwd * 1.6];
        cub(le, [le[0] + (lx / ll) * w, le[1] + (ly / ll) * w], [p1[0] - w * 0.6, p1[1] - w * 0.3], p1, u * 0.12);
        iLog = D.length - 1;
        cub(p1, [p1[0], p1[1] + w * 2], [p2[0] - W * 0.3, p2[1]], p2, u * 0.12);
        cub(p2, [p2[0] + w * 2, p2[1]], [p2[0] + w * 2, p2[1] + H * 0.2], [p2[0] + w * 2, c2.y + H * 0.2], u * 0.2);
      }
      // ONE smooth stroke through all of it, a point every 3px; idx(i) = the point where it passes D[i]
      const P = smoothPath(D, w, 3, Math.max(12, Math.min(W, H) * 0.016));
      const idx = (i) => { let lo = 0, hi = P.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (P[m].u < i - 1e-6) lo = m + 1; else hi = m; } return lo; };
      const lp = [], hot = [], next = [];
      marks.forEach((m) => { const r = { from: idx(m.a), to: idx(m.b) }; lp.push(r); if (m.kind === 'hot') hot.push(r); if (m.kind === 'next') next.push(r.from); });
      const hEnd = idx(iA0);
      const bI = hEnd;
      // the basket is done when the line, after its two loops, has run off the right of the screen
      let done = idx(iDone); // (round 12: the poster's screen is done where its scribble ends)
      let cDone = idx(iLog); while (cDone < P.length - 1 && P[cDone].y < c2.y + w) cDone++;
      const wall = idx(iCut);
      const bv = { x: bvX, y: bvY };
      return { pts: P, offA: idx(offA), offB: idx(offB), lp, hot, next, hEnd, fl: idx(iF), basket: { l: hEnd, b: bI, r: done, done, wall, kb, kyM, packM, v: bv, vc: bv.x + W / 2 }, c1, c2, cDone, lv, lDone: idx(iDone) };
    };
    let built = lineFor();
    // keep the story's line below the caption place: if any part rises into it, lower the story (start stays put)
    {
      let lo = Infinity, hi = -Infinity;
      for (let i = 0; i < built.fl; i++) { const p = built.pts[i]; if (p.x > start.x + u * 0.3) { lo = Math.min(lo, p.y); hi = Math.max(hi, p.y); } }
      shift = PH ? 0 : clamp(lineLimit + w / 2 - lo, 0, Math.max(0, H - 14 - w / 2 - hi));
      if (shift > 0.5) built = lineFor();
    }
    pts = built.pts;
    scrCl.style.left = `${built.c1.x}px`; scrCl.style.top = `${built.c1.y}px`;
    scrEnd.style.left = `${built.c2.x}px`; scrEnd.style.top = `${built.c2.y}px`; endY = built.c2.y;
    { let mxx = -Infinity, ln = 0, myy = -Infinity; pts.forEach((p, i) => { if (i) ln += Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y); p.len = ln; mxx = Math.max(mxx, p.x); p.mx = mxx; myy = Math.max(myy, p.y); }); worldH = myy + H; }
    // the pen: a marker with a square tip — it starts about as thick as the letters' stems and grows gently to the
    // line's size over the first stretch, then stays even (only the held tip makes it a touch wider one way)
    nibA = pts.map(() => (w / 2) * 1.04); // one marker from the very first stroke: no thicker opening
    // one even marker, held steady (her lime reference): only a very slight, slow fullness on the way down, read over
    // several widths so it never swells or trembles (the words at the start keep their full width)
    // the square-tip marker, held at one angle (like a chisel/brush pen): broad where the stroke runs across the tip,
    // narrow where it runs along it — so the line swells and thins as it turns, smoothly, like her references.
    // (Going right it is the line's normal width, so the words inside fit.)
    { const PHI = (-38 * Math.PI) / 180, LO = 0.42, n = pts.length - 1, fh = LO + (1 - LO) * Math.abs(Math.sin(PHI)), f = new Float32Array(n + 1), r = 3;
      for (let k = 0; k <= n; k++) { const p = pts[Math.max(0, k - r)], q = pts[Math.min(n, k + r)]; f[k] = (LO + (1 - LO) * Math.abs(Math.sin(Math.atan2(q.y - p.y, q.x - p.x) - PHI))) / fh; }
      const R = Math.max(3, Math.round(Math.min(W, H) * 0.1 / 3)), g = new Float32Array(n + 1), wt = []; for (let j = -R; j <= R; j++) wt.push(Math.exp(-((j / R) ** 2) * 4.5));
      for (let k = 0; k <= n; k++) { let sm = 0, c = 0; for (let j = -R; j <= R; j++) { const i = Math.min(n, Math.max(0, k + j)); sm += f[i] * wt[j + R]; c += wt[j + R]; } g[k] = sm / c; }
      nibA = nibA.map((a, i) => a * Math.max(g[i], 0.97 * (1 - smoother(clamp((pts[i].len - u * 1.1) / (u * 0.5), 0, 1))))); } // (the opening words always fit)
    { const g = gauss(nibA, Math.max(2, Math.min(W, H) * 0.03 / 3)); nibA = Array.from(g); }
    { // (round 53: in the flow the line grows big — like her river — and goes back to its size once out of sight)
      const K = 1.12; // (round 58: a marker like the rest of the site, a touch bolder — not a snake)
      let i0 = built.fl; while (i0 < pts.length - 1 && pts[i0].x < flowX - W * 0.02) i0++;
      const L0 = pts[i0].len, Lo = pts[Math.min(pts.length - 1, built.offA)].len, ramp = W * 0.25;
      nibA = nibA.map((a, i) => { const l = pts[i].len, f = smoother(clamp((l - L0) / ramp, 0, 1)) * (1 - smoother(clamp((pts[i].y - H * 0.95) / (H * 0.3), 0, 1))); return a * (1 + (K - 1) * f); }); } // (round 56: big on the poster, both passes; its size again below it)
    hulls = quadsOf(pts, nibA); hullsW = quadsOf(pts, nibA.map((a) => a + 2.5)); // (hullsW: a little wider, to paint the colour with)
    iFull = Math.max(2, pts.findIndex((p) => p.len >= u * 0.36)); // from here on the marker is one even width
    // colour: by place along the story, then one colour per screen (changing only off screen), and ink for the end
    const bk = built.basket;
    worldW = Math.max(...pts.map((p) => p.x)) + W;
    track.style.width = `${worldW}px`;
    words.setAttribute('width', worldW); words.setAttribute('height', worldH); words.style.height = `${worldH}px`;
    words.setAttribute('viewBox', `0 0 ${worldW} ${worldH}`);

    // scroll: the line costs as on the line site (loops cheaper than calm stretches); the diagonal reads quicker
    D = 2;
    const inLoop = new Uint8Array(pts.length);
    built.lp.forEach((r) => { for (let i = r.from; i <= r.to; i++) inLoop[i] = 1; });
    cost = [0];
    const pA0 = (() => { let a = built.fl; while (a < pts.length - 1 && pts[a].x < flowX) a++; return a; })();
    const slow = (x, i) => (i > built.offA && i < built.offB ? 0.02 : i >= pA0 && (i < built.offA || pts[i].y < H * 1.05) ? 0.2 : i > built.cDone - 40 ? 1.1 : i > built.hEnd ? 0.45 : i >= built.fl ? 1.2 : x > X(5.9) ? 1.3 : 1);
    // (the pace eases from one stretch into the next: the pen never suddenly speeds up or slows down)
    const pace = gauss(pts.map((p, i) => (inLoop[i] ? SCROLL.loop : SCROLL.calm) * slow(p.mx, i)), (u * 0.16) / 3);
    for (let i = 1; i < pts.length; i++) cost.push(cost[i - 1] + (pts[i].len - pts[i - 1].len) * pace[i]);
    travel = cost[cost.length - 1];
    E = 0;
    section.style.height = `${D + travel + E + H}px`;

    // words on the line
    const fsLine = Math.max(9.5, w * 0.56).toFixed(1);
    online.forEach((o) => {
      const a = pts.findIndex((p) => p.x >= X(o.from));
      let b = a; while (b < pts.length - 1 && pts[b + 1].x <= X(o.to) && pts[b + 1].x > pts[b].x - 1) b++;
      o.path.setAttribute('d', polyD(pts.slice(a, b + 1)));
      o.text.setAttribute('font-size', fsLine);
      o.tp.setAttribute('startOffset', (w * 0.9).toFixed(1));
      o.text.style.fill = '#fff';
      o.at = a + 8;
      o.len = o.text.getComputedTextLength();
    });
    loops = []; rides.forEach((r) => r.text.remove());
    // where the camera comes to rest for them: the pen runs on to the right side of the screen, all three in view
    let iE = built.offB; while (iE < pts.length - 1 && pts[iE].x > flowX + W) iE++; while (iE < pts.length - 1 && pts[iE].x < flowX + W + w * 2 && pts[iE].y < H + w * 2) iE++; // (round 62: the second pass starts off the right edge) // (round 8: the second 3D scribble has left the poster) // (round 7: the line and its strands have run off the right: the poster is complete) // (the line has run on to the right edge)
    if (bk.done <= iE + 2) bk.done = Math.min(pts.length - 1, iE + 3); // (round 7: the poster's screen is where the basket was: the camera holds there, then goes on to the clients)
    { let a = built.fl; while (a < iE && pts[a].x < flowX) a++; posterA = a; posterE = iE; }
    flow0 = X(PH ? STOPS_M[STOPS_M.length - 1] : STOPS[STOPS.length - 1]); flow1 = pts[iE].mx; flowP = flow1 - flowX;
    { const i0 = pts.findIndex((p) => p.mx >= flow0); flowL0 = pts[i0].len; let i6 = built.fl; while (i6 < pts.length - 1 && pts[i6].x < flowX + W * 0.55) i6++; flowL1 = Math.max(flowL0 + 1, pts[i6].len); flowC0 = flow0 - follow; } // the camera's ride to them
    // the line's colours: black through the story, then one brand colour per loop, its word included
    { const at = (i) => pts[clamp(i, 0, pts.length - 1)].len, h = u * 0.16, f0 = at((() => { let i = built.fl; while (i < pts.length - 1 && pts[i].x < flowX + W * 0.02) i++; return i; })()); // (round 55: white only once on the poster's own screen) // (round 46: the colour starts where the poster's screen does — the line comes in from off its left edge)
      const n1 = at(built.next[0]), n2 = at(built.next[1]);
      // long, soft passages: every color is already on its way to the next one
      // on the blue screen: lavender → pink → orange; then, on the way down to the basket, back through pink and violet to blue;
      // and once past the clients, cream (the billboard's line)
      const e = at(iE), back = e + h * 11, on = at(built.offB), off = at(built.offA), run = (F) => [[f0 + h * 1.1, F.a], [Math.max(n1 + h * 2, off), F.a], [on, F.v], [on + h * 2.2, F.v], [Math.min(on + h * 7, n2 - h * 1.6), F.b], [n2 - h * 1.4, F.b], [n2 + h * 2.2, F.c], [e + h * 1.6, F.c]];
      const cr0 = pts[built.cDone].len + h, cr1 = cr0 + h * 6, held = Math.max(e + h * 1.6, cr0 - h * 5);
      const col = ramp([[0, C.ink], [f0, C.ink], ...run(FHUE), [held, FHUE.c], [held + h * 4.5, C.blue], [Math.max(held + h * 4.5 + 1, cr0), C.blue], [Math.max(held + h * 4.5 + 2, cr0 + h * 2.2), '#b8a9dc'], [Math.max(held + h * 4.5 + 3, cr0 + h * 4.6), '#bdb1e6']]);
      colors = pts.map((p) => col(p.len));
      if (lac) {
        // each color leans a little towards a close neighbor over the curve of the body (the palette itself, never brighter)
        const c2 = ramp([[0, C.ink], [f0, C.ink], ...run(FTINT), [held, FTINT.c], [held + h * 4.5, '#93c3e8'], [Math.max(held + h * 4.5 + 1, cr0), '#93c3e8'], [Math.max(held + h * 4.5 + 2, cr0 + h * 2.2), '#e2daf2'], [Math.max(held + h * 4.5 + 3, cr0 + h * 4.6), '#e2dcf5']]);
        const rgb = (s) => (s[0] === '#' ? [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255) : s.match(/[\d.]+/g).slice(0, 3).map((v) => v / 255));
        // how much of an object the line is: flat next to the logo, lifting slightly through the story, full once it flows
        const depth = pts.map(() => 0); // (round 62: no 3D anywhere — one flat marker)
        lac.setLine({ pts, half: nibA, col: colors.map(rgb), col2: colors.map(rgb), depth, w, u }); void c2; // (round 62: one flat colour across the stroke — no tube shading)
      } }

    // the capabilities: coloured tags that fall into the basket (see layPills)
    basketEl.style.display = 'none'; layLanes(built, iE);

    says.forEach((s) => { if (!s.cue) s.ax = X(s.x); });

    // stops: one per caption, loop and screen — each scroll gesture glides to the next one (see initScroll)
    const top = section.getBoundingClientRect().top + scrollY;
    const at = (mx) => { const i = pts.findIndex((p) => p.mx >= mx); return top + D + cost[i < 0 ? cost.length - 1 : i]; };
    const list = [top, top + D + travel, ...(mob ? STOPS_M : STOPS).map((x) => at(X(x))), ...online.map((o) => at(X(o.from) + w * 0.9 + o.len + w * 2.2))];
    list.push(top + D + cost[iE]); // the three loops, one gesture: drawn and their words written
    list.push(top + D + cost[bk.done]);                      // the basket is drawn (and its tags fall in)
    list.push(top + D + cost[built.cDone]);                  // the logos (the line has passed their screen)
    list.sort((a, b) => a - b);
    stops = list.filter((v, i) => !i || v - list[i - 1] > H * 0.06);
    marks = { lastLoop: -1e9, flow: top + D + cost[iE], end: top + D + travel, basket: top + D + cost[bk.done] };
    // the camera: sideways with the pen through the story; from the last loop on it rests on each screen in turn
    camKeys = [{ L: pts[iE].len, v: null }, { L: pts[bk.done].len, v: bk.v }, ...(built.lv ? [{ L: pts[built.lDone].len, v: built.lv, follow: true }] : []), { L: pts[built.cDone].len, v: built.c1 },
      { L: pts[pts.length - 1].len, v: { x: built.c2.x, y: built.c2.y + layout.hE - H } }];

    // the camera's whole ride as one smooth track along the line (it used to follow the pen's furthest point, which
    // stands still in every loop and then runs on). It is exact where the screens rest.
    camX = null;
    { const raw = pts.map((p) => camAt(p.len)), hold = [0, ...camKeys.filter((c) => !c.follow).map((c) => c.L)], sm = u * 0.2;
      const sg = pts.map((p) => Math.min(sm, ...hold.map((L) => Math.abs(p.len - L) / 2.5)) / 3);
      const gx = gauss(raw.map((c) => c.x), sg), gy = gauss(raw.map((c) => c.y), sg); camYs = gy; camX = gx; }

    // captions slide with the line, like a horizontally sticky title: each one comes in from the right as the
    // camera moves, rests in the caption place for all the stops of its scene, then slides out to the left
    const pens = [...(mob ? STOPS_M : STOPS).map((x) => X(x)), ...online.map((o) => X(o.from) + w * 0.9 + o.len + w * 2.2), pts[iE].mx].sort((a, b) => a - b);
    const camOf = (mx) => { const i = pts.findIndex((p) => p.mx >= mx); return camX[i < 0 ? pts.length - 1 : i]; };
    const caps = says.filter((c) => !c.cue);
    caps.forEach((c, i) => {
      const next = caps[i + 1] ? caps[i + 1].ax : Infinity;
      const mine = pens.filter((m) => m >= c.ax && m < next);
      const m1 = mine.length ? mine[0] : c.ax + W * 0.6;
      c.c1 = camOf(m1); c.c2 = camOf(mine.length ? mine[mine.length - 1] : m1);
    });
    onScroll(true);
  }
  let stops = [], marks = {};

  let lastDrawn = ''; // what the canvas shows now: when nothing has moved, the frame skips the redraw (saves phone battery)
  let T = 0, curL = 0, det = 0, pT = 0, pS = 0, pP = 0, driven = null, pC = { x: 0, y: 0 }, cam = 0, camY = 0, last = performance.now(), visible = true, raf = 0, intro = reduced ? 9 : 0;
  // at the start the pen may run further right before the camera moves, so the logo stays in view at the
  // first stop; over the first screen the follow point eases back to the line site's 72%
  const followAt = (mx) => (mx > flow0 ? lerp(follow, flowP, smoother(clamp((mx - flow0) / (flow1 - flow0), 0, 1))) : lerp(Math.max(W * 0.9, follow), follow, smoother(clamp((mx - start.x) / (u * 1.4), 0, 1))));
  // (into the three loops it rides by the length drawn, not by how far right the pen is: one even move, no stops in the loops)
  const camFor = (head) => { const i = Math.floor(head), mx = pts[i].mx; if (mx >= flow0) { const L = lerp(pts[i].len, pts[Math.min(i + 1, pts.length - 1)].len, head - i); return lerp(flowC0, flowX, smoother(clamp((L - flowL0) / (flowL1 - flowL0), 0, 1))); } return clamp(mx - followAt(mx), 0, Math.max(0, worldW - W)); };

  function onScroll(instant) {
    if (!pts.length) return;
    const y = scrollY, exact = driven != null && Math.abs(y - driven) < 1.6 ? driven - y : 0; if (!exact) driven = null;
    pT = clamp(exact - section.getBoundingClientRect().top, 0, D + travel + E);
    if (instant === true) { pS = pT; pP = pT; place(); const c = camAt(curL); cam = c.x; camY = c.y; pC = c; }
  }
  // one smoothed scroll position drives both stages, so the circle hands over to the line without a pause
  function place() {
    det = clamp(pS / D, 0, 1);
    curL = lenAtCost(clamp(pS - D, 0, travel));
  }

  /* drawing: 1) the SHAPE of the line on an offscreen canvas — the Moveo square, standing straight, dragged along
   * the path (as on the scribble site): straight moves are as wide as its side, diagonals as wide as its diagonal;
   * 2) its COLOUR painted only inside that shape, run by run, so later parts sit over earlier ones. Flat. */
  function render(head) {
    if (lac) {
      lac.render({ W, H, dpr, cam, camY, head: head < 0.5 ? 0 : head, light, show: light.show, sq: squeeze, cut });
      clip.setAttribute('width', head < 0.5 ? 0 : Math.max(0, pts[Math.floor(head)].mx));
      return;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // the logo's scribble (no icon in the logo now: nothing to draw)
    const drawn = reduced ? 1 : smoother(clamp((intro - 0.35) / 1.9, 0, 1));
    ctx.fillStyle = C.ink; ctx.strokeStyle = C.ink;
    if (drawn > 0 && mark.pts) drawMark(ctx, mark, drawn, cam);
    if (head < 0.5) { clip.setAttribute('width', 0); return; }

    const end = Math.floor(head);

    // 1) the line's shape (both ends cut sharp), 2) its colour painted only inside the shape, run by run
    oc.setTransform(1, 0, 0, 1, 0, 0);
    oc.clearRect(0, 0, off.width, off.height);
    oc.setTransform(dpr, 0, 0, dpr, 0, -camY * dpr);
    oc.globalCompositeOperation = 'source-over';
    oc.fillStyle = '#000'; oc.strokeStyle = '#000';
    const x0 = cam - w * 2, x1 = cam + W + w * 2;
    oc.beginPath(); quadsTo(oc, pts, hulls, 0, head, cam, x0, x1); oc.fill();

    // the colour, a little wider than the stroke and only inside it: every stretch of one colour in one go, each
    // running a touch into the next, which covers it (so there is never a seam)
    oc.globalCompositeOperation = 'source-atop';
    for (let k = 0; k <= end;) {
      let e = k + 1; while (e <= end && colors[e] === colors[k]) e++;
      oc.fillStyle = colors[k]; oc.beginPath();
      quadsTo(oc, pts, hullsW, k, Math.min(pts.length - 1, e + 1), cam, x0, x1);
      oc.fill(); k = e;
    }
    oc.globalCompositeOperation = 'source-over';
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(off, 0, 0);
    clip.setAttribute('width', Math.max(0, pts[end].mx));
  }

  // where the camera is for an amount of line drawn: sideways with the pen through the story; from the last loop on
  // it moves on the diagonal to each screen and rests there (it gets there a little before the screen is finished)
  const camAt = (L) => {
    if (camX) { const h = indexAt(pts, L), n = pts.length - 1, i = Math.min(n, Math.floor(h)), f = h - i;
      // (a cubic B-spline over the track: its speed changes continuously too, also between two points)
      const b0 = (1 - f) ** 3 / 6, b1 = (3 * f * f * f - 6 * f * f + 4) / 6, b3 = (f * f * f) / 6, b2 = 1 - b0 - b1 - b3, v = (T) => b0 * T[Math.max(0, i - 1)] + b1 * T[i] + b2 * T[Math.min(n, i + 1)] + b3 * T[Math.min(n, i + 2)];
      return { x: v(camX), y: v(camYs) }; }
    const k0 = camKeys[0];
    if (!k0 || L <= k0.L) return { x: camFor(indexAt(pts, L)), y: 0 };
    let k = 1; while (k < camKeys.length - 1 && L > camKeys[k].L) k++;
    const A = camKeys[k - 1], B = camKeys[k], f = smoother(clamp((L - A.L) / ((B.L - A.L) * 0.62), 0, 1));
    if (A.follow) {
      // (phones, after the loops: the camera keeps the pen in the middle of the screen, then settles on the logos)
      const p = pts[Math.floor(indexAt(pts, L))], g = smoother(clamp((L - A.L) / (B.L - A.L), 0, 1)) ** 2;
      return { x: lerp(p.x - W / 2, B.v.x, g), y: lerp(p.y - H / 2, B.v.y, g) };
    }
    const a = A.v || { x: camFor(indexAt(pts, A.L)), y: 0 };
    return { x: lerp(a.x, B.v.x, f), y: lerp(a.y, B.v.y, f) };
  };

  function frame(now) {
    if (!pts.length) { last = now; raf = RAF(frame); return; }
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (intro < 9) intro += dt * (det > 0 ? 5 : 1); // scrolling early? the hand finishes the scribble quickly first
    if (!reduced) T += dt;
    onScroll(); // read the scroll position every frame too, so the story follows even where scroll events don't reach us
    // the line follows the page a moment later, softly — worked out exactly for the time that passed, so an uneven
    // frame never shows as a jolt. The camera is read straight from its track: line and camera always move as one.
    if (reduced || dt <= 0) { if (reduced) pS = pT; } else { const q = 7.7, sl = (pT - pP) / dt; pS = pT - sl / q + (pS - pP + sl / q) * Math.exp(-q * dt); }
    pP = pT;
    if (Math.abs(pT - pS) < 0.004) pS = pT;
    place();
    const head = indexAt(pts, curL);
    const ct = camAt(curL);
    if (reduced) { cam = ct.x; camY = ct.y; } else if (dt > 0) {
      // (the same exact softness for the camera, so a move to the next screen starts and lands gently)
      const q = 7.7, e = Math.exp(-q * dt), sx = (ct.x - pC.x) / dt / q, sy = (ct.y - pC.y) / dt / q;
      cam = ct.x - sx + (cam - pC.x + sx) * e; camY = ct.y - sy + (camY - pC.y + sy) * e;
    }
    pC = ct;
    if (Math.abs(ct.x - cam) < 0.01) cam = ct.x;
    if (Math.abs(ct.y - camY) < 0.01) camY = ct.y;
    // from the last loop on, the wall's colour stains come in
    const dg = camKeys.length > 1 ? clamp((curL - camKeys[0].L) / ((camKeys[1].L - camKeys[0].L) * 0.6), 0, 1) : 0;
    hazeV = smoother(dg);
    { // the billboards' opacity: the blue field while the camera is on the loops, the poster once it reaches the contact
      // (round 54: the shift — as the camera reaches the poster our blue sweeps over the whole screen from the bottom left,
      // where the line comes in; it fades again as the camera goes on down to the clients)
      const rIn = fhShift, oOut = 1 - smoother(c01((camY - H * 0.12) / (H * 0.55)));
      const fv = rIn * oOut, R = Math.hypot(W, H) * 0.62 * rIn;
      const ev = Math.max(rIn > 0 ? 1 - oOut : 0, smoother(clamp((camY - (endY - H * 0.85)) / (H * 0.65), 0, 1))), key = `${rIn.toFixed(3)}|${oOut.toFixed(3)}|${ev.toFixed(3)}`;
      if (key !== scKey) { scKey = key; scFlow.style.opacity = rIn > 0 ? oOut.toFixed(3) : '0'; scFlow.style.clipPath = rIn < 1 ? `circle(${R.toFixed(1)}px at 50% 40%)` : 'none'; scEnd.style.opacity = ev.toFixed(3); giantBg.style.opacity = (1 - ev).toFixed(3);
        const gm = rIn > 0 ? `radial-gradient(circle at 50% 40%, rgba(0,0,0,${(1 - oOut).toFixed(3)}) ${R.toFixed(1)}px, #000 ${(R + 1).toFixed(1)}px)` : 'none'; giantBg.style.webkitMaskImage = gm; giantBg.style.maskImage = gm; document.body.classList.toggle('on-blue', fv > 0.5); document.body.classList.toggle('on-end', ev > 0.5); }
    }
    track.style.transform = `translate3d(${-cam}px,${-camY}px,0)`;
    screensEl.style.transform = `translate3d(${-cam}px,${-camY}px,0)`;
    logoLayer.style.transform = `translate3d(${-cam}px,${-camY}px,0)`;
    moveGiants(head, dt);
    document.body.classList.toggle('at-logo', cam < W * 0.25 && camY < 1); // the nav logo appears once the big one starts to leave

    // captions move exactly with the camera, and rest in the caption place through their own scene
    const capFade = 1 - smoother(clamp(dg * 1.6, 0, 1));
    says.forEach((s) => {
      if (s.cue) return s.el.classList.toggle('is-in', det < 0.04);
      const off = cam < s.c1 ? s.c1 - cam : cam > s.c2 ? s.c2 - cam : 0;
      s.el.style.transform = `translate3d(${off.toFixed(1)}px,${(-camY).toFixed(1)}px,0)`;
      // fully clear when resting, gone well before the screen edge: a sentence is never left half-visible at a stop
      s.el.style.opacity = det < 0.98 ? 0 : ((1 - smoother(clamp(Math.abs(off) / (W * 0.3), 0, 1))) * capFade).toFixed(3);
    });
    online.forEach((o) => { const on = head >= o.at; if (on !== o.on) { o.on = on; o.text.classList.toggle('is-on', on); } });
    loops.forEach((l, i) => { const on = head >= l.stopAt - 2; if (on !== rides[i].on) { rides[i].on = on; rides[i].text.classList.toggle('is-on', on); } });
    // (round 62) on the poster both scribbles come in together: the line is drawn whole there and wiped on from the left
    let headR = head; posterP = -1;
    if (posterE > posterA && head > posterA && head < posterE) { posterP = (head - posterA) / (posterE - posterA); headR = posterE; }
    if (squeeze == null && !(cut && cut.push)) cut = posterP >= 0 ? { x: flowX - cam + posterP * W * 1.15, s: 80 } : null;
    if (laneClipR) laneClipR.setAttribute('width', posterP >= 0 ? Math.max(0, flowX + posterP * W * 1.15).toFixed(0) : worldW);
    moveHead(dt); moveLanes(headR);

    moveLight(dt);
    const drawn = `${light.show.toFixed(3)}|${light.x.toFixed(1)}|${light.y.toFixed(1)}|${head.toFixed(3)}|${cam.toFixed(2)}|${camY.toFixed(2)}|${intro < 9 ? intro.toFixed(3) : 9}|${W}|${H}|${squeeze ? squeeze.k.toFixed(3) : 1}|${cut ? cut.x.toFixed(1) : 0}`;
    if (drawn + posterP.toFixed(4) !== lastDrawn) { render(headR); lastDrawn = drawn + posterP.toFixed(4); }
    raf = visible ? RAF(frame) : 0;
  }

  watch(new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !raf) { last = performance.now(); raf = RAF(frame); }
  })).observe(sticky);

  const L = life; // (promises can't be cancelled: they check that this mount is still alive)
  build();
  addEventListener('scroll', onScroll, { passive: true });
  let lastW = innerWidth, to;
  addEventListener('resize', () => {
    clearTimeout(to);
    to = later(() => { if (Math.abs(innerWidth - lastW) < 40 && innerWidth > 760 && Math.abs(sticky.clientHeight - H) < 120) return; lastW = innerWidth; build(); }, 150);
  });
  document.fonts?.ready.then(() => { if (!L.dead) build(); });
  // rebuild whenever the visible area settles on a new size (also covers a frame that opens at zero height)
  let built = { w: W, h: H };
  watch(new ResizeObserver(() => {
    const nw = sticky.clientWidth, nh = sticky.clientHeight;
    if (Math.abs(nw - built.w) < 2 && Math.abs(nh - built.h) < 2) return;
    clearTimeout(to); to = later(() => { if (build() !== false) built = { w: W, h: H }; }, 120);
  })).observe(sticky);
  raf = RAF(frame);
  // how much line is drawn at a page scroll y (the scroll glides take as long as the line they draw)
  const lineAt = (y) => { const rel = y - (section.getBoundingClientRect().top + scrollY) - D; return lenAtCost(clamp(rel, 0, travel)) + (E ? clamp((rel - travel) / E, 0, 1) * W * 0.6 : 0); };
  return { playLogoIn, stops: () => stops, marks: () => marks, lineAt, haze: () => hazeV, drive: (y) => { driven = y; }, at: () => driven ?? scrollY };
}

/* ------------------------------------------------------------------ small lockups + favicon
 * The nav and contact logos draw the same mark beside "create" (canvas in .o), sized to the word.
 * The favicon is her "mc" icon (assets/favicon.svg).
 */
function initSmallMarks() {
  document.documentElement.style.setProperty('--mark-over', '0em'); // the logo has no icon now
  const items = $$('.lk .o').map((o) => { const cv = document.createElement('canvas'); o.replaceChildren(cv); return { o, cv }; });
  const paintOne = ({ o, cv }) => {
    const lk = o.parentElement, wm = lk.querySelector('.wordmark');
    const lr = lk.getBoundingClientRect(), r = wm.getBoundingClientRect(), cfs = parseFloat(getComputedStyle(wm).fontSize);
    if (!cfs || !r.width) return;
    const h = cfs * MARK_H, w = h * LOGO_AR, dpr = Math.min(3, devicePixelRatio || 1);
    Object.assign(o.style, { left: `${(r.right - lr.left + MARK_GAP * cfs).toFixed(1)}px`, top: `${(r.top - lr.top + MARK_TOP * cfs).toFixed(1)}px`, width: `${w.toFixed(1)}px`, height: `${h.toFixed(1)}px` });
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    const c = cv.getContext('2d'), k = h / (LOGO.bb.b - LOGO.bb.t);
    const pts = LOGO.pts.filter((_, i) => i % 2 === 0).map(([x, y]) => [(x - LOGO.bb.l) * k, (y - LOGO.bb.t) * k]);
    const s = NIB * k, rc = s * NIB_RC, a = s / 2 - rc;
    const hulls = []; for (let i = 1; i < pts.length; i++) hulls.push(sweep(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], a));
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
    c.fillStyle = c.strokeStyle = getComputedStyle(o).color;
    drawMark(c, { pts, hulls, s, rc, a }, 1, 0);
  };
  const all = () => items.forEach(paintOne);
  const L = life;
  all(); document.fonts?.ready.then(() => { if (!L.dead) all(); }); addEventListener('resize', all);
  // favicon: her "mc" icon file (assets/favicon.svg), set in index.html: nothing drawn here
}

/* ------------------------------------------------------------------ end */

/* ------------------------------------------------------------------ haze
 * From the burst on, the page is our grey wall with soft colour stains on it (the contact's haze, now everywhere
 * below the story). They drift a little on their own (CSS), slide as the page scrolls, and lean after the pointer.
 */
function initHaze(story) {
  const hz = $('.haze'); if (!hz) return;
  const bl = $$('.haze i'), n = bl.length;
  // each stain wanders slowly on its own, gets a new place near its own with every step down (or up) the page, and
  // when the pointer passes over it, it slides softly out of the way (and drifts back when the pointer leaves)
  const ph = bl.map((_, i) => [i * 1.7 + 0.3, i * 2.9 + 1.1, i * 0.7 + 2.2, i * 1.3 + 0.6]);
  const sp = bl.map((_, i) => [0.11 + (i % 3) * 0.03, 0.07 + (i % 2) * 0.04]);
  const hash = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
  const place = (i, q) => { const k = Math.floor(q), f = smoother(q - k); const a = [hash(i, k) - 0.5, hash(i + 9, k) - 0.5], b = [hash(i, k + 1) - 0.5, hash(i + 9, k + 1) - 0.5]; return [lerp(a[0], b[0], f) * 18, lerp(a[1], b[1], f) * 14]; };
  const push = bl.map(() => ({ x: 0, y: 0 }));
  let px = -1e4, py = -1e4, cs = scrollY, op = -1, T = 0, last = performance.now();
  on(window, 'pointermove', (e) => { if (e.pointerType === 'touch') return; px = e.clientX; py = e.clientY; }, { passive: true });
  on(document, 'pointerleave', () => { px = py = -1e4; }, { passive: true });
  const tick = (now) => {
    const dt = Math.min(0.1, (now - last) / 1000); last = now; if (!reduced) T += dt;
    cs += (scrollY - cs) * (reduced ? 1 : 0.035);
    const endY = story.marks().end, past = scrollY > endY + 4 ? 1 : 0, v = Math.max(past, story.haze());
    if (Math.abs(v - op) > 0.001) { op = v; hz.style.opacity = v.toFixed(3); }
    if (v > 0.001) {
      const q = Math.max(0, cs - endY) / Math.max(400, innerHeight), vm = Math.max(innerWidth, innerHeight) / 100;
      for (let i = 0; i < n; i++) {
        const el = bl[i], [sx, sy] = place(i, q);
        const x = sx + Math.sin(T * sp[i][0] + ph[i][0]) * 5 + Math.sin(T * sp[i][1] * 1.7 + ph[i][1]) * 2.5;
        const y = sy + Math.cos(T * sp[i][1] + ph[i][2]) * 4.5 + Math.sin(T * sp[i][0] * 1.3 + ph[i][3]) * 2;
        // where it is on screen now, and how far the pointer is inside it
        const r = el.offsetWidth / 2, ccx = el.offsetLeft + r + (x + push[i].x) * vm, ccy = el.offsetTop + r + (y + push[i].y) * vm;
        const dx = ccx - px, dy = ccy - py, d = Math.hypot(dx, dy) || 1, reach = r * 0.85;
        const f = d < reach ? Math.pow(1 - d / reach, 1.5) * 16 : 0; // up to 16vmax out of the way
        const k = reduced ? 1 : f > Math.hypot(push[i].x, push[i].y) ? 0.06 : 0.02; // quick to move away, slow to drift back
        push[i].x += ((dx / d) * f - push[i].x) * k; push[i].y += ((dy / d) * f - push[i].y) * k;
        el.style.translate = `${(x + push[i].x).toFixed(2)}vmax ${(y + push[i].y).toFixed(2)}vmax`;
      }
    }
    RAF(tick);
  };
  RAF(tick);
}

/* ------------------------------------------------------------------ reveal
 * The logos and the contact open in time, not with the scroll position: once a section is on screen its parts come
 * in one after another on a clock (title first, then each logo / field in turn), and they go out the same way,
 * a little faster, when you scroll back. --r (0 -> 1, eased) drives each part in CSS; --l draws the field lines.
 */
/* the two titles ("They created with us." and "Let's create together.") are one size: as big as the page allows, and
   never wider than their column (each word on its own line) */
function initSceneLayout() {
  const root = document.documentElement;
  const fit = () => {
    const sides = $$('.scene__side'); if (!sides.length) return;
    root.style.setProperty('--h2', '100px');
    let k = Infinity;
    sides.forEach((sd) => {
      const cw = sd.clientWidth;
      $$('.scene__title .ln > span', sd).forEach((sp) => { const wd = sp.getBoundingClientRect().width; if (wd > 0) k = Math.min(k, (100 * cw) / (wd * 1.04)); });
    });
    const cap = clamp(Math.min(innerWidth * (innerWidth < 760 ? 0.13 : innerWidth <= 1100 && innerHeight > innerWidth * 1.1 ? 0.1 : 0.06), innerHeight * (innerWidth < 760 ? 0.072 : 0.1)), 36, 104); // (phones: short screens get a slightly smaller title, so the contact fits)
    root.style.setProperty('--h2', `${Math.floor(Math.min(cap, k)).toFixed(0)}px`);
  };
  fit();
  on(window, 'resize', () => RAF(fit));
  on(window, 'load', fit);
  document.fonts?.ready.then(fit);
}
/* The logos and the contact open in time, not with the scroll position: once a section is on screen its parts come
   in one after another on a clock (the title line by line, the box, then each logo / field in turn), and they go out
   the same way, a little faster, when you scroll back. --r (0 -> 1, eased) drives each part in CSS; --l draws the
   field lines. */
function initReveal() {
  const ease = (x) => 1 - Math.pow(1 - x, 3);
  const groups = [];
  const cl = $('.clients');
  if (cl) {
    const items = [], lis = $$('.clients__grid li:not(.is-clone)', cl), grid = $('.clients__grid', cl);
    // (phones: the logos drift in two rows; the list twice over, so the loop has no seam)
    if (!$('.is-clone', grid)) lis.forEach((el) => { const c = el.cloneNode(true); c.classList.add('is-clone'); c.setAttribute('aria-hidden', 'true'); grid.append(keep(c)); });
    const clones = $$('.is-clone', grid);
    $$('.scene__title .ln > span', cl).forEach((el, i) => items.push({ el, v: '--r', d: 0.1 + i * 0.12, dur: 0.85 }));
    $$('.box', cl).forEach((el) => items.push({ el, v: '--r', d: 0, dur: 0.9 }));
    lis.forEach((el, i) => { items.push({ el, v: '--r', d: 0.45 + i * 0.05, dur: 0.7 }); if (clones[i]) items.push({ el: clones[i], v: '--r', d: 0.45 + i * 0.05, dur: 0.7 }); });
    groups.push({ sec: cl, items, T: 0.45 + lis.length * 0.05 + 0.7, t: 0, shown: -1 });
  }
  const end = $('.end');
  if (end) {
    const items = [];
    $$('.scene__title .ln > span', end).forEach((el, i) => items.push({ el, v: '--r', d: i * 0.12, dur: 0.85 }));
    $$('.box', end).forEach((el) => items.push({ el, v: '--r', d: 0.1, dur: 0.9 }));
    $$('.contact > *', end).forEach((el, i) => {
      items.push({ el, v: '--r', d: 0.45 + i * 0.08, dur: 0.7 });
      if (el.classList.contains('field')) items.push({ el, v: '--l', d: 0.6 + i * 0.08, dur: 0.9 });
    });
    groups.push({ sec: end, items, T: 1.9, t: 0, shown: -1 });
  }
  let last = performance.now();
  const tick = (now) => {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    groups.forEach((g) => {
      const r = g.sec.getBoundingClientRect(), H = innerHeight, Wv = innerWidth;
      const inView = r.top < H * 0.6 && r.bottom > H * 0.35 && r.left < Wv * 0.5 && r.right > Wv * 0.5;
      g.t = reduced ? (inView ? g.T : 0) : clamp(g.t + (inView ? dt : -dt * 1.7), 0, g.T);
      if (g.t === g.shown) return;
      g.shown = g.t;
      g.items.forEach((it) => it.el.style.setProperty(it.v, ease(clamp((g.t - it.d) / it.dur, 0, 1)).toFixed(3)));
    });
    RAF(tick);
  };
  RAF(tick);
}

function initEnd() {
  const end = $('.end'), fog = $$('.fog i');
  // each colour leans after the pointer by its own amount (some follow, some drift the other way), eased
  const F = [[30, 22], [-24, 28], [34, -20], [-28, -26]];
  // the contact rises softly over the end of the story; its content comes in gently, one after another
  let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
  const tick = () => {
    cx += (tx - cx) * 0.06; cy += (ty - cy) * 0.06;
    fog.forEach((el, i) => { el.style.translate = `${(cx * F[i][0]).toFixed(2)}% ${(cy * F[i][1]).toFixed(2)}%`; });
    raf = (Math.abs(tx - cx) + Math.abs(ty - cy) > 0.0005) ? RAF(tick) : 0;
  };
  const aim = (x, y) => { tx = x; ty = y; if (!raf) raf = RAF(tick); };
  on(end, 'pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    const r = end.getBoundingClientRect();
    aim((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5);
  }, { passive: true });
  on(end, 'pointerleave', () => aim(0, 0), { passive: true });

  const form = $('.contact');
  const rules = {
    name: (v) => v.trim().length > 1,
    company: (v) => v.trim().length > 1,
    email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
    phone: (v) => /^[+\d][\d\s()-]{6,}$/.test(v.trim()),
    request: (v) => v.trim().length > 1,
  };
  on(form, 'input', (e) => { const f = e.target.closest('.field'); if (f && rules[e.target.name]?.(e.target.value)) f.classList.remove('is-error'); });
  on(form, 'submit', async (e) => {
    e.preventDefault();
    let first = null;
    for (const [name, ok] of Object.entries(rules)) {
      const input = form.elements[name];
      const bad = !ok(input.value);
      input.closest('.field').classList.toggle('is-error', bad);
      if (bad && !first) first = input;
    }
    if (first) return first.focus();
    // TODO(dev): set data-endpoint on the form to POST to the CRM
    if (form.dataset.endpoint) {
      try { await fetch(form.dataset.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(form))) }); } catch {}
    }
    form.classList.add('is-sent');
  });
}

/* ------------------------------------------------------------------ scroll
 * Each scroll gesture (a wheel turn, a trackpad swipe, an arrow / page key) glides the page to the next caption
 * and stops there — one gesture, one step, never a long grind. From the last caption it glides on into the
 * contact section. Inside the contact section scrolling is normal. "let's create" glides all the way down.
 */
function initScroll(story) {
  const maxY = () => document.documentElement.scrollHeight - innerHeight;
  // below the story the page scrolls down as usual: the first gesture after the burst glides to the clients,
  // and from there on it is normal scrolling (clients, then contact)
  const clientsY = () => { const c = $('.clients'); return c ? Math.min(maxY(), c.getBoundingClientRect().top + scrollY) : maxY(); };
  const storyEnd = () => story.marks().end;
  // below the story: the clients, then (if a section is taller than the screen) steps through it, then the contact
  // the logos and the contact are screens in the story's world now: every stop is the story's
  const stops = () => [...new Set([...story.stops(), maxY()].map((v) => Math.round(Math.min(v, maxY()))))].sort((p, q) => p - q);
  const ease = (t) => 0.5 - 0.5 * Math.cos(Math.PI * t); // gentle in, gentle out
  let anim = null, lastWheel = 0, auto = 0;
  const cancelAuto = () => { clearTimeout(auto); auto = 0; };
  // after the last loop the story finishes by itself: the line runs out to the edge and bursts open
  function chain(to) {
    const m = story.marks();
    if (Math.abs(to - m.lastLoop) < 2) auto = later(() => go(m.end), 2600); // time to read the last loop's word
  }

  function go(to) {
    to = clamp(to, 0, maxY());
    if (Math.abs(to - scrollY) < 2) return;
    // (re)start the frame loop unless one is ticking right now — a glide paused by the browser can't block the next
    const run = !anim || performance.now() - (anim.tick || 0) > 120;
    // one gesture = the next caption; in the story the glide takes as long as the line it draws (a stretch full of
    // scribbles flows by at an easy pace, never rushed, never dragging)
    const inStory = Math.max(to, scrollY) <= storyEnd() + 4;
    const bkt = Math.abs(to - (story.marks().basket ?? -1e9)) < 3; // (the basket's scribble draws at an easy pace)
    // after the basket (to the logos, then to the contact) the line scribbles across a whole screen: slow enough to
    // watch it being drawn, the same pace both times
    const late = Math.min(to, scrollY) >= (story.marks().basket ?? 1e9) - 3;
    const flw = Math.abs(to - (story.marks().flow ?? -1e9)) < 3 && to > scrollY; // the three loops: written in one calm go
    const dur = late ? 2900 : flw ? clamp(900 + Math.abs(story.lineAt(to) - story.lineAt(scrollY)) * 0.62, 2600, 4600) : inStory ? clamp(500 + Math.abs(story.lineAt(to) - story.lineAt(scrollY)) * (bkt ? 0.75 : 0.42), 1000, bkt ? 6500 : 3200) : clamp(1300 + Math.abs(to - scrollY) * 0.6, 1700, 2600);
    anim = { from: story.at(), to, t0: performance.now(), tick: performance.now(), dur };
    if (run) RAF(step);
  }
  function step(now) {
    if (!anim) return;
    anim.tick = performance.now();
    const t = Math.min(1, (now - anim.t0) / anim.dur);
    const y = anim.from + (anim.to - anim.from) * ease(t);
    scrollTo(0, y); story.drive(y);
    if (t < 1) RAF(step);
    else { const to = anim.to, down = anim.to > anim.from; anim = null; if (down) chain(to); }
  }
  function stepTo(down) {
    cancelAuto();
    const y = anim ? anim.to : scrollY, st = stops();
    const target = down ? st.find((v) => v > y + 8) : [...st].reverse().find((v) => v < y - 8);
    if (target == null) { if (!down) go(0); return; }
    go(target);
  }
  // in the story the gestures are ours; so are the first one down out of it (to the clients) and the one back
  // up from the top of the clients into it. Everywhere else the page scrolls normally.
  const ours = () => true; // the whole page glides: the story, the logos and the contact
  const touchOurs = (down) => { const y = anim ? anim.to : scrollY; return y < storyEnd() + 4 || (y <= clientsY() + 4 && !down); };

  if (!reduced) {
    // A trackpad swipe arrives as many small wheel events (the first ones tiny, then a long momentum tail);
    // a mouse wheel as a few big ones. Either way: add them up, step once the gesture is clearly a scroll,
    // and ignore the rest of that gesture. A pause of 220 ms starts a new gesture.
    let acc = 0, stepped = false;
    addEventListener('wheel', (e) => {
      if (e.ctrlKey) return; // pinch-zoom
      const unit = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? innerHeight : 1;
      const d = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * unit; // a sideways swipe works too
      const down = d > 0;
      if (!anim && !ours(down)) { acc = 0; return; }
      e.preventDefault();
      const now = performance.now();
      if (now - lastWheel > 220) { acc = 0; stepped = false; }
      lastWheel = now;
      acc += d;
      if (!stepped && Math.abs(acc) > 24 && ours(acc > 0)) { stepped = true; stepTo(acc > 0); }
    }, { passive: false });
    // touch: inside the story a swipe is one step, like a wheel gesture
    let ty = null, moved = false;
    addEventListener('touchstart', (e) => { ty = e.touches[0].clientY; moved = false; }, { passive: true });
    void touchOurs;
    addEventListener('touchmove', (e) => {
      if (ty == null) return;
      const dy = ty - e.touches[0].clientY, down = dy > 0;
      if (e.target.closest?.('input, textarea')) { ty = null; return; } // typing in the form: the finger is the form's
      e.preventDefault();
      if (!moved && Math.abs(dy) > 24) { moved = true; stepTo(down); }
    }, { passive: false });
    addEventListener('touchend', () => { ty = null; }, { passive: true });
    addEventListener('keydown', (e) => {
      if (e.target.closest?.('input, textarea')) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); if (!e.repeat) veilTo(e.key === 'End'); return; }
      const down = ['ArrowDown', 'ArrowRight', 'PageDown', ' '].includes(e.key) && !e.shiftKey;
      const up = ['ArrowUp', 'ArrowLeft', 'PageUp'].includes(e.key) || (e.key === ' ' && e.shiftKey);
      if (!(down || up) || !ours(down)) return;
      e.preventDefault();
      if (e.repeat && anim) return; // (holding a key: one step per glide, so it never runs away)
      stepTo(down);
    });
  }
  // "scroll →" at the start is a button too: it takes the first step
  const cueEl = $('.say--cue');
  if (cueEl) {
    cueEl.setAttribute('role', 'button'); cueEl.tabIndex = 0;
    on(cueEl, 'click', () => stepTo(true));
    on(cueEl, 'keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); stepTo(true); } });
  }
  // "let's create" glides to the very bottom; the logo in the nav glides back to the top
  // "let's create": no ride down the whole path — the screen fades to the wall, jumps to contact, fades back in
  const veil = document.createElement('div'); veil.className = 'veil'; veil.setAttribute('aria-hidden', 'true');
  document.body.appendChild(keep(veil));
  let veiling = false;
  const veilTo = (toEnd) => {
    cancelAuto();
    const y = () => (toEnd ? maxY() : 0);
    if (reduced) { anim = null; scrollTo(0, y()); return; }
    if (veiling) return; veiling = true;
    const end = $('.end'); if (toEnd) end.classList.remove('is-in');
    veil.classList.add('is-on');
    later(() => {
      anim = null; scrollTo(0, y()); story.drive(y());
      if (!toEnd && story.playLogoIn) story.playLogoIn(380); // (back at the start: the opening logo comes in again)
      RAF(() => RAF(() => {
        veil.classList.remove('is-on');
        if (toEnd) later(() => end.classList.add('is-in'), 120); // the title and form rise in as the veil lifts
        later(() => { veiling = false; }, 500);
      }));
    }, 400);
  };
  on($('.nav__cta'), 'click', (e) => { e.preventDefault(); veilTo(true); });
  // the logo goes back to the start the same way: a fade, not a ride back up the whole path
  on($('.nav__brand'), 'click', (e) => { e.preventDefault(); veilTo(false); });
  // the logo in the contact section takes you back to the start too
  const endLogo = $('.lk--end');
  if (endLogo) { endLogo.style.cursor = 'pointer'; on(endLogo, 'click', () => veilTo(false)); }
}

/* ------------------------------------------------------------------ boot */

function mount(root = document) {
  if (life) return life.unmount; // already running
  ROOT = root;
  const ac = new AbortController();
  const L = (life = { dead: false, signal: ac.signal, undo: [] });
  document.body.classList.add('is-intro', 'at-logo');
  $$('.nav__brand .lk, .lk--end').forEach((el) => { el.innerHTML = LOCKUP_IN; }); // her final logo, as outlines
  initSceneLayout(); // (the titles' size first: the story measures the screens it lays out)
  const story = initStory();
  initScroll(story);
  initEnd();
  initReveal();
  initHaze(story);
  initSmallMarks();
  later(() => document.body.classList.remove('is-intro'), reduced ? 0 : 900);
  L.unmount = () => {
    if (L.dead) return;
    L.dead = true;
    ac.abort();
    L.undo.reverse().forEach((f) => { try { f(); } catch {} });
    if (life === L) life = null;
  };
  return L.unmount;
}

window.MoveoCreate = { mount };
if (!window.MOVEO_MANUAL_MOUNT) mount();
})();
