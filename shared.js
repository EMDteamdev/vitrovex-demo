/* Vitrovex — comportements communs aux maquettes (révélations, compteurs, comparateur avant/après) */
(() => {
  const rm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.toggle('rm', rm);

  /* Révélations à l'entrée dans l'écran */
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: 0.16, rootMargin: '0px 0px -6% 0px' });
  document.querySelectorAll('[data-r]').forEach((el) => io.observe(el));

  /* Compteurs */
  document.querySelectorAll('[data-count]').forEach((el) => {
    const to = +el.dataset.count, from = +(el.dataset.from || 0);
    const o = new IntersectionObserver((es) => {
      if (!es[0].isIntersecting) return; o.disconnect();
      if (rm) { el.textContent = to; return; }
      const t0 = performance.now(), d = 1700;
      (function f(t) {
        const p = Math.min(1, (t - t0) / d), k = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(from + (to - from) * k);
        if (p < 1) requestAnimationFrame(f);
      })(t0);
    }, { threshold: 0.6 });
    o.observe(el);
  });

  /* Comparateur : AVANT à gauche, APRÈS à droite. --p = position de la ligne (0 à 100 %) */
  document.querySelectorAll('[data-compare]').forEach((c) => {
    const range = c.querySelector('input[type=range]');
    let touched = false, v = +(c.dataset.start || 50);
    const set = (n, fromUser) => {
      v = Math.max(0, Math.min(100, n));
      c.style.setProperty('--p', v + '%');
      if (range && !fromUser) range.value = v;
      c.dispatchEvent(new CustomEvent('compare', { detail: v }));
    };
    set(v);
    const at = (e) => { const r = c.getBoundingClientRect(); set(((e.clientX - r.left) / r.width) * 100); };
    c.addEventListener('pointerdown', (e) => {
      if (e.target.closest('a,button')) return;
      touched = true; c.classList.add('drag'); c.setPointerCapture(e.pointerId); at(e);
    });
    c.addEventListener('pointermove', (e) => { if (c.classList.contains('drag')) at(e); });
    const end = () => c.classList.remove('drag');
    c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
    if (range) range.addEventListener('input', () => { touched = true; set(+range.value, true); });

    /* Démonstration automatique à la première apparition */
    const target = +(c.dataset.demo || 30);
    const o = new IntersectionObserver((es) => {
      if (!es[0].isIntersecting) return; o.disconnect();
      if (rm) { set(target); return; }
      const a = v, t0 = performance.now() + 350, d = 1900;
      (function f(t) {
        if (touched) return;
        const p = Math.max(0, Math.min(1, (t - t0) / d));
        const k = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        set(a + (target - a) * k);
        if (p < 1) requestAnimationFrame(f);
      })(performance.now());
    }, { threshold: 0.45 });
    o.observe(c);
  });

  /* En-tête : état compact après le premier écran, sans lecture de mise en page au défilement */
  const head = document.querySelector('[data-head]');
  const sentinel = document.querySelector('[data-top]');
  if (head && sentinel) new IntersectionObserver((es) => head.classList.toggle('scrolled', !es[0].isIntersecting)).observe(sentinel);

  /* Formulaire de démonstration : aucun envoi réel */
  document.querySelectorAll('form[data-demo]').forEach((f) => f.addEventListener('submit', (e) => {
    e.preventDefault();
    const b = f.querySelector('button[type=submit]');
    f.classList.add('sent'); if (b) { b.disabled = true; b.querySelector('span').textContent = 'Demande reçue'; }
  }));
})();
