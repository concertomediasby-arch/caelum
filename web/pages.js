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
  // The words are the same in every style; the "About style" picker (or
  // ?as=1..7) changes only how they are laid out.
  const AB = {
    eye: 'About CAELUM', h1: 'The sky, in four series.',
    intro: 'Caelum is Latin for the sky: a wide space that holds many moments. Each series is one of them. From Astrum, the first star, to Umbra, the deepest shadow, the higher the series, the darker the sky.',
    marks: ['Made in Korea', 'Handcrafted', 'Designed from scratch'],
    craft: {eye: 'CAELUM Craftsmanship', h2: 'Under one sky, every sound finds its place.', ps: [
      'Some amplifiers are made to follow the market. Others are made because someone has something they want to share through sound. Caelum is the second kind.',
      'Every circuit is designed from scratch, with care and without copying anyone. In a small place in Korea, each unit is assembled by hand, one at a time. We choose every component slowly, not because it is the most expensive, but because it feels right for the sound.',
      'Nothing is added just because it can be. Every signal path has a reason, and we are always happy to explain it.',
      'It is calm on the outside and carefully arranged within. It does not say much about itself. But when people sit down and listen, they often go quiet for a moment.'],
      img: 'img/astrum-astrum-caelum-5-mxn6kt06.webp', alt: 'Inside an Astrum: the hand-assembled circuit board',
      img2: 'img/astrum-astrum-caelum-6-mxn6kv2n.webp', alt2: 'The Astrum circuit layout'},
    phil: {eye: 'CAELUM Philosophy', h2: 'Each Caelum model is made in only 300 numbered units.',
      p1: 'Not to make it hard to find, but so every unit can be given the same care.', quote: 'One number, one owner, one story.',
      p2: 'We grow slowly, one step at a time. We would rather be right than first, and we are glad to take the time it needs.',
      img: 'img/astrum-astrum-caelum-4-mxmz6ewf.webp', alt: 'The gold CAELUM badge on an Astrum'},
    lineEye: 'The CAELUM Line-up', lineH: 'From the first star to the deepest shadow.',
    line: {astrum: 'The first star, and the doorway into Caelum.', aurora: 'Light moving gently through the dark, carried into sound.',
      nox: 'The deep, quiet night, built on proven foundations.', umbra: 'The deepest shadow, where sound speaks to the soul.'},
    hero: 'img/astrum-astrum-caelum-3-mxmz6gjr.webp', heroAlt: 'CAELUM Astrum amplifier, green top with the gold CAELUM badge'
  };
  const AB_STYLES = ['Editorial', 'Cinematic', 'Minimal', 'Into the dark sky', 'Sticky photo', 'Chapters in tabs', 'Galaxy and story'];
  const e = C.esc;
  const marks = () => `<p class="abmarks">${AB.marks.map(m => `<span>${m}</span>`).join(' <i>·</i> ')}</p>`;
  const lead = (h = 'h1') => `<span class="abeye">${AB.eye}</span><${h} class="abh1">${AB.h1}</${h}><p class="abintro">${AB.intro}</p>${marks()}`;
  const craftText = () => `<span class="abeye">${AB.craft.eye}</span><h2>${AB.craft.h2}</h2>${AB.craft.ps.map(p => `<p>${p}</p>`).join('')}`;
  const philText = (big = true) => `<span class="abeye">${AB.phil.eye}</span>${big ? '<p class="ab300"><b>300</b><span>numbered units<br>per model</span></p>' : ''}<h2>${AB.phil.h2}</h2><p>${AB.phil.p1}</p><p class="abquote">${AB.phil.quote}</p><p>${AB.phil.p2}</p>`;
  const lineHead = () => `<div class="abhead rv"><span class="abeye">${AB.lineEye}</span><h2>${AB.lineH}</h2></div>`;
  const cards = () => `<ol class="abtiers">${T.map((t, i) => `
    <li class="s${i + 1} rv" style="--d:${i * 90}ms"><a href="${t.k}.html"><small>Series ${i + 1}</small>
      <img class="copper" src="img/word-${t.k}.webp" alt="${e(t.name.toUpperCase())}"><p>${AB.line[t.k] || e(t.d || '')}</p>
      <span class="abgo">Explore ${e(t.name)} <span aria-hidden="true">→</span></span></a></li>`).join('')}</ol>`;
  const rows = () => `<ol class="abrows">${T.map(t => `<li class="rv"><a href="${t.k}.html"><img class="copper" src="img/word-${t.k}.webp" alt="${e(t.name.toUpperCase())}"><span>${AB.line[t.k]}</span><i aria-hidden="true">→</i></a></li>`).join('')}</ol>`;
  const ending = () => `<section class="abend" id="welcome"><div class="wrap rv"><img class="copper" src="img/emblem.webp" alt=""><h2>Meet Caelum.</h2><p>Welcome to our sky.</p>
  <div class="cta"><a class="btn solid" href="${T[0].k}.html">Start with ${T[0].name}</a>${C.shareBtn('about-layered')}</div></div></section>`;
  const fig = (src, alt, cls = 'big') => `<figure class="${cls}"><img src="${src}" alt="${alt}" loading="lazy"></figure>`;
  const editorialBody = () => `
<section class="abs" id="craft"><div class="wrap abgrid"><div class="abcopy rv">${craftText()}</div>
  <div class="abpics rv">${fig(AB.craft.img, AB.craft.alt)}${fig(AB.craft.img2, AB.craft.alt2, 'small')}</div></div></section>
<section class="abs" id="philosophy"><div class="wrap abgrid flip"><div class="abcopy rv">${philText()}</div>
  <div class="abpics rv">${fig(AB.phil.img, AB.phil.alt)}</div></div></section>
<section class="abs" id="lineup"><div class="wrap">${lineHead()}${cards()}</div></section>`;
  const heroSplit = () => `
<section class="ab1 pagetop" id="about"><div class="ab1in">
  <div class="ab1text rv">${lead()}</div>
  <figure class="ab1ph rv"><img src="${AB.hero}" alt="${AB.heroAlt}"></figure>
  <a class="abdown" href="#craft">Our story <span aria-hidden="true">↓</span></a>
</div></section>`;

  const AB_RENDER = {
    // 1 editorial: text and a large photo side by side, then the story in alternating rows
    1: () => heroSplit() + editorialBody() + ending(),
    // 2 cinematic: the brand film behind the opening words, every chapter a full screen
    2: () => `
<section class="abcin pagetop" id="about"><video class="abvid" src="media/caelum-opening.mp4" poster="media/caelum-opening-poster.webp" muted autoplay loop playsinline aria-hidden="true"></video>
  <div class="abcinin rv">${lead()}</div><a class="abdown" href="#craft">Our story <span aria-hidden="true">↓</span></a></section>
<section class="abpanel" id="craft" style="--img:url('${AB.craft.img}')"><div class="abpanelin rv">${craftText()}</div></section>
<section class="abpanel right" id="philosophy" style="--img:url('${AB.phil.img}')"><div class="abpanelin rv">${philText()}</div></section>
<section class="abs" id="lineup"><div class="wrap">${lineHead()}${cards()}</div></section>` + ending(),
    // 3 minimal: words first, numbered chapters, small photos, lots of air
    3: () => `
<section class="abmin abmintop pagetop" id="about"><div class="abminin rv">${lead()}<figure class="abminph"><img src="${AB.hero}" alt="${AB.heroAlt}"></figure></div></section>
<section class="abmin" id="craft"><div class="abminin rv"><span class="abnum">I</span>${craftText()}${fig(AB.craft.img, AB.craft.alt, 'abminph')}</div></section>
<section class="abmin" id="philosophy"><div class="abminin rv"><span class="abnum">II</span>${philText(false)}${fig(AB.phil.img, AB.phil.alt, 'abminph')}</div></section>
<section class="abmin" id="lineup"><div class="abminin rv"><span class="abnum">III</span><span class="abeye">${AB.lineEye}</span><h2>${AB.lineH}</h2>${rows()}</div></section>` + ending(),
    // 4 into the dark sky: the background darkens as you scroll, Astrum blue to Umbra black
    4: () => `<div class="abdescent">${heroSplit()}${editorialBody()}${ending()}</div>`,
    // 5 sticky photo: on wide screens the photo stays and changes with the chapter
    5: () => heroSplit() + `
<section class="abstick"><div class="wrap abstickin">
  <div class="abstickph" aria-hidden="true">
    <img src="${AB.craft.img}" alt="" data-for="craft" class="on"><img src="${AB.phil.img}" alt="" data-for="philosophy">
    <div class="abstickwords" data-for="lineup">${T.map(t => `<img class="copper" src="img/word-${t.k}.webp" alt="">`).join('')}</div>
  </div>
  <div class="abstickcopy">
    <div class="abstep" id="craft">${fig(AB.craft.img, AB.craft.alt, 'abinline')}<div class="abcopy">${craftText()}</div></div>
    <div class="abstep" id="philosophy">${fig(AB.phil.img, AB.phil.alt, 'abinline')}<div class="abcopy">${philText()}</div></div>
    <div class="abstep" id="lineup"><div class="abcopy"><span class="abeye">${AB.lineEye}</span><h2>${AB.lineH}</h2>${rows()}</div></div>
  </div>
</div></section>` + ending(),
    // 6 chapters in tabs: the long story kept to one screen
    6: () => heroSplit() + `
<section class="abs" id="craft"><div class="wrap">
  <div class="abtabs" role="tablist"><button type="button" role="tab" aria-selected="true" aria-controls="abp1" id="abt1">Craftsmanship</button><button type="button" role="tab" aria-selected="false" aria-controls="abp2" id="abt2" tabindex="-1">Philosophy</button><button type="button" role="tab" aria-selected="false" aria-controls="abp3" id="abt3" tabindex="-1">Line-up</button></div>
  <div class="abpane" role="tabpanel" id="abp1" aria-labelledby="abt1"><div class="abgrid"><div class="abcopy">${craftText()}</div><div class="abpics">${fig(AB.craft.img, AB.craft.alt)}${fig(AB.craft.img2, AB.craft.alt2, 'small')}</div></div></div>
  <div class="abpane" role="tabpanel" id="abp2" aria-labelledby="abt2" hidden><div class="abgrid flip"><div class="abcopy">${philText()}</div><div class="abpics">${fig(AB.phil.img, AB.phil.alt)}</div></div></div>
  <div class="abpane" role="tabpanel" id="abp3" aria-labelledby="abt3" hidden><div class="abhead"><span class="abeye">${AB.lineEye}</span><h2>${AB.lineH}</h2></div>${cards()}</div>
</div></section>` + ending(),
    // 7 galaxy and story: the turning galaxy as the first screen, the story below
    7: () => `
<section class="solarpage pagetop" id="about"><div class="solarin">
  <div class="abtext rv">${lead()}</div>
  <div class="solar" role="group" aria-label="The CAELUM series lineup"><canvas class="gal" aria-hidden="true"></canvas>
    <img class="sun copper" src="img/emblem.webp" alt="CAELUM">${T.map(planet).join('')}</div>
</div><a class="abdown" href="#craft">Our story <span aria-hidden="true">↓</span></a></section>` + editorialBody() + ending()
  };

  C.views['about-layered'] = {
    title: 'CAELUM: About (layered preview)',
    render(el) {
      const q = +new URLSearchParams(location.search).get('as');
      let st = q >= 1 && q <= AB_STYLES.length ? q : (+localStorage.getItem('caelum-about-style') || 1);
      if (!(st >= 1 && st <= AB_STYLES.length)) st = 1;
      el.innerHTML = `<div class="abroot"></div>
<div class="hp abpick"><button type="button" id="abpb" aria-expanded="false" aria-controls="abpl"><b id="abpn"></b>About style</button>
  <div id="abpl" hidden>${AB_STYLES.map((n, i) => `<button type="button" data-as="${i + 1}"><b>${i + 1}</b>${n}</button>`).join('')}</div></div>`;
      const root = el.querySelector('.abroot'), pl = el.querySelector('#abpl'), pb = el.querySelector('#abpb');
      let io = null;
      const paint = n => {
        st = n; localStorage.setItem('caelum-about-style', n);
        if (io) io.disconnect();
        root.className = 'abroot as' + n;
        root.innerHTML = AB_RENDER[n]();
        el.querySelector('#abpn').textContent = n;
        pl.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.as === n));
        // sections rise in as they come into view
        const items = root.querySelectorAll('.rv');
        if (still() || !('IntersectionObserver' in window)) items.forEach(x => x.classList.add('in'));
        else {
          io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }), {rootMargin: '0px 0px -8% 0px', threshold: .12});
          items.forEach(x => io.observe(x));
        }
        const cv = root.querySelector('.gal'); if (cv) galaxy(cv);
        // 5: the sticky photo follows the chapter being read
        const steps = root.querySelectorAll('.abstep');
        if (steps.length) {
          const ph = root.querySelectorAll('.abstickph [data-for]');
          const so = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) ph.forEach(p => p.classList.toggle('on', p.dataset.for === x.target.id)); }), {rootMargin: '-45% 0px -45% 0px'});
          steps.forEach(x => so.observe(x));
        }
        // 6: tabs
        const tabs = [...root.querySelectorAll('.abtabs [role=tab]')];
        const pick = tb => { tabs.forEach(b => { const on = b === tb; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; }); root.querySelectorAll('.abpane').forEach(p => { p.hidden = p.id !== tb.getAttribute('aria-controls'); }); };
        tabs.forEach((b, i) => {
          b.addEventListener('click', () => pick(b));
          b.addEventListener('keydown', ev => { const d = ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowLeft' ? -1 : 0; if (d) { ev.preventDefault(); const t = tabs[(i + d + tabs.length) % tabs.length]; pick(t); t.focus(); } });
        });
        // 2: the film plays only while it is on screen
        const v = root.querySelector('.abvid');
        if (v) { v.muted = true; if (still()) v.removeAttribute('autoplay'); else v.play().catch(() => {}); }
      };
      pb.addEventListener('click', () => { pl.hidden = !pl.hidden; pb.setAttribute('aria-expanded', !pl.hidden); });
      pl.addEventListener('click', ev => { const b = ev.target.closest('[data-as]'); if (!b) return; pl.hidden = true; pb.setAttribute('aria-expanded', 'false'); paint(+b.dataset.as); scrollTo({top: 0}); });
      paint(st);
      return {labels: {about: 'About', craft: 'Craftsmanship', philosophy: 'Philosophy', lineup: 'Line-up'},
        hide() { const v = root.querySelector('.abvid'); if (v) v.pause(); },
        show() { const v = root.querySelector('.abvid'); if (v && !still()) v.play().catch(() => {}); }};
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
