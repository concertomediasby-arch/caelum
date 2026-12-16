// Shared chrome for the CAELUM site, built once per load: star field, the pill
// header with its series panel and back button, the full-screen menu, the
// request form, the contact constellation and the footer. Views (home and the
// four series) are swapped inside #app by router.js; C.chrome.setView() tells
// the chrome which view is showing. Needs shared.js (window.CAELUM) first.
(() => {
  const C = window.CAELUM, root = document.documentElement;
  const T = C.tiers;
  const reduce = () => matchMedia('(prefers-reduced-motion:reduce)').matches;



  // "Distribution inquiry" opens a WhatsApp chat with David, message prefilled
  C.ask = series => C.contact.waLink + '?text=' + encodeURIComponent(
    `Hello David, I am interested in distributing CAELUM${series ? ' ' + series : ''} in my country.`);

  // Text from the editor is plain text: escape it, and turn *word* into the copper
  // highlight used in the series stories.
  C.esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  C.rich = v => C.esc(v).replace(/\*([^*]+)\*/g, '<em>$1</em>');

  // Contact details from the brand's factory, MOTION CO., LTD (content.js)
  const K = C.content.contact || {};
  C.contact = {
    person: K.person || '', wa: K.whatsapp || '', waLink: 'https://wa.me/' + String(K.whatsapp || '').replace(/\D/g, ''),
    em: K.email || '', company: K.company || '', addr: K.address || '',
    // Instagram: the account name, with or without @ or the full profile link
    ig: String(K.instagram || '').trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/^@/, '').replace(/[/?#].*$/, '')
  };
  C.contact.igLink = C.contact.ig ? `https://www.instagram.com/${encodeURIComponent(C.contact.ig)}/` : '';

  // Sharing. Every page or block worth passing on gets a Share button. Links always
  // point at the public site, not at whatever frame the page is shown in.
  C.siteUrl = 'https://www.caelum-audio.co.kr/web/';
  C.shares = {
    about: {title: 'CAELUM: the sky, in four amplifier series', text: 'CAELUM amplifiers: Astrum, Aurora, Nox and Umbra. The higher the series, the darker the sky.', path: 'about.html'},
    distribution: {title: 'Official CAELUM distributors', text: 'Official CAELUM distributors, country by country.', path: 'distribution.html'},
    contact: {title: 'Contact CAELUM', text: `Contact CAELUM: ${C.contact.person}, ${C.contact.company}, Korea.`, path: 'contact.html'}
  };
  T.forEach(t => {
    C.shares[t.k] = {title: `CAELUM ${t.name}: ${t.mean}`, text: t.d, path: `${t.k}.html`};
    C.shares[t.k + '-spec'] = {title: `CAELUM ${t.name} specifications`, text: t.d, path: `${t.k}.html#specs`};
  });
  const SHARE_ICON = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="M8.3 10.8l7.4-4.4M8.3 13.2l7.4 4.4"/></svg>';
  C.shareBtn = (key, cls = '') => `<button class="btn share ${cls}" type="button" data-share="${key}" aria-label="Share: ${C.shares[key].title.replace(/"/g, '&quot;')}">${SHARE_ICON}<span>Share</span></button>`;

  // Section builders used by the About, Distribution and Contact pages (pages.js)
  // Official distributors, grouped by region (content.js, edited in admin.html)
  // the three parts of About, shown one at a time; the header's About panel lists them
  C.aboutParts = [
    {id: 'about', tab: 'About CAELUM'},
    {id: 'craft', tab: 'Craftsmanship'},
    {id: 'philosophy', tab: 'Philosophy'}
  ];
  C.distributors = C.content.distributors || [];
  const where = d => [d.city, d.country].filter(Boolean).join(', ');
  C.distributors.forEach(d => {
    C.shares['dist-' + d.code] = {title: `CAELUM distributor in ${d.country}: ${d.company}`,
      text: `Official CAELUM distributor in ${where(d)}: ${d.company}.${d.address ? ' ' + d.address + '.' : ''}`,
      path: `distribution.html#${d.code}`};
  });
  C.mapsUrl = d => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(d.company + ', ' + d.address)}`;
  C.waUrl = n => `https://wa.me/${String(n).replace(/\D/g, '')}`;
  // Flags drawn as small SVGs (flag emoji do not show on Windows), 3:2, keyed
  // by ISO country code. A country without one here shows its code instead.
  const FLAGS = {
    ID: '<rect width="30" height="10" fill="#ce1126"/><rect y="10" width="30" height="10" fill="#fff"/>',
    JP: '<rect width="30" height="20" fill="#fff"/><circle cx="15" cy="10" r="6" fill="#bc002d"/>',
    TH: '<rect width="30" height="20" fill="#a51931"/><rect y="3.33" width="30" height="13.34" fill="#f4f5f8"/><rect y="6.67" width="30" height="6.66" fill="#2d2a4a"/>',
    VN: '<rect width="30" height="20" fill="#da251d"/><path d="M15 4l1.76 5.42h5.7l-4.61 3.35 1.76 5.42L15 14.84l-4.61 3.35 1.76-5.42-4.61-3.35h5.7z" fill="#ff0"/>'
  };
  C.flagCodes = Object.keys(FLAGS);
  const flag = C.flag = code => FLAGS[code]
    ? `<svg class="flag" viewBox="0 0 30 20" role="img" aria-hidden="true">${FLAGS[code]}</svg>`
    : `<span class="flag code" aria-hidden="true">${code || ''}</span>`;
  C.distHTML = () => {
    const esc = v => String(v).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
    return `
<section class="dist pagetop" id="distribution">
  <div class="wrap">
    <h1 class="dtitle">Distributors</h1>
    <p class="lead2">Official CAELUM distributors, country by country.</p>
    <div class="shrow">${C.shareBtn('distribution')}</div>
    <div class="mapclip"><div class="worldmap"></div></div>
    <dialog class="dcard" id="dcard" aria-labelledby="dcname"></dialog>
  </div>
  <div class="wrap line4" aria-hidden="true">${C.tiers.map(t => `<img class="copper" src="img/word-${t.k}.webp" alt="">`).join('')}</div>
</section>`;
  };
  // The card a map label opens: the distributor's WhatsApp, address and a Share button.
  C.distCard = code => {
    const d = C.distributors.find(x => x.code === code); if (!d) return '';
    const esc = v => String(v).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
    const row = (k, label, val, href) => `<a class="dcrow" href="${esc(href)}" target="_blank" rel="noopener">${ic(k, 20)}<span><small>${label}</small>${esc(val)}</span><i aria-hidden="true">↗</i></a>`;
    return `
<div class="dctop">${flag(d.code)}<div><p class="dcwhere">${esc(where(d))}</p><h2 id="dcname">${esc(d.company)}</h2><p class="dcrole">Official CAELUM distributor</p></div>
  <button class="dcx" type="button" id="dcx" aria-label="Close">✕</button></div>
<div class="dcrows">${d.whatsapp ? row('wa', 'WhatsApp', d.whatsapp, C.waUrl(d.whatsapp)) : ''}${d.email ? row('em', 'Email', d.email, 'mailto:' + d.email) : ''}${d.address ? row('pin', 'Address · open in Google Maps', d.address, C.mapsUrl(d)) : ''}</div>
<div class="dcacts">${d.whatsapp ? `<a class="btn solid" href="${esc(C.waUrl(d.whatsapp))}" target="_blank" rel="noopener">Chat on WhatsApp</a>` : ''}${C.shareBtn('dist-' + d.code)}</div>`;
  };
  // World map with a pin for every distributor country and a line from the
  // factory in Incheon to each. The map data (worldmap.js) loads on first use.
  C.drawMap = box => {
    if (!box) return;
    const esc = v => String(v).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
    const draw = () => {
      const M = window.CAELUM_MAP; if (!M || !box.isConnected) return;
      const pct = (x, y) => `left:${(x / M.w * 100).toFixed(2)}%;top:${(y / M.h * 100).toFixed(2)}%`;
      const [fx, fy] = M.factory;
      const city = d => d.city && M.cities && Object.entries(M.cities).find(([k]) => k.toLowerCase() === String(d.city).trim().toLowerCase());
      const pins = C.distributors.map(d => { const c = city(d); return {d, p: c ? c[1] : M.places[String(d.code).toUpperCase()]}; }).filter(o => o.p);
      const arc = ([x, y]) => {
        // a gentle curve from the factory, bowed upward
        const mx = (fx + x) / 2, my = (fy + y) / 2, dx = x - fx, dy = y - fy, len = Math.hypot(dx, dy) || 1;
        let nx = -dy / len, ny = dx / len; if (ny > 0) { nx = -nx; ny = -ny; }
        const k = Math.min(60, len * .28);
        return `<path class="arc" d="M${fx} ${fy}Q${(mx + nx * k).toFixed(1)} ${(my + ny * k).toFixed(1)} ${x} ${y}"/>`;
      };
      const names = pins.map(o => o.d.country).join(', ');
      box.innerHTML = `<svg viewBox="0 0 ${M.w} ${M.h}" role="img" aria-label="World map. CAELUM is made in Incheon, Korea${names ? ' and distributed in ' + esc(names) : ''}.">
  <path class="land" d="${M.dots}"/>
  ${pins.map(o => arc(o.p)).join('')}
  <image class="fac" href="img/emblem.webp" x="${fx - 6}" y="${fy - 11}" width="12" height="21.4"/>
  ${pins.map(o => `<g class="mpin" data-pin="${esc(o.d.code)}" transform="translate(${o.p[0]} ${o.p[1]})"><circle class="pulse" r="4"/><circle class="core" r="3.4"/></g>`).join('')}
</svg>
<div class="mlabel fac${fx > M.w * .78 ? ' left' : ''}" style="${pct(fx, fy)}"><b>Made in Incheon, Korea</b><span>${esc(C.contact.company)}</span></div>
${pins.map(o => `<a class="mlabel${o.p[0] > M.w * .78 ? ' left' : ''}" href="distribution.html#${esc(o.d.code)}" data-dist="${esc(o.d.code)}" aria-haspopup="dialog" style="${pct(o.p[0], o.p[1])}">${flag(o.d.code)}<span><b>${esc(o.d.country)}${o.d.city ? ` <small>· ${esc(o.d.city)}</small>` : ''}</b><span>${esc(o.d.company)}</span></span></a>`).join('')}`;
      // on a phone the map is wider than the screen: start with the factory and its partners in view
      const clip = box.parentElement;
      if (clip && clip.scrollWidth > clip.clientWidth) {
        const xs = [fx, ...pins.map(o => o.p[0])], mid = (Math.min(...xs) + Math.max(...xs)) / 2;
        clip.scrollLeft = mid / M.w * box.offsetWidth - clip.clientWidth / 2;
      }
    };
    if (window.CAELUM_MAP) return draw();
    const s = document.createElement('script'); s.src = 'worldmap.js'; s.onload = draw; document.head.appendChild(s);
  };

  C.renderContact = el => {
      const D = C.contact;
      const maps = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(D.addr);
      const nodes = [
        ['wa', 'WhatsApp', `${D.person}<br>${D.wa}<br><i>Distribution inquiries</i>`, 18, 22, D.waLink, `Chat with ${D.person} on WhatsApp, ${D.wa}`],
        ['em', 'Email', `${D.em}<br><i>Distribution inquiries</i>`, 18, 80, `mailto:${D.em}`, `Email ${D.em}`],
        ['pin', 'Factory', `${D.company}<br>${D.addr}`, 82, D.ig ? 22 : 50, maps, `Factory: ${D.company}, ${D.addr}, open in Google Maps`]
      ];
      if (D.ig) nodes.splice(2, 0, ['ig', 'Instagram', `@${C.esc(D.ig)}<br><i>Follow CAELUM</i>`, 82, 80, D.igLink, `CAELUM on Instagram, @${C.esc(D.ig)}, opens in a new tab`]);
      el.innerHTML = `<h2>Reach the sky</h2><div class="sky"><svg class="lines-m" aria-hidden="true"></svg><svg class="lines-d" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${nodes.map(n => `<line x1="50" y1="50" x2="${n[3]}" y2="${n[4]}" vector-effect="non-scaling-stroke"/>`).join('')}</svg>
<img class="core copper" src="img/emblem.webp" alt="">${nodes.map(n => n[5] ? `<a class="node n-${n[0]}" href="${n[5]}" target="_blank" rel="noopener" aria-label="${n[6]}" style="left:${n[3]}%;top:${n[4]}%">${ic(n[0], 22)}<b>${n[1]}</b><span>${n[2]}</span></a>` : `<div class="node n-${n[0]}" style="left:${n[3]}%;top:${n[4]}%">${ic(n[0], 22)}<b>${n[1]}</b><span>${n[2]}</span></div>`).join('')}</div>`;

      // phones stack the contacts above and below the emblem; their dashed lines are
      // drawn from the emblem to each icon wherever the layout puts them
      const sky = el.querySelector('.sky'), lm = sky.querySelector('.lines-m'), core = sky.querySelector('.core');
      const draw = () => {
        if (getComputedStyle(lm).display === 'none') return;
        const b = sky.getBoundingClientRect(), c = core.getBoundingClientRect();
        const cx = c.left + c.width / 2 - b.left, cy = c.top + c.height / 2 - b.top;
        lm.setAttribute('viewBox', `0 0 ${b.width} ${b.height}`);
        // a contact above the emblem is met under its text, one below at its icon
        lm.innerHTML = [...sky.querySelectorAll('.node')].map(n => {
          const r = n.getBoundingClientRect(), i = n.querySelector('.ico').getBoundingClientRect();
          const x = i.left + i.width / 2 - b.left;
          const y = r.bottom < c.top ? r.bottom + 10 - b.top : i.top + i.height / 2 - b.top;
          return `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}"/>`;
        }).join('');
      };
      if (window.ResizeObserver) new ResizeObserver(draw).observe(sky);
      core.addEventListener('load', draw);
      if (document.fonts) document.fonts.ready.then(draw);
      draw();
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
    // Share: on phones and tablets the system share sheet; elsewhere (or if it is not
    // allowed) a small sheet with WhatsApp, Facebook, LinkedIn, X, Instagram, email and copy link.
    // The sheet is a modal dialog so it also works above the specification page.
    shareSheet() {
      document.body.insertAdjacentHTML('beforeend', `
<dialog class="sharebox" id="sharebox" aria-labelledby="shttl">
  <div class="shtop"><h2 id="shttl">Share</h2><button class="menu x" type="button" id="shx">Close <span aria-hidden="true">✕</span></button></div>
  <p class="shwhat" id="shwhat"></p>
  <div class="shgrid" id="shgrid"></div>
  <p class="shnote" id="shnote" role="status" hidden></p>
  <div class="shcopy"><input id="shurl" readonly aria-label="Link"><button class="btn solid" type="button" id="shcopy">Copy link</button></div>
</dialog>`);
      const box = document.getElementById('sharebox'), url = document.getElementById('shurl'), cp = document.getElementById('shcopy');
      const enc = encodeURIComponent;
      const note = document.getElementById('shnote');
      const close = () => { if (box.open) box.close(); };
      // clipboard first, then the old select-and-copy for browsers that refuse it
      const copy = async text => {
        try { await navigator.clipboard.writeText(text); return true; } catch (err) {
          url.select(); try { return document.execCommand('copy'); } catch (e2) { return false; }
        }
      };
      const sheet = it => {
        const u = C.siteUrl + it.path;
        document.getElementById('shwhat').textContent = it.title;
        url.value = u; cp.textContent = 'Copy link'; note.hidden = true;
        const links = [
          ['WhatsApp', `https://wa.me/?text=${enc(it.title + '\n' + u)}`],
          ['Facebook', `https://www.facebook.com/sharer/sharer.php?u=${enc(u)}`],
          ['LinkedIn', `https://www.linkedin.com/sharing/share-offsite/?url=${enc(u)}`],
          ['X', `https://twitter.com/intent/tweet?text=${enc(it.title)}&url=${enc(u)}`],
          // Instagram has no web share link: the link is copied and Instagram opens
          ['Instagram', 'https://www.instagram.com/'],
          ['Email', `mailto:?subject=${enc(it.title)}&body=${enc(it.text + '\n\n' + u)}`]
        ];
        document.getElementById('shgrid').innerHTML = links.map(([n, h]) => `<a class="btn" href="${h}"${n === 'Email' ? '' : ' target="_blank" rel="noopener"'}${n === 'Instagram' ? ' data-ig' : ''}>${n}</a>`).join('');
        box.showModal();
      };
      document.addEventListener('click', async e => {
        const b = e.target.closest('[data-share]'); if (!b) return;
        const it = C.shares[b.dataset.share]; if (!it) return;
        if (navigator.share && matchMedia('(pointer:coarse)').matches) {
          try { await navigator.share({title: it.title, text: it.text, url: C.siteUrl + it.path}); return; }
          catch (err) { if (err && err.name === 'AbortError') return; }
        }
        sheet(it);
      });
      document.getElementById('shx').addEventListener('click', close);
      box.addEventListener('click', e => { if (e.target === box) close(); });
      box.addEventListener('cancel', e => e.stopPropagation());
      box.addEventListener('click', e => {
        const a = e.target.closest('#shgrid a'); if (!a) return;
        if (!a.hasAttribute('data-ig')) { setTimeout(close, 0); return; }
        // Instagram opens in a new tab (the link's own default); the sheet stays
        // open with the notice, so the visitor sees what to do when they come back
        copy(url.value).then(ok => {
          note.textContent = ok ? 'Link copied, paste it in Instagram' : 'Copy the link below, then paste it in Instagram';
          note.hidden = false;
          if (!ok) url.select();
        });
      });
      window.addEventListener('popstate', close);
      cp.addEventListener('click', async () => {
        const ok = await copy(url.value);
        cp.textContent = ok ? 'Link copied' : 'Select and copy';
        if (!ok) url.select();
      });
    },

    build() {
      stars();
      const app = document.getElementById('app');
      app.insertAdjacentHTML('beforebegin', `
<header class="nav" id="nav">
  <div class="hv">
    ${brand()}
    <nav class="topics" aria-label="Sections"><button type="button" id="serbtn" aria-expanded="false" aria-controls="sermenu">Series <span aria-hidden="true">▾</span></button><button type="button" id="abbtn" aria-expanded="false" aria-controls="abmenu">About <span aria-hidden="true">▾</span></button><a href="distribution.html" data-k="distribution">Distribution</a></nav>
    <a class="btn solid hcta" href="contact.html">Contact</a>
    <p class="cur off" id="cur" aria-live="polite"></p>
    <button class="menu" type="button" id="menubtn" aria-controls="overlay" aria-expanded="false"><i></i><span>Menu</span></button>
  </div>
  <div class="sermenu abmenu" id="abmenu" hidden>${C.aboutParts.map(x => `<a href="about.html${x.id === 'about' ? '' : '#' + x.id}" data-a="${x.id}"><b>${x.tab}</b></a>`).join('')}</div>
  <div class="sermenu" id="sermenu" hidden>${T.map(t => `<a href="${t.k}.html" data-v="${t.k}"><img class="copper" src="img/word-${t.k}.webp" alt="${t.name.toUpperCase()}"><small>${C.esc(t.mean)}</small></a>`).join('')}</div>
</header>
<div class="overlay" id="overlay" hidden role="dialog" aria-modal="true" aria-label="Menu">
  <div class="top">${brand()}<button class="menu x" type="button" id="closemenu">Close <span aria-hidden="true">✕</span></button></div>
  <div class="mmenu">
    <section><span class="mlab">Series</span>
      <div class="mser" id="olist">${T.map(t => `<a href="${t.k}.html" data-v="${t.k}"><img class="copper" src="img/word-${t.k}.webp" alt="${t.name.toUpperCase()}"><small>${C.esc(t.mean)}</small></a>`).join('')}</div></section>
    <section><span class="mlab">About</span>
      <nav class="mab" aria-label="About">${C.aboutParts.map(x => `<a href="about.html${x.id === 'about' ? '' : '#' + x.id}" data-a="${x.id}">${x.tab}</a>`).join('')}</nav></section>
    <a class="mdist" href="distribution.html" data-k="distribution">Distribution</a>
  </div>
  <div class="foot"><a class="btn solid" href="contact.html">Contact</a></div>
</div>`);
      app.insertAdjacentHTML('afterend', `
<footer>
  <div class="wrap">
    <a class="brand" href="index.html"><img class="em" src="img/emblem.webp" alt="" style="width:22px"><img src="img/wordmark.webp" alt="CAELUM home" style="width:130px"></a>
    <nav aria-label="Footer">${T.map(t => `<a class="fs" href="${t.k}.html">${t.name}</a>`).join('')}<a class="fp" href="about.html">About</a><a class="fp" href="distribution.html">Distribution</a><a class="fp" href="contact.html">Contact</a></nav>
    <span class="fcopy"><span>© 2026 CAELUM by MOTION CO., LTD, Incheon, Korea.</span> <span>Caelum: the sky, the heavens.</span></span>
  </div>
</footer>`);
      this.editorDock();

      this.shareSheet();

      // menu and series panel: router.js opens and closes them so each one is a history step
      const overlay = document.getElementById('overlay'), menubtn = document.getElementById('menubtn');
      const sermenu = document.getElementById('sermenu'), serbtn = document.getElementById('serbtn');
      C.router.overlay('menu', {
        open() { overlay.hidden = false; menubtn.setAttribute('aria-expanded', 'true'); document.body.style.overflow = 'hidden'; document.getElementById('closemenu').focus({preventScroll: true}); },
        close(refocus) { overlay.hidden = true; menubtn.setAttribute('aria-expanded', 'false'); document.body.style.overflow = ''; if (refocus) menubtn.focus({preventScroll: true}); }
      });
      const abmenu = document.getElementById('abmenu'), abbtn = document.getElementById('abbtn');
      C.router.overlay('aboutmenu', {
        open() { abmenu.hidden = false; abbtn.setAttribute('aria-expanded', 'true'); },
        close(refocus) { abmenu.hidden = true; abbtn.setAttribute('aria-expanded', 'false'); if (refocus) abbtn.focus({preventScroll: true}); }
      });
      abbtn.addEventListener('click', e => { e.stopPropagation(); abmenu.hidden ? C.router.open('aboutmenu') : C.router.close(); });
      document.addEventListener('click', e => { if (!abmenu.hidden && !e.target.closest('#abmenu,#abbtn')) C.router.close(); });
      C.router.overlay('series', {
        open() { sermenu.hidden = false; serbtn.setAttribute('aria-expanded', 'true'); },
        close(refocus) { sermenu.hidden = true; serbtn.setAttribute('aria-expanded', 'false'); if (refocus) serbtn.focus({preventScroll: true}); }
      });
      menubtn.addEventListener('click', () => C.router.open('menu'));
      document.getElementById('closemenu').addEventListener('click', () => C.router.close());
      serbtn.addEventListener('click', e => { e.stopPropagation(); sermenu.hidden ? C.router.open('series') : C.router.close(); });
      document.addEventListener('click', e => { if (!sermenu.hidden && !e.target.closest('#sermenu,#serbtn')) C.router.close(); });
    },

    // Called by the router each time a view is shown.
    // Editor mode: on a device where someone signed in to the editor (admin.html),
    // the website shows a small bar that opens the editor at the page in view,
    // like the editor tools of the CAI Hub portal. Visitors never see it.
    editorDock() {
      let signed = false, locked = false, draft = false;
      try {
        signed = !!(localStorage.getItem('caelum-gh-token') || sessionStorage.getItem('caelum-gh-token'));
        locked = !!localStorage.getItem('caelum-gh-lock');
        draft = !!localStorage.getItem('caelum-editor-draft');
      } catch (e) {}
      if (!signed && !locked) return;
      document.documentElement.classList.add('editing');
      document.body.insertAdjacentHTML('beforeend', `
<div class="eddock" id="eddock" role="region" aria-label="Editor">
  <span class="edtag"><i></i>Editor${signed ? '' : ' · signed out'}</span>
  ${draft ? '<a class="edlnk" href="index.html?preview" id="edprev">Unpublished changes: preview</a>' : ''}
  <a class="btn solid edgo" id="edgo" href="../editor/">${signed ? 'Edit this page' : 'Sign in to edit'}</a>
</div>`);
    },
    editTarget(k) {
      const go = document.getElementById('edgo'); if (!go) return;
      const map = {distribution: 'distributors', contact: 'contact'};
      const sec = T.find(x => x.k === k) ? k : map[k];
      go.href = '../editor/' + (sec ? '#' + sec : '');
      const pv = document.getElementById('edprev'); if (pv) pv.href = (k || 'index') + '.html?preview';
    },

    setView(k, labels, canBack) {
      const onHome = k === 'index';
      document.body.dataset.view = k;
      this.editTarget(k);
      document.querySelectorAll('#sermenu a, #olist a').forEach(a => {
        const on = a.dataset.v === k;
        a.classList.toggle('on', on);
        on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
      });
      document.getElementById('serbtn').classList.toggle('on', !!T.find(x => x.k === k));
      document.getElementById('abbtn').classList.toggle('on', k === 'about');
      document.querySelector('.mdist').classList.toggle('on', k === 'distribution');
      if (k !== 'about') document.querySelectorAll('#abmenu a, .mab a').forEach(a => { a.classList.remove('on'); a.removeAttribute('aria-current'); });
      const t = T.find(x => x.k === k);
      document.querySelectorAll('a.ask').forEach(a => { a.href = C.ask(t && t.name); });
      this.watch(k === 'about', labels || {});
    },

    // Label of the section in view, and the lit header link.
    watch(onSky, labels) {
      if (this.io) this.io.disconnect();
      const cur = document.getElementById('cur'), serbtn = document.getElementById('serbtn');
      const lit = [...document.querySelectorAll('.topics [data-k]')];
      const seriesIds = onSky ? T.map(t => t.k) : [];
      let shown = null;
      const show = k => {
        if (k === shown) return;
        shown = k;
        lit.forEach(a => { const on = a.dataset.k === k; a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); });
        if (onSky) {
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
