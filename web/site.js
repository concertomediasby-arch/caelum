// Shared chrome for every CAELUM page: star field, the pill header with its
// series panel, the full-screen menu, the footer, the contact constellation,
// the request form and the "section in view" label in the header.
// Needs shared.js (window.CAELUM) loaded first.
(() => {
  const C = window.CAELUM, root = document.documentElement;
  const T = C.tiers;
  const page = k => `${k}.html`;

  // Contact details: sample data until the real ones arrive.
  C.contact = {wa: '+62 812 0000 0000', hours: 'Mon to Sat, 09.00 to 18.00 WIB', ig: '@caelum.sample', em: 'hello@caelum.example', addr: 'Jl. Langit Biru No. 1, Jakarta'};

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

  // opts.here: 'index' or a series key. opts.labels: {sectionId: header label}.
  C.site = (opts = {}) => {
    const here = opts.here || 'index', onIndex = here === 'index';
    const home = onIndex ? '#top' : 'index.html';
    const brand = `<a class="brand" href="${home}"><img class="em copper" src="img/emblem.webp" alt=""><img class="wm copper" src="img/wordmark.webp" alt="CAELUM"></a>`;
    stars();

    document.body.insertAdjacentHTML('afterbegin', `
<header class="nav" id="nav">
  <div class="hv">
    ${brand}
    <nav class="topics" aria-label="Sections"><button type="button" id="serbtn" aria-expanded="false" aria-controls="sermenu">Series <span aria-hidden="true">▾</span></button><a href="${onIndex ? '#about' : 'index.html#about'}" data-k="about">About</a><a href="#contact" data-k="contact">Contact</a></nav>
    <a class="btn solid ask" href="#kontak">Request info</a>
    <p class="cur off" id="cur" aria-live="polite"></p>
    <button class="menu" type="button" data-open aria-controls="overlay" aria-expanded="false"><i></i><span>Menu</span></button>
  </div>
  <div class="sermenu" id="sermenu" hidden>${T.map(t => `<a href="${page(t.k)}"${t.k === here ? ' class="on" aria-current="page"' : ''}><img class="copper" src="img/word-${t.k}.webp" alt="${t.name.toUpperCase()}"><small>${t.mean}</small></a>`).join('')}</div>
</header>
<div class="overlay" id="overlay" hidden role="dialog" aria-modal="true" aria-label="Menu">
  <div class="top">${brand.replace('class="brand"', 'class="brand" data-close')}<button class="menu" type="button" id="closemenu">Close</button></div>
  <ol id="olist">${T.map(t => `<li><a href="${page(t.k)}"${t.k === here ? ' aria-current="page"' : ''} data-close><b>${t.n}</b><span>${t.name}</span><small>${t.mean}</small></a></li>`).join('')}</ol>
  <div class="foot"><a class="btn" href="${home}" data-close>Home</a><a class="btn" href="#contact" data-close>Contact</a><a class="btn solid" href="#kontak" data-close>Request info</a></div>
</div>`);

    const foot = document.getElementById('site-foot');
    if (foot) foot.outerHTML = `<footer>
  <div class="wrap">
    <a class="brand" href="${home}"><img class="em" src="img/emblem.webp" alt="" style="width:22px"><img src="img/wordmark.webp" alt="CAELUM" style="width:130px"></a>
    <nav>${T.map(t => `<a href="${page(t.k)}">${t.name}</a>`).join('')}<a href="#kontak">Request info</a><a href="#contact">Contact</a></nav>
    <span>© 2026 CAELUM. Caelum: the sky, the heavens.</span>
  </div>
</footer>`;

    // full-screen menu
    const overlay = document.getElementById('overlay');
    let opener = null;
    const openMenu = (o, btn) => {
      overlay.hidden = !o;
      document.querySelectorAll('[data-open]').forEach(b => b.setAttribute('aria-expanded', o));
      document.body.style.overflow = o ? 'hidden' : '';
      if (o) { opener = btn; document.getElementById('closemenu').focus(); } else if (opener) opener.focus();
    };
    document.querySelectorAll('[data-open]').forEach(b => b.addEventListener('click', () => openMenu(true, b)));
    document.getElementById('closemenu').addEventListener('click', () => openMenu(false));
    overlay.addEventListener('click', e => { if (e.target.closest('[data-close]')) openMenu(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !overlay.hidden) openMenu(false); });

    // series panel under the header
    const sermenu = document.getElementById('sermenu'), serbtn = document.getElementById('serbtn');
    const openSer = o => { sermenu.hidden = !o; serbtn.setAttribute('aria-expanded', o); };
    serbtn.addEventListener('click', e => { e.stopPropagation(); openSer(sermenu.hidden); });
    sermenu.addEventListener('click', e => { if (e.target.closest('a')) openSer(false); });
    document.addEventListener('click', e => { if (!e.target.closest('#sermenu,#serbtn')) openSer(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !sermenu.hidden) { openSer(false); serbtn.focus(); } });
    if (!onIndex) serbtn.classList.add('on');

    // label of the section in view, and the lit header link
    const labels = Object.assign({kontak: 'Request info', contact: 'Contact'}, opts.labels || {});
    const cur = document.getElementById('cur');
    const lit = [...document.querySelectorAll('.topics [data-k]')];
    const seriesIds = onIndex ? T.map(t => t.k) : [];
    let shown = null;
    const show = k => {
      if (k === shown) return;
      shown = k;
      lit.forEach(a => { const on = a.dataset.k === k; a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); });
      if (onIndex) {
        serbtn.classList.toggle('on', seriesIds.includes(k));
        sermenu.querySelectorAll('a').forEach((a, i) => a.classList.toggle('on', T[i].k === k));
      }
      cur.classList.add('off');
      setTimeout(() => { if (shown !== k) return; cur.innerHTML = k && labels[k] ? labels[k] : ''; cur.classList.toggle('off', !(k && labels[k])); },
        matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 220);
    };
    const vis = new Map();
    const io = new IntersectionObserver(es => {
      es.forEach(e => vis.set(e.target.id, e.intersectionRatio));
      let best = '', r = .35;
      vis.forEach((v, k) => { if (v > r) { r = v; best = k; } });
      show(best);
    }, {threshold: [0, .2, .35, .5, .65, .8, 1]});
    Object.keys(labels).forEach(k => { const el = document.getElementById(k); if (el) io.observe(el); });
    show('');

    // contact constellation
    const con = document.getElementById('constellation');
    if (con) {
      const D = C.contact;
      const nodes = [['wa', 'WhatsApp', D.wa, 18, 22], ['ig', 'Instagram', D.ig, 82, 22], ['em', 'Email', D.em, 18, 80], ['pin', 'Showroom', D.addr, 82, 80]];
      con.innerHTML = `<h2>Reach the sky</h2><div class="sky"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${nodes.map(n => `<line x1="50" y1="50" x2="${n[3]}" y2="${n[4]}" vector-effect="non-scaling-stroke"/>`).join('')}</svg>
<img class="core copper" src="img/emblem.webp" alt="">${nodes.map(n => `<div class="node" style="left:${n[3]}%;top:${n[4]}%">${ic(n[0], 22)}<b>${n[1]}</b><span>${n[2]}</span></div>`).join('')}</div><p class="sample">Sample data for this preview, not CAELUM's real contacts.</p>`;
    }

    // request form, with this page's series chosen
    C.form('form', 'ok', 'f');
    const sel = document.getElementById('f-seri');
    if (sel && !onIndex) sel.value = T.find(t => t.k === here).name;
  };
})();
