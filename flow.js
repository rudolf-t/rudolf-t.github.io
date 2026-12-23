// Choked flow through an orifice into a tank, drawn as a cutaway of a molded part.
// Color is static temperature relative to the supply. Up to the tank it comes from
// ideal-gas relations (gamma = 1.4) applied to the drawn width of the flow.
// The slider changes the hole. Flow through a choked hole grows with its area,
// and a faster fill leaves the tank warmer. The tank is a sketch, not a calculation.
(() => {
  const fig = document.getElementById('flow'), cv = fig.querySelector('canvas'), ctx = cv.getContext('2d');
  const slider = document.getElementById('hole');
  const FACE = .30, BACK = .318, DISK = .50, LINE = .63, END = .95;
  const PIPE = .18, JET = .145, TANK = .375, G = 1.4, SPEED = .35, N = 600;
  let HOLE = .04, table = [], warm = 1;

  const full = PIPE * .92, smooth = t => t * t * (3 - 2 * t);
  const half = x =>                       // half-width of the moving gas
    x < FACE ? HOLE + (full - HOLE) * (1 - (Math.max(x, 0) / FACE) ** 4) ** 1.4 :
    x < BACK ? HOLE :
    x < DISK ? HOLE + (JET - HOLE) * Math.sin(Math.PI / 2 * (x - BACK) / (DISK - BACK)) ** .85 :
    JET + (full - JET) * smooth(Math.min(1, (x - DISK) / (LINE - DISK)));
  const area = m => (2 / (G + 1) * (1 + (G - 1) / 2 * m * m)) ** ((G + 1) / (2 * (G - 1))) / m;
  const mach = (ratio, fast) => {         // invert the area-Mach relation
    let lo = fast ? 1 : .01, hi = fast ? 6 : 1;
    for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; (area(m) > ratio) === fast ? hi = m : lo = m; }
    return (lo + hi) / 2;
  };
  function build() {
    HOLE = +slider.value / 1000;
    slider.setAttribute('aria-valuetext', HOLE < .035 ? 'Small' : HOLE < .053 ? 'Medium' : 'Large');
    warm = .5 + .5 * Math.min(1, (HOLE - .02) / .028);
    const m1 = mach(JET / HOLE, true);    // normal shock at the end of the jet
    const star = JET / area(Math.sqrt((1 + (G - 1) / 2 * m1 * m1) / (G * m1 * m1 - (G - 1) / 2)));
    table = Array.from({ length: N + 1 }, (_, i) => {
      const x = LINE * i / N, h = half(x);
      const m = x < BACK ? mach(Math.max(1, h / HOLE), false) : x < DISK ? mach(Math.max(1, h / HOLE), true) : mach(h / star, false);
      const t = 1 / (1 + (G - 1) / 2 * m * m);
      return { v: m * Math.sqrt(t), t };
    });
  }
  const at = x => table[Math.max(0, Math.min(N, Math.round(x / LINE * N)))];

  const COLD = [40, 104, 255], MID = [66, 69, 76], HOT = [255, 90, 31];
  const mix = (to, a) => `rgb(${MID.map((c, j) => Math.round(c + (to[j] - c) * a))})`;
  const shade = t => mix(COLD, Math.min(1, Math.max(0, (1 - t) / .5)) ** .8);

  // still = the molded part, redrawn only when the size or the hole changes; cv = moving gas on top
  const still = cv.parentNode.insertBefore(document.createElement('canvas'), cv), bg = still.getContext('2d');
  still.className = 'still'; still.setAttribute('aria-hidden', 'true');
  let W = 0, H = 0, D = 1, body = null, trim = null, parts = [], owed = 0;
  const Y = f => H / 2 + f * H;
  const tankPath = c => {
    const x0 = LINE * W, x1 = END * W, t = Y(-TANK), b = Y(TANK), r = Math.min(TANK * H, (x1 - x0) * .42);
    c.moveTo(x0, Y(-PIPE)); c.quadraticCurveTo(x0, t, x0 + r, t); c.lineTo(x1 - r, t);
    c.quadraticCurveTo(x1, t, x1, H / 2); c.quadraticCurveTo(x1, b, x1 - r, b);
    c.lineTo(x0 + r, b); c.quadraticCurveTo(x0, b, x0, Y(PIPE)); c.closePath();
  };
  const cavity = c => { c.beginPath(); tankPath(c); c.rect(-40, Y(-PIPE), LINE * W + 41, 2 * PIPE * H); };

  const sheet = () => { const k = document.createElement('canvas'); k.width = cv.width; k.height = cv.height; const c = k.getContext('2d'); c.scale(D, D); return [k, c]; };
  const grad = (c, x0, y0, x1, y1, ...s) => { const g = c.createLinearGradient(x0, y0, x1, y1); s.forEach((v, i) => g.addColorStop(i / (s.length - 1), v)); return g; };
  // lift a shape off the page: light from above left, soft shadow below right
  const lift = (c, k, put) => {
    k *= Math.min(1, H / 360);
    for (const [col, x, y, blur] of [['rgba(255,255,255,.3)', -1, -1.5, 1.5], ['rgba(0,0,0,.62)', 9, 13, 22], ['rgba(0,0,0,.5)', 1, 2, 4]]) {
      c.save(); c.shadowColor = col; c.shadowOffsetX = x * k * D; c.shadowOffsetY = y * k * D; c.shadowBlur = blur * k * D; put(); c.restore();
    }
  };
  const key = (c, x, y, w, h, r, paint, k) => lift(c, k, () => { c.fillStyle = paint; c.beginPath(); c.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); c.fill(); });
  const sizes = () => ({ wall: Math.max(9, H * .042), mid: (FACE + BACK) / 2 * W, pw: Math.max(7, W * .0115), fw: Math.max(11, W * .019), reach: .12 * H });

  function size() {
    D = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight;
    for (const [k, c] of [[cv, ctx], [still, bg]]) { k.width = W * D; k.height = H * D; c.setTransform(D, 0, 0, D, 0, 0); }
    const { wall, mid, pw, fw, reach } = sizes(); let c;
    // the casing and its hollow inside
    [body, c] = sheet();
    const [b, o] = sheet(); o.fillStyle = o.strokeStyle = grad(o, 0, Y(-TANK), 0, Y(TANK), '#414247', '#2d2e32', '#222326');
    o.beginPath(); tankPath(o); o.fill(); o.lineWidth = wall * 2; o.lineJoin = 'round'; o.stroke();
    o.fillRect(-40, Y(-PIPE) - wall, LINE * W + 60, 2 * (PIPE * H + wall));
    lift(c, 1, () => c.drawImage(b, 0, 0, W, H));
    c.save(); cavity(c); c.clip(); c.fillStyle = '#070808'; c.fillRect(0, 0, W, H); c.restore();
    // what sits over the gas: shadow from the casing edge, then nuts and flanges
    [trim, c] = sheet();
    c.save(); cavity(c); c.clip();
    c.shadowColor = 'rgba(20,22,30,.6)'; c.shadowBlur = 16 * D; c.shadowOffsetX = 4 * D; c.shadowOffsetY = 7 * D; c.strokeStyle = '#0c0d0e'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(-40, Y(-PIPE)); c.lineTo(LINE * W, Y(-PIPE)); c.moveTo(-40, Y(PIPE)); c.lineTo(LINE * W, Y(PIPE)); c.stroke();
    const x0 = LINE * W, x1 = END * W, t = Y(-TANK), e = Y(TANK), r = Math.min(TANK * H, (x1 - x0) * .42);
    c.beginPath(); c.moveTo(x0, Y(-PIPE)); c.quadraticCurveTo(x0, t, x0 + r, t); c.lineTo(x1 - r, t); c.quadraticCurveTo(x1, t, x1, H / 2);
    c.quadraticCurveTo(x1, e, x1 - r, e); c.lineTo(x0 + r, e); c.quadraticCurveTo(x0, e, x0, Y(PIPE)); c.stroke(); c.restore();
    for (const k of [-1, 1]) {
      const fy = k < 0 ? Y(-PIPE) - reach : Y(PIPE), by = k < 0 ? fy + reach * .38 : fy + reach * .62;
      key(c, mid - pw / 2 - fw * 1.75, by - reach * .17, fw * 3.5 + pw, reach * .34, fw * .3, grad(c, 0, by - reach * .17, 0, by + reach * .17, '#4a4b50', '#333438', '#1f2022'), .5);
      const steel = grad(c, mid - fw, 0, mid + fw * 1.4, 0, '#46474c', '#36373b', '#27282b');
      key(c, mid - pw / 2 - fw, fy, fw - 1, reach, fw * .4, steel, .6); key(c, mid + pw / 2 + 1, fy, fw - 1, reach, fw * .4, steel, .6);
    }
    gas();
  }

  function gas() {
    const c = bg, { mid, pw, reach } = sizes();
    c.clearRect(0, 0, W, H); c.drawImage(body, 0, 0, W, H);
    const s = c.createLinearGradient(0, 0, LINE * W, 0);
    for (let i = 0; i <= 120; i++) s.addColorStop(i / 120, shade(at(LINE * i / 120).t));
    c.fillStyle = s; c.beginPath();
    for (let i = 0; i <= 300; i++) { const x = LINE * i / 300; c[i ? 'lineTo' : 'moveTo'](x * W + (i === 300 ? 1 : 0), Y(-half(x))); }
    for (let i = 300; i >= 0; i--) { const x = LINE * i / 300; c.lineTo(x * W + (i === 300 ? 1 : 0), Y(half(x))); }
    c.fill();
    const g = c.createLinearGradient(LINE * W, 0, END * W, 0);
    g.addColorStop(0, shade(at(LINE).t)); g.addColorStop(.25, mix(HOT, warm * .55)); g.addColorStop(.5, mix(HOT, warm)); g.addColorStop(1, mix(HOT, warm));
    c.fillStyle = g; c.beginPath(); tankPath(c); c.fill();
    c.drawImage(trim, 0, 0, W, H);
    const y0 = Y(-PIPE) - reach * 1.16, y1 = Y(PIPE) + reach * 1.16, paint = grad(c, mid - pw / 2, 0, mid + pw / 2, 0, '#ffd84a', '#ffc400', '#eaa900');
    key(c, mid - pw / 2, y0, pw, Y(-HOLE) - y0, pw * .4, paint, .5); key(c, mid - pw / 2, Y(HOLE), pw, y1 - Y(HOLE), pw * .4, paint, .5);
  }

  function step(dt) {
    for (owed += dt * 42 * HOLE / .04; owed >= 1; owed--) parts.push({ x: 0, e: Math.random() * 1.9 - .95, age: -1 });
    for (const p of parts) {
      if (p.age < 0) {
        p.x += at(p.x).v * SPEED * dt;
        if (p.x >= LINE) { p.age = 0; p.life = 7 + Math.random() * 7; p.X = .02; p.Y = p.e * full / TANK; }
      } else {                            // swirl inside the tank
        const a = Math.PI * (.14 + .86 * p.X), b = Math.PI * p.Y;
        p.u = .36 * Math.cos(b) * Math.sin(a); p.w = -.31 * Math.cos(a) * Math.sin(b);
        p.X = Math.min(.98, Math.max(.015, p.X + p.u * dt)); p.Y += p.w * dt; p.age += dt;
        const n = .16 * Math.sqrt(dt) * Math.min(1, p.age);   // turbulent mixing
        p.X += (Math.random() - .5) * n; p.Y = Math.max(-.96, Math.min(.96, p.Y + (Math.random() - .5) * n * 2));
      }
    }
    parts = parts.filter(p => p.age < 0 || p.age < p.life);
  }
  function draw() {
    ctx.clearRect(0, 0, W, H); ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1.5, H * .0065);
    const dark = new Path2D(), light = new Path2D(), swirl = new Path2D(), fading = [], L = (END - LINE) * W;
    for (const p of parts) if (p.age < 0) {
      const s = at(p.x), tail = Math.max(0, p.x - Math.max(3 / W, s.v * SPEED * .06)), k = s.t < .82 ? light : dark;
      k.moveTo(tail * W, Y(p.e * half(tail))); k.lineTo(p.x * W, Y(p.e * half(p.x)));
    } else {
      const x = LINE * W + p.X * L, y = Y(p.Y * TANK), dx = (p.u || .1) * L, dy = (p.w || 0) * TANK * H, l = Math.hypot(dx, dy) || 1, q = Math.max(3, l * .09) / l;
      const left = p.life - p.age, k = left >= 1 ? swirl : new Path2D(); if (left < 1) fading.push([left, k]);
      k.moveTo(x - dx * q, y - dy * q); k.lineTo(x, y);
    }
    ctx.strokeStyle = '#fff'; ctx.stroke(light); ctx.strokeStyle = '#f1f1f3'; ctx.stroke(dark);
    ctx.save(); ctx.beginPath(); tankPath(ctx); ctx.clip(); ctx.stroke(swirl);
    for (const [a, k] of fading) { ctx.globalAlpha = a; ctx.stroke(k); }
    ctx.restore();
  }

  build(); size(); for (let i = 0; i < 600; i++) step(.04); draw();
  let due = 0;                            // redraw at most once a frame while dragging
  slider.addEventListener('input', () => { cancelAnimationFrame(due); due = requestAnimationFrame(() => { build(); gas(); draw(); }); });
  new ResizeObserver(() => { if (cv.clientWidth !== W || cv.clientHeight !== H) { size(); draw(); } }).observe(cv);
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  let seen = false, last = 0;
  const loop = now => {
    if (!seen) return;
    if (!fig.classList.contains('paused')) { step(Math.max(0, Math.min(.04, (now - last) / 1000))); draw(); }
    last = now; requestAnimationFrame(loop);
  };
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !seen) { seen = true; last = performance.now(); requestAnimationFrame(loop); }
    else if (!e.isIntersecting) seen = false;
  }).observe(cv);
})();
