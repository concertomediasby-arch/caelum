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

  C.views.about = {
    title: 'CAELUM: About',
    render(el) {
      el.innerHTML = `
<section class="solarpage pagetop" id="about"><div class="solarin">
  <div class="abtext">
    <span class="tag">About CAELUM</span>
    <h1>The sky, in four amplifier series</h1>
    <p>Caelum is Latin for the sky, the heavens: the umbrella over every series, each one a body or phase of the sky.</p>
    <p>Follow the series round from Astrum, the star, to Umbra, the core shadow: the higher the series, the darker the sky.</p>
    <div class="cta"><a class="btn solid" href="${T[0].k}.html">Start with ${T[0].name}</a><a class="btn" href="distribution.html">Distribution</a>${C.shareBtn('about')}</div>
  </div>
  <div class="solar" role="group" aria-label="The CAELUM series lineup">
    <canvas class="gal" aria-hidden="true"></canvas>
    <img class="sun copper" src="img/emblem.webp" alt="CAELUM">
    ${T.map(planet).join('')}
  </div>
</div></section>`;
      galaxy(el.querySelector('.gal'));
      return {labels: {about: 'About'}};
    }
  };

  // About, in two layers (preview for review, about-layered.html): a short, calm
  // first screen, then the longer story further down for those who scroll.
  C.views['about-layered'] = {
    title: 'CAELUM: About (layered preview)',
    render(el) {
      const LINE = {
        astrum: 'The first star, and the doorway into Caelum.',
        aurora: 'Light moving gently through the dark, carried into sound.',
        nox: 'The deep, quiet night, built on proven foundations.',
        umbra: 'The deepest shadow, where sound speaks to the soul.'
      };
      el.innerHTML = `
<section class="ab1 pagetop" id="about"><div class="ab1in">
  <div class="ab1text rv">
    <span class="abeye">About CAELUM</span>
    <h1>The sky, in four series.</h1>
    <p>Caelum is Latin for the sky: a wide space that holds many moments. Each series is one of them. From Astrum, the first star, to Umbra, the deepest shadow, the higher the series, the darker the sky.</p>
    <p class="abmarks"><span>Made in Korea</span> <i>·</i> <span>Handcrafted</span> <i>·</i> <span>Designed from scratch</span></p>
  </div>
  <figure class="ab1ph rv"><img src="img/astrum-astrum-caelum-3-mxmz6gjr.webp" alt="CAELUM Astrum amplifier, green top with the gold CAELUM badge"></figure>
  <a class="abdown" href="#craft">Our story <span aria-hidden="true">↓</span></a>
</div></section>

<section class="abs" id="craft"><div class="wrap abgrid">
  <div class="abcopy rv">
    <span class="abeye">CAELUM Craftsmanship</span>
    <h2>Under one sky, every sound finds its place.</h2>
    <p>Some amplifiers are made to follow the market. Others are made because someone has something they want to share through sound. Caelum is the second kind.</p>
    <p>Every circuit is designed from scratch, with care and without copying anyone. In a small place in Korea, each unit is assembled by hand, one at a time. We choose every component slowly, not because it is the most expensive, but because it feels right for the sound.</p>
    <p>Nothing is added just because it can be. Every signal path has a reason, and we are always happy to explain it.</p>
    <p>It is calm on the outside and carefully arranged within. It does not say much about itself. But when people sit down and listen, they often go quiet for a moment.</p>
  </div>
  <div class="abpics rv">
    <figure class="big"><img src="img/astrum-astrum-caelum-5-mxn6kt06.webp" alt="Inside an Astrum: the hand-assembled circuit board" loading="lazy"></figure>
    <figure class="small"><img src="img/astrum-astrum-caelum-6-mxn6kv2n.webp" alt="The Astrum circuit layout" loading="lazy"></figure>
  </div>
</div></section>

<section class="abs abphil" id="philosophy"><div class="wrap abgrid flip">
  <div class="abcopy rv">
    <span class="abeye">CAELUM Philosophy</span>
    <p class="ab300"><b>300</b><span>numbered units<br>per model</span></p>
    <h2>Each Caelum model is made in only 300 numbered units.</h2>
    <p>Not to make it hard to find, but so every unit can be given the same care.</p>
    <p class="abquote">One number, one owner, one story.</p>
    <p>We grow slowly, one step at a time. We would rather be right than first, and we are glad to take the time it needs.</p>
  </div>
  <div class="abpics rv">
    <figure class="big"><img src="img/astrum-astrum-caelum-4-mxmz6ewf.webp" alt="The gold CAELUM badge on an Astrum" loading="lazy"></figure>
  </div>
</div></section>

<section class="abs" id="lineup"><div class="wrap">
  <div class="abhead rv"><span class="abeye">The CAELUM Line-up</span><h2>From the first star to the deepest shadow.</h2></div>
  <ol class="abtiers">${T.map((t, i) => `
    <li class="s${i + 1} rv" style="--d:${i * 90}ms"><a href="${t.k}.html">
      <small>Series ${i + 1}</small>
      <img class="copper" src="img/word-${t.k}.webp" alt="${C.esc(t.name.toUpperCase())}">
      <p>${LINE[t.k] || C.esc(t.d || '')}</p>
      <span class="abgo">Explore ${C.esc(t.name)} <span aria-hidden="true">→</span></span>
    </a></li>`).join('')}
  </ol>
</div></section>

<section class="abend" id="welcome"><div class="wrap rv">
  <img class="copper" src="img/emblem.webp" alt="">
  <h2>Meet Caelum.</h2>
  <p>Welcome to our sky.</p>
  <div class="cta"><a class="btn solid" href="${T[0].k}.html">Start with ${T[0].name}</a>${C.shareBtn('about-layered')}</div>
</div></section>`;
      // sections rise in as they come into view
      const items = el.querySelectorAll('.rv');
      if (matchMedia('(prefers-reduced-motion:reduce)').matches || !('IntersectionObserver' in window)) items.forEach(n => n.classList.add('in'));
      else {
        const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), {rootMargin: '0px 0px -8% 0px', threshold: .12});
        items.forEach(n => io.observe(n));
      }
      return {labels: {about: 'About', craft: 'Craftsmanship', philosophy: 'Philosophy', lineup: 'Line-up'}};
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
      const overlays = {dist: {
        open(code) { from = document.activeElement; dc.innerHTML = C.distCard(code); if (!dc.open) dc.showModal(); },
        update(code) { dc.innerHTML = C.distCard(code); },
        close(refocus) { if (dc.open) dc.close(); if (refocus && from && from.isConnected) from.focus({preventScroll: true}); }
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
