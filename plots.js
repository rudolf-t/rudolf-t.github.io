// The two model plots. Both share a time axis, so pointing at one reads out both.
// Values were traced from the EES plots, one every 2 seconds.
(() => {
  const T = 100, CHOKE = 48;              // seconds; the hole stops being choked around CHOKE
  const plots = [
    { id: 'plot-flow', unit: 'g/s', max: 5, ticks: [0, 1, 2, 3, 4, 5], color: '#ffc400', data: [4.312, 4.312, 4.306, 4.3, 4.294, 4.288, 4.288, 4.281, 4.275, 4.269, 4.263, 4.263, 4.256, 4.25, 4.244, 4.237, 4.231, 4.231, 4.225, 4.219, 4.213, 4.213, 4.206, 4.194, 4.186, 4.163, 4.13, 4.088, 4.042, 3.975, 3.911, 3.825, 3.742, 3.638, 3.536, 3.419, 3.294, 3.162, 3.025, 2.875, 2.724, 2.557, 2.392, 2.219, 2.043, 1.856, 1.674, 1.48] },
    { id: 'plot-pressure', unit: 'MPa', max: 15, ticks: [0, 5, 10, 15], color: '#ececee', data: [0.1, 0.46, 0.806, 1.147, 1.5, 1.84, 2.194, 2.534, 2.888, 3.228, 3.566, 3.919, 4.259, 4.597, 4.934, 5.288, 5.628, 5.965, 6.303, 6.64, 6.978, 7.315, 7.653, 7.99, 8.328, 8.665, 9.0, 9.322, 9.656, 9.975, 10.292, 10.594, 10.894, 11.194, 11.476, 11.758, 12.036, 12.281, 12.525, 12.769, 12.994, 13.2, 13.405, 13.578, 13.76, 13.895, 14.042, 14.175, 14.287, 14.381, 14.419] }
  ];
  const NS = 'http://www.w3.org/2000/svg';
  const el = (parent, tag, at, text) => {
    const n = document.createElementNS(NS, tag);
    for (const k in at) n.setAttribute(k, at[k]);
    if (text !== undefined) n.textContent = text;
    return parent.appendChild(n);
  };
  let now = null;                         // index of the time being read, or null
  const show = i => { now = i; plots.forEach(p => p.read()); };

  for (const p of plots) {
    const box = document.getElementById(p.id), svg = el(box, 'svg', { tabindex: 0, role: 'img', 'aria-label': box.dataset.label });
    const out = box.parentNode.querySelector('output'), last = p.data.length - 1;
    let X, Y, line, dot, H;
    const draw = () => {
      const W = box.clientWidth, l = 30, r = 14, t = 30, b = 30; H = Math.round(Math.min(320, Math.max(220, W * .58)));
      X = s => l + s / T * (W - l - r); Y = v => H - b - v / p.max * (H - t - b);
      svg.replaceChildren(); svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('height', H);
      for (const v of p.ticks) { el(svg, 'line', { x1: l, x2: W - r, y1: Y(v), y2: Y(v), class: 'grid' }); el(svg, 'text', { x: l - 10, y: Y(v) + 5, 'text-anchor': 'end' }, v); }
      for (const s of [0, 20, 40, 60, 80, 100]) el(svg, 'text', { x: X(s), y: H - 6, 'text-anchor': s === 100 ? 'end' : 'middle' }, s === 100 ? '100 s' : s);
      el(svg, 'line', { x1: X(CHOKE), x2: X(CHOKE), y1: 6, y2: H - b, class: 'mark' });
      el(svg, 'text', { x: X(CHOKE) - 10, y: 17, 'text-anchor': 'end' }, 'Choked'); el(svg, 'text', { x: X(CHOKE) + 10, y: 17 }, 'Not choked');
      const d = p.data.map((v, i) => `${i ? 'L' : 'M'}${X(i * 2).toFixed(1)} ${Y(v).toFixed(1)}`).join('');
      el(svg, 'path', { d: `${d}V${Y(0)}H${X(0)}Z`, fill: p.color, opacity: .09 });
      el(svg, 'path', { d, fill: 'none', stroke: p.color, 'stroke-width': 2.5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
      line = el(svg, 'line', { y1: t - 6, y2: H - b, class: 'cross' });
      dot = el(svg, 'circle', { r: 5.5, fill: p.color, class: 'dot' });
      p.read();
    };
    p.read = () => {
      const i = now === null ? last : Math.min(now, last), gone = now !== null && now > last;
      line.style.display = now === null ? 'none' : ''; dot.style.display = gone ? 'none' : '';
      line.setAttribute('x1', X(gone ? now * 2 : i * 2)); line.setAttribute('x2', X(gone ? now * 2 : i * 2));
      dot.setAttribute('cx', X(i * 2)); dot.setAttribute('cy', Y(p.data[i]));
      out.replaceChildren(Object.assign(document.createElement('b'), { textContent: gone ? '–' : `${p.data[i].toFixed(1)} ${p.unit}` }), ` at ${(gone ? now : i) * 2} s`);
    };
    const point = e => show(Math.max(0, Math.min(T / 2, Math.round((e.clientX - svg.getBoundingClientRect().left - X(0)) / (X(T) - X(0)) * T / 2))));
    svg.addEventListener('pointermove', point); svg.addEventListener('pointerdown', point);
    svg.addEventListener('pointerleave', () => show(null)); svg.addEventListener('blur', () => show(null));
    svg.addEventListener('keydown', e => {
      const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!step) return;
      e.preventDefault(); show(Math.max(0, Math.min(T / 2, (now === null ? last : now) + step)));
    });
    draw(); let w = box.clientWidth;
    new ResizeObserver(() => { if (box.clientWidth !== w) { w = box.clientWidth; draw(); } }).observe(box);
  }
})();
