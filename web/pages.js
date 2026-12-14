// About, Distribution and Contact pages. Registered in C.views for router.js.
// Needs shared.js and site.js (C.distHTML, C.renderContact).
(() => {
  const C = window.CAELUM, T = C.tiers;
  C.views = C.views || {};

  // About: what Caelum means, then one screen per series, the sky darkening as you rise
  // About: one screen. The description on one side, the series lineup on the
  // other, drawn as a small solar system: the CAELUM emblem is the sun, each
  // series a planet on its own orbit, Astrum closest, Umbra on the outer edge.
  // About: one screen. The description on one side, the series lineup on the
  // other, always around the CAELUM emblem. Six lineup layouts are on trial:
  // the floating "About layout" button switches between them (saved per device,
  // or ?ab=1..6 in the address).
  const AB_KEY = 'caelum-about-layout';
  const LAYOUTS = [
    ['ring', 'One circle'],
    ['spiral', 'Rising spiral'],
    ['clock', 'Sky clock'],
    ['wheel', 'Turning wheel'],
    ['arc', 'Eclipse arc'],
    ['stars', 'Constellation']
  ];
  const abLayout = () => {
    const q = new URLSearchParams(location.search).get('ab');
    const n = q ? +q : +(localStorage.getItem(AB_KEY) || 1);
    return LAYOUTS[n - 1] ? n : 1;
  };
  const label = t => `<span class="plabel"><img class="copper" src="img/word-${t.k}.webp" alt=""><small>${C.esc(t.mean)}</small></span>`;
  const link = (t, cls = '', st = '') => `<a class="planet p-${t.k} ${cls}" href="${t.k}.html" data-k="${t.k}"${st ? ` style="${st}"` : ''} aria-label="${t.name}: ${C.esc(t.mean)}">${label(t)}</a>`;
  // an item riding an invisible orbit: d diameter (%), a start angle, t seconds a turn (0 = still)
  const orb = (t, d, a, sec) => `<div class="orb${sec ? '' : ' still'}" style="--d:${d}%;--t:${sec || 1}s;--o:-${sec ? (a / 360 * sec).toFixed(2) : 0}s;--a:${a}deg">${link(t)}</div>`;
  // point on a circle around the centre, in % of the system (0deg = top, clockwise)
  const pt = (r, deg) => { const q = deg * Math.PI / 180; return [50 + r * Math.sin(q), 50 - r * Math.cos(q)]; };

  const LINEUP = {
    ring: () => T.map((t, i) => orb(t, 76, i * 360 / T.length, 40)).join(''),
    spiral: () => T.map((t, i) => orb(t, 36 + i * 17, i * 105, 48)).join(''),
    clock: () => T.map((t, i) => orb(t, 74, i * 360 / T.length, 0)).join('') +
      '<div class="orb hand" style="--d:74%;--t:16s;--o:0s"><i class="spark"></i></div>',
    wheel: () => `<div class="wheel">${T.map((t, i) => `<div class="spoke" style="--a:${i * 360 / T.length}deg">${link(t)}</div>`).join('')}</div>`,
    arc: () => {
      // a bottom arc from Astrum (left) to Umbra (right); outer names sit above it, inner ones below
      const ang = [250, 205, 155, 110], pos = ang.map(g => pt(38, g)), f = v => v.toFixed(2);
      return `<svg class="arcsvg" viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="skyarc" x1="0" x2="1">
        <stop offset="0" stop-color="#8fbaf0"/><stop offset=".36" stop-color="#f0b98f"/><stop offset=".68" stop-color="#2a5596"/><stop offset="1" stop-color="#1a1416"/></linearGradient></defs>
        <path d="M ${f(pos[0][0])} ${f(pos[0][1])} A 38 38 0 0 0 ${f(pos[3][0])} ${f(pos[3][1])}" fill="none" stroke="url(#skyarc)" stroke-width="1.4" stroke-linecap="round"/>
        ${pos.map(p => `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="1.1"/>`).join('')}</svg>` +
        T.map((t, i) => link(t, 'fixed ' + (i === 0 || i === 3 ? 'up' : 'down'), `left:${f(pos[i][0])}%;top:${f(pos[i][1])}%`)).join('');
    },
    stars: () => {
      const pos = [pt(36, 225), pt(40, 315), pt(40, 45), pt(36, 135)];
      const lines = pos.map(p => `<line x1="50" y1="50" x2="${p[0].toFixed(2)}" y2="${p[1].toFixed(2)}"/>`).join('') +
        pos.slice(1).map((p, i) => `<line class="seq" x1="${pos[i][0].toFixed(2)}" y1="${pos[i][1].toFixed(2)}" x2="${p[0].toFixed(2)}" y2="${p[1].toFixed(2)}"/>`).join('');
      return `<svg class="starsvg" viewBox="0 0 100 100" aria-hidden="true">${lines}</svg>` +
        T.map((t, i) => `<i class="node" style="left:${pos[i][0].toFixed(2)}%;top:${pos[i][1].toFixed(2)}%;--w:${i * .7}s"></i>` +
          link(t, 'fixed below', `left:${pos[i][0].toFixed(2)}%;top:${pos[i][1].toFixed(2)}%`)).join('');
    }
  };

  // behaviour some layouts need once drawn
  const WIRE = {
    clock(sol) {
      // light the series the spark is passing
      const hand = sol.querySelector('.hand');
      const step = () => {
        if (!sol.isConnected) return;
        const m = getComputedStyle(hand).transform;
        if (m && m !== 'none') {
          const [a, b] = m.slice(7, -1).split(',').map(Number);
          const deg = (Math.atan2(b, a) * 180 / Math.PI + 360) % 360;
          sol.querySelectorAll('.planet').forEach((el, i) => {
            const d = Math.abs(((deg - i * 360 / T.length) + 540) % 360 - 180);
            el.classList.toggle('lit', d < 32);
          });
        }
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    },
    wheel(sol, el) {
      let cur = 0, rot = 0;
      const info = el.querySelector('.wheelinfo');
      const set = n => {
        const next = (n + T.length) % T.length;
        // shortest way round, so the wheel never spins back a whole turn
        let d = (next - cur) % T.length; if (d > T.length / 2) d -= T.length; if (d < -T.length / 2) d += T.length;
        rot -= d * 360 / T.length; cur = next;
        sol.style.setProperty('--rot', rot + 'deg');
        sol.querySelectorAll('.planet').forEach((p, i) => p.classList.toggle('on', i === cur));
        const t = T[cur];
        info.innerHTML = `<span class="tag">${C.esc(t.lvl)}</span><p>${C.esc(t.d)}</p><a class="btn solid" href="${t.k}.html">Explore ${t.name}</a>`;
      };
      sol.querySelectorAll('.planet').forEach((p, i) => p.addEventListener('click', e => { if (i !== cur) { e.preventDefault(); set(i); } }));
      el.querySelector('.wprev').onclick = () => set(cur - 1);
      el.querySelector('.wnext').onclick = () => set(cur + 1);
      sol.tabIndex = 0;
      sol.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') set(cur - 1); if (e.key === 'ArrowRight') set(cur + 1); });
      let x0 = null;
      sol.addEventListener('pointerdown', e => { x0 = e.clientX; });
      sol.addEventListener('pointerup', e => { if (x0 != null && Math.abs(e.clientX - x0) > 40) set(cur + (e.clientX < x0 ? 1 : -1)); x0 = null; });
      set(0);
    }
  };

  C.views.about = {
    title: 'CAELUM: About',
    render(el) {
      const n = abLayout(), [kind] = LAYOUTS[n - 1];
      el.innerHTML = `
<section class="solarpage pagetop" id="about"><div class="solarin">
  <div class="abtext">
    <span class="tag">About CAELUM</span>
    <h1>The sky, in four amplifier series</h1>
    <p>Caelum is Latin for the sky, the heavens: the umbrella over every series, each one a body or phase of the sky.</p>
    <p>Follow the series round from Astrum, the star, to Umbra, the core shadow: the higher the series, the darker the sky.</p>
    <div class="cta"><a class="btn solid" href="${T[0].k}.html">Start with ${T[0].name}</a><a class="btn" href="distribution.html">Distribution</a>${C.shareBtn('about')}</div>
  </div>
  <div class="lineupcol">
    <div class="solar ab-${kind}" role="group" aria-label="The CAELUM series lineup">
      <img class="sun copper" src="img/emblem.webp" alt="CAELUM">
      ${LINEUP[kind]()}
    </div>
    ${kind === 'wheel' ? '<div class="wheelnav"><button class="wprev" type="button" aria-label="Previous series">‹</button><div class="wheelinfo" aria-live="polite"></div><button class="wnext" type="button" aria-label="Next series">›</button></div>' : ''}
  </div>
</div></section>
<div class="hp abpick"><div id="abmenu" hidden>${LAYOUTS.map(([, name], i) => `<button type="button" data-n="${i + 1}" aria-pressed="${i + 1 === n}"><b>${i + 1}</b>${name}</button>`).join('')}</div>
  <button type="button" id="abbtn" aria-expanded="false" aria-controls="abmenu"><b>${n}</b>About layout: ${LAYOUTS[n - 1][1]}</button></div>`;
      const sol = el.querySelector('.solar');
      if (WIRE[kind]) WIRE[kind](sol, el);
      const btn = el.querySelector('#abbtn'), menu = el.querySelector('#abmenu');
      btn.onclick = () => { menu.hidden = !menu.hidden; btn.setAttribute('aria-expanded', String(!menu.hidden)); };
      menu.querySelectorAll('button').forEach(b => b.onclick = () => {
        localStorage.setItem(AB_KEY, b.dataset.n);
        const u = new URL(location.href); u.searchParams.delete('ab'); history.replaceState(history.state, '', u);
        C.views.about.render(el);
        el.querySelector('#abmenu').hidden = false;
        el.querySelector('#abbtn').setAttribute('aria-expanded', 'true');
      });
      return {labels: {about: 'About'}};
    }
  };

  C.views.distribution = {
    title: 'CAELUM: Distribution',
    render(el) { el.innerHTML = C.distHTML(); return {labels: {distribution: 'Distribution'}}; }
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
