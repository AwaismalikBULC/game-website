(() => {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  const SUITS = ['♠', '♥', '♦', '♣'];
  const isRed = s => s === '♥' || s === '♦';
  const easeOut = t => 1 - Math.pow(1 - t, 4);

  /* ---------- card builder ---------- */
  const cardHTML = (rank, suit) =>
    `<span class="card${isRed(suit) ? ' red' : ''}"><span class="r">${rank}<i>${suit}</i></span><span class="c">${suit}</span><span class="r br">${rank}<i>${suit}</i></span></span>`;

  const HAND = [['A','♦'],['K','♣'],['10','♠'],['7','♠'],['Q','♥'],['J','♣'],['9','♦'],['5','♠'],['3','♥']];
  function buildHand(el, cards, spread, cw) {
    if (!el) return;
    el.style.setProperty('--cw', cw + 'px');
    el.innerHTML = cards.map(([r, s]) => cardHTML(r, s)).join('');
    const n = cards.length;
    $$('.card', el).forEach((c, i) => {
      const t = i / (n - 1) - 0.5;
      c.style.setProperty('--i', i);
      c.style.setProperty('--rot', (t * spread) + 'deg');
      c.style.setProperty('--ty', (Math.abs(t) * Math.abs(t) * 34) + 'px');
      c.style.zIndex = i + 1;
    });
  }
  buildHand($('[data-hand]'), HAND, 58, 66);
  buildHand($('[data-hand-mini]'), HAND.slice(0, 7), 46, 52);

  /* ---------- split text ---------- */
  $$('[data-split]').forEach(el => {
    const words = el.textContent.trim().split(/\s+/);
    el.setAttribute('aria-label', el.textContent.trim());
    el.innerHTML = words.map((w, i) => `<span class="w" aria-hidden="true"><span style="--i:${i}">${w}</span></span>`).join(' ');
    // hero lines start sooner and stagger after the first
    if (el.closest('.hero-title')) el.style.setProperty('--base', el.closest('.line').classList.contains('gold-text') ? '350ms' : '150ms');
  });

  /* ---------- floating background glyphs ---------- */
  const fl = $('[data-floaters]');
  if (fl && !reduce) {
    const glyphs = ['♠', '♥', '♦', '♣', '♛', '♠', '♦', '♣', '♥'];
    glyphs.forEach((g, i) => {
      const s = document.createElement('span');
      s.className = 'floater' + (i % 3 === 0 ? ' gold' : '');
      s.textContent = g;
      s.style.cssText = `left:${(i * 11.7 + 3) % 96}%;top:${(i * 23 + 8) % 88}%;font-size:${28 + (i * 17) % 64}px;--t:${12 + (i * 3) % 9}s;--dx:${(i % 2 ? 1 : -1) * (20 + i * 4)}px;--dy:${-30 - i * 8}px;--r0:${i * 9}deg;--r1:${i * 9 + 30}deg;animation-delay:${-i * 2}s`;
      fl.appendChild(s);
    });
  }

  /* ---------- nav / progress ---------- */
  const nav = $('#nav'), bar = $('.progress span');
  const onScroll = () => {
    const y = scrollY, h = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${h > 0 ? y / h : 0})`;
    nav.classList.toggle('scrolled', y > 24);
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // active nav link
  const links = $$('.nav-links a');
  const secObs = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) links.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  ['how', 'inside', 'coins'].forEach(id => secObs.observe($('#' + id)));

  /* ---------- reveal on scroll ---------- */
  const countUp = (el, to, dur = 1600, suffix = '') => {
    const start = performance.now();
    const step = now => {
      const p = Math.min(1, (now - start) / dur);
      el.textContent = Math.round(to * easeOut(p)).toLocaleString('en-US') + suffix;
      if (p < 1) requestAnimationFrame(step);
    };
    reduce ? (el.textContent = to.toLocaleString('en-US') + suffix) : requestAnimationFrame(step);
  };

  const revealObs = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const t = e.target;
    t.classList.add('in');
    $$('.count', t).forEach(c => countUp(c, +c.dataset.to, 1600, c.dataset.suffix || ''));
    if (t.matches('.count')) countUp(t, +t.dataset.to, 1600, t.dataset.suffix || '');
    if (t.matches('.hero-visual')) startHero();
    if (t.matches('.panel-wrap')) dealMini();
    if (t.matches('.steps .flip') && t === $$('.steps .flip')[2]) setTimeout(playDots, 600);
    revealObs.unobserve(t);
  }), { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
  $$('.reveal, [data-split]').forEach(el => revealObs.observe(el));

  /* deal the Table-tab hand (re-deals each time the tab is shown) */
  function dealMini() {
    const h = $('[data-hand-mini]');
    if (!h) return;
    h.classList.remove('dealt'); void h.offsetWidth;
    setTimeout(() => h.classList.add('dealt'), 60);
  }

  /* ---------- hero table animation ---------- */
  function startHero() {
    const hand = $('[data-hand]');
    setTimeout(() => hand && hand.classList.add('dealt'), 80);
    const tilt = $('.hero-visual .tilt');
    setTimeout(() => tilt && tilt.classList.add('floating'), 1800);
    // center trick: 3 cards flying in from seats
    const trick = $('[data-trick]');
    if (trick) {
      const plays = [['Q', '♠', -50, -70, -28, 0, -34, -4], ['9', '♥', 60, -10, 28, 8, -12, 10], ['K', '♠', -40, 30, -34, 6, 8, -8]];
      trick.innerHTML = plays.map(([r, s, sx, sy]) => cardHTML(r, s)).join('');
      $$('.card', trick).forEach((c, i) => {
        const [, , sx, sy, tx, ty, , tr] = plays[i];
        c.style.cssText += `--sx:${sx * 2}px;--sy:${sy * 2}px;--tx:${tx}px;--ty:${ty}px;--tr:${tr}deg;transition-delay:${2.2 + i * 0.45}s`;
      });
      setTimeout(() => trick.classList.add('play'), 50);
    }
    // trump suit cycling
    const flag = $('[data-suit-cycle]');
    if (flag && !reduce) {
      let i = 0;
      setInterval(() => {
        i = (i + 1) % 4;
        flag.classList.add('pop');
        setTimeout(() => {
          flag.textContent = SUITS[i];
          flag.classList.toggle('red', isRed(SUITS[i]));
          flag.classList.remove('pop');
        }, 250);
      }, 3200);
    }
  }

  /* ---------- 3D tilt + parallax ---------- */
  if (fine && !reduce) {
    $$('[data-tilt]').forEach(el => {
      const max = +(el.dataset.tiltMax || 12);
      const host = el.closest('.hero-visual') || el;
      host.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = `rotateY(${x * max * 2}deg) rotateX(${-y * max * 2}deg)`;
        $$('[data-depth]', host.parentElement).forEach(d => {
          const k = +d.dataset.depth / 100;
          d.style.transform = `translate(${x * 40 * k * 2}px, ${y * 40 * k * 2}px)`;
        });
      });
      host.addEventListener('pointerleave', () => {
        el.style.transform = '';
        $$('[data-depth]', host.parentElement).forEach(d => d.style.transform = '');
      });
    });
  }

  // scroll parallax for hero floaters + visual
  if (!reduce) {
    const vis = $('.hero-visual'), aur = $('.hero .aurora');
    addEventListener('scroll', () => {
      const y = scrollY;
      if (y > innerHeight * 1.2) return;
      if (fl) fl.style.transform = `translateY(${y * 0.25}px)`;
      if (aur) aur.style.transform = `translateY(${y * 0.12}px)`;
      if (vis) vis.style.translate = `0 ${y * -0.06}px`;
    }, { passive: true });
  }

  /* ---------- cursor glow + magnetic buttons + card spotlight ---------- */
  if (fine) {
    const glow = $('.cursor-glow');
    let gx = innerWidth / 2, gy = innerHeight / 2, cx = gx, cy = gy;
    addEventListener('pointermove', e => { gx = e.clientX; gy = e.clientY; glow.style.opacity = 1; });
    document.addEventListener('pointerleave', () => glow.style.opacity = 0);
    (function loop() {
      cx += (gx - cx) * 0.12; cy += (gy - cy) * 0.12;
      glow.style.transform = `translate(${cx}px,${cy}px)`;
      requestAnimationFrame(loop);
    })();

    if (!reduce) {
      $$('.magnetic').forEach(b => {
        b.addEventListener('pointermove', e => {
          const r = b.getBoundingClientRect();
          b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.22}px,${(e.clientY - r.top - r.height / 2) * 0.32}px)`;
        });
        b.addEventListener('pointerleave', () => b.style.transform = '');
      });
    }
    $$('.flip').forEach(f => f.addEventListener('pointermove', e => {
      const r = f.getBoundingClientRect(), front = $('.front', f);
      front.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      front.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }));
  }

  // tap to flip on touch devices
  $$('.flip').forEach(f => f.addEventListener('click', e => {
    if (!fine && !e.target.closest('button')) f.classList.toggle('flipped');
  }));

  /* ---------- how-to-play extras ---------- */
  const names = { '♠': 'Spades', '♥': 'Hearts', '♦': 'Diamonds', '♣': 'Clubs' };
  const pickWrap = $('[data-suit-pick]');
  if (pickWrap) {
    const btns = $$('button', pickWrap);
    btns[0].classList.add('on');
    btns.forEach(b => b.addEventListener('click', e => {
      e.stopPropagation();
      btns.forEach(x => x.classList.remove('on'));
      b.classList.add('on');
      $('[data-suit-name]').textContent = names[b.textContent];
    }));
  }
  const dotsWrap = $('[data-dots]');
  if (dotsWrap) dotsWrap.innerHTML = '<span></span>'.repeat(7);
  let dotsRun = false;
  function playDots() {
    if (dotsRun) return; dotsRun = true;
    const dots = $$('span', dotsWrap), cnt = $('[data-dots-count]');
    let n = 0;
    (function tick() {
      dots.forEach((d, i) => d.classList.toggle('on', i < n));
      cnt.textContent = n;
      n = n >= 7 ? 0 : n + 1;
      setTimeout(tick, n === 0 ? 1600 : 650);
    })();
  }

  /* ---------- tabs ---------- */
  const tabs = $('[data-tabs]');
  if (tabs) {
    const pill = $('.tab-pill', tabs), btns = $$('button', tabs);
    const place = b => { pill.style.width = b.offsetWidth + 'px'; pill.style.transform = `translateX(${b.offsetLeft}px)`; };
    const runBars = p => $$('.bar i', p).forEach(i => { i.style.width = '0'; requestAnimationFrame(() => requestAnimationFrame(() => i.style.width = i.dataset.w + '%')); });
    const restartCounts = p => $$('.count', p).forEach(c => countUp(c, +c.dataset.to, 1400, c.dataset.suffix || ''));
    const select = b => {
      btns.forEach(x => x.setAttribute('aria-selected', x === b));
      place(b);
      $$('.panel').forEach(p => p.classList.toggle('is-active', p.dataset.panel === b.dataset.tab));
      const p = $(`.panel[data-panel="${b.dataset.tab}"]`);
      if (b.dataset.tab === 'stats') { runBars(p); restartCounts(p); }
      if (b.dataset.tab === 'table') dealMini();
    };
    btns.forEach(b => b.addEventListener('click', () => select(b)));
    tabs.addEventListener('keydown', e => {
      const i = btns.findIndex(b => b.getAttribute('aria-selected') === 'true');
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const n = btns[(i + (e.key === 'ArrowRight' ? 1 : btns.length - 1)) % btns.length];
        select(n); n.focus();
      }
    });
    const init = () => place($('[aria-selected="true"]', tabs));
    init(); addEventListener('resize', init);
    document.fonts && document.fonts.ready.then(init);
  }

  // rank strip
  const strip = $('[data-rank-strip]');
  if (strip) strip.innerHTML = [['A', '♠'], ['K', '♥'], ['Q', '♣'], ['J', '♦'], ['10', '♠']]
    .map(([r, s]) => `<span class="rc${isRed(s) ? ' red' : ''}">${r}<small>${s}</small></span>`).join('');

  /* ---------- coins ---------- */
  const stack = $('[data-stack]');
  if (stack) {
    for (let i = 0; i < 9; i++) {
      const c = document.createElement('span');
      c.className = 'coin';
      c.style.cssText = `--i:${i};--z:${i * 22}px;left:${50 + (i % 2 ? 2 : -2)}%`;
      stack.appendChild(c);
    }
    new IntersectionObserver(([e], o) => { if (e.isIntersecting) { stack.classList.add('in'); o.disconnect(); } }, { threshold: 0.3 }).observe(stack);
  }
  const sp = $('[data-sparkles]');
  if (sp) for (let i = 0; i < 14; i++) {
    const s = document.createElement('span');
    s.className = 'sp'; s.textContent = i % 3 ? '✦' : '✧';
    s.style.cssText = `left:${15 + Math.random() * 70}%;top:${8 + Math.random() * 60}%;font-size:${10 + Math.random() * 16}px;animation-delay:${Math.random() * 2.4}s;animation-duration:${1.8 + Math.random() * 1.8}s`;
    sp.appendChild(s);
  }
  const potEl = $('[data-pot]');
  let potNow = 8000;
  const stakes = $$('[data-stakes] button');
  stakes.forEach(b => b.addEventListener('click', () => {
    stakes.forEach(x => x.setAttribute('aria-checked', x === b));
    const target = +b.dataset.stake * 4, from = potNow, start = performance.now();
    potNow = target;
    if (reduce) { potEl.textContent = target.toLocaleString('en-US'); return; }
    (function step(now) {
      const p = Math.min(1, (now - start) / 700);
      potEl.textContent = Math.round(from + (target - from) * easeOut(p)).toLocaleString('en-US');
      if (p < 1) requestAnimationFrame(step);
    })(start);
    // coin burst
    stack.classList.remove('in'); void stack.offsetWidth; stack.classList.add('in');
  }));

  /* ---------- final CTA card fan reveal ---------- */
  /* (handled in CSS via .reveal) */
})();
