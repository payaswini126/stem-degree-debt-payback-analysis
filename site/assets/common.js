// Shared motion: Lenis smooth scroll, Motion (motion.dev) appear-on-scroll, nav shrink, count-ups, magnetic buttons.
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.__reduce = reduce;
  // Lenis smooth scroll (lenis.dev)
  if (!reduce && window.Lenis) {
    const lenis = new Lenis({ duration: 1.15, easing: (t) => 1 - Math.pow(1 - t, 4), smoothWheel: true });
    window.__lenis = lenis;
    const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf);
    document.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
      const id = a.getAttribute('href'); if (id.length < 2) return; const el = document.querySelector(id);
      if (el) { e.preventDefault(); lenis.scrollTo(el, { offset: -70 }); }
    }));
  }
  // frosted nav shrinks on scroll
  const nav = document.querySelector('.nav');
  const onScroll = () => nav && nav.classList.toggle('small', scrollY > 60);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  const M = window.Motion;
  // headline words: blur + rise (motion-primitives "Text Effect" recreated with Motion animate)
  const words = document.querySelectorAll('h1 .w');
  if (M && !reduce && words.length) {
    words.forEach((w) => { w.style.display = 'inline-block'; w.style.opacity = 0; });
    M.animate(words, { opacity: [0, 1], y: [28, 0], filter: ['blur(10px)', 'blur(0px)'] }, { duration: .9, delay: M.stagger(.08), ease: [.22, 1, .36, 1] });
  }
  // appear-on-scroll (fade + rise + blur-in)
  const reveals = document.querySelectorAll('.reveal');
  if (M && !reduce) {
    reveals.forEach((el) => M.inView(el, () => { M.animate(el, { opacity: [0, 1], y: [26, 0], filter: ['blur(6px)', 'blur(0px)'] }, { duration: .8, ease: [.22, 1, .36, 1] }); }, { amount: .2 }));
  } else reveals.forEach((el) => { el.style.opacity = 1; el.style.transform = 'none'; el.style.filter = 'none'; });
  // generic in-view class toggles (bars, wipes, dumbbells)
  window.__onView = (els, cls = 'on') => {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add(cls); io.unobserve(e.target); } }), { threshold: .2 });
    els.forEach((el) => io.observe(el));
  };
  // clip-path wipes: observe the (unclipped) parent, since a fully clipped target never intersects
  const wio = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.querySelectorAll(':scope > .wipe').forEach((w, i) => setTimeout(() => w.classList.add('on'), i * 140)); wio.unobserve(e.target); } }), { threshold: .1 });
  new Set([...document.querySelectorAll('.wipe')].map((w) => w.parentElement)).forEach((p) => wio.observe(p));
  // count-up numbers
  const fmt = (v, d) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  const counters = document.querySelectorAll('[data-count]');
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return; io.unobserve(e.target);
    const el = e.target, to = +el.dataset.count, d = +(el.dataset.dec || 0);
    if (reduce) { el.textContent = fmt(to, d); return; }
    const t0 = performance.now(), dur = 1400;
    const tick = (t) => { const p = Math.min(1, (t - t0) / dur); el.textContent = fmt(to * (1 - Math.pow(1 - p, 3)), d); if (p < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }), { threshold: .5 });
  counters.forEach((c) => io.observe(c));
  // magnetic buttons (21st.dev-style magnetic button, rewritten in plain JS)
  if (!reduce && matchMedia('(pointer:fine)').matches) document.querySelectorAll('.mag').forEach((b) => {
    b.addEventListener('pointermove', (e) => { const r = b.getBoundingClientRect(); b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .18}px,${(e.clientY - r.top - r.height / 2) * .3}px)`; });
    b.addEventListener('pointerleave', () => { b.style.transform = ''; });
  });
  // View Transitions helper for tab/toggle swaps
  window.__swap = (fn) => (document.startViewTransition && !reduce) ? document.startViewTransition(fn) : fn();
})();
