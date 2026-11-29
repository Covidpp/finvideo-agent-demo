/* sticker「手绘贴纸」风格：财经科普短视频的图解页（Canvas 2D，完全确定性）
   版面：上下分屏。标题区 y 96–216，图解区 y 250–1070，y ≥ 1150 是主角视频带（这里绝不画）。 */
(function () {
  const L = { W:1080, H:1920, title:{x:96,y:96,w:888,h:120}, content:{x:96,y:250,w:888,h:820}, note:{x:96,y:1082,w:888,h:44}, video:{x:0,y:1150,w:1080,h:770}, caption:{x:88,y:1460,w:904,h:230} };
  const C = L.content;
  const INK = '#3A2E2A', BROWN = '#4A3328', PAPER = '#F7EFDF', CREAM = '#FFFDF8', SKY = '#BFE0EE', CORAL = '#EE8A72',
        MUST = '#F2C14E', SAGE = '#9CC5A1', TEAL = '#6FA8A8', RED = '#D9533F', GREEN = '#3E9A6B',
        GRAY = '#CFC5B5', GRAY2 = '#DAD1C2', GRAY3 = '#B3A796';
  const FONT = '"Microsoft YaHei","PingFang SC",sans-serif';
  const KAI = '"KaiTi","STKaiti","Microsoft YaHei","PingFang SC",sans-serif';
  const PI2 = Math.PI * 2;

  /* ---------- 基础：确定性随机 / 缓动 ---------- */
  function hash(n) { n = Math.imul(n ^ 0x9E3779B9, 0x85EBCA6B); n ^= n >>> 13; n = Math.imul(n, 0xC2B2AE35); n ^= n >>> 16; return (n >>> 0) / 4294967296; }
  function rng(seed) { let a = seed >>> 0; return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const seg = (t, a, b) => (t <= a ? 0 : t >= b ? 1 : (t - a) / (b - a));
  const lerp = (a, b, p) => a + (b - a) * p;
  const eo = p => 1 - Math.pow(1 - p, 3);
  const eio = p => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
  const eob = p => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); };
  /* 小幅回弹（便利贴落地那种轻微过冲） */
  const ebk = (p, k) => 1 + (1 + k) * Math.pow(p - 1, 3) + k * Math.pow(p - 1, 2);
  /* 「啪」地贴上去：1.18 → 1 带回弹；over 放大起始倍率（盖章用） */
  function slap(t, t0, dur, over) {
    const p = seg(t, t0, t0 + (dur || 0.35)); if (p <= 0) return null;
    const q = eob(p); return { s: 1 + (over == null ? 0.18 : over) * (1 - q), a: Math.min(1, p * 2.5) };
  }
  /* 带指针线的标签：k 是指针线的进度 */
  function tag(t, t0) { const s = slap(t, t0, 0.34); return s ? { s: s.s, a: s.a, k: eo(seg(t, t0 + 0.1, t0 + 0.42)) } : null; }
  function place(ctx, cx, cy, rot, s, a, fn) {
    ctx.save(); ctx.translate(cx, cy); if (rot) ctx.rotate(rot); if (s != null && s !== 1) ctx.scale(s, s);
    if (a != null && a < 1) ctx.globalAlpha *= a; fn(); ctx.restore();
  }
  function mix(a, b, p) {
    const h = s => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)], A = h(a), B = h(b);
    return 'rgb(' + Math.round(lerp(A[0], B[0], p)) + ',' + Math.round(lerp(A[1], B[1], p)) + ',' + Math.round(lerp(A[2], B[2], p)) + ')';
  }

  /* ---------- 手绘轮廓 ---------- */
  const PCACHE = new Map();
  function wpts(pts, seed, amp, o) {
    o = o || {};
    const closed = o.closed !== false, step = o.step || 16, n = pts.length;
    let key = null, hit = null;
    if (closed && (o.prog == null || o.prog >= 1)) {
      key = n + '|' + seed + '|' + amp + '|' + step + '|' + pts.join(';');
      hit = PCACHE.get(key); if (hit) return hit;
    }
    const m = closed ? n : n - 1, lens = []; let total = 0;
    for (let e = 0; e < m; e++) { const p = pts[e], q = pts[(e + 1) % n]; const d = Math.hypot(q[0] - p[0], q[1] - p[1]); lens.push(d); total += d; }
    const prog = o.prog == null ? 1 : o.prog;
    const N = Math.max(8, Math.round(total / step)), cnt = Math.max(2, Math.round(N * prog));
    const p1 = hash(seed * 7 + 1) * PI2, p2 = hash(seed * 13 + 2) * PI2;
    const out = [];
    let e = 0, acc = 0;
    for (let i = 0; i <= cnt; i++) {
      const s = total * prog * i / cnt;
      while (e < m - 1 && acc + lens[e] < s) { acc += lens[e]; e++; }
      const p = pts[e], q = pts[(e + 1) % n], u = lens[e] ? (s - acc) / lens[e] : 0;
      const dx = (q[0] - p[0]) / (lens[e] || 1), dy = (q[1] - p[1]) / (lens[e] || 1);
      const uu = N ? (prog * i / cnt) : 0;
      const d = amp * (0.62 * Math.sin(PI2 * 2 * uu + p1) + 0.38 * Math.sin(PI2 * 5 * uu + p2)) * (closed ? 1 : Math.sin(Math.PI * uu));
      out.push(p[0] + (q[0] - p[0]) * u - dy * d, p[1] + (q[1] - p[1]) * u + dx * d);
    }
    if (key) { if (PCACHE.size > 400) PCACHE.clear(); PCACHE.set(key, out); }
    return out;
  }
  function tracePts(ctx, a, closed) {
    ctx.beginPath(); ctx.moveTo(a[0], a[1]);
    for (let i = 2; i < a.length; i += 2) ctx.lineTo(a[i], a[i + 1]);
    if (closed) ctx.closePath();
  }
  function wpolyPath(ctx, pts, seed, amp, o) { tracePts(ctx, wpts(pts, seed, amp, o), !o || o.closed !== false); }
  /* 手绘椭圆（可只画一部分）：比正圆更像人画的 */
  function loopPts(cx, cy, rx, ry, turns, a0, wob) {
    const E = []; for (let i = 0; i <= 48; i++) { const a = a0 + i / 48 * PI2 * turns; E.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a) * (1 + wob * Math.sin(a * 3 + 1))]); }
    return E;
  }
  function strokeOpen(ctx, pts, color, lw, alpha) {
    ctx.save(); ctx.strokeStyle = color || INK; ctx.lineWidth = lw || 6; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; if (alpha != null) ctx.globalAlpha *= alpha;
    tracePts(ctx, pts, false); ctx.stroke(); ctx.restore();
  }

  /* 圆角矩形（超椭圆）采样 + 平滑抖动 */
  const BCACHE = new Map();
  function blobPts(w, h, r, seed, amp) {
    const key = w + '|' + h + '|' + r + '|' + seed + '|' + amp; const hit = BCACHE.get(key); if (hit) return hit;
    const a = w / 2, b = h / 2, n = Math.max(2.3, Math.min(16, 2 * Math.min(a, b) / Math.max(r, 4)));
    const N = Math.max(28, Math.round(2 * (w + h) * 1.06 / 11)), out = [];
    const p1 = hash(seed * 7 + 1) * PI2, p2 = hash(seed * 13 + 2) * PI2, p3 = hash(seed * 29 + 3) * PI2;
    for (let i = 0; i < N; i++) {
      const th = i / N * PI2, c = Math.cos(th), s = Math.sin(th);
      const x = a * Math.sign(c) * Math.pow(Math.abs(c), 2 / n), y = b * Math.sign(s) * Math.pow(Math.abs(s), 2 / n);
      let nx = x / (a * a), ny = y / (b * b); const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      const d = amp * (0.55 * Math.sin(3 * th + p1) + 0.3 * Math.sin(7 * th + p2) + 0.15 * Math.sin(13 * th + p3));
      out.push(x + nx * d, y + ny * d);
    }
    if (BCACHE.size > 300) BCACHE.clear(); BCACHE.set(key, out); return out;
  }
  /* 船票轮廓：圆角矩形 + 两侧半圆缺口 */
  function ticketPoly(w, h, r, nr) {
    const a = w / 2, b = h / 2, P = [];
    const arc = (cx, cy, rr, a0, a1, n) => { for (let i = 0; i <= n; i++) { const an = a0 + (a1 - a0) * i / n; P.push([cx + rr * Math.cos(an), cy + rr * Math.sin(an)]); } };
    P.push([-a + r, -b], [0, -b], [a - r, -b]); arc(a - r, -b + r, r, -Math.PI / 2, 0, 5);
    P.push([a, -nr - 12]); for (let i = 0; i <= 8; i++) { const an = -Math.PI / 2 + Math.PI * i / 8; P.push([a - nr * Math.cos(an), nr * Math.sin(an)]); } P.push([a, nr + 12]);
    arc(a - r, b - r, r, 0, Math.PI / 2, 5); P.push([0, b]);
    arc(-a + r, b - r, r, Math.PI / 2, Math.PI, 5); P.push([-a, nr + 12]);
    for (let i = 0; i <= 8; i++) { const an = Math.PI / 2 - Math.PI * i / 8; P.push([-a + nr * Math.cos(an), nr * Math.sin(an)]); } P.push([-a, -nr - 12]);
    arc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5, 5);
    return P;
  }

  /* ---------- 贴纸绘制 ---------- */
  const SPR = new Map();
  /* 小精灵：重复很多次的小贴纸离屏画一次，之后每帧只 drawImage（确定性、省时） */
  function sprite(ctx, key, w, h, fn) {
    let cv = SPR.get(key);
    if (!cv) {
      cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const c2 = cv.getContext('2d'); c2.translate(w / 2, h / 2); fn(c2);
      if (SPR.size > 40) SPR.clear(); SPR.set(key, cv);
    }
    ctx.drawImage(cv, -w / 2, -h / 2);
  }
  function shadowOn(ctx) { ctx.shadowColor = 'rgba(60,36,18,.18)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 8; ctx.shadowOffsetX = 0; }
  function shadowOff(ctx) { ctx.shadowColor = 'rgba(0,0,0,0)'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; }
  function sticker(ctx, fill, seed, o) {
    o = o || {};
    const build = o.build || (() => tracePts(ctx, blobPts(o.w, o.h, o.r == null ? 28 : o.r, seed, o.amp == null ? 2.4 : o.amp), true));
    ctx.save();
    if (o.ox || o.oy) ctx.translate(o.ox || 0, o.oy || 0);
    if (o.shadow !== false) shadowOn(ctx);
    if (fill) { ctx.fillStyle = fill; build(); ctx.fill(); }
    shadowOff(ctx);
    if (o.stroke !== false) {
      ctx.strokeStyle = o.ink || INK; ctx.lineWidth = o.lw || 5.5; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      if (o.alpha != null) ctx.globalAlpha *= o.alpha;
      build(); ctx.stroke();
    }
    ctx.restore();
  }
  function poly(ctx, pts, fill, seed, o) {
    o = o || {}; const amp = o.amp == null ? 1.6 : o.amp, step = o.step || 14;
    const build = () => wpolyPath(ctx, pts, seed, amp, Object.assign({ step }, o));
    ctx.save();
    if (o.shadow !== false) shadowOn(ctx);
    if (fill) { ctx.fillStyle = fill; build(); ctx.fill(); }
    shadowOff(ctx);
    if (o.stroke !== false) { ctx.strokeStyle = o.ink || INK; ctx.lineWidth = o.lw || 5; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; build(); ctx.stroke(); }
    ctx.restore();
  }
  function hline(ctx, x1, y1, x2, y2, seed, o) {
    o = o || {}; const prog = o.prog == null ? 1 : o.prog; if (prog <= 0) return;
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
    const bow = (hash(seed * 3 + 1) - 0.5) * 2 * (o.bow == null ? len * 0.03 : o.bow), ph = hash(seed * 5 + 2) * PI2, amp = o.amp == null ? 1.6 : o.amp;
    ctx.save(); ctx.strokeStyle = o.ink || INK; ctx.lineWidth = o.lw || 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (o.dash) ctx.setLineDash(o.dash); if (o.alpha != null) ctx.globalAlpha *= o.alpha;
    ctx.beginPath(); const n = 16, m = Math.max(2, Math.ceil(n * prog));
    for (let i = 0; i <= m; i++) {
      const u = prog * i / m, d = bow * Math.sin(Math.PI * u) + amp * Math.sin(Math.PI * u) * Math.sin(PI2 * 1.5 * u + ph);
      const x = x1 + dx * u + nx * d, y = y1 + dy * u + ny * d; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    }
    ctx.stroke(); ctx.restore();
  }
  function wave(ctx, x1, x2, y, amp, wl, seed, o) {
    o = o || {}; const prog = o.prog == null ? 1 : o.prog; if (prog <= 0) return;
    ctx.save(); ctx.strokeStyle = o.ink || INK; ctx.lineWidth = o.lw || 5; ctx.lineCap = 'round'; if (o.alpha != null) ctx.globalAlpha *= o.alpha;
    const ph = hash(seed * 17 + 5) * PI2, n = Math.max(8, Math.round((x2 - x1) / 12)); ctx.beginPath();
    for (let i = 0; i <= n; i++) {
      const x = x1 + (x2 - x1) * prog * i / n, yy = y + amp * Math.sin(PI2 * (x - x1) / wl + ph) + 1.5 * Math.sin(PI2 * (x - x1) / (wl * 0.37) + ph * 2);
      if (i) ctx.lineTo(x, yy); else ctx.moveTo(x, yy);
    }
    ctx.stroke(); ctx.restore();
  }
  /* 实心块箭头：从 (x1,y1) 尾到 (x2,y2) 尖 */
  function arrow(ctx, x1, y1, x2, y2, color, seed, prog, o) {
    o = o || {}; if (prog <= 0) return;
    const hw = o.hw || 70, sw = o.sw || 26, hl = o.hl || 60;
    const len = Math.max(1, Math.hypot(x2 - x1, y2 - y1)), ux = (x2 - x1) / len, uy = (y2 - y1) / len, nx = -uy, ny = ux;
    const Lw = Math.max(hl + 12, len * prog), tx = x1 + ux * Lw, ty = y1 + uy * Lw, hx = tx - ux * hl, hy = ty - uy * hl;
    const pts = [[x1 + nx * sw / 2, y1 + ny * sw / 2], [hx + nx * sw / 2, hy + ny * sw / 2], [hx + nx * hw / 2, hy + ny * hw / 2], [tx, ty],
                 [hx - nx * hw / 2, hy - ny * hw / 2], [hx - nx * sw / 2, hy - ny * sw / 2], [x1 - nx * sw / 2, y1 - ny * sw / 2]];
    poly(ctx, pts, color, seed, { amp: o.amp == null ? 1.3 : o.amp, lw: o.lw || 5.5, step: 12, shadow: o.shadow });
  }
  function txt(ctx, s, x, y, size, color, o) {
    o = o || {}; if (!s) return 0;
    ctx.save(); ctx.font = (o.w || 700) + ' ' + size + 'px ' + (o.kai ? KAI : FONT); ctx.fillStyle = color || BROWN;
    ctx.textAlign = o.align || 'center'; ctx.textBaseline = 'middle'; if (o.alpha != null) ctx.globalAlpha *= o.alpha;
    ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot); ctx.fillText(s, 0, 0);
    const w = ctx.measureText(s).width; ctx.restore(); return w;
  }
  function measure(ctx, s, size, o) { ctx.save(); ctx.font = (o && o.w || 700) + ' ' + size + 'px ' + (o && o.kai ? KAI : FONT); const w = ctx.measureText(s).width; ctx.restore(); return w; }
  /* 字号不超过 maxW：保证不越界 */
  function fitSize(ctx, s, size, maxW, o) { const w = measure(ctx, s, size, o); return w > maxW ? Math.floor(size * maxW / w) : size; }
  function stampBox(ctx, w, h, fill, seed, lw, ink) { sticker(ctx, fill, seed, { w, h, r: Math.min(w, h) * 0.26, lw: lw || 6, amp: 2, ink }); }
  /* 标签：奶白小贴纸 + 深棕字（原点在标签中心） */
  function label(ctx, s, size, fill, seed, pad) {
    const w = measure(ctx, s, size) + (pad == null ? 44 : pad) * 2, h = size + 30;
    sticker(ctx, fill || CREAM, seed, { w, h, r: Math.min(w, h) * 0.42, lw: 5, amp: 1.8 });
    txt(ctx, s, 0, 2, size, BROWN);
    return w;
  }
  /* 指针小标签：在 (lx,ly) 贴标签，一条手绘短线从标签边指到 (tx,ty) */
  function pointer(ctx, s, fs, lx, ly, tx, ty, tg, sd, fill) {
    if (!tg) return;
    const w = measure(ctx, s, fs) + 88, left = lx < tx;
    hline(ctx, lx + (left ? w / 2 - 4 : -w / 2 + 4), ly, tx, ty, sd + 2, { prog: tg.k, lw: 5, amp: 1.2, bow: 4 });
    place(ctx, lx, ly, (hash(sd * 5 + 3) - 0.5) * 0.08, tg.s, tg.a, () => label(ctx, s, fs, fill, sd + 1));
  }

  /* ---------- 小图标（局部坐标） ---------- */
  function iconShip(ctx, sd, hullCol) {
    poly(ctx, [[-118, 12], [118, 12], [90, 60], [-96, 60]], hullCol || TEAL, sd + 1, { lw: 5 });
    const cs = [MUST, CORAL, SAGE, MUST];
    for (let i = 0; i < 4; i++) { const x = -104 + i * 44; poly(ctx, [[x, -24], [x + 38, -24], [x + 38, 8], [x, 8]], cs[i], sd + 10 + i, { lw: 4, amp: 1, step: 12, shadow: false }); }
    poly(ctx, [[74, -56], [110, -56], [110, 8], [74, 8]], CREAM, sd + 5, { lw: 5 });
    poly(ctx, [[82, -46], [102, -46], [102, -32], [82, -32]], SKY, sd + 6, { lw: 3.5, amp: 0.6, step: 10, shadow: false });
  }
  function iconParcel(ctx, sz, sd, rot) {
    place(ctx, 0, 0, rot || 0, 1, null, () => {
      sticker(ctx, MUST, sd, { w: sz, h: sz, r: sz * 0.16, lw: 5, amp: 1.4 });
      hline(ctx, 0, -sz / 2 + 4, 0, sz / 2 - 4, sd + 1, { lw: 7, ink: CREAM, amp: 0.5, bow: 0 });
      hline(ctx, -sz / 2 + 4, 0, sz / 2 - 4, 0, sd + 2, { lw: 7, ink: CREAM, amp: 0.5, bow: 0 });
      hline(ctx, -sz / 2 + 4, 0, sz / 2 - 4, 0, sd + 3, { lw: 1.5, ink: INK, alpha: 0.35, amp: 0.3, bow: 0 });
    });
  }
  function iconBag(ctx, sd) {
    poly(ctx, [[-52, -18], [52, -18], [64, 74], [-64, 74]], CORAL, sd + 1, { lw: 5 });
    ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, -18, 30, Math.PI, 0); ctx.stroke(); ctx.restore();
    hline(ctx, -52, 8, 52, 8, sd + 2, { lw: 3.5, ink: CREAM, alpha: 0.9, amp: 0.4, bow: 0 });
  }
  function iconBox(ctx, sd) {
    sticker(ctx, MUST, sd, { w: 118, h: 96, r: 12, lw: 5, amp: 1.4 });
    hline(ctx, 0, -44, 0, 44, sd + 1, { lw: 4, amp: 0.4, bow: 0 });
    hline(ctx, -56, -26, 56, -26, sd + 2, { lw: 4, amp: 0.4, bow: 0 });
    hline(ctx, -16, -46, 16, -46, sd + 3, { lw: 10, ink: CREAM, alpha: 0.9, amp: 0.3, bow: 0 });
  }
  function iconTicketSmall(ctx, sd) {
    poly(ctx, ticketPoly(150, 88, 12, 9), SKY, sd, { amp: 1, step: 9, lw: 5 });
    hline(ctx, 36, -36, 36, 36, sd + 1, { lw: 3.5, dash: [8, 8], amp: 0.3, bow: 0 });
    hline(ctx, -52, -14, 14, -14, sd + 2, { lw: 5, amp: 0.3, bow: 0 });
    hline(ctx, -52, 12, 14, 12, sd + 3, { lw: 5, amp: 0.3, bow: 0 });
  }
  function iconVan(ctx, sd) {
    poly(ctx, [[-140, -62], [36, -62], [36, 40], [-140, 40]], CREAM, sd + 1, { lw: 5 });
    poly(ctx, [[36, -22], [92, -22], [128, 30], [128, 40], [36, 40]], CREAM, sd + 2, { lw: 5 });
    poly(ctx, [[48, -12], [86, -12], [108, 22], [48, 22]], SKY, sd + 3, { lw: 4, amp: 0.8, step: 12 });
    poly(ctx, [[-128, -8], [24, -8], [24, 10], [-128, 10]], CORAL, sd + 4, { lw: 3.5, amp: 0.6, step: 12, shadow: false });
    [-96, 84].forEach((x, i) => { sticker(ctx, INK, sd + 10 + i, { w: 50, h: 50, r: 25, lw: 5, build: () => { ctx.beginPath(); ctx.arc(x, 44, 25, 0, PI2); } }); sticker(ctx, CREAM, sd + 20 + i, { w: 18, h: 18, r: 9, lw: 3, shadow: false, build: () => { ctx.beginPath(); ctx.arc(x, 44, 8, 0, PI2); } }); });
    place(ctx, -80, -104, -0.12, 1, null, () => iconParcel(ctx, 62, sd + 30, 0));
  }
  function iconBuilding(ctx, sd) {
    poly(ctx, [[-86, -100], [86, -100], [86, 100], [-86, 100]], CREAM, sd + 1, { lw: 5.5 });
    hline(ctx, -100, -100, 100, -100, sd + 2, { lw: 9, amp: 0.8, bow: 0 });
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) { const x = -62 + c * 48, y = -76 + r * 46; poly(ctx, [[x, y], [x + 32, y], [x + 32, y + 30], [x, y + 30]], SKY, sd + 10 + r * 3 + c, { lw: 4, amp: 0.6, step: 10, shadow: false }); }
    poly(ctx, [[-22, 20], [22, 20], [22, 100], [-22, 100]], MUST, sd + 20, { lw: 4.5, amp: 0.8, step: 12, shadow: false });
    sticker(ctx, INK, sd + 21, { w: 10, h: 10, r: 5, lw: 0, shadow: false, build: () => ctx.arc(12, 62, 5, 0, PI2) });
  }
  function iconScissors(ctx, sd) {
    ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(-15, -16, 12, 0, PI2); ctx.moveTo(27, -16); ctx.arc(15, -16, 12, 0, PI2); ctx.stroke(); ctx.restore();
    hline(ctx, -11, -6, 9, 32, sd + 1, { lw: 5, amp: 0.3, bow: 0 }); hline(ctx, 11, -6, -9, 32, sd + 2, { lw: 5, amp: 0.3, bow: 0 });
  }

  /* 船票卡片：票面 + 打孔线 + 存根「船票」。nx 是航线名中心的 x（缺省居中） */
  function ticketCard(ctx, w, h, name, sd, big, nx) {
    poly(ctx, ticketPoly(w, h, big ? 34 : 24, big ? 22 : 16), CREAM, sd, { amp: 1.5, step: 13, lw: big ? 6 : 5.5 });
    const px = w / 2 - (big ? 112 : 106);
    hline(ctx, px, -h / 2 + 28, px, h / 2 - 28, sd + 1, { lw: 3.5, dash: [9, 11], amp: 0.3, bow: 0, alpha: 0.85 });
    const sx = (px + w / 2) / 2, ss = big ? 50 : 46;
    txt(ctx, '船', sx, -ss * 0.58, ss, BROWN); txt(ctx, '票', sx, ss * 0.58, ss, BROWN);
    const cx = nx == null ? (px - w / 2) / 2 - 6 : nx, fs = big ? 64 : 58;
    txt(ctx, name, cx, -4, fs, BROWN);
    const nw = measure(ctx, name, fs); hline(ctx, cx - nw / 2, fs * 0.62, cx + nw / 2, fs * 0.62, sd + 2, { lw: 6, ink: CORAL, amp: 0.8, bow: 0 });
    return cx;
  }
  /* 「章」：旋转的圆角框 */
  function stampAt(ctx, cx, cy, w, h, fill, sl, sd, inner, rot, ink) {
    place(ctx, cx, cy, rot == null ? -0.14 : rot, sl.s, sl.a, () => { stampBox(ctx, w, h, fill, sd, 6, ink); if (inner) inner(); });
  }
  /* 绿色向下箭头 + 跌幅文字 */
  function deltaStampInner(ctx, text, sd, color, fs) {
    arrow(ctx, -92, -34, -92, 36, color || GREEN, sd, 1, { hw: 44, sw: 15, hl: 24, shadow: false, lw: 4.5 });
    txt(ctx, text, 34, 2, fs || 60, color || GREEN);
  }

  /* ================= 1. news · 新闻里说了啥 ================= */
  function bar(ctx, x1, y, x2, col) { ctx.fillStyle = col || GRAY; ctx.beginPath(); ctx.roundRect(x1, y - 10, x2 - x1, 20, 10); ctx.fill(); }
  function news(ctx, t, o) {
    const d = o.data, st = d.stage ? 1 : 0, sd = o.seed, word = String(d.word || ''), big = String(d.big || ''), term = String(d.term || '');
    let s0;
    if (st === 0) { const p = seg(t, 0.3, 0.78); if (p <= 0) return; s0 = { s: 1, a: Math.min(1, p * 3), sy: Math.max(0.04, eob(p)) }; }
    else { s0 = slap(t, 0.02, 0.3); if (!s0) return; }
    const circ = st === 0 ? eo(seg(t, 1.4, 2.0)) : 1;
    const lit = st === 1 ? eo(seg(t, 0.6, 0.95)) : 0;
    const wp = st === 0 ? seg(t, 0.9, 1.1) : 1;
    const wx = -57, wy = -82, wfs = 58, wl = wx - 66, wr = wx + 66;
    place(ctx, 540, 655, -0.012, s0.s, s0.a, () => {
      if (s0.sy) ctx.scale(1, s0.sy);
      sticker(ctx, CREAM, sd + 1, { w: 780, h: 620, r: 22, amp: 2.2 });
      /* 头条色块 + 副题条 */
      ctx.fillStyle = CORAL; ctx.beginPath(); ctx.roundRect(-350, -286, 700, 60, 8); ctx.fill();
      bar(ctx, -350, -204, 40, GRAY3);
      /* 正文文字条（长短不一，不写任何可读的字） */
      for (let i = 0; i < 10; i++) {
        const y = -170 + 44 * i, short = i >= 7, x2 = short ? 0 : 350 - hash(sd * 3 + i * 17) * 90;
        if (i === 2) { bar(ctx, -350, y, wl); bar(ctx, wr, y, x2); }
        else bar(ctx, -350, y, x2);
      }
      /* 其中一行露出两个深色字 */
      if (wp <= 0) bar(ctx, wl, wy, wr);
      else place(ctx, wx, wy, 0, 1 + 0.35 * (1 - eob(wp)), Math.min(1, wp * 2), () => txt(ctx, word, 0, 2, wfs, INK, { w: 800 }));
      /* 红笔绕着它画一个手绘的圈 */
      if (circ > 0) strokeOpen(ctx, wpts(loopPts(wx, wy, 92, 42, 1.06, -0.7, 0.05), sd + 5, 1.6, { closed: false, prog: circ, step: 10 }), RED, 9, 0.92);
      /* 右下角灰色数字块 */
      const nx = 190, ny = 210, nw = 340, nh = 160;
      sticker(ctx, lit > 0 ? mix(GRAY2, CREAM, lit) : GRAY2, sd + 2, { w: nw, h: nh, r: 18, lw: 5, ox: nx, oy: ny, amp: 1.6 });
      const bfs = fitSize(ctx, big || '0000.00', 84, nw - 44, { w: 800 }), bw = measure(ctx, big, bfs, { w: 800 });
      if (lit <= 0) { [70, 150, 236].forEach((x, i) => { ctx.fillStyle = GRAY3; ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.roundRect(x - 30, ny - 9, 60 + (i % 2) * 14, 18, 9); ctx.fill(); ctx.globalAlpha = 1; }); }
      else {
        if (lit > 0.02) { ctx.fillStyle = MUST; ctx.globalAlpha = 0.8 * lit; ctx.beginPath(); ctx.roundRect(nx - bw / 2 - 16, ny - 34, (bw + 32) * lit, 68, 14); ctx.fill(); ctx.globalAlpha = 1; }
        place(ctx, nx, ny, 0, 1 + 0.3 * (1 - eob(lit)), lit, () => txt(ctx, big, 0, 2, bfs, INK, { w: 800 }));
      }
      /* 黄色便利贴从上方飘下，贴在数字正上方 */
      if (st === 1 && term) {
        const p = seg(t, 1.1, 1.7);
        if (p > 0) {
          const q = ebk(p, 0.7), dy = -(1 - q) * 780, rot = lerp(0.4, 0.05, eo(p));
          const half = Math.floor(term.length / 2), lines = term.length > 5 ? [term.slice(0, half), term.slice(half)] : [term];
          const nwd = 330, nht = lines.length > 1 ? 172 : 118;
          place(ctx, nx, 118 - nht / 2 + dy, rot, 1, Math.min(1, p * 4), () => {
            sticker(ctx, MUST, sd + 8, { w: nwd, h: nht, r: 10, lw: 5, amp: 1.6 });
            ctx.fillStyle = CREAM; ctx.globalAlpha = 0.55; ctx.beginPath(); ctx.roundRect(-60, -nht / 2 - 6, 120, 30, 6); ctx.fill(); ctx.globalAlpha = 1;
            const fs = fitSize(ctx, lines.reduce((m, s) => s.length > m.length ? s : m, ''), 52, nwd - 44);
            lines.forEach((s, i) => txt(ctx, s, 0, (i - (lines.length - 1) / 2) * (fs + 22) + 6, fs, BROWN, { w: 700 }));
          });
        }
      }
    });
  }

  /* ================= 2. index · 指数怎么来的 ================= */
  function index(ctx, t, o) {
    const d = o.data, st = d.stage || 0, parts = d.parts || [], sd = o.seed, dur = o.dur;
    const TW = 420, TH = 270, P0 = [[320, 420], [760, 420], [320, 700], [760, 700]], R0 = [-0.04, 0.035, 0.03, -0.04];
    if (st === 0) {
      /* 四张票 2×2 依次贴上 → 下方手绘汇总线 → 「平均」章 */
      if (t >= 2.0) {
        hline(ctx, 320, 840, 320, 882, sd + 21, { prog: seg(t, 2.0, 2.14), lw: 5.5 });
        hline(ctx, 760, 840, 760, 882, sd + 22, { prog: seg(t, 2.06, 2.2), lw: 5.5 });
        hline(ctx, 320, 882, 760, 882, sd + 23, { prog: seg(t, 2.12, 2.34), lw: 5.5 });
        hline(ctx, 540, 882, 540, 912, sd + 24, { prog: seg(t, 2.3, 2.44), lw: 5.5 });
      }
      parts.forEach((nm, i) => { const s = slap(t, 0.3 + 0.25 * i, 0.38); if (s) place(ctx, P0[i][0], P0[i][1], R0[i], s.s, s.a, () => ticketCard(ctx, TW, TH, nm, sd + i)); });
      const s2 = slap(t, 2.46, 0.36, 0.4); if (s2) stampAt(ctx, 540, 978, 250, 112, MUST, s2, sd + 9, () => txt(ctx, '平均', 0, 2, 72, INK));
    } else if (st === 1) {
      /* 汇拢叠成一摞 → 盖「平均」章 → 右下角冒出 ¥ → 红笔划掉 */
      const off = [[-40, 26], [-14, 9], [14, -9], [40, -26]], r1 = [-0.1, -0.035, 0.035, 0.1];
      const yen = slap(t, 2.0, 0.3, 0.5), cross = seg(t, 2.1, 2.4), noMoney = slap(t, 2.5, 0.34, 0.4);
      parts.forEach((nm, i) => {
        const s0 = slap(t, 0.02 + 0.07 * i, 0.3); if (!s0) return;
        const e = eio(seg(t, 0.4 + 0.08 * i, 1.2 + 0.08 * i)), last = i === parts.length - 1;
        place(ctx, lerp(P0[i][0], 540 + off[i][0], e), lerp(P0[i][1], 620 + off[i][1], e), lerp(R0[i], r1[i], e), (1 + 0.25 * e) * s0.s, s0.a, () => {
          ticketCard(ctx, 430, 290, nm, sd + i);
          if (last) {
            if (yen) place(ctx, 160, 104, 0.05, yen.s, yen.a, () => txt(ctx, '¥', 0, 0, 76, INK, { w: 800 }));
            if (cross > 0) hline(ctx, 112, 140, 210, 68, sd + 61, { prog: cross, lw: 10, ink: RED, amp: 1.2, bow: 3 });
          }
        });
      });
      const s2 = slap(t, 1.5, 0.38, 0.45); if (s2) stampAt(ctx, 790, 456, 250, 116, MUST, s2, sd + 9, () => txt(ctx, '平均', 0, 2, 74, INK));
      if (noMoney) stampAt(ctx, 826, 896, 236, 100, CREAM, noMoney, sd + 12, () => txt(ctx, '不是钱', 0, 2, 56, RED), 0.1);
    } else if (st === 2) {
      /* 一张大船票：数字滚到结果，单位「点」放大强调，随后弹出绿色跌幅 */
      const s0 = slap(t, 0.3, 0.4); if (!s0) return;
      const roll = eo(seg(t, 0.3, 1.2)), num = ((parseFloat(d.result) || 0) * roll).toFixed(2);
      const da = d.deltaAt == null ? null : Math.min(1.2 + d.deltaAt, Math.max(1.5, dur - 0.85));
      const sl2 = da == null ? null : slap(t, da, 0.4, 0.45);
      place(ctx, 540, 645, -0.012, s0.s, s0.a, () => {
        ticketCard(ctx, 820, 500, '', sd, true);
        const px = 410 - 112;
        txt(ctx, '一箱货的船票', (px - 410) / 2 - 6, -186, 50, BROWN);
        const fs = 128, cx = (px - 410) / 2 - 10 - 34;
        txt(ctx, num, cx, -8, fs, INK);
        const nx = cx + measure(ctx, d.result, fs) / 2, ux = nx + 20 + 44;
        const un = seg(t, 1.2, 1.5);
        if (un > 0) {
          const wu = measure(ctx, d.unit, 76, { w: 800 });
          hline(ctx, ux - wu / 2, 80, ux + wu / 2, 80, sd + 4, { prog: seg(t, 1.2, 1.4), lw: 6, ink: CORAL, amp: 0.6, bow: 0 });
          place(ctx, ux, 24, 0, 1 + 0.45 * (1 - eob(un)), 1, () => txt(ctx, d.unit, 0, 0, 76, BROWN, { w: 800 }));
        }
        if (sl2) {
          txt(ctx, '比上期', -206, 168, 50, BROWN, { alpha: sl2.a });
          stampAt(ctx, 60, 168, 300, 112, CREAM, sl2, sd + 9, () => deltaStampInner(ctx, d.delta, sd + 3, GREEN, 60));
        }
      });
    } else {
      /* stage 3：每张票依次盖一支绿色向下箭头 → 一起缩进「平均」圈 → 绿章 ↓1.9% */
      const lens = [100, 150, 124, 168];
      const shrink = eio(seg(t, 1.4, 2.2)), off = [[-40, 26], [-14, 9], [14, -9], [40, -26]], r1 = [-0.16, -0.05, 0.05, 0.16];
      const circ = eo(seg(t, 1.55, 2.2));
      if (circ > 0) strokeOpen(ctx, wpts(loopPts(540, 610, 196, 196, 1.05, -1.3, 0.02), sd + 70, 2.5, { closed: false, prog: circ, step: 12 }), INK, 6);
      parts.forEach((nm, i) => {
        const s0 = slap(t, 0.02 + 0.06 * i, 0.3); if (!s0) return;
        const sa = slap(t, 0.4 + 0.2 * i, 0.3, 0.5), len = lens[i % lens.length];
        place(ctx, lerp(P0[i][0], 540 + off[i][0], shrink), lerp(P0[i][1], 610 + off[i][1], shrink), lerp(R0[i], r1[i], shrink), lerp(1, 0.56, shrink) * s0.s, s0.a, () => {
          ticketCard(ctx, TW, TH, nm, sd + i, false, -80);
          if (sa) place(ctx, 62, 10, 0, sa.s, sa.a, () => arrow(ctx, 0, -len / 2, 0, len / 2, GREEN, sd + 40 + i, 1, { hw: 40, sw: 14, hl: 28, lw: 4.5 }));
        });
      });
      const sl = slap(t, 2.2, 0.34, 0.4);
      if (sl) place(ctx, 540, 412, -0.04, sl.s, sl.a, () => label(ctx, '平均', 54, MUST, sd + 9));
      const sg = slap(t, 2.3, 0.36, 0.45);
      if (sg) stampAt(ctx, 540, 884, 300, 112, CREAM, sg, sd + 11, () => deltaStampInner(ctx, d.delta, sd + 3, GREEN, 60), -0.05, GREEN);
    }
  }

  /* ================= 3. ticket · 一张船票的价格 ================= */
  function ticket(ctx, t, o) {
    const d = o.data, rise = d.mode === 'rise', sd = o.seed;
    const s0 = slap(t, 0.3, 0.4); if (!s0) return;
    const fp = rise ? eo(seg(t, 0.9, 1.6)) : 0, cy = 640 - 40 * fp;
    if (rise) {
      const p = seg(t, 0.9, 1.6);
      if (p > 0) arrow(ctx, 540, 1040, 540, lerp(1040, cy + 262, eo(p)), RED, sd + 3, 1, { hw: 100, sw: 32, hl: 66 });
      const sl = slap(t, 1.5, 0.36, 0.4); if (sl) stampAt(ctx, 830, 966, 200, 96, CREAM, sl, sd + 8, () => txt(ctx, '更贵', 0, 2, 60, RED), -0.14);
    }
    place(ctx, 540, cy, rise ? -0.012 : 0.012, s0.s, s0.a, () => {
      poly(ctx, ticketPoly(820, 500, 36, 22), CREAM, sd, { amp: 1.5, step: 13, lw: 6 });
      if (rise) {
        txt(ctx, '一箱货', -96, -176, 50, BROWN);
        const fs = 176, cx = -110; txt(ctx, d.price, cx, 14, fs, INK);
        txt(ctx, d.unit, cx + measure(ctx, d.price, fs) / 2 + 20 + 40, 38, 80, BROWN);
      } else {
        txt(ctx, '原价 ' + d.price + ' ' + d.unit, -96, -176, 50, BROWN);
        const sp = seg(t, 1.0, 1.3); if (sp > 0) hline(ctx, -250, -176, 60, -176, sd + 4, { prog: sp, lw: 6, ink: CORAL, amp: 1, bow: 0 });
        const v = lerp(parseFloat(d.price) || 0, parseFloat(d.after) || 0, eo(seg(t, 1.0, 1.8))), num = v.toFixed(1);
        const fs = 160, cx = -120; txt(ctx, num, cx, -16, fs, INK);
        txt(ctx, d.unit, cx + measure(ctx, '00.0', fs) / 2 + 20 + 40, 6, 80, BROWN);
        const sl = slap(t, 1.8, 0.4, 0.45); if (sl) stampAt(ctx, -96, 168, 300, 112, CREAM, sl, sd + 9, () => deltaStampInner(ctx, '−' + d.delta, sd + 3, GREEN, 60));
      }
    });
  }

  /* ================= 4. seats · 座位与乘客 ================= */
  function seats(ctx, t, o) {
    const d = o.data, ph = d.phase == null ? 0 : d.phase, cols = d.cols || 4, rows = d.rows || 3, pax = d.passengers == null ? 4 : d.passengers, sd = o.seed;
    const DX = 110, DY = 400, CW = 104, CH = 118, PAD = 18;
    const ext = ph === 0 ? eio(seg(t, 0.5, 1.8)) : (ph < 0 ? 0 : 1), deckW = PAD * 2 + cols * CW + 2 * CW * ext, deckH = PAD * 2 + rows * CH;
    const NEW = [[0, 4], [1, 4], [2, 4], [0, 5], [1, 5]], NT = [1.0, 1.18, 1.36, 1.5, 1.66];
    const OCC = [[0, 1], [1, 2], [2, 0], [0, 3]], EXTRA = [2, 2];
    const seatXY = (r, c) => [DX + PAD + c * CW + CW / 2, DY + PAD + r * CH + CH / 2];
    const R = DX + deckW;
    const seated = OCC.slice(0, Math.min(pax, OCC.length)).concat(ph === 2 ? [EXTRA] : []);
    /* 船体 + 甲板 */
    wave(ctx, 120, 860, 962, 7, 104, sd + 40, { lw: 6, ink: TEAL });
    wave(ctx, 170, 820, 994, 5, 128, sd + 41, { lw: 5, ink: TEAL, alpha: 0.55 });
    poly(ctx, [[110, DY + deckH], [110, 900], [160, 934], [R - 74, 934], [R + 14, 856], [R, DY + deckH]], SKY, sd + 1, { lw: 6, amp: 2, step: 18 });
    const holes = [250, 430]; if (R > 760) holes.push(640);
    holes.forEach((x, i) => { sticker(ctx, CREAM, sd + 10 + i, { w: 44, h: 44, r: 22, lw: 5, ox: x, oy: 862, build: () => { ctx.beginPath(); ctx.arc(0, 0, 22, 0, PI2); } }); });
    poly(ctx, [[118, DY - 18], [208, DY - 18], [208, DY + 40], [118, DY + 40]], CREAM, sd + 5, { lw: 5.5 });
    poly(ctx, [[133, DY - 6], [171, DY - 6], [171, DY + 18], [133, DY + 18]], SKY, sd + 6, { lw: 4, amp: 0.6, step: 10, shadow: false });
    place(ctx, DX + deckW / 2, DY + deckH / 2, 0, 1, null, () => sticker(ctx, CREAM, sd + 3, { w: deckW, h: deckH, r: 24, lw: 6 }));
    /* 座位：清晰的格子形状 */
    const blink = ph === 2 ? (t < 2.6 ? 0.45 - 0.45 * Math.cos(t * PI2 * 1.3) : 0.3) : 0;
    function seat(isNew, k, r, c) {
      place(ctx, 0, 0, (hash(k * 11) - 0.5) * 0.08, 1, null, () => {
        /* 座位格子缓存成小精灵（一次画好），每帧只贴图 */
        sprite(ctx, isNew ? 'seatNew' : 'seat', 132, 132, c2 => {
          sticker(c2, CREAM, 77, { w: 84, h: 84, r: 18, lw: 4.5, amp: 1.1 });
          sticker(c2, isNew ? MUST : SAGE, 78, { w: 56, h: 56, r: 14, lw: 4.5, amp: 0.9, shadow: false });
        });
        if (blink && !seated.some(s => s[0] === r && s[1] === c)) { ctx.globalAlpha *= blink * 0.75; ctx.fillStyle = CREAM; ctx.beginPath(); ctx.roundRect(-42, -42, 84, 84, 18); ctx.fill(); }
      });
    }
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const k = r * cols + c; let sl = { s: 1, a: 1 }; if (ph < 0) { sl = slap(t, 0.3 + 0.08 * k, 0.3); if (!sl) continue; }
      const [x, y] = seatXY(r, c); place(ctx, x, y, 0, sl.s, sl.a, () => seat(false, sd + 100 + k, r, c));
    }
    NEW.forEach((s, i) => {
      if (i >= Math.min(NEW.length, d.seatsAdd == null ? 5 : d.seatsAdd) || ph < 0) return;
      let sl = { s: 1, a: 1 }; if (ph === 0) { sl = slap(t, NT[i], 0.32); if (!sl) return; }
      const [x, y] = seatXY(s[0], s[1]); place(ctx, x, y, 0, sl.s, sl.a, () => seat(true, sd + 200 + i, s[0], s[1]));
    });
    /* 乘客：坐在座位上的小包裹 */
    seated.forEach((s, i) => {
      let sl = { s: 1, a: 1 };
      if (ph < 0) { const q = seg(t, 1.35 + 0.18 * i, 1.65 + 0.18 * i); if (q <= 0) return; sl = { s: 1 + 0.3 * (1 - eob(q)), a: Math.min(1, q * 2.5) }; }
      const [x, y] = seatXY(s[0], s[1]);
      place(ctx, x, y, (hash(sd + i * 7) - 0.5) * 0.3, sl.s, sl.a, () => {
        if (ph < 0 && i === Math.min(pax, OCC.length) - 1) place(ctx, 52, -36, 0.22, 1, null, () => { poly(ctx, ticketPoly(92, 54, 10, 6), SKY, sd + 320, { amp: 0.8, step: 9, lw: 4.5 }); hline(ctx, 24, -22, 24, 22, sd + 321, { lw: 3, dash: [5, 6], amp: 0.2, bow: 0 }); });
        iconParcel(ctx, 58, sd + 300 + i, 0);
      });
    });
    /* phase 1：只有 1 个新乘客慢吞吞挪进来坐下 */
    if (ph === 1) {
      const p = seg(t, 0.6, 2.4);
      if (p > 0) {
        const uu = p >= 1 ? 1 : p - 0.05 * Math.sin(p * PI2 * 2.5) * (1 - p) * 1.6, q = 1 - uu, [tx, ty] = seatXY(EXTRA[0], EXTRA[1]);
        const x = q * q * 900 + 2 * q * uu * 720 + uu * uu * tx, y = q * q * 330 + 2 * q * uu * 350 + uu * uu * ty, hop = (1 - uu) * Math.abs(Math.sin(uu * 18)) * 12;
        if (p < 1) { ctx.save(); ctx.globalAlpha = 0.7 * (1 - p * 0.5); for (let k = 0; k < 3; k++) hline(ctx, x + 38 + k * 12, y - 14 + k * 10, x + 60 + k * 12, y - 14 + k * 10, sd + 400 + k, { lw: 4, amp: 0.4, bow: 0 }); ctx.restore(); }
        place(ctx, x, y - hop, Math.sin(uu * 20) * 0.12, p < 1 ? 1.08 : 1, null, () => iconParcel(ctx, 60, sd + 306, 0));
      }
    }
    /* 标注 */
    if (ph < 0) {
      const [ex, ey] = seatXY(2, 3), [px, py] = seatXY(0, 3);
      pointer(ctx, '乘客', 50, 800, py, px + 34, py, tag(t, 2.15), sd + 70);
      pointer(ctx, '座位', 50, 800, ey + 20, ex + 46, ey, tag(t, 2.0), sd + 70);
    }
    if (ph === 0) { const [x, y] = seatXY(1, 5); pointer(ctx, '船位', 50, 880, y, x + 46, y, tag(t, 1.85), sd + 70, MUST); }
    /* phase 2：右侧竖轨道上的「票价」滑落 */
    if (ph === 2) {
      const p = seg(t, 0.3, 0.8);
      hline(ctx, 866, 380, 866, 1040, sd + 80, { prog: p, lw: 5, amp: 0.8, bow: 0 });
      hline(ctx, 894, 380, 894, 1040, sd + 81, { prog: p, lw: 5, amp: 0.8, bow: 0 });
      const sl = slap(t, 0.45, 0.35); if (sl) {
        const y = lerp(440, 880, eio(seg(t, 0.8, 2.2)));
        arrow(ctx, 880, y + 60, 880, y + 160, GREEN, sd + 82, 1, { hw: 64, sw: 22, hl: 40 });
        place(ctx, 880, y, 0, sl.s, sl.a, () => { sticker(ctx, CREAM, sd + 83, { w: 170, h: 86, r: 22, lw: 6 }); txt(ctx, '票价', 0, 2, 56, BROWN); });
      }
    }
  }

  /* ================= 5. chain · 倒着推一遍 ================= */
  function catmull(pts, n) {
    const P = [pts[0]].concat(pts, [pts[pts.length - 1]]), out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = P[i], p1 = P[i + 1], p2 = P[i + 2], p3 = P[i + 3];
      for (let j = 0; j < n; j++) {
        const u = j / n, u2 = u * u, u3 = u2 * u;
        out.push([0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * u + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * u2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * u3),
                  0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * u + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * u2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * u3)]);
      }
    }
    out.push(pts[pts.length - 1]); return out;
  }
  function chain(ctx, t, o) {
    const d = o.data, st = d.stage || 0, nodes = d.nodes || [], sd = o.seed;
    const P = [[240, 900], [410, 540], [680, 540], [850, 900]], R = 92, N = 40;
    const S = catmull(P, N), cum = [0]; for (let i = 1; i < S.length; i++) cum.push(cum[i - 1] + Math.hypot(S[i][0] - S[i - 1][0], S[i][1] - S[i - 1][1]));
    const total = cum[cum.length - 1], prog = st === 0 ? eo(seg(t, 0.3, 2.3)) : Math.min(1, t / 0.3), reach = total * prog;
    ctx.save(); ctx.fillStyle = INK;
    for (let s = 0; s < reach; s += 27) {
      let i = 1; while (i < cum.length - 1 && cum[i] < s) i++;
      const u = (s - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1), x = lerp(S[i - 1][0], S[i][0], u), y = lerp(S[i - 1][1], S[i][1], u);
      ctx.beginPath(); ctx.arc(x, y, 6 + hash(sd + i * 3) * 2.5, 0, PI2); ctx.fill();
    }
    ctx.restore();
    const icons = [iconBag, iconBox, (c, s) => iconShip(c, s, SKY), iconTicketSmall];
    nodes.forEach((nm, i) => {
      let sl; if (st === 0) { if (reach + 1 < cum[i * N]) return; sl = slap(t, 0.3 + 2.0 * cum[i * N] / total, 0.36); }
      else sl = slap(t, 0.02 + 0.1 * i, 0.32);
      if (!sl) return;
      const up = i === 1 || i === 2;
      place(ctx, P[i][0], P[i][1], 0, sl.s, sl.a, () => {
        sticker(ctx, CREAM, sd + 20 + i, { w: R * 2, h: R * 2, r: R, lw: 6, amp: 2.2 });
        place(ctx, 0, 0, 0, i === 2 ? 0.6 : i === 0 ? 0.78 : 0.8, null, () => icons[i](ctx, sd + 30 + i * 7));
      });
      const fs = fitSize(ctx, nm, 46, 300);
      txt(ctx, nm, P[i][0], up ? P[i][1] - R - 48 : P[i][1] + R + 48, fs, BROWN, { alpha: sl.a });
    });
    /* stage 1：外贸公司的小楼 + 指向轮船的箭头 */
    if (st === 1) {
      const sl = slap(t, 1.0, 0.4); if (sl) {
        place(ctx, 530, 800, -0.02, sl.s, sl.a, () => iconBuilding(ctx, sd + 50));
        txt(ctx, d.extra, 530, 960, 50, BROWN, { alpha: sl.a });
        const ap = seg(t, 1.35, 1.75); arrow(ctx, 580, 712, 626, 622, MUST, sd + 60, ap, { hw: 44, sw: 14, hl: 26, lw: 4.5 });
      }
    }
  }

  /* ================= 6. express · 两回事 ================= */
  function express(ctx, t, o) {
    const d = o.data, sd = o.seed, tr = !!d.trickle;
    const cards = [[290, 660, 0.5, SKY, d.left || {}, (c, s) => { place(c, 0, -2, 0, 1.2, null, () => iconShip(c, s + 30, TEAL)); place(c, 0, 140, -0.05, 0.9, null, () => iconTicketSmall(c, s + 33)); }],
                   [790, 660, 0.9, CREAM, d.right || {}, (c, s) => place(c, 0, 44, 0, 1.0, null, () => iconVan(c, s + 30))]];
    cards.forEach((k, i) => {
      const sl = slap(t, k[2], 0.4); if (!sl) return;
      place(ctx, k[0], k[1], i ? 0.02 : -0.02, sl.s, sl.a, () => {
        sticker(ctx, k[3], sd + 20 + i, { w: 380, h: 560, r: 54, lw: 6, amp: 2.6 });
        txt(ctx, k[4].label, 0, -218, 78, INK);
        k[5](ctx, sd + 40 + i * 9);
        txt(ctx, k[4].sub, 0, 240, fitSize(ctx, k[4].sub, 46, 340), BROWN);
      });
    });
    /* 中间一道手绘的「断开」 */
    const cp = seg(t, 1.0, 1.4);
    if (cp > 0) {
      hline(ctx, 540, 404, 540, 590, sd + 70, { prog: cp, lw: 4, dash: [16, 16], amp: 0.6, bow: 0 });
      hline(ctx, 540, 732, 540, 916, sd + 71, { lw: 4, dash: [16, 16], amp: 0.6, bow: 0 });
      place(ctx, 540, 386, 0, 1, cp, () => iconScissors(ctx, sd + 72));
    }
    const sn = slap(t, 1.4, 0.34, 0.4);
    if (sn) place(ctx, 540, 660, -0.06, sn.s * 0.86, sn.a, () => {
      hline(ctx, -58, -30, 58, -30, sd + 74, { lw: 11, amp: 0.5, bow: 0 });
      hline(ctx, -58, 30, 58, 30, sd + 75, { lw: 11, amp: 0.5, bow: 0 });
      hline(ctx, 26, -62, -26, 62, sd + 76, { lw: 11, amp: 0.5, bow: 0 });
    });
    /* 很细、走得很慢的虚线小箭头（只在 trickle 为 true 时） */
    if (tr) {
      const ap = seg(t, 1.6, 2.9);
      if (ap > 0) {
        ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.setLineDash([4, 14]);
        ctx.beginPath(); ctx.moveTo(540, 752); ctx.lineTo(540, 752 + 170 * ap); ctx.stroke(); ctx.setLineDash([]);
        if (ap > 0.92) { ctx.beginPath(); ctx.moveTo(530, 912); ctx.lineTo(540, 926); ctx.lineTo(550, 912); ctx.stroke(); }
        ctx.restore();
      }
      const sl = slap(t, 2.2, 0.36, 0.4), tl = String(d.trickleLabel || '');
      if (sl) { const fs = fitSize(ctx, tl, 48, 210), w = measure(ctx, tl, fs) + 56; stampAt(ctx, 540, 1002, w, 82, MUST, sl, sd + 80, () => txt(ctx, tl, 0, 2, fs, INK), -0.05); }
    }
  }

  /* ================= 7. end · 带走一句 ================= */
  function end(ctx, t, o) {
    const d = o.data, sd = o.seed, PY = 700;
    const sf = slap(t, 0.2, 0.3);
    if (sf) place(ctx, 540, PY, 0, sf.s, sf.a, () => {
      poly(ctx, [[0, 0], [-62, 72], [62, 72]], CREAM, sd + 1, { lw: 6, amp: 1.2 });
      hline(ctx, -120, 78, 120, 78, sd + 2, { lw: 7, amp: 1, bow: 0 });
    });
    const s0 = slap(t, 0.4, 0.4); if (!s0) return;
    const th = -0.09 * ebk(seg(t, 0.9, 1.6), 0.5);
    place(ctx, 540, PY - 190, th, 1.12 * s0.s, s0.a, () => {
      /* 大船票当横梁：左半边船 + 座位（大半空着），右半边两只慢吞吞的小包裹 */
      poly(ctx, ticketPoly(760, 260, 30, 18), CREAM, sd + 3, { amp: 1.6, step: 13, lw: 6 });
      hline(ctx, 0, -106, 0, 106, sd + 4, { lw: 3.5, dash: [10, 12], amp: 0.3, bow: 0 });
      [[-292, 0.36, -62], [-182, 0.44, -58], [-80, 0.34, -64]].forEach((s, i) => place(ctx, s[0], s[2] + Math.sin(t * 1.6 + i * 2.1) * 2, (hash(sd + 9 + i) - 0.5) * 0.14, s[1], null, () => iconShip(ctx, sd + 10 + i * 7, SKY)));
      for (let i = 0; i < 6; i++) {
        const x = -352 + 27 + i * 54;
        place(ctx, x, 4, (hash(sd + 50 + i) - 0.5) * 0.08, 1, null, () => {
          sticker(ctx, SAGE, sd + 60 + i, { w: 40, h: 34, r: 10, lw: 4.5, amp: 0.8, oy: -2 });
          sticker(ctx, SAGE, sd + 70 + i, { w: 50, h: 14, r: 7, lw: 4.5, amp: 0.6, oy: 22 });
        });
        if (i === 1 || i === 4) place(ctx, x, 0, 0, 1, null, () => iconParcel(ctx, 36, sd + 80 + i, 0));
      }
      [[110, -46], [262, 8]].forEach((p, i) => {
        const crawl = 8 * Math.sin(t * 1.3 + i * 2);
        for (let k = 0; k < 3; k++) hline(ctx, p[0] + crawl - 48 - k * 4, p[1] - 16 + k * 16, p[0] + crawl - 60 - k * 4, p[1] - 16 + k * 16, sd + 90 + i * 3 + k, { lw: 4, amp: 0.3, bow: 0, alpha: 0.7 });
        place(ctx, p[0] + crawl, p[1], (hash(sd + 30 + i) - 0.5) * 0.3, 1, null, () => iconParcel(ctx, 70, sd + 40 + i, 0));
      });
      txt(ctx, '船多', -190, 96, 52, BROWN); txt(ctx, '货少', 190, 96, 52, BROWN);
    });
    sticker(ctx, INK, sd + 5, { w: 22, h: 22, r: 11, lw: 0, build: () => { ctx.beginPath(); ctx.arc(540, PY, 11, 0, PI2); } });
    const tk = String(d.takeaway || ''), sb = String(d.sub || '');
    const s1 = slap(t, 1.4, 0.38), tfs = fitSize(ctx, tk, 92, 840, { w: 800 });
    if (s1) place(ctx, 540, 846, -0.01, s1.s, s1.a, () => txt(ctx, tk, 0, 0, tfs, INK, { w: 800 }));
    const up = seg(t, 1.95, 2.25); if (up > 0) { const w = measure(ctx, tk, tfs, { w: 800 }); hline(ctx, 540 - w / 2, 902, 540 + w / 2, 902, sd + 6, { prog: up, lw: 7, ink: CORAL, amp: 1, bow: 0 }); }
    const s2 = slap(t, 1.7, 0.38), sfs = fitSize(ctx, sb, 56, 850, { kai: true, w: 700 });
    if (s2) txt(ctx, sb, 540, 974, sfs, TEAL, { alpha: s2.a, kai: true, w: 700 });
  }

  /* ================= 8. concept · 通用概念映射 ================= */
  function concept(ctx, t, o) {
    const d = o.data, sd = o.seed;
    const cards = [
      { x: 240, y: 700, w: 260, h: 200, title: String(d.left || '新闻事实'), sub: String(d.leftSub || ''), color: SKY, delay: 0.2 },
      { x: 540, y: 700, w: 300, h: 230, title: String(d.center || '核心概念'), sub: String(d.centerSub || ''), color: MUST, delay: 0.5 },
      { x: 840, y: 700, w: 260, h: 200, title: String(d.right || '生活意义'), sub: String(d.rightSub || ''), color: SAGE, delay: 0.9 },
    ];
    cards.forEach((c, i) => {
      const sl = slap(t, c.delay, 0.38); if (!sl) return;
      place(ctx, c.x, c.y, i === 1 ? 0 : (i ? 0.025 : -0.025), sl.s, sl.a, () => {
        sticker(ctx, c.color, sd + 10 + i, { w: c.w, h: c.h, r: 28, lw: 6, amp: 1.8 });
        txt(ctx, c.title, 0, c.sub ? -24 : 0, fitSize(ctx, c.title, i === 1 ? 66 : 54, c.w - 36), INK);
        if (c.sub) txt(ctx, c.sub, 0, 56, fitSize(ctx, c.sub, 38, c.w - 32), BROWN);
      });
    });
    const ap = seg(t, 1.2, 1.7);
    arrow(ctx, 382, 700, 382 + 70 * ap, 700, TEAL, sd + 30, ap, { hw: 30, sw: 12, hl: 24 });
    arrow(ctx, 698, 700, 698 + 70 * ap, 700, TEAL, sd + 31, ap, { hw: 30, sw: 12, hl: 24 });
    const bottom = String(d.bottom || ''), bs = slap(t, 1.65, 0.4);
    if (bottom && bs) {
      const fs = fitSize(ctx, bottom, 48, 850), w = measure(ctx, bottom, fs) + 70;
      stampAt(ctx, 540, 1040, w, 92, CREAM, bs, sd + 40, () => txt(ctx, bottom, 0, 2, fs, BROWN));
    }
  }

  /* ================= 9. compare · 通用双面对照 ================= */
  function compare(ctx, t, o) {
    const d = o.data, sd = o.seed;
    const cards = [
      { x: 290, title: String(d.left || '表面看到'), sub: String(d.leftSub || ''), color: SKY, delay: 0.25 },
      { x: 790, title: String(d.right || '实际含义'), sub: String(d.rightSub || ''), color: SAGE, delay: 0.65 },
    ];
    cards.forEach((c, i) => {
      const sl = slap(t, c.delay, 0.4); if (!sl) return;
      place(ctx, c.x, 650, i ? 0.02 : -0.02, sl.s, sl.a, () => {
        sticker(ctx, c.color, sd + 50 + i, { w: 380, h: 500, r: 48, lw: 6, amp: 2.2 });
        txt(ctx, c.title, 0, -72, fitSize(ctx, c.title, 66, 330), INK);
        txt(ctx, c.sub, 0, 70, fitSize(ctx, c.sub, 44, 320), BROWN);
      });
    });
    const relation = String(d.relation || '对照'), rs = slap(t, 1.05, 0.36);
    if (rs) stampAt(ctx, 540, 650, 190, 100, MUST, rs, sd + 60, () => txt(ctx, relation, 0, 2, fitSize(ctx, relation, 58, 150), INK));
    const bottom = String(d.bottom || ''), bs = slap(t, 1.45, 0.4);
    if (bottom && bs) txt(ctx, bottom, 540, 1050, fitSize(ctx, bottom, 48, 820), BROWN, { alpha: bs.a });
  }

  const FN = { news, index, ticket, seats, chain, express, end, concept, compare };

  /* ---------- 纸面（离屏缓存，懒加载一次） ---------- */
  let paper = null;
  function getPaper() {
    if (paper) return paper;
    const cv = document.createElement('canvas'); cv.width = L.W; cv.height = L.H;
    const c = cv.getContext('2d'), img = c.createImageData(L.W, L.H), dd = img.data, r = rng(20241128);
    for (let i = 0; i < dd.length; i += 4) { const n = (r() - 0.5) * 11; dd[i] = 247 + n; dd[i + 1] = 239 + n * 0.95; dd[i + 2] = 223 + n * 0.8; dd[i + 3] = 255; }
    c.putImageData(img, 0, 0);
    c.strokeStyle = 'rgba(120,90,60,.07)'; c.lineWidth = 1.2; c.lineCap = 'round';
    for (let i = 0; i < 520; i++) { const x = r() * L.W, y = r() * L.H, a = r() * Math.PI, l = 6 + r() * 22; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
    paper = cv; return paper;
  }
  /* 整页底：纸面 + kicker 小标签（在标题上方）+ 标题，都落在 L.title 内 */
  function frame(ctx, data) {
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.shadowColor = 'rgba(0,0,0,0)'; ctx.shadowBlur = 0;
    ctx.drawImage(getPaper(), 0, 0);
    const T = L.title, k = String(data.kicker || ''), ti = String(data.title || '');
    const kf = fitSize(ctx, k, 38, 300), kw = measure(ctx, k, kf) + 48, kh = 44;
    if (k) place(ctx, T.x + kw / 2, T.y + 1 + kh / 2, -0.035, 1, null, () => { sticker(ctx, CREAM, 11, { w: kw, h: kh, r: 18, lw: 4.5, amp: 1.4 }); txt(ctx, k, 0, 2, kf, '#5B3A29'); });
    if (ti) {
      const fs = fitSize(ctx, ti, 64, T.w - 8);
      txt(ctx, ti, T.x, k ? T.y + 45 + 14 + fs / 2 : T.y + T.h / 2, fs, BROWN, { align: 'left' });
    }
    ctx.restore();
  }
  function draw(ctx, name, t, o) {
    const fn = FN[name]; if (!fn) return;
    o = o || {}; const data = Object.assign({ kicker: '', title: '' }, o.data || {});
    ctx.save(); ctx.beginPath(); ctx.rect(C.x, C.y, C.w, C.h); ctx.clip();
    fn(ctx, Math.max(0, +t || 0), { dur: o.dur || 3.5, data, seed: (o.seed == null ? 7 : o.seed) | 0 });
    ctx.restore();
  }
  window.Diagrams = { style: 'sticker', L, frame, draw, names: ['news', 'index', 'ticket', 'seats', 'chain', 'express', 'end', 'concept', 'compare'] };
})();
