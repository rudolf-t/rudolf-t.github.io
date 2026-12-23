// Choked flow through an orifice into a tank.
// Colour is static temperature relative to the supply. Up to the tank it comes from
// ideal-gas relations (gamma = 1.4) applied to the drawn width of the flow.
(() => {
  const fig = document.getElementById('flow');
  const cv = fig.querySelector('canvas'), ctx = cv.getContext('2d');
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;

  // Layout. x is a fraction of the width, heights are fractions of the figure height.
  const FACE = .30, BACK = .318, DISK = .50, LINE = .63, END = .985;
  const PIPE = .20, HOLE = .04, JET = .15, TANK = .42, G = 1.4, SPEED = .35;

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
  const N = 600, table = [];
  const m1 = mach(JET / HOLE, true);      // normal shock at the end of the jet
  const m2 = Math.sqrt((1 + (G - 1) / 2 * m1 * m1) / (G * m1 * m1 - (G - 1) / 2));
  const star = JET / area(m2);
  for (let i = 0; i <= N; i++) {
    const x = LINE * i / N, h = half(x);
    const m = x < BACK ? mach(Math.max(1, h / HOLE), false) : x < DISK ? mach(Math.max(1, h / HOLE), true) : mach(h / star, false);
    const t = 1 / (1 + (G - 1) / 2 * m * m);
    table.push({ v: m * Math.sqrt(t), t });
  }
  const at = x => table[Math.max(0, Math.min(N, Math.round(x / LINE * N)))];

  const COLD = [70, 166, 255], MID = [205, 214, 224], HOT = [255, 146, 56];
  const shades = Array.from({ length: 65 }, (_, i) => {
    const k = i / 32 - 1, to = k < 0 ? COLD : HOT, a = Math.abs(k) ** .8;
    return `rgb(${MID.map((c, j) => Math.round(c + (to[j] - c) * a))})`;
  });
  const shade = t => shades[Math.round(32 + 32 * Math.max(-1, Math.min(1, t < 1 ? (t - 1) / .6 : (t - 1) / .22)))];

  let W = 0, H = 0, back = null, parts = [], owed = 0;
  const Y = f => H / 2 + f * H;

  const tankPath = c => {
    const x0 = LINE * W, x1 = END * W, t = Y(-TANK), b = Y(TANK), r = Math.min(TANK * H, (x1 - x0) * .42);
    c.moveTo(x0, Y(-PIPE)); c.quadraticCurveTo(x0, t, x0 + r, t); c.lineTo(x1 - r, t);
    c.quadraticCurveTo(x1, t, x1, H / 2); c.quadraticCurveTo(x1, b, x1 - r, b);
    c.lineTo(x0 + r, b); c.quadraticCurveTo(x0, b, x0, Y(PIPE));
  };

  function size() {
    const d = Math.min(2, devicePixelRatio || 1);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
    back = document.createElement('canvas'); back.width = cv.width; back.height = cv.height;
    const c = back.getContext('2d'); c.scale(d, d);
    // flow lines
    c.lineWidth = 1.25; c.globalAlpha = .5;
    for (let n = -5; n <= 5; n++) for (let i = 0; i < N; i += 4) {
      const a = LINE * i / N, b = LINE * (i + 4.5) / N, e = n / 5.4;
      c.strokeStyle = shade(at(a).t); c.beginPath();
      c.moveTo(a * W, Y(e * half(a))); c.lineTo(b * W, Y(e * half(b))); c.stroke();
    }
    // edge of the jet and the shock that ends it
    c.globalAlpha = .75; c.strokeStyle = shades[0]; c.setLineDash([4, 4]); c.beginPath();
    for (const s of [-1, 1]) for (let i = 0; i <= 40; i++) {
      const x = BACK + (DISK - BACK) * i / 40; c[i ? 'lineTo' : 'moveTo'](x * W, Y(s * half(x)));
    }
    c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
    c.strokeStyle = css('--ink'); c.lineWidth = 1.5; c.beginPath();
    c.moveTo(DISK * W, Y(-JET)); c.quadraticCurveTo((DISK + .006) * W, H / 2, DISK * W, Y(JET)); c.stroke();
    // warm glow in the tank, composite overwrap, then walls
    const g = c.createLinearGradient(LINE * W, 0, END * W, 0);
    g.addColorStop(0, 'rgba(255,146,56,0)'); g.addColorStop(1, 'rgba(255,146,56,.16)');
    c.fillStyle = g; c.beginPath(); tankPath(c); c.fill();
    c.strokeStyle = css('--ring'); c.lineWidth = 9; c.setLineDash([2, 3]); c.beginPath(); tankPath(c); c.stroke();
    c.setLineDash([]); c.strokeStyle = css('--ink'); c.lineWidth = 2; c.beginPath(); tankPath(c);
    for (const s of [-1, 1]) { c.moveTo(0, Y(s * PIPE)); c.lineTo(LINE * W, Y(s * PIPE)); }
    c.stroke();
    // orifice plate
    c.fillStyle = css('--red');
    for (const s of [-1, 1]) c.fillRect(FACE * W, Math.min(Y(s * HOLE), Y(s * PIPE)), (BACK - FACE) * W, (PIPE - HOLE) * H);
  }

  function step(dt) {
    for (owed += dt * 42; owed >= 1; owed--) parts.push({ x: 0, e: Math.random() * 1.9 - .95, age: -1 });
    for (const p of parts) {
      if (p.age < 0) {
        p.x += at(p.x).v * SPEED * dt;
        if (p.x >= LINE) { p.age = 0; p.life = 7 + Math.random() * 7; p.X = .02; p.Y = p.e * full / TANK; }
      } else {                            // swirl inside the tank, warming as it fills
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
    ctx.clearRect(0, 0, W, H); ctx.drawImage(back, 0, 0, W, H);
    ctx.lineCap = 'round'; ctx.lineWidth = 2.2;
    for (const p of parts) if (p.age < 0) {
      const s = at(p.x), tail = Math.max(0, p.x - Math.max(3 / W, s.v * SPEED * .06));
      ctx.strokeStyle = shade(s.t); ctx.beginPath();
      ctx.moveTo(tail * W, Y(p.e * half(tail))); ctx.lineTo(p.x * W, Y(p.e * half(p.x))); ctx.stroke();
    }
    ctx.save(); ctx.beginPath(); tankPath(ctx); ctx.closePath(); ctx.clip();
    const L = (END - LINE) * W;
    for (const p of parts) if (p.age >= 0) {
      const x = LINE * W + p.X * L, y = Y(p.Y * TANK), dx = (p.u || .1) * L, dy = (p.w || 0) * TANK * H, l = Math.hypot(dx, dy) || 1;
      const k = Math.max(3, l * .09) / l;
      ctx.globalAlpha = Math.min(1, p.life - p.age); ctx.strokeStyle = shade(1 + .22 * Math.min(1, p.age / 4));
      ctx.beginPath(); ctx.moveTo(x - dx * k, y - dy * k); ctx.lineTo(x, y); ctx.stroke();
    }
    ctx.restore(); ctx.globalAlpha = 1;
  }

  size(); for (let i = 0; i < 600; i++) step(.04); draw();
  new ResizeObserver(() => { if (cv.clientWidth !== W || cv.clientHeight !== H) { size(); draw(); } }).observe(cv);
  if (still) return;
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
