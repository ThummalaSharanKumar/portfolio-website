/* Portfolio interactions: GSAP + ScrollTrigger + SplitText, Lenis smooth scroll,
   a cursor-reactive constellation field, and the live TWRR ledger. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hasGsap = typeof window.gsap !== 'undefined';
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  if (hasGsap) gsap.registerPlugin(ScrollTrigger, SplitText);

  /* ------------------------------------------------------ smooth scroll */
  let lenis = null;
  if (hasGsap && !reduce && window.Lenis) {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  const navEl = document.getElementById('nav');
  const linksEl = document.getElementById('nav-links');
  const menuBtn = document.getElementById('menu-btn');
  function closeMenu() { linksEl.classList.remove('is-open'); menuBtn.setAttribute('aria-expanded', 'false'); menuBtn.textContent = 'Menu'; lenis && lenis.start(); }
  menuBtn.addEventListener('click', () => {
    const open = !linksEl.classList.contains('is-open');
    linksEl.classList.toggle('is-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.textContent = open ? 'Close' : 'Menu';
    if (lenis) open ? lenis.stop() : lenis.start();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
  document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    const target = id === '#top' ? 0 : document.querySelector(id);
    if (target === null) return;
    closeMenu();
    if (lenis) { e.preventDefault(); lenis.scrollTo(target, { offset: id === '#top' ? 0 : -64, duration: 1.4 }); }
  }));

  /* ------------------------------------------------- nav state + spy */
  const sections = ['about', 'projects', 'experience', 'education', 'skills'].map(id => document.getElementById(id));
  const navLinks = [...linksEl.querySelectorAll('a')];
  function spy() {
    navEl.classList.toggle('is-scrolled', scrollY > 30);
    const y = innerHeight * 0.35;
    let cur = null;
    sections.forEach(s => { if (s.getBoundingClientRect().top <= y) cur = s.id; });
    if (document.getElementById('contact').getBoundingClientRect().top <= y) cur = null;
    navLinks.forEach(a => a.setAttribute('aria-current', a.getAttribute('href') === '#' + cur ? 'true' : 'false'));
  }
  addEventListener('scroll', spy, { passive: true }); spy();

  /* ----------------------------------------------------- pointer state */
  const pointer = { x: innerWidth / 2, y: innerHeight * 0.4, active: false };
  addEventListener('pointermove', e => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.active = true; }, { passive: true });
  document.addEventListener('pointerleave', () => { pointer.active = false; });

  /* -------------------------------------------- cursor ring (follower) */
  const ring = document.getElementById('ring');
  if (hasGsap && finePointer && !reduce) {
    const rx = gsap.quickTo(ring, 'x', { duration: 0.35, ease: 'power3' });
    const ry = gsap.quickTo(ring, 'y', { duration: 0.35, ease: 'power3' });
    addEventListener('pointermove', e => { ring.classList.add('is-on'); rx(e.clientX); ry(e.clientY); }, { passive: true });
    document.addEventListener('pointerleave', () => ring.classList.remove('is-on'));
    document.addEventListener('pointerover', e => ring.classList.toggle('is-link', !!e.target.closest('a, button')));
  }

  /* ------------------------------------- the field: a living constellation
     Points drift along a slow flow. Near the cursor they are drawn in,
     brighten, and link to it and to each other. */
  const cvs = document.getElementById('field');
  const ctx = cvs.getContext('2d');
  let W = 0, H = 0, DPR = 1, pts = [];
  function makeField() {
    DPR = Math.min(2, devicePixelRatio || 1);
    W = innerWidth; H = innerHeight;
    cvs.width = W * DPR; cvs.height = H * DPR; ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const n = Math.min(170, Math.round(W * H / 9000));
    pts = Array.from({ length: n }, () => ({
      x: Math.random() * W, y: Math.random() * H, vx: 0, vy: 0,
      r: Math.random() * 1.4 + 0.5, warm: Math.random() < 0.18, tw: Math.random() * Math.PI * 2,
    }));
  }
  let t = 0, scrollShift = 0, lastScroll = scrollY;
  function drawField() {
    t += 0.004;
    const ds = scrollY - lastScroll; lastScroll = scrollY; scrollShift = ds * 0.15;
    ctx.clearRect(0, 0, W, H);
    const R = 170, mx = pointer.x, my = pointer.y;
    const near = [];
    for (const p of pts) {
      if (!reduce) {
        const a = Math.sin(p.x * 0.004 + t) + Math.cos(p.y * 0.005 - t * 1.3);
        p.vx += Math.cos(a) * 0.012; p.vy += Math.sin(a) * 0.012 - scrollShift * 0.01;
        if (pointer.active) {
          const dx = mx - p.x, dy = my - p.y, d = Math.hypot(dx, dy);
          if (d < R && d > 1) { const f = (1 - d / R) * 0.05; p.vx += dx / d * f; p.vy += dy / d * f; }
        }
        p.vx *= 0.96; p.vy *= 0.96; p.x += p.vx; p.y += p.vy;
        if (p.x < -10) p.x = W + 10; if (p.x > W + 10) p.x = -10;
        if (p.y < -10) p.y = H + 10; if (p.y > H + 10) p.y = -10;
      }
      const d = Math.hypot(mx - p.x, my - p.y);
      const close = pointer.active && d < R;
      if (close) near.push(p);
      p.tw += 0.03;
      const tw = 0.55 + Math.sin(p.tw) * 0.25;
      ctx.globalAlpha = close ? 0.95 : (p.warm ? 0.7 : 0.4) * tw;
      ctx.fillStyle = p.warm || close ? '#7B96FF' : '#C7D3FF';
      ctx.beginPath(); ctx.arc(p.x, p.y, close ? p.r + 0.8 : p.r, 0, Math.PI * 2); ctx.fill();
    }
    if (near.length) {
      ctx.lineWidth = 0.8;
      for (let i = 0; i < near.length; i++) {
        const p = near[i], dc = Math.hypot(mx - p.x, my - p.y);
        ctx.globalAlpha = (1 - dc / R) * 0.55; ctx.strokeStyle = '#7B96FF';
        ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(p.x, p.y); ctx.stroke();
        for (let j = i + 1; j < near.length; j++) {
          const q = near[j], d = Math.hypot(p.x - q.x, p.y - q.y);
          if (d < 90) { ctx.globalAlpha = (1 - d / 90) * 0.35; ctx.strokeStyle = '#C7D3FF'; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); }
        }
      }
    }
    ctx.globalAlpha = 1;
  }
  makeField();
  addEventListener('resize', makeField);
  let fieldOn = true;
  document.addEventListener('visibilitychange', () => { fieldOn = !document.hidden; });
  if (reduce) { drawField(); addEventListener('resize', drawField); }
  else (function loop() { if (fieldOn) drawField(); requestAnimationFrame(loop); })();

  /* glow blobs lean toward the cursor */
  if (hasGsap && finePointer && !reduce) {
    const ga = gsap.quickTo('.glow', 'x', { duration: 2, ease: 'power2' });
    const gb = gsap.quickTo('.glow', 'y', { duration: 2, ease: 'power2' });
    addEventListener('pointermove', e => { ga((e.clientX / innerWidth - 0.5) * 40); gb((e.clientY / innerHeight - 0.5) * 40); }, { passive: true });
  }

  /* ---------------------------------------------- cards: spotlight + tilt */
  document.querySelectorAll('[data-card]').forEach(card => {
    card.addEventListener('pointermove', e => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });
  if (hasGsap && finePointer && !reduce) {
    document.querySelectorAll('[data-tilt]').forEach(card => {
      const rxT = gsap.quickTo(card, 'rotationX', { duration: 0.6, ease: 'power3' });
      const ryT = gsap.quickTo(card, 'rotationY', { duration: 0.6, ease: 'power3' });
      gsap.set(card, { transformPerspective: 900 });
      card.addEventListener('pointermove', e => {
        const r = card.getBoundingClientRect();
        ryT(((e.clientX - r.left) / r.width - 0.5) * 6);
        rxT(-((e.clientY - r.top) / r.height - 0.5) * 6);
      });
      card.addEventListener('pointerleave', () => { rxT(0); ryT(0); });
    });

    /* magnetic buttons */
    document.querySelectorAll('[data-magnet]').forEach(el => {
      const mx = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'elastic.out(1, 0.4)' });
      const my = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'elastic.out(1, 0.4)' });
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        mx((e.clientX - (r.left + r.width / 2)) * 0.3);
        my((e.clientY - (r.top + r.height / 2)) * 0.3);
      });
      el.addEventListener('pointerleave', () => { mx(0); my(0); });
    });
  }

  /* --------------------------------------------- copy email to clipboard */
  const copyBtn = document.getElementById('copy');
  const copied = document.getElementById('copied');
  copyBtn.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(copyBtn.dataset.email); copied.textContent = 'Copied'; }
    catch { copied.textContent = copyBtn.dataset.email; }
    setTimeout(() => { copied.textContent = ''; }, 2400);
  });

  /* ------------------------------------- the TWRR ledger (same formula as
     quant/twrr_engine.py, same inputs as its SEBI worked-example test) */
  const rows = [
    { d: '2019-01-01', nav: 5000000, flow: 0 },
    { d: '2019-02-28', nav: 4900000, flow: 0 },
    { d: '2019-03-01', nav: 6900000, flow: 2000000 },
    { d: '2019-09-30', nav: 7500000, flow: 0 },
    { d: '2019-10-01', nav: 6500000, flow: -1000000 },
    { d: '2019-12-31', nav: 7000000, flow: 0 },
  ];
  let factor = 1;
  rows.forEach((r, i) => {
    if (i === 0) { r.ret = null; r.chain = 1; return; }
    const prev = rows[i - 1].nav, c = Math.max(r.flow, 0), w = Math.max(-r.flow, 0), den = prev + c - w;
    r.ret = (r.nav - prev - c + w) / den; r.parts = { end: r.nav, beg: prev, c, w, den };
    factor *= 1 + r.ret; r.chain = factor;
  });
  const lakh = n => (n / 1e5).toLocaleString('en-IN', { maximumFractionDigits: 0 });
  const pct = x => (x * 100).toFixed(4);
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const fmtDate = s => { const [, m, d] = s.split('-'); return `${+d} ${months[+m - 1]}`; };
  const tbody = document.getElementById('tw-rows');
  tbody.innerHTML = rows.map(r => {
    const flow = r.flow === 0 ? 'none' : (r.flow > 0 ? '+' : '−') + lakh(Math.abs(r.flow));
    const ret = r.ret === null ? 'opening' : r.ret === 0 ? '0.0000% (flow day)' : (r.ret > 0 ? '+' : '−') + pct(Math.abs(r.ret)) + '%';
    const cls = r.ret === null || r.ret === 0 ? '' : r.ret < 0 ? ' neg' : ' pos';
    return `<tr><td>${fmtDate(r.d)}</td><td>${lakh(r.nav)}</td><td class="hide-s">${flow}</td><td class="r${cls}">${ret}</td></tr>`;
  }).join('');
  const trs = [...tbody.querySelectorAll('tr')];
  const fig = document.getElementById('tw-fig'), verdict = document.getElementById('tw-verdict'), formula = document.getElementById('tw-formula');
  const poly = document.querySelector('#tw-chain polyline'), dot = document.querySelector('#tw-chain circle');
  const t0 = Date.parse(rows[0].d), t1 = Date.parse(rows.at(-1).d);
  const X = r => ((Date.parse(r.d) - t0) / (t1 - t0)) * 600, Y = c => 40 - (c - 1) * 180;
  const shown = { v: 0 };
  let lastStep = -1;
  function setStep(step) {
    if (step === lastStep) return; lastStep = step;
    trs.forEach((tr, i) => { tr.classList.toggle('is-live', i <= step); tr.classList.toggle('is-now', i === step); });
    const r = rows[step];
    const target = (r.chain - 1) * 100;
    if (hasGsap && !reduce) gsap.to(shown, { v: target, duration: 0.7, ease: 'power3.out', onUpdate: () => { fig.textContent = shown.v.toFixed(4); } });
    else fig.textContent = target.toFixed(4);
    if (step === 0) {
      verdict.textContent = 'Opening valuation: ₹50 lakh on 1 January 2019. Keep scrolling.';
      formula.textContent = '(ending − beginning − contribution + withdrawal) ÷ (beginning + contribution − withdrawal)';
    } else {
      const q = r.parts;
      formula.innerHTML = `(${lakh(q.end)} − ${lakh(q.beg)} − ${lakh(q.c)} + ${lakh(q.w)}) ÷ ${lakh(q.den)} = <span>${r.ret < 0 ? '−' : ''}${pct(Math.abs(r.ret))}%</span><br>chain factor <span>${r.chain.toFixed(6)}</span>`;
      if (step === rows.length - 1) verdict.innerHTML = `<b>${((factor - 1) * 100).toFixed(4)}%.</b> SEBI's published answer is 14.7%, and the engine's unit test checks it.`;
      else if (r.flow > 0) verdict.textContent = `₹${lakh(r.flow)} lakh added. The valuation is after the deposit, so this sub-period returns nothing.`;
      else if (r.flow < 0) verdict.textContent = `₹${lakh(-r.flow)} lakh withdrawn. Moving cash is not performance, so it is backed out.`;
      else verdict.textContent = `${r.ret < 0 ? 'A loss' : 'A gain'} for the sub-period, linked into the chain.`;
    }
    poly.setAttribute('points', rows.slice(0, step + 1).map(r => `${X(r).toFixed(1)},${Y(r.chain).toFixed(1)}`).join(' '));
    dot.setAttribute('cx', X(r)); dot.setAttribute('cy', Y(r.chain));
  }
  setStep(0);

  /* ------------------------------------------------ bands canvas (HSI) */
  const bc = document.getElementById('bands-canvas'), bctx = bc.getContext('2d'), bandsCount = document.getElementById('bands-count');
  const N = 826, K = 15;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const amp = Array.from({ length: N }, (_, i) => { const x = i / N; return 0.3 + 0.4 * Math.exp(-((x - 0.28) ** 2) / 0.01) + 0.25 * Math.exp(-((x - 0.66) ** 2) / 0.02) + 0.1 * rnd(); });
  const keep = new Set(Array.from({ length: K }, (_, k) => Math.round((k + 0.5) * N / K)));
  function sizeBands() { const r = bc.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); bc.width = Math.round(r.width * d); bc.height = Math.round(r.height * d); }
  function drawBands(p) {
    const w = bc.width, h = bc.height, fade = clamp(p);
    bctx.clearRect(0, 0, w, h);
    for (let i = 0; i < N; i++) {
      const x = (i + 0.5) * w / N, bh = amp[i] * h;
      if (keep.has(i)) { const bw = Math.max(1, (w / N) * (1 + fade * 7)); bctx.globalAlpha = 0.45 + fade * 0.55; bctx.fillStyle = fade > 0.05 ? '#7B96FF' : '#C7D3FF'; bctx.fillRect(x - bw / 2, h - bh, bw, bh); }
      else { const a = 0.5 * (1 - fade); if (a < 0.01) continue; bctx.globalAlpha = a; bctx.fillStyle = '#C7D3FF'; bctx.fillRect(x, h - bh, Math.max(1, w / N * 0.6), bh); }
    }
    bctx.globalAlpha = 1;
    const n = Math.round(N - (N - K) * fade);
    bandsCount.innerHTML = `<b>${n}</b> ${n === K ? 'principal components kept' : 'spectral bands'}`;
  }
  sizeBands(); drawBands(reduce ? 1 : 0);
  addEventListener('resize', () => { sizeBands(); drawBands(reduce ? 1 : bandsP); });
  let bandsP = 0;

  /* --------------------------------------------------- order book (demo) */
  (function book() {
    const asks = [[101.40, 120, '09:15:04.112'], [101.25, 300, '09:15:02.870'], [101.25, 80, '09:15:03.441'], [101.10, 50, '09:15:01.020']];
    const bids = [[100.95, 200, '09:15:00.905'], [100.95, 40, '09:15:02.118'], [100.80, 500, '09:14:59.660'], [100.60, 150, '09:15:03.902']];
    asks.sort((a, b) => b[0] - a[0] || (a[2] < b[2] ? 1 : -1));
    bids.sort((a, b) => b[0] - a[0] || (a[2] < b[2] ? -1 : 1));
    const spread = (asks.at(-1)[0] - bids[0][0]).toFixed(2);
    const row = (cls, r) => `<tr class="${cls}"><td>${cls}</td><td>${r[0].toFixed(2)}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`;
    document.getElementById('book-rows').innerHTML = asks.map(r => row('ask', r)).join('') + `<tr class="mid"><td colspan="4">spread ${spread}</td></tr>` + bids.map(r => row('bid', r)).join('');
  })();

  /* ============================================================ GSAP */
  if (!hasGsap) { setStep(rows.length - 1); return; }

  // ledger: pinned while scroll steps through the six valuations
  ScrollTrigger.create({
    trigger: '#ledger', start: 'center center', end: () => '+=' + Math.round(innerHeight * 1.6),
    pin: true, pinSpacing: true, anticipatePin: 1,
    onUpdate: s => setStep(Math.min(rows.length - 1, Math.floor(clamp(s.progress / 0.9) * rows.length))),
  });

  // bands: fold 826 into 15 as the card crosses the viewport
  ScrollTrigger.create({
    trigger: '#bands', start: 'top 85%', end: 'top 35%', scrub: true,
    onUpdate: s => { bandsP = reduce ? 1 : s.progress; drawBands(bandsP); },
  });

  // timeline line draws, dots light
  const tl = document.getElementById('timeline');
  ScrollTrigger.create({
    trigger: tl, start: 'top 75%', end: 'bottom 55%', scrub: true,
    onUpdate: s => {
      tl.style.setProperty('--tl', s.progress.toFixed(3));
      [...tl.children].forEach((li, i, all) => li.classList.toggle('is-lit', s.progress >= i / all.length + 0.02));
    },
  });
  if (reduce) [...tl.children].forEach(li => li.classList.add('is-lit'));

  // count-ups (real numbers only)
  document.querySelectorAll('[data-count]').forEach(el => {
    const end = parseFloat(el.dataset.count), dp = parseInt(el.dataset.dp || '0', 10), o = { v: 0 };
    if (reduce) return;
    el.textContent = (0).toFixed(dp);
    gsap.to(o, { v: end, duration: 1.6, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 85%', once: true },
      onUpdate: () => { el.textContent = o.v.toFixed(dp); } });
  });

  if (reduce) return;

  document.fonts.ready.then(() => {
    /* hero: one orchestrated entrance, then the name answers the cursor */
    const name = document.getElementById('hero-name');
    const split = SplitText.create(name.querySelectorAll('.line'), { type: 'chars', charsClass: 'char' });
    const intro = gsap.timeline({ defaults: { ease: 'expo.out' } });
    intro.from('.tag', { y: 16, opacity: 0, duration: 0.9 }, 0.1)
      .from(split.chars, { yPercent: 110, rotate: 8, opacity: 0, duration: 1.2, stagger: 0.028 }, 0.15)
      .from('.hero__pitch', { y: 20, opacity: 0, duration: 1 }, 0.7)
      .from('.hero__actions > *', { y: 18, opacity: 0, duration: 0.9, stagger: 0.08 }, 0.85)
      .from('.nav', { y: -20, opacity: 0, duration: 0.9 }, 0.5);

    if (finePointer) {
      const chars = split.chars.map(c => ({ el: c, qy: gsap.quickTo(c, 'y', { duration: 0.6, ease: 'power3' }), qr: gsap.quickTo(c, 'rotate', { duration: 0.6, ease: 'power3' }) }));
      let raf = 0;
      name.closest('.hero').addEventListener('pointermove', e => {
        if (raf) return;
        raf = requestAnimationFrame(() => {
          raf = 0;
          chars.forEach(c => {
            const r = c.el.getBoundingClientRect();
            const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
            const d = Math.hypot(dx, dy), f = Math.max(0, 1 - d / 170);
            c.qy(-f * 26); c.qr(f * (dx > 0 ? -6 : 6));
            c.el.style.color = f > 0.5 ? '#7B96FF' : '';
          });
        });
      });
      name.closest('.hero').addEventListener('pointerleave', () => chars.forEach(c => { c.qy(0); c.qr(0); c.el.style.color = ''; }));
    }

    // hero drifts and dims as you leave it
    gsap.to('.hero__inner', { yPercent: -12, opacity: 0.25, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

    // section headings: words rise out of a mask
    document.querySelectorAll('[data-split]').forEach(h => {
      const s = SplitText.create(h, { type: 'words', mask: 'words' });
      gsap.from(s.words, { yPercent: 105, duration: 1.1, ease: 'expo.out', stagger: 0.06, scrollTrigger: { trigger: h, start: 'top 88%', once: true } });
    });

    // content blocks and cards: a short rise, once
    ScrollTrigger.batch('[data-rise], .case, .card, .ledger, .edu__main', {
      start: 'top 88%', once: true,
      onEnter: els => gsap.from(els, { y: 36, opacity: 0, duration: 1, ease: 'power3.out', stagger: 0.1, clearProps: 'opacity' }),
    });

    // screenshot inside the capstone case has a little depth
    gsap.fromTo('.shot img', { scale: 1.12, yPercent: -4 }, { scale: 1, yPercent: 4, ease: 'none', scrollTrigger: { trigger: '.shot', start: 'top bottom', end: 'bottom top', scrub: true } });

    ScrollTrigger.refresh();
  });
})();
