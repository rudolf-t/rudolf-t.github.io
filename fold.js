// Smooth open and close for the <details> buttons. Without this script they still work, just instantly.
(() => {
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  for (const d of document.querySelectorAll('details')) {
    const button = d.querySelector('summary'), fold = document.createElement('div');
    fold.className = 'fold'; fold.append(button.nextElementSibling); d.append(fold);
    const items = [...fold.firstElementChild.children];
    let slide = null;
    button.addEventListener('click', e => {
      if (calm.matches) return;
      e.preventDefault();
      const opening = !d.open || d.classList.contains('closing');
      const from = d.open ? fold.offsetHeight : 0;      // start from wherever it is now, even mid-slide
      if (slide) slide.cancel();
      d.open = true; d.classList.toggle('closing', !opening);
      const full = fold.offsetHeight, to = opening ? full : 0;
      const ms = (opening ? 520 : 380) * Math.max(.35, Math.abs(to - from) / full);
      const now = slide = fold.animate({ height: [from + 'px', to + 'px'] }, { duration: ms, easing: 'cubic-bezier(.3,0,.1,1)', fill: 'forwards' });
      if (opening && !from) items.forEach((el, i) => el.animate(
        { opacity: [0, 1], transform: ['translateY(14px)', 'none'] },
        { duration: 420, delay: 90 + i * 60, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' }));
      now.onfinish = () => { if (!opening) d.open = false; d.classList.remove('closing'); now.cancel(); slide = null; };
    });
  }
})();
