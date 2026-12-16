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
    title: 'CAELUM: About',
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
    title: 'CAELUM: Distribution',
    render(el) {
      el.innerHTML = C.distHTML();
      C.drawMap(el.querySelector('.worldmap'));
      // a map label opens its distributor's card; the card is a step in the history,
      // so Back, the ✕ button, Esc and a click outside all close it the same way
      const dc = el.querySelector('#dcard');
      let from = null;
      // Card styles on trial: the picker at the bottom left switches between them
      // (?dc=1..6 in the address does the same); the choice is kept on this device
      const DC = [[1, 'Centre card'], [2, 'Side panel'], [3, 'Card at the pin'], [4, 'Zoom to the place'], [5, 'Sheet from below'], [6, 'Glowing glass']];
      let dcs = +(new URLSearchParams(location.search).get('dc') || (() => { try { return localStorage.getItem('caelum-dcard-style'); } catch (e) { return 0; } })() || 1);
      if (!DC.some(x => x[0] === dcs)) dcs = 1;
      el.insertAdjacentHTML('beforeend', `<div class="hp dcpick"><div id="dclist" hidden>${DC.map(([n, t]) => `<button type="button" data-n="${n}" aria-pressed="false"><b>${n}</b>${t}</button>`).join('')}</div>
        <button type="button" id="dcbtn" aria-expanded="false" aria-controls="dclist"><b>1</b>Card style</button></div>`);
      const dcbtn = el.querySelector('#dcbtn'), dclist = el.querySelector('#dclist');
      const paintPick = () => {
        dcbtn.querySelector('b').textContent = dcs;
        dclist.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.n === dcs)));
      };
      paintPick();
      dcbtn.addEventListener('click', () => { dclist.hidden = !dclist.hidden; dcbtn.setAttribute('aria-expanded', String(!dclist.hidden)); });
      dclist.addEventListener('click', e => {
        const b = e.target.closest('[data-n]'); if (!b) return;
        dcs = +b.dataset.n; try { localStorage.setItem('caelum-dcard-style', dcs); } catch (er) {}
        dclist.hidden = true; dcbtn.setAttribute('aria-expanded', 'false'); paintPick();
        // show the chosen style straight away on the first distributor
        const first = C.distributors[0]; if (first) C.router.open('dist', first.code);
      });
      const map = el.querySelector('.worldmap'), clip = el.querySelector('.mapclip');
      const place = code => {
        dc.className = 'dcard dcs' + dcs;
        dc.style.left = dc.style.top = '';
        const pin = el.querySelector(`.mpin[data-pin="${code}"]`); if (!pin) return;
        const r = pin.getBoundingClientRect(), px = r.left + r.width / 2, py = r.top + r.height / 2;
        dc.style.setProperty('--px', px + 'px'); dc.style.setProperty('--py', py + 'px');
        if (dcs === 3 && innerWidth > 600) {
          const w = Math.min(380, innerWidth - 32), h = 230;
          const left = Math.min(Math.max(16, px - 40), innerWidth - w - 16);
          const below = py + 34 + h < innerHeight;
          dc.style.left = left + 'px';
          dc.style.top = (below ? py + 34 : Math.max(16, py - 34 - h)) + 'px';
          dc.classList.toggle('above', !below);
          dc.style.setProperty('--tx', (px - left) + 'px');
        }
        if (dcs === 4 && map) {
          // grow the map about the pin and slide the pin to the middle of the map frame
          const m = map.getBoundingClientRect(), k = innerWidth <= 600 ? 2.2 : 2.6;
          const ox = px - m.left, oy = py - m.top;
          map.style.transformOrigin = `${ox}px ${oy}px`;
          // the pin stays put while the map grows about it, so moving it to the middle
          // of the visible frame is a plain shift (the frame is narrower than the map on a phone)
          const f = clip.getBoundingClientRect();
          map.style.setProperty('--zt', `translate(${(f.left + f.width / 2 - px).toFixed(1)}px, ${((innerWidth <= 600 ? Math.min(f.top + f.height * .42, innerHeight * (innerHeight < 640 ? .3 : .42)) : f.top + f.height * .42) - py).toFixed(1)}px) scale(${k})`);
          clip.classList.add('zoomed');
        }
      };
      const unzoom = () => clip && clip.classList.remove('zoomed');
      const overlays = {dist: {
        open(code) { from = document.activeElement; place(code); dc.innerHTML = C.distCard(code); if (!dc.open) dc.showModal(); },
        update(code) { place(code); dc.innerHTML = C.distCard(code); },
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
    title: 'CAELUM: Contact',
    render(el) {
      el.innerHTML = '<section class="reach pagetop" id="contact"><div class="wrap"><div id="constellation"></div><div class="shrow center">' + C.shareBtn('contact') + '</div></div></section>';
      C.renderContact(el.querySelector('#constellation'));
      return {labels: {contact: 'Contact'}};
    }
  };
})();
