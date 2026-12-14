// Series views (astrum.html, aurora.html, nox.html, umbra.html), registered
// in C.views for router.js. Needs content.js, shared.js and site.js loaded first.
(() => {
  const C = window.CAELUM, T = C.tiers;
  C.views = C.views || {};
  T.forEach((t, i) => { C.views[t.k] = {title: `CAELUM ${t.name}: ${t.mean}`, render: el => build(el, t.k, i, t)}; });

function build(el, k, i, t) {
  const $ = id => el.querySelector('#' + id);
  const esc = C.esc, rich = C.rich;

  // Everything below comes from content.js (edited in admin.html). A series with
  // specifications or photos gets the product layout: price, Specification page
  // and photo gallery. One without either shows "details coming soon".
  const photos = (t.photos || []).filter(p => p && p.src).map(p => ({src: p.src, c: p.caption || '', scene: !!p.scene, video: p.type === 'video', poster: p.poster || ''}));
  const spec = (t.spec || []).filter(r => r && (r.label || r.value));
  const product = spec.length > 0 || photos.length > 0;

  // Specification layouts (on trial, chosen with the "Spec layout" picker; kept per device)
  const SP_LAYOUTS = ['Long list', 'Tabs', 'Two columns', 'Accordion', 'Tiles', 'Fit to screen'];
  const qsp = +new URLSearchParams(location.search).get('sp');
  let SP = qsp >= 1 && qsp <= SP_LAYOUTS.length ? qsp : (+localStorage.getItem('caelum-spec-layout') || 1);
  if (!(SP >= 1 && SP <= SP_LAYOUTS.length)) SP = 1;
  // the rows split into their groups (a row with a label and no value starts a group)
  const groups = [];
  spec.forEach(r => {
    if (!r.value) groups.push({name: r.label, rows: []});
    else { if (!groups.length) groups.push({name: 'Specifications', rows: []}); groups[groups.length - 1].rows.push(r); }
  });
  const dl = rows => `<dl class="spl">${rows.map(r => `<div><dt>${esc(r.label)}</dt><dd>${esc(r.value)}</dd></div>`).join('')}</dl>`;
  const specHTML = n => {
    if (n === 2) return `<div class="sptabs" role="tablist">${groups.map((g, i) => `<button type="button" role="tab" id="spt${i}" aria-controls="spp${i}" aria-selected="${i === 0}">${esc(g.name)} <small>${g.rows.length}</small></button>`).join('')}</div>
${groups.map((g, i) => `<div class="sppane" role="tabpanel" id="spp${i}" aria-labelledby="spt${i}"${i ? ' hidden' : ''}>${dl(g.rows)}</div>`).join('')}`;
    if (n === 4) return groups.map((g, i) => `<details class="spacc"${i ? '' : ' open'}><summary>${esc(g.name)} <small>${g.rows.length}</small></summary>${dl(g.rows)}</details>`).join('');
    if (n === 5) return groups.map(g => `<section class="sptile"><h3>${esc(g.name)}</h3><div class="tiles">${g.rows.map(r => `<div><span>${esc(r.label)}</span><b>${esc(r.value)}</b></div>`).join('')}</div></section>`).join('');
    if (n === 3 || n === 6) return groups.map(g => `<section class="spcol"><h3>${esc(g.name)}</h3>${dl(g.rows)}</section>`).join('');
    return `<table class="spt"><tbody>${spec.map(r => r.value ? `<tr><th scope="row">${esc(r.label)}</th><td>${esc(r.value)}</td></tr>` : `<tr class="grp"><th colspan="2" scope="rowgroup">${esc(r.label)}</th></tr>`).join('')}</tbody></table>`;
  };
  const stills = photos.filter(p => !p.video);
  const heroSrc = (stills.find(p => p.src === t.heroPhoto) || stills[0] || {}).src || '';
  const heroAlt = ((photos.find(p => p.src === heroSrc) || {}).c) || `CAELUM ${t.name}`;

  const heading = `<h1 class="hword"><img class="word copper" src="img/word-${k}.webp" alt="${esc(t.name.toUpperCase())}"></h1>`;
  const storyP = `<div class="hstory">${(t.story || []).filter(Boolean).map(p => `<p>${rich(p)}</p>`).join('')}</div>`;
  const ask = `<a class="btn solid ask" href="${C.ask(t.name)}" target="_blank" rel="noopener">Distribution inquiry</a>`;
  const price = t.price ? `<a class="btn solid ask price" href="${C.ask(t.name)}" target="_blank" rel="noopener" aria-label="Price ${esc(t.price)}, ask David on WhatsApp">${esc(t.price)}</a>` : ask;

  const hero = product ? `
<section class="screen s${i + 1} shero" id="hero"><div class="in${heroSrc ? ' split' : ''}">
  <div>${heading}${storyP}
  <div class="cta${heroSrc ? '' : ' center'}">${price}<button class="btn" type="button" id="specbtn" aria-haspopup="dialog">Specification</button>${C.shareBtn(k)}</div></div>
  ${heroSrc ? `<div class="ph"><img src="${esc(heroSrc)}" alt="${esc(heroAlt)}"></div>` : ''}
</div></section>` : `
<section class="screen s${i + 1} shero" id="hero"><div class="in">
  ${heading}${storyP}
  <div class="cta center">${ask}${C.shareBtn(k)}</div>
</div><a class="next" href="#detail">↓ Details</a></section>`;

  // The gallery and specifications live in a full-screen page that only opens from
  // the Specification button; it is a history step, so Back and Close shut it
  const detail = product ? `
<dialog class="specdlg" id="specdlg" data-sp="${SP}" aria-label="${esc(t.name)} specifications">
<button class="btn x" id="specx" type="button">Close</button>
<section class="detail pd" id="detail">
  <div class="wrap pdgrid${photos.length ? '' : ' nophoto'}">
    ${photos.length ? `<div class="pdgal">
      <div class="pdstage" id="pdstage" tabindex="0" aria-roledescription="carousel" aria-label="${esc(t.name)} photos">
        <button class="pdimg" type="button" id="pdopen" aria-label="Open the photo full screen"><img id="pdimg" alt=""></button>
        <video class="pdvid" id="pdvid" controls playsinline preload="metadata" hidden></video>
        <button class="pdnav prev" type="button" id="pdp" aria-label="Previous photo">‹</button>
        <button class="pdnav nextp" type="button" id="pdn" aria-label="Next photo">›</button>
        <span class="pdcount" id="pdcount" aria-live="polite"></span>
      </div>
      <p class="pdcap" id="pdcap"></p>
      <div class="thumbs" id="thumbs"></div>
    </div>` : ''}
    <aside class="pdinfo">
      <span class="eyebrow">CAELUM${t.kind ? ' · ' + esc(t.kind) : ''}</span>
      <h2>${esc(t.name)}</h2>${C.shareBtn(k + '-spec', 'icon')}<a class="btn edonly" href="../editor/#${k}/spec">Edit specifications</a>
      ${t.subtitle ? `<p class="pdsub">${esc(t.subtitle)}</p>` : ''}
      <div class="sphead"><span>Specifications</span><span class="badge">✓ Official CAELUM data</span></div>
      ${spec.length ? `<div class="spwrap" id="specs">${specHTML(SP)}</div>`
        : `<p class="note" id="specs">Specifications for ${esc(t.name)} will be published soon.</p>`}
      ${t.specNote ? `<p class="note">${esc(t.specNote)}</p>` : ''}
      <p class="maker"><span aria-hidden="true">✓</span> Official CAELUM product · made by ${esc(C.contact.company)}, Korea</p>
    </aside>
  </div>
</section>
${spec.length ? `<div class="hp spick"><button type="button" id="spbtn" aria-expanded="false" aria-controls="splist"><b id="spnum">${SP}</b>Spec layout</button><div id="splist" hidden>${SP_LAYOUTS.map((n, i) => `<button type="button" data-sp="${i + 1}" aria-pressed="${i + 1 === SP}"><b>${i + 1}</b>${n}</button>`).join('')}</div></div>` : ''}
</dialog>` : `
<section class="detail soon" id="detail">
  <div class="wrap dgrid">
    <div>
      <h2>${esc(t.name)} details are coming soon</h2>
      <p>Photos, specifications and pricing for ${esc(t.name)} have not been published yet. Distributors can ask David for early details.</p>
      ${ask}
    </div>
    <div>
      <table><tbody>${['Channels', 'Power output', 'Minimum impedance', 'Signal input', 'Dimensions', 'Finish'].map(r => `<tr><th scope="row">${r}</th><td>To be announced</td></tr>`).join('')}</tbody></table>
    </div>
  </div>
</section>`;

  const viewer = `
<dialog class="lb" id="lb" aria-label="${esc(t.name)} photo viewer">
  <button class="btn x" id="lbx" type="button">Close</button>
  <figure><img id="lbimg" alt=""><video id="lbvid" controls playsinline preload="metadata" hidden></video><figcaption><span id="lbcap"></span><small id="lbn"></small></figcaption></figure>
  <button class="btn lbnav prev" id="lbp" type="button" aria-label="Previous photo">‹</button><button class="btn lbnav nextp" id="lbnx" type="button" aria-label="Next photo">›</button>
</dialog>`;

  el.innerHTML = hero + detail + (product && photos.length ? viewer : '');

  const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const overlays = {};
  // the specification page and, on top of it, the full-screen photo viewer;
  // overlay 'spec' with no argument is the page, with a number the viewer on that photo
  const sd = $('specdlg'), lb = $('lb');
  if (sd) {
    let cur = 0;
    const show = n => {
      cur = (n + photos.length) % photos.length;
      const p = photos[cur], lv = $('lbvid'), li = $('lbimg');
      lv.pause();
      li.hidden = p.video; lv.hidden = !p.video;
      if (p.video) { if (lv.getAttribute('src') !== p.src) { lv.src = p.src; lv.poster = p.poster; } li.removeAttribute('src'); }
      else { li.src = p.src; li.alt = p.c || `${t.name} photo ${cur + 1}`; lv.removeAttribute('src'); lv.load(); }
      lb.classList.toggle('scene', !!p.scene || p.video);
      $('lbcap').textContent = p.c || '';
      $('lbn').textContent = `${cur + 1} / ${photos.length}`;
    };
    const viewer = n => {
      if (!lb) return;
      if (n === null || n === undefined) { if (lb.open) { $('lbvid').pause(); lb.close(); $('pdopen').focus({preventScroll: true}); } return; }
      show(+n); if (!lb.open) lb.showModal();
    };
    overlays.spec = {
      open(n) { if (!sd.open) { sd.showModal(); sd.scrollTop = 0; } viewer(n); },
      update(n) { viewer(n); },
      close(refocus) { viewer(null); const pv = $('pdvid'); if (pv) pv.pause(); if (sd.open) sd.close(); if (refocus) $('specbtn').focus({preventScroll: true}); }
    };
    $('specbtn').addEventListener('click', () => C.router.open('spec'));
    // spec layout picker (trial) and the tabs of layout 2
    const spw = $('specs'), spl = $('splist');
    if (spl) {
      const setSP = n => {
        SP = n; localStorage.setItem('caelum-spec-layout', n);
        sd.dataset.sp = n; spw.innerHTML = specHTML(n); $('spnum').textContent = n;
        spl.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.sp === n));
      };
      $('spbtn').addEventListener('click', () => { spl.hidden = !spl.hidden; $('spbtn').setAttribute('aria-expanded', !spl.hidden); });
      spl.addEventListener('click', e => { const b = e.target.closest('button[data-sp]'); if (b) { setSP(+b.dataset.sp); spl.hidden = true; $('spbtn').setAttribute('aria-expanded', 'false'); } });
      spw.addEventListener('click', e => {
        const tb = e.target.closest('[role=tab]'); if (!tb) return;
        spw.querySelectorAll('[role=tab]').forEach(b => b.setAttribute('aria-selected', b === tb));
        spw.querySelectorAll('[role=tabpanel]').forEach(p => { p.hidden = p.id !== tb.getAttribute('aria-controls'); });
      });
    }
    // a shared link to <series>.html#specs opens the specification page straight away
    if (location.hash === '#specs') setTimeout(() => C.router.open('spec'), 0);
    $('specx').addEventListener('click', () => C.router.close());
    sd.addEventListener('cancel', e => { e.preventDefault(); C.router.close(); });
    if (lb) {
      const go = n => C.router.update((n + photos.length) % photos.length);
      $('lbx').addEventListener('click', () => C.router.close());
      $('lbp').addEventListener('click', () => go(cur - 1));
      $('lbnx').addEventListener('click', () => go(cur + 1));
      lb.addEventListener('click', e => { if (e.target === lb) C.router.close(); });
      lb.addEventListener('cancel', e => { e.preventDefault(); e.stopPropagation(); C.router.close(); });
      lb.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') go(cur - 1); if (e.key === 'ArrowRight') go(cur + 1); });
      const one = photos.length < 2;
      $('lbp').hidden = one; $('lbnx').hidden = one;
    }
  }

  // product gallery: one large photo, arrows, a counter and thumbnails;
  // the large photo opens the full-screen viewer
  const stage = $('pdstage');
  if (stage && photos.length) {
    const pimg = $('pdimg'), thumbs = $('thumbs');
    let pc = 0;
    const pvid = $('pdvid');
    thumbs.innerHTML = photos.map((p, n) => `<button type="button" data-n="${n}"${p.video ? ' class="tv"' : ''} aria-label="${p.video ? 'Video' : 'Photo'} ${n + 1}: ${(p.c || '').replace(/"/g, '&quot;')}"><img src="${p.video ? p.poster : p.src}" alt="" loading="lazy"></button>`).join('');
    const showP = n => {
      pc = (n + photos.length) % photos.length;
      const p = photos[pc];
      pvid.pause();
      $('pdopen').hidden = p.video; pvid.hidden = !p.video;
      if (p.video) { if (pvid.getAttribute('src') !== p.src) { pvid.src = p.src; pvid.poster = p.poster; } }
      else { pimg.src = p.src; pimg.alt = p.c || `${t.name} photo ${pc + 1}`; if (pvid.getAttribute('src')) { pvid.removeAttribute('src'); pvid.load(); } }
      stage.classList.toggle('scene', !!p.scene);
      stage.classList.toggle('isvid', p.video);
      $('pdcount').textContent = `${pc + 1} / ${photos.length}`;
      $('pdcap').textContent = p.c || '';
      thumbs.querySelectorAll('button').forEach((b, i) => b.toggleAttribute('aria-current', i === pc));
      const cur = thumbs.children[pc];
      if (cur) thumbs.scrollTo({left: cur.offsetLeft - (thumbs.clientWidth - cur.offsetWidth) / 2, behavior: reduce ? 'auto' : 'smooth'});
    };
    const one = photos.length < 2;
    $('pdp').hidden = one; $('pdn').hidden = one; thumbs.hidden = one;
    $('pdp').addEventListener('click', () => showP(pc - 1));
    $('pdn').addEventListener('click', () => showP(pc + 1));
    thumbs.addEventListener('click', e => { const b = e.target.closest('button[data-n]'); if (b) showP(+b.dataset.n); });
    stage.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') { e.preventDefault(); showP(pc - 1); } if (e.key === 'ArrowRight') { e.preventDefault(); showP(pc + 1); } });
    $('pdopen').addEventListener('click', () => { if (overlays.spec) C.router.open('spec', pc); });
    // swipe left or right on the photo (not from the screen edge, which means Back)
    let sx = null, sy = 0;
    stage.addEventListener('touchstart', e => { const x = e.touches[0].clientX; sx = x < 28 ? null : x; sy = e.touches[0].clientY; }, {passive: true});
    stage.addEventListener('touchend', e => {
      if (sx === null) return;
      const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) showP(pc + (dx < 0 ? 1 : -1));
    }, {passive: true});
    showP(0);
  }

  return {
    labels: {
      hero: `${t.name} <small>· ${t.mean}</small>`,
      detail: product ? 'Up close' : 'Details'
    },
    overlays
  };
}
})();
