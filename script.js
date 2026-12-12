(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------------- intro ---------------- */
  const intro = $('#intro');
  let introSeen = false;
  try { introSeen = sessionStorage.getItem('introSeen') === '1'; } catch (e) {}
  const endIntro = () => {
    if (!intro || intro.classList.contains('out')) return;
    intro.classList.add('out');
    document.body.classList.remove('intro-on');
    try { sessionStorage.setItem('introSeen', '1'); } catch (e) {}
    setTimeout(() => intro.remove(), 1000);
    startReveals();
  };
  if (intro && !reduce && !introSeen) {
    document.body.classList.add('intro-on');
    intro.addEventListener('click', endIntro);
    setTimeout(endIntro, 2400);
  } else {
    intro && intro.remove();
    requestAnimationFrame(startReveals);
  }

  /* ---------------- theme ---------------- */
  $('#themeBtn').addEventListener('click', () => {
    const root = document.documentElement;
    const cur = root.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    const next = cur === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch (e) {}
  });

  /* ---------------- clock ---------------- */
  const clock = $('#clock');
  const fmt = new Intl.DateTimeFormat('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false, timeZone: 'America/New_York' });
  const tick = () => { clock.textContent = fmt.format(new Date()) + ' ET'; };
  tick(); setInterval(tick, 1000);

  /* ---------------- odometer ---------------- */
  function buildOdo(el) {
    const val = el.dataset.value;
    el.textContent = '';
    el.setAttribute('aria-label', val);
    let i = 0;
    for (const ch of val) {
      if (/\d/.test(ch)) {
        const dg = document.createElement('span'); dg.className = 'dg'; dg.setAttribute('aria-hidden', 'true');
        const col = document.createElement('span'); col.className = 'dg-col';
        // two full cycles so it visibly rolls before landing
        for (let k = 0; k < 20; k++) { const s = document.createElement('span'); s.textContent = k % 10; col.appendChild(s); }
        col.dataset.target = 10 + Number(ch);
        col.style.setProperty('--dd', (i * 0.07) + 's');
        dg.appendChild(col); el.appendChild(dg); i++;
      } else {
        const s = document.createElement('span'); s.textContent = ch; s.setAttribute('aria-hidden', 'true'); el.appendChild(s);
      }
    }
  }
  function runOdo(el) {
    $$('.dg-col', el).forEach(c => { c.style.transform = `translateY(-${c.dataset.target}em)`; });
  }
  if (!reduce) $$('.odo').forEach(buildOdo);

  /* ---------------- reveals (staggered) ---------------- */
  function startReveals() {
    if (startReveals.done) return; startReveals.done = true;
    const io = new IntersectionObserver((entries) => {
      let n = 0;
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        const el = e.target;
        el.style.setProperty('--d', (n++ * 0.07) + 's');
        el.classList.add('in');
        $$('.odo', el).forEach(runOdo);
        if (el.classList.contains('odo')) runOdo(el);
        const r = $('.ranks', el); if (r) r.classList.add('in-view');
        io.unobserve(el);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -5% 0px' });
    $$('[data-reveal]').forEach(el => io.observe(el));
    // odometers not inside a reveal block
    $$('.odo').forEach(o => { if (!o.closest('[data-reveal]')) runOdo(o); });
  }

  /* ---------------- dot grid: 197 countries (8 been, top 10 next) ---------------- */
  const grid = $('#dotgrid');
  if (grid) {
    const TOTAL = 197, BEEN = 8, NEXT = 10;
    const dots = [];
    for (let k = 0; k < TOTAL; k++) { const d = document.createElement('i'); grid.appendChild(d); dots.push(d); }
    // light the visited countries one by one, then mark the top 10
    dots.forEach((d, k) => {
      if (k < BEEN) setTimeout(() => d.classList.add('on'), reduce ? 0 : 2600 + k * 140);
      else if (k < BEEN + NEXT) setTimeout(() => d.classList.add('next'), reduce ? 0 : 2600 + BEEN * 140 + (k - BEEN) * 60);
    });
    // a gentle pulse that walks through the visited dots
    let pi = 0;
    if (!reduce) setInterval(() => {
      dots.forEach(d => d.classList.remove('hi'));
      dots[pi].classList.add('hi'); pi = (pi + 1) % BEEN;
    }, 900);
  }

  /* ---------------- "now" feed rotation ---------------- */
  const feed = $('#feed');
  const items = [
    ['INTERN', 'ANALYTICS AT', 'SAMFORD CSA', 'DEC 2026 →', 'p-purple'],
    ['FOUNDER', 'BUILDING', 'NEARBY APP', 'JUL 2026 →', 'p-orange'],
    ['IN PROGRESS', 'SHIPPING', 'COURTCOACH', '2026', 'p-yellow'],
    ['STUDENT', 'HONORS AT', 'UMASS AMHERST', "'28", 'p-green'],
    ['INSTRUCTOR', 'TAUGHT AT', 'iD TECH', 'SUMMER 2026', 'p-blue'],
  ];
  let fi = 0;
  if (feed && !reduce) setInterval(() => {
    feed.classList.add('swap');
    setTimeout(() => {
      fi = (fi + 1) % items.length;
      const [a, b, c, d, cls] = items[fi];
      const tag = $('.feed-tag', feed); tag.textContent = a; tag.className = 'pill feed-tag ' + cls;
      $('.feed-mid', feed).textContent = b; $('.feed-what', feed).textContent = c; $('.feed-when', feed).textContent = d;
      feed.classList.remove('swap');
    }, 280);
  }, 3200);

  /* ---------------- interest tiles: tap to flip on touch ---------------- */
  $$('.int').forEach(t => t.addEventListener('click', (e) => {
    if (matchMedia('(hover: hover)').matches || e.target.closest('a')) return;
    $$('.int.flip').forEach(o => { if (o !== t) o.classList.remove('flip'); });
    t.classList.toggle('flip');
  }));

})();
