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
    ['stars', 'Constellation'],
    ['ring3d', 'Tilted ring 3D'],
    ['phases', 'Sky phases'],
    ['ladder', 'Orbit ladder'],
    ['pendulum', 'Light pendulum'],
    ['compass', 'Sky compass'],
    ['galaxy', 'Particle galaxy']
  ];
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  // phase marks for the Sky phases layout: star, crescent, half, eclipse
  const PHASE = [
    '<svg viewBox="0 0 40 40"><path d="M20 3 L23 17 L37 20 L23 23 L20 37 L17 23 L3 20 L17 17Z" fill="#cfe3ff"/></svg>',
    '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="14" fill="#f0b98f"/><circle cx="27" cy="15" r="13" fill="#0a1a38"/></svg>',
    '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="14" fill="#123869" stroke="#9ab8e6" stroke-width=".8"/><path d="M20 6 A14 14 0 0 1 20 34Z" fill="#9ab8e6"/></svg>',
    '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" fill="none" stroke="#d39775" stroke-width="1.2" opacity=".8"/><circle cx="20" cy="20" r="14" fill="#050507"/></svg>'
  ];
  const TINT = ['#1d4f8f', '#6a4a3e', '#0f2a55', '#07080c'];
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

  Object.assign(LINEUP, {
    ring3d: () => T.map(t => link(t, 'fixed float')).join(''),
    phases: () => T.map((t, i) => { const p = pt(40, -75 + i * 50);
      return `<a class="planet fixed phase p-${t.k}" href="${t.k}.html" data-i="${i}" style="left:${p[0].toFixed(2)}%;top:${p[1].toFixed(2)}%" aria-label="${t.name}: ${C.esc(t.mean)}"><i class="ph" aria-hidden="true">${PHASE[i]}</i>${label(t)}</a>`; }).join(''),
    ladder: () => T.map((t, i) => {
      const k = T.length - 1 - i, y = 42 + k * 14.5, w = 40 + k * 15, h = 9 + k * 3;
      return `<i class="rung" style="left:50%;top:${y}%;width:${w}%;height:${h}%" aria-hidden="true"><b style="--t:${14 + i * 4}s"></b></i>` +
        link(t, 'fixed onrung', `left:50%;top:${(y + h / 2).toFixed(2)}%`);
    }).reverse().join(''),
    pendulum: () => T.map((t, i) => { const q = (-66 + i * 44) * Math.PI / 180, x = 50 + 40 * Math.sin(q), y = 62 - 40 * Math.cos(q);
      return link(t, 'fixed tip', `left:${x.toFixed(2)}%;top:${y.toFixed(2)}%`); }).join('') +
      '<i class="beam" aria-hidden="true"><b></b></i>',
    compass: () => T.map((t, i) => { const p = pt(40, i * 90); return link(t, 'fixed', `left:${p[0].toFixed(2)}%;top:${p[1].toFixed(2)}%`); }).join('') +
      '<i class="needle" aria-hidden="true"></i>',
    galaxy: () => '<canvas class="gal" aria-hidden="true"></canvas>' + T.map((t, i) => orb(t, 78, i * 360 / T.length, 70)).join('')
  });

  // light the series a moving pointer passes, read from its live rotation
  const follow = (sol, el, angles, near) => {
    const items = [...sol.querySelectorAll('.planet')];
    const step = () => {
      if (!sol.isConnected) return;
      const m = getComputedStyle(el).transform;
      if (m && m !== 'none') {
        const [a, b] = m.slice(7, -1).split(',').map(Number);
        const deg = Math.atan2(b, a) * 180 / Math.PI;
        items.forEach((it, i) => it.classList.toggle('lit', Math.abs(((deg - angles[i]) + 540) % 360 - 180) < near));
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  // behaviour some layouts need once drawn
  const WIRE = {
    ring3d(sol) {
      // a tilted circle seen in perspective: the series in front is larger and brighter
      const items = [...sol.querySelectorAll('.planet')];
      let t0 = performance.now(), held = 0, pausedAt = null;
      items.forEach(it => { it.onmouseenter = () => { pausedAt = performance.now(); }; it.onmouseleave = () => { if (pausedAt) held += performance.now() - pausedAt; pausedAt = null; }; });
      const draw = now => {
        if (!sol.isConnected) return;
        const t = ((pausedAt || now) - t0 - held) / 1000;
        items.forEach((it, i) => {
          const th = (t / 36) * Math.PI * 2 + i * Math.PI / 2, c = Math.cos(th);
          const x = 50 + 40 * Math.sin(th), y = 50 + 15 * c, depth = (c + 1) / 2;
          it.style.left = x + '%'; it.style.top = y + '%';
          it.style.transform = `translate(-50%,-50%) scale(${(.62 + .55 * depth).toFixed(3)})`;
          it.style.opacity = (.35 + .65 * depth).toFixed(3);
          it.style.zIndex = c > 0 ? 3 : 1;
        });
        if (!still()) requestAnimationFrame(draw);
      };
      requestAnimationFrame(draw);
    },
    phases(sol) {
      sol.querySelectorAll('.planet').forEach((it, i) => {
        const on = () => sol.style.setProperty('--tint', TINT[i]);
        it.addEventListener('mouseenter', on); it.addEventListener('focus', on);
      });
      sol.addEventListener('mouseleave', () => sol.style.removeProperty('--tint'));
    },
    pendulum(sol) { follow(sol, sol.querySelector('.beam'), T.map((t, i) => -66 + i * 44), 14); },
    compass(sol, el) {
      // the needle points at each series in turn; the one it points at is shown below
      const needle = sol.querySelector('.needle'), items = [...sol.querySelectorAll('.planet')];
      const info = document.createElement('div'); info.className = 'wheelinfo'; info.setAttribute('aria-live', 'polite');
      el.querySelector('.lineupcol').appendChild(info);
      let cur = -1, rot = 0, timer = null;
      const point = n => {
        // always turn clockwise to the next one
        rot = cur < 0 ? n * 90 : rot + ((n - cur + 4) % 4) * 90; cur = n;
        needle.style.setProperty('--r', rot + 'deg');
        items.forEach((it, i) => it.classList.toggle('on', i === n));
        const t = T[n];
        info.innerHTML = `<span class="tag">${C.esc(t.lvl)}</span><p>${C.esc(t.d)}</p><a class="btn solid" href="${t.k}.html">Explore ${t.name}</a>`;
      };
      const run = () => { clearInterval(timer); if (!still()) timer = setInterval(() => { if (!sol.isConnected) return clearInterval(timer); point((cur + 1) % 4); }, 3200); };
      items.forEach((it, i) => it.addEventListener('mouseenter', () => { clearInterval(timer); if (i !== cur) point(i); }));
      sol.addEventListener('mouseleave', run);
      point(0); run();
    },
    galaxy(sol) {
      // seeded swirl of gold specks turning round the emblem
      const cv = sol.querySelector('.gal'), ctx = cv.getContext('2d');
      let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const P = Array.from({length: 320}, () => {
        const arm = rnd() < .5 ? 0 : Math.PI, r = .1 + Math.pow(rnd(), .8) * .4;
        return {r, a: arm + r * 9 + (rnd() - .5) * .9, s: .5 + rnd() * 1.6, al: .25 + rnd() * .6, w: rnd() < .5 ? '232,184,135' : '245,211,168'};
      });
      const draw = now => {
        if (!sol.isConnected) return;
        const W = cv.clientWidth, dpr = Math.min(devicePixelRatio || 1, 2);
        if (cv.width !== Math.round(W * dpr)) { cv.width = cv.height = Math.round(W * dpr); }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, W);
        const t = still() ? 0 : now / 1000;
        for (const p of P) {
          const a = p.a + t * (.05 / (p.r + .05));
          const x = W / 2 + Math.cos(a) * p.r * W, y = W / 2 + Math.sin(a) * p.r * W * .82;
          ctx.fillStyle = `rgba(${p.w},${p.al})`; ctx.beginPath(); ctx.arc(x, y, p.s, 0, 7); ctx.fill();
        }
        if (!still()) requestAnimationFrame(draw);
      };
      requestAnimationFrame(draw);
    },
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
