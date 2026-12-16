// About, Distribution and Contact pages. Registered in C.views for router.js.
// Needs shared.js and site.js (C.distHTML, C.renderContact).
(() => {
  const C = window.CAELUM, T = C.tiers;
  C.views = C.views || {};

  // About: what Caelum means, then one screen per series, the sky darkening as you rise
  // About: one screen. The description on one side; on the other the series
  // lineup orbits the CAELUM emblem inside a slowly turning swirl of gold
  // specks, in order clockwise: Astrum, Aurora, Nox, Umbra.
  const ORBIT = {d: 78, t: 70};               // orbit diameter (% of the system), seconds a turn
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  // each name rides an invisible orbit; it turns back the other way at the
  // same pace, so it stays upright
  const planet = (t, i) => {
    const a = i * 360 / T.length;
    return `<div class="orb" style="--d:${ORBIT.d}%;--t:${ORBIT.t}s;--o:-${(a / 360 * ORBIT.t).toFixed(2)}s"><a class="planet p-${t.k}" href="${t.k}.html" aria-label="${t.name}: ${C.esc(t.mean)}">
      <span class="plabel"><img class="copper" src="img/word-${t.k}.webp" alt=""><small>${C.esc(t.mean)}</small></span></a></div>`;
  };

  // seeded swirl of gold specks (two spiral arms) turning round the emblem
  const galaxy = cv => {
    const ctx = cv.getContext('2d');
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const P = Array.from({length: 320}, () => {
      const arm = rnd() < .5 ? 0 : Math.PI, r = .1 + Math.pow(rnd(), .8) * .4;
      return {r, a: arm + r * 9 + (rnd() - .5) * .9, s: .5 + rnd() * 1.6, al: .25 + rnd() * .6, w: rnd() < .5 ? '232,184,135' : '245,211,168'};
    });
    const draw = now => {
      if (!cv.isConnected) return;
      const W = cv.clientWidth, dpr = Math.min(devicePixelRatio || 1, 2);
      if (cv.width !== Math.round(W * dpr)) cv.width = cv.height = Math.round(W * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, W);
      const t = still() ? 0 : now / 1000;
      for (const p of P) {
        const a = p.a + t * (.05 / (p.r + .05));
        ctx.fillStyle = `rgba(${p.w},${p.al})`;
        ctx.beginPath(); ctx.arc(W / 2 + Math.cos(a) * p.r * W, W / 2 + Math.sin(a) * p.r * W * .82, p.s, 0, 7); ctx.fill();
      }
      if (!still()) requestAnimationFrame(draw);
    };
    requestAnimationFrame(draw);
  };

  // About (about.html), in two layers: a short, calm first screen beside the
  // galaxy, then the longer story further down for those who scroll.
  const AB = {
    eye: 'About CAELUM', h1: 'The sky, in four series.',
    intro: 'Caelum is Latin for the sky: a wide space that holds many moments. Each series is one of them. From Astrum, the first star, to Umbra, the deepest shadow, the higher the series, the darker the sky.',
    marks: ['Made in Korea', 'Handcrafted', 'Designed from scratch'],
    craft: {eye: 'CAELUM Craftsmanship', h2: 'Under one sky, every sound finds its place.', ps: [
      'Every circuit is designed from scratch, with care and without copying anyone. In a small place in Korea, each unit is assembled by hand, one at a time. We choose every component slowly, not because it is the most expensive, but because it feels right for the sound.',
      'Nothing is added just because it can be. Every signal path has a reason, and we are always happy to explain it.',
      'It is calm on the outside and carefully arranged within. It does not say much about itself. But when people sit down and listen, they often go quiet for a moment.'],
      img: 'img/astrum-astrum-caelum-5-mxn6kt06.webp', alt: 'Inside an Astrum: the hand-assembled circuit board',
      img2: 'img/astrum-astrum-caelum-6-mxn6kv2n.webp', alt2: 'The Astrum circuit layout'},
    phil: {eye: 'CAELUM Philosophy', h2: 'Each Caelum model is made in only <span class="gold">300</span> numbered units.',
      p1: 'Not to make it hard to find, but so every unit can be given the same care. <strong><em>One number, one owner, one story.</em></strong>',
      p2: 'We grow slowly, one step at a time. We would rather be right than first, and we are glad to take the time it needs.',
      img: 'img/astrum-astrum-caelum-4-mxmz6ewf.webp', alt: 'The gold CAELUM badge on an Astrum'},
    hero: 'img/astrum-astrum-caelum-3-mxmz6gjr.webp', heroAlt: 'CAELUM Astrum amplifier, green top with the gold CAELUM badge'
  };
  const e = C.esc;
  const marks = () => `<p class="abmarks">${AB.marks.map(m => `<span>${m}</span>`).join(' <i>·</i> ')}</p>`;
  const lead = (h = 'h1') => `<span class="abeye">${AB.eye}</span><${h} class="abh1">${AB.h1}</${h}><p class="abintro">${AB.intro}</p>${marks()}`;
  const craftText = () => `<span class="abeye">${AB.craft.eye}</span><h2>${AB.craft.h2}</h2>${AB.craft.ps.map(p => `<p>${p}</p>`).join('')}`;
  const philText = (big = true) => `<span class="abeye">${AB.phil.eye}</span>${big ? '<p class="ab300"><b>300</b><span>numbered units<br>per model</span></p>' : ''}<h2>${AB.phil.h2}</h2><p>${AB.phil.p1}</p><p>${AB.phil.p2}</p>`;
  // About is one screen, no scrolling: the words sit in three slides beside the
  // turning galaxy, chosen with the headline tabs, the arrows, the keyboard or a swipe
  const PART_HTML = {about: () => lead(), craft: () => craftText(), philosophy: () => philText(false)};
  const SLIDES = C.aboutParts.map(x => ({...x, html: PART_HTML[x.id]}));
  C.views.about = {
    title: 'About CAELUM | The sky, in four series',
    render(el) {
      // one screen: the words, one part at a time (chosen in the header's About
      // panel, with the arrows, the keyboard or a swipe), beside the turning galaxy
      el.innerHTML = `
<section class="solarpage pagetop" id="about"><div class="solarin">
  <div class="abtext abslides">
    <div class="abpanes">${SLIDES.map((x, i) => `<div class="abpane${i ? '' : ' on'}" id="abp-${x.id}" role="group" aria-roledescription="slide" aria-label="${x.tab}"${i ? ' aria-hidden="true"' : ''}>${x.html()}</div>`).join('')}</div>
  </div>
  <div class="solar" role="group" aria-label="The CAELUM series lineup"><canvas class="gal" aria-hidden="true"></canvas>
    <img class="sun copper" src="img/emblem.webp" alt="CAELUM">${T.map(planet).join('')}</div>
</div></section>`;
      galaxy(el.querySelector('.gal'));
      const panes = [...el.querySelectorAll('.abpane')];
      const items = () => document.querySelectorAll('#abmenu a, .mab a');
      let cur = 0;
      const set = n => {
        n = (n + SLIDES.length) % SLIDES.length;
        panes.forEach((p, i) => { p.classList.toggle('on', i === n); i === n ? p.removeAttribute('aria-hidden') : p.setAttribute('aria-hidden', 'true'); });
        items().forEach(a => { const on = a.dataset.a === SLIDES[n].id; a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); });
        const changed = n !== cur; cur = n;
        return changed;
      };
      // the arrows, keys and swipes change the part in place and keep the address in step
      const go = n => { if (set(n)) C.router.hash(cur ? SLIDES[cur].id : ''); };
      const onKey = ev => {
        if (document.body.dataset.view !== 'about' || ev.target.closest('input,textarea,dialog,[role=tablist]')) return;
        if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') { ev.preventDefault(); go(cur + (ev.key === 'ArrowRight' ? 1 : -1)); }
      };
      // swipe left or right on the words (not from the left edge, which means Back)
      const box = el.querySelector('.abpanes');
      let x0 = null, y0 = 0;
      box.addEventListener('pointerdown', ev => { if (ev.pointerType === 'mouse' || ev.clientX < 28) return; x0 = ev.clientX; y0 = ev.clientY; });
      box.addEventListener('pointerup', ev => {
        if (x0 === null) return;
        const dx = ev.clientX - x0, dy = ev.clientY - y0; x0 = null;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) go(cur + (dx < 0 ? 1 : -1));
      });
      box.addEventListener('pointercancel', () => { x0 = null; });
      return {
        labels: {about: 'About'},
        // the address names the part: about.html, about.html#craft, about.html#philosophy
        hash(h) { set(Math.max(0, SLIDES.findIndex(x => x.id === h))); },
        show() { addEventListener('keydown', onKey); },
        hide() { removeEventListener('keydown', onKey); }
      };
    }
  };

  C.views.distribution = {
    title: 'CAELUM Distributors | Official distributors by country',
    render(el) {
      el.innerHTML = C.distHTML();
      C.drawMap(el.querySelector('.worldmap'));
      // a map label opens its distributor's card; the card is a step in the history,
      // so Back, the ✕ button, Esc and a click outside all close it the same way
      const dc = el.querySelector('#dcard');
      let from = null;
      const map = el.querySelector('.worldmap'), clip = el.querySelector('.mapclip');
      const place = (code, tries = 0) => {
        const pin = el.querySelector(`.mpin[data-pin="${code}"]`);
        // a shared link can open the card before the map has drawn: zoom once it has
        if (!pin) { if (tries < 20) setTimeout(() => { if (dc.open) place(code, tries + 1); }, 150); return; }
        const r = pin.getBoundingClientRect(), px = r.left + r.width / 2, py = r.top + r.height / 2;
        // the map zooms toward the distributor's pin; then the glass card grows in under it
        if (map) {
          // grow the map about the pin and slide the pin to the middle of the map frame
          const m = map.getBoundingClientRect(), k = innerWidth <= 600 ? 2.2 : 2.6;
          const ox = px - m.left, oy = py - m.top;
          map.style.transformOrigin = `${ox}px ${oy}px`;
          // the pin stays put while the map grows about it, so moving it to the middle
          // of the visible frame is a plain shift (the frame is narrower than the map on a phone)
          // aim for the middle of the map that is left in view above the card
          const f = clip.getBoundingClientRect(), top = Math.max(f.top, 72), cardTop = dc.open ? dc.offsetTop : innerHeight;
          const ty = Math.min(f.top + f.height * .42, (top + Math.min(cardTop, f.bottom)) / 2);
          map.style.setProperty('--zt', `translate(${(f.left + f.width / 2 - px).toFixed(1)}px, ${(ty - py).toFixed(1)}px) scale(${k})`);
          clip.classList.add('zoomed');
        }
      };
      const unzoom = () => clip && clip.classList.remove('zoomed');
      const overlays = {dist: {
        open(code) {
          from = document.activeElement;
          // bring the map up under the header first, so the pin has room above the card
          if (clip) { const t = clip.getBoundingClientRect().top; if (t > 80) window.scrollBy({top: t - 72, behavior: 'instant'}); }
          dc.innerHTML = C.distCard(code); if (!dc.open) dc.showModal(); place(code);
        },
        update(code) { dc.innerHTML = C.distCard(code); place(code); },
        close(refocus) { unzoom(); if (dc.open) dc.close(); if (refocus && from && from.isConnected) from.focus({preventScroll: true}); }
      }};
      el.addEventListener('click', e => {
        const a = e.target.closest('[data-dist]');
        if (a) { e.preventDefault(); C.router.open('dist', a.dataset.dist); return; }
        if (e.target.closest('#dcx') || e.target === dc) C.router.close();
      });
      dc.addEventListener('cancel', e => { e.preventDefault(); C.router.close(); });
      // a shared link to distribution.html#ID opens that distributor's card
      const h = decodeURIComponent(location.hash.slice(1)).toUpperCase();
      if (C.distributors.some(d => d.code === h)) setTimeout(() => C.router.open('dist', h), 0);
      return {labels: {distribution: 'Distribution'}, overlays};
    }
  };

  C.views.contact = {
    title: 'Contact CAELUM | MOTION CO., LTD, Incheon, Korea',
    render(el) {
      el.innerHTML = '<section class="reach pagetop" id="contact"><div class="wrap"><div id="constellation"></div><div class="shrow center">' + C.shareBtn('contact') + '</div></div></section>';
      C.renderContact(el.querySelector('#constellation'));
      return {labels: {contact: 'Contact'}};
    }
  };
})();
