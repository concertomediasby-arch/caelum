// Shared chrome for the CAELUM site, built once per load: star field, the pill
// header with its series panel and back button, the full-screen menu, the
// request form, the contact constellation and the footer. Views (home and the
// four series) are swapped inside #app by router.js; C.chrome.setView() tells
// the chrome which view is showing. Needs shared.js (window.CAELUM) first.
(() => {
  const C = window.CAELUM, root = document.documentElement;
  const T = C.tiers;
  const reduce = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

  // Contact details from the brand's factory, MOTION CO., LTD. Instagram is
  // still sample data until the real account arrives.
  C.contact = {
    person: 'David J. Baek', wa: '+82 10-2369-1511', waLink: 'https://wa.me/821023691511',
    em: 'bjhpolo@naver.com',
    company: 'MOTION CO., LTD',
    addr: 'B-1002, Guwol-Dong 1550-2, Namdong-Gu, Incheon City, 21582, Korea',
    ig: '@caelum.sample'
  };

  const ICONS = {
    wa: '<path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3z"/>',
    ig: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".6" fill="currentColor"/>',
    em: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 6 8.5 7 8.5-7"/>',
    pin: '<path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>'
  };
  const ic = (k, sz = 20) => `<span class="ico"><svg viewBox="0 0 24 24" width="${sz}" height="${sz}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${ICONS[k]}</svg></span>`;

  function stars() {
    let seed = 11;
    const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    let st = '';
    for (let i = 0; i < 140; i++) {
      const r = rnd() < .9 ? .6 + rnd() * .7 : 1.4 + rnd() * .8;
      st += `<circle cx="${(rnd() * 600).toFixed(1)}" cy="${(rnd() * 600).toFixed(1)}" r="${r.toFixed(2)}" fill="#fff" fill-opacity="${(.3 + rnd() * .6).toFixed(2)}"/>`;
    }
    root.style.setProperty('--stars', `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='600' height='600'>${st}</svg>`)}")`);
  }

  const brand = () => `<a class="brand" href="index.html"><img class="em copper" src="img/emblem.webp" alt=""><img class="wm copper" src="img/wordmark.webp" alt="CAELUM home"></a>`;

  C.chrome = {
    build() {
      stars();
      const app = document.getElementById('app');
      app.insertAdjacentHTML('beforebegin', `
<header class="nav" id="nav">
  <div class="hv">
    <button class="back" type="button" id="backbtn" hidden><span aria-hidden="true">‹</span> Back</button>
    ${brand()}
    <nav class="topics" aria-label="Sections"><button type="button" id="serbtn" aria-expanded="false" aria-controls="sermenu">Series <span aria-hidden="true">▾</span></button><a href="index.html#about" data-k="about">About</a><a href="#contact" data-k="contact">Contact</a></nav>
    <a class="btn solid ask" href="#kontak">Request info</a>
    <p class="cur off" id="cur" aria-live="polite"></p>
    <button class="menu" type="button" id="menubtn" aria-controls="overlay" aria-expanded="false"><i></i><span>Menu</span></button>
  </div>
  <div class="sermenu" id="sermenu" hidden>${T.map(t => `<a href="${t.k}.html" data-v="${t.k}"><img class="copper" src="img/word-${t.k}.webp" alt="${t.name.toUpperCase()}"><small>${t.mean}</small></a>`).join('')}</div>
</header>
<div class="overlay" id="overlay" hidden role="dialog" aria-modal="true" aria-label="Menu">
  <div class="top">${brand()}<button class="menu x" type="button" id="closemenu">Close <span aria-hidden="true">✕</span></button></div>
  <ol id="olist">${T.map(t => `<li><a href="${t.k}.html" data-v="${t.k}"><b>${t.n}</b><span>${t.name}</span><small>${t.mean}</small></a></li>`).join('')}</ol>
  <div class="foot"><a class="btn" href="index.html">Home</a><a class="btn" href="#contact">Contact</a><a class="btn solid" href="#kontak">Request info</a></div>
</div>`);
      app.insertAdjacentHTML('afterend', `
<section class="contact" id="kontak">
  <div class="wrap cgrid">
    <div>
      <img class="em copper" src="img/emblem.webp" alt="">
      <h2>Which series is right for you?</h2>
      <p>Leave your name and city. We will help you choose from Astrum to Umbra and point you to your nearest installer.</p>
    </div>
    <div class="steps">
      <form id="form" novalidate>
        <label>Name<input id="f-nama" autocomplete="name"></label>
        <label>City<input id="f-kota" autocomplete="address-level2"></label>
        <label>WhatsApp number<input id="f-wa" inputmode="tel" autocomplete="tel"></label>
        <label>Series of interest<select id="f-seri">${T.map(t => `<option>${t.name}</option>`).join('')}<option>Not sure yet</option></select></label>
        <label class="w">Your car and current audio system<textarea id="f-pesan" placeholder="For example: Toyota Fortuner 2022, stock head unit, looking to upgrade the front speakers"></textarea></label>
        <button class="btn solid" type="submit">Send request</button>
        <p class="ok" id="ok" role="status"></p>
      </form>
      <div class="sent" id="sent" hidden tabindex="-1">
        <span class="tag">Step 2 of 2</span>
        <h3 id="sent-h">Thank you</h3>
        <p id="sent-p"></p>
        <div class="cta"><button class="btn" type="button" id="sent-back"><span aria-hidden="true">‹</span> Back to the form</button><a class="btn solid" href="#contact">Contact us directly</a></div>
      </div>
    </div>
  </div>
</section>
<section class="reach" id="contact"><div class="wrap"><div id="constellation"></div></div></section>
<footer>
  <div class="wrap">
    <a class="brand" href="index.html"><img class="em" src="img/emblem.webp" alt="" style="width:22px"><img src="img/wordmark.webp" alt="CAELUM home" style="width:130px"></a>
    <nav>${T.map(t => `<a href="${t.k}.html">${t.name}</a>`).join('')}<a href="#kontak">Request info</a><a href="#contact">Contact</a></nav>
    <span>© 2026 CAELUM by MOTION CO., LTD, Incheon, Korea. Caelum: the sky, the heavens.</span>
  </div>
</footer>`);

      // contact constellation
      const D = C.contact;
      const maps = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(D.addr);
      const nodes = [
        ['wa', 'WhatsApp', `${D.person}<br>${D.wa}`, 18, 22, D.waLink, `Chat with ${D.person} on WhatsApp, ${D.wa}`],
        ['ig', 'Instagram', D.ig, 82, 22],
        ['em', 'Email', D.em, 18, 80, `mailto:${D.em}`, `Email ${D.em}`],
        ['pin', 'Factory', `${D.company}<br>${D.addr}`, 82, 80, maps, `Factory: ${D.company}, ${D.addr}, open in Google Maps`]
      ];
      document.getElementById('constellation').innerHTML = `<h2>Reach the sky</h2><div class="sky"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${nodes.map(n => `<line x1="50" y1="50" x2="${n[3]}" y2="${n[4]}" vector-effect="non-scaling-stroke"/>`).join('')}</svg>
<img class="core copper" src="img/emblem.webp" alt="">${nodes.map(n => n[5] ? `<a class="node" href="${n[5]}" target="_blank" rel="noopener" aria-label="${n[6]}" style="left:${n[3]}%;top:${n[4]}%">${ic(n[0], 22)}<b>${n[1]}</b><span>${n[2]}</span></a>` : `<div class="node" style="left:${n[3]}%;top:${n[4]}%">${ic(n[0], 22)}<b>${n[1]}</b><span>${n[2]}</span></div>`).join('')}</div><p class="sample">Instagram is sample data for this preview.</p>`;

      // menu and series panel: router.js opens and closes them so each one is a history step
      const overlay = document.getElementById('overlay'), menubtn = document.getElementById('menubtn');
      const sermenu = document.getElementById('sermenu'), serbtn = document.getElementById('serbtn');
      C.router.overlay('menu', {
        open() { overlay.hidden = false; menubtn.setAttribute('aria-expanded', 'true'); document.body.style.overflow = 'hidden'; document.getElementById('closemenu').focus({preventScroll: true}); },
        close(refocus) { overlay.hidden = true; menubtn.setAttribute('aria-expanded', 'false'); document.body.style.overflow = ''; if (refocus) menubtn.focus({preventScroll: true}); }
      });
      C.router.overlay('series', {
        open() { sermenu.hidden = false; serbtn.setAttribute('aria-expanded', 'true'); },
        close(refocus) { sermenu.hidden = true; serbtn.setAttribute('aria-expanded', 'false'); if (refocus) serbtn.focus({preventScroll: true}); }
      });
      menubtn.addEventListener('click', () => C.router.open('menu'));
      document.getElementById('closemenu').addEventListener('click', () => C.router.close());
      serbtn.addEventListener('click', e => { e.stopPropagation(); sermenu.hidden ? C.router.open('series') : C.router.close(); });
      document.addEventListener('click', e => { if (!sermenu.hidden && !e.target.closest('#sermenu,#serbtn')) C.router.close(); });
      document.getElementById('backbtn').addEventListener('click', () => C.router.back());

      // request form: step 1 is the form, step 2 the confirmation; each is a history step
      const form = document.getElementById('form'), ok = document.getElementById('ok'), sent = document.getElementById('sent');
      const sel = document.getElementById('f-seri');
      sel.addEventListener('change', () => { sel.dataset.touched = '1'; });
      form.addEventListener('submit', e => {
        e.preventDefault();
        const nama = document.getElementById('f-nama').value.trim();
        if (!nama) { ok.textContent = 'Please enter your name.'; document.getElementById('f-nama').focus(); return; }
        ok.textContent = '';
        document.getElementById('sent-h').textContent = `Thank you, ${nama}`;
        document.getElementById('sent-p').textContent = `Your request about ${sel.value} is noted. This is still a preview, so nothing has actually been sent.`;
        C.router.step('sent');
      });
      C.router.onStep(s => {
        const done = s === 'sent';
        form.hidden = done; sent.hidden = !done;
        if (done) sent.focus({preventScroll: true});
      });
      document.getElementById('sent-back').addEventListener('click', () => C.router.back());
    },

    // Called by the router each time a view is shown. canBack: there is an
    // in-site step to go back to (otherwise Back on a series view goes home).
    setView(k, labels, canBack) {
      const onHome = k === 'index';
      document.getElementById('backbtn').hidden = onHome && !canBack;
      document.querySelectorAll('#sermenu a, #olist a').forEach(a => {
        const on = a.dataset.v === k;
        a.classList.toggle('on', on);
        on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
      });
      document.getElementById('serbtn').classList.toggle('on', !onHome);
      const sel = document.getElementById('f-seri'), t = T.find(x => x.k === k);
      if (t && !sel.dataset.touched) sel.value = t.name;
      this.watch(onHome, Object.assign({kontak: 'Request info', contact: 'Contact'}, labels || {}));
    },

    // Label of the section in view, and the lit header link.
    watch(onHome, labels) {
      if (this.io) this.io.disconnect();
      const cur = document.getElementById('cur'), serbtn = document.getElementById('serbtn');
      const lit = [...document.querySelectorAll('.topics [data-k]')];
      const seriesIds = onHome ? T.map(t => t.k) : [];
      let shown = null;
      const show = k => {
        if (k === shown) return;
        shown = k;
        lit.forEach(a => { const on = a.dataset.k === k; a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); });
        if (onHome) {
          serbtn.classList.toggle('on', seriesIds.includes(k));
          document.querySelectorAll('#sermenu a').forEach(a => a.classList.toggle('on', a.dataset.v === k));
        }
        cur.classList.add('off');
        setTimeout(() => { if (shown !== k) return; cur.innerHTML = k && labels[k] ? labels[k] : ''; cur.classList.toggle('off', !(k && labels[k])); }, reduce() ? 0 : 220);
      };
      const vis = new Map();
      this.io = new IntersectionObserver(es => {
        es.forEach(e => vis.set(e.target.id, e.intersectionRatio));
        let best = '', r = .35;
        vis.forEach((v, k) => { if (v > r) { r = v; best = k; } });
        show(best);
      }, {threshold: [0, .2, .35, .5, .65, .8, 1]});
      Object.keys(labels).forEach(k => { const el = document.getElementById(k); if (el) this.io.observe(el); });
      show('');
    }
  };
})();
