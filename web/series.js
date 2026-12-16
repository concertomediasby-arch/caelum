// Series views (astrum.html, aurora.html, nox.html, umbra.html), registered
// in C.views for router.js. Needs content.js, shared.js and site.js loaded first.
(() => {
  const C = window.CAELUM, T = C.tiers;
  C.views = C.views || {};
  T.forEach((t, i) => { C.views[t.k] = {title: `CAELUM ${t.name}: ${t.mean} | Car audio amplifier`, render: el => build(el, t.k, i, t)}; });

function build(el, k, i, t) {
  const $ = id => el.querySelector('#' + id);
  const esc = C.esc, rich = C.rich;

  // Everything below comes from content.js (edited in admin.html). A series with
  // specifications or photos gets the product layout: price, Specification page
  // and photo gallery. One without either shows "details coming soon".
  const photos = (t.photos || []).filter(p => p && p.src).map(p => ({src: p.src, c: p.caption || '', scene: !!p.scene, video: p.type === 'video', poster: p.poster || ''}));
  const spec = (t.spec || []).filter(r => r && (r.label || r.value));
  const product = spec.length > 0 || photos.length > 0;

  // the rows split into their groups (a row with a label and no value starts a
  // group); each group is a tab on the specification page
  const groups = [];
  spec.forEach(r => {
    if (!r.value) groups.push({name: r.label, rows: []});
    else { if (!groups.length) groups.push({name: 'Specifications', rows: []}); groups[groups.length - 1].rows.push(r); }
  });
  const dl = rows => `<dl class="spl">${rows.map(r => `<div><dt>${esc(r.label)}</dt><dd>${esc(r.value)}</dd></div>`).join('')}</dl>`;
  const specHTML = () => `<div class="sptabs" role="tablist">${groups.map((g, i) => `<button type="button" role="tab" id="spt${i}" aria-controls="spp${i}" aria-selected="${i === 0}"${i ? ' tabindex="-1"' : ''}>${esc(g.name)}</button>`).join('')}</div>
${groups.map((g, i) => `<div class="sppane" role="tabpanel" id="spp${i}" aria-labelledby="spt${i}"${i ? ' hidden' : ''}>${dl(g.rows)}</div>`).join('')}`;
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
  <div class="cta${heroSrc ? '' : ' center'}">${t.price ? '' : ask}<button class="btn${t.price ? ' solid' : ''}" type="button" id="specbtn" aria-haspopup="dialog">Specification</button>${C.shareBtn(k)}</div></div>
  ${heroSrc ? `<div class="ph"><img src="${esc(heroSrc)}" alt="${esc(heroAlt)}"></div>` : ''}
</div></section>` : `
<section class="screen s${i + 1} shero" id="hero"><div class="in">
  ${heading}${storyP}
  <div class="cta center">${ask}<button class="btn" type="button" id="specbtn" aria-haspopup="dialog">Specification</button>${C.shareBtn(k)}</div>
</div></section>`;

  // The gallery and specifications live in a full-screen page that only opens from
  // the Specification button; it is a history step, so Back and Close shut it
  const detail = product ? `
<dialog class="specdlg" id="specdlg" aria-label="${esc(t.name)} specifications">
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
      ${spec.length ? `<div class="spwrap" id="specs">${specHTML()}</div>`
        : `<p class="note" id="specs">Specifications for ${esc(t.name)} will be published soon.</p>`}
      ${t.specNote ? `<p class="note">${esc(t.specNote)}</p>` : ''}
      ${t.price ? `<div class="pdprice"><span>Price</span>${price}</div>` : ''}
      <p class="maker"><span aria-hidden="true">✓</span> Official CAELUM product · made by ${esc(C.contact.company)}, Korea</p>
    </aside>
  </div>
</section>
</dialog>` : `
<dialog class="specdlg" id="specdlg" aria-label="${esc(t.name)} specifications">
<button class="btn x" id="specx" type="button">Close</button>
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
</section>
</dialog>`;

  const viewer = `
<dialog class="lb" id="lb" aria-label="${esc(t.name)} photo viewer">
  <button class="btn x" id="lbx" type="button">Close</button>
  <figure><img id="lbimg" alt=""><video id="lbvid" controls playsinline preload="metadata" hidden></video><figcaption><span id="lbcap"></span><small id="lbn"></small></figcaption></figure>
  <button class="btn lbnav prev" id="lbp" type="button" aria-label="Previous photo">‹</button><button class="btn lbnav nextp" id="lbnx" type="button" aria-label="Next photo">›</button>
</dialog>`;

  el.innerHTML = hero + detail + (product && photos.length ? viewer : '');

  const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
  // Swipe between photos. box: the area that listens; media(): the element that
  // moves with the drag; go(+1 | -1): show the next or previous one.
  function swipe(box, media, go) {
    if (!box) return;
    let x0 = null, y0 = 0, dx = 0, id = null, moved = false, dragged = false, lock = 0, wheel = 0, wt = 0;
    const W = () => box.clientWidth || 1;
    const set = (x, ease) => { const m = media(); if (!m) return; m.style.transition = ease ? 'transform .28s ease, opacity .28s ease' : 'none'; m.style.transform = x ? `translateX(${x}px)` : ''; m.style.opacity = x ? String(Math.max(.35, 1 - Math.abs(x) / W())) : ''; };
    const slideIn = d => {
      const m = media(); if (!m || reduce) return;
      m.animate([{transform: `translateX(${d * 60}px)`, opacity: 0}, {transform: 'none', opacity: 1}], {duration: 320, easing: 'cubic-bezier(.2,.7,.2,1)'});
    };
    const step = d => { set(0); go(d); slideIn(d); };
    box.style.touchAction = 'pan-y pinch-zoom';
    box.addEventListener('dragstart', e => e.preventDefault());
    box.addEventListener('pointerdown', e => {
      if (e.button !== 0 || e.target.closest('button.pdnav, .lbnav, .x')) return;
      const r = box.getBoundingClientRect();
      // leave the video's own controls alone, and the screen's left edge to Back
      if (e.target.tagName === 'VIDEO' && e.clientY > r.bottom - 64) return;
      if (e.pointerType === 'touch' && e.clientX < 28) return;
      x0 = e.clientX; y0 = e.clientY; dx = 0; id = e.pointerId; moved = false;
    });
    box.addEventListener('pointermove', e => {
      if (x0 === null || e.pointerId !== id) return;
      dx = e.clientX - x0;
      if (!moved) {
        if (Math.abs(e.clientY - y0) > 12 && Math.abs(e.clientY - y0) > Math.abs(dx)) { x0 = null; return; }
        if (Math.abs(dx) < 8) return;
        moved = true; try { box.setPointerCapture(id); } catch (err) {}
      }
      set(dx * .9);
    });
    const end = e => {
      if (x0 === null || e.pointerId !== id) return;
      x0 = null;
      if (!moved) return;
      if (Math.abs(dx) > Math.min(90, W() * .18)) step(dx < 0 ? 1 : -1); else set(0, true);
      moved = false;
      // a drag is not a click (the photo would open full screen)
      dragged = true; setTimeout(() => { dragged = false; }, 80);
    };
    box.addEventListener('click', ev => { if (dragged) { ev.stopPropagation(); ev.preventDefault(); } }, true);
    box.addEventListener('pointerup', end);
    box.addEventListener('pointercancel', e => { if (e.pointerId === id) { x0 = null; set(0, true); } });
    // two-finger sideways scroll on a trackpad
    box.addEventListener('wheel', e => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      const now = Date.now(); if (now < lock) return;
      if (now - wt > 250) wheel = 0; wt = now;
      wheel += e.deltaX;
      if (Math.abs(wheel) > 70) { step(wheel > 0 ? 1 : -1); wheel = 0; lock = now + 550; }
    }, {passive: false});
  }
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
    // specification tabs (click, or arrow keys between tabs)
    const spw = $('specs');
    if (spw && spw.querySelector('[role=tab]')) {
      const tabs = [...spw.querySelectorAll('[role=tab]')];
      const pick = tb => {
        tabs.forEach(b => { const on = b === tb; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
        spw.querySelectorAll('[role=tabpanel]').forEach(p => { p.hidden = p.id !== tb.getAttribute('aria-controls'); });
      };
      spw.addEventListener('click', e => { const tb = e.target.closest('[role=tab]'); if (tb) pick(tb); });
      spw.addEventListener('keydown', e => {
        const n = tabs.indexOf(document.activeElement); if (n < 0) return;
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return;
        e.preventDefault(); const tb = tabs[(n + d + tabs.length) % tabs.length]; pick(tb); tb.focus();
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
      if (!one) swipe(lb.querySelector('figure'), () => lb.querySelector($('lbvid').hidden ? '#lbimg' : '#lbvid'), d => go(cur + d));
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
    // swipe or drag the photo left and right (finger, mouse, pen, or a sideways
    // trackpad scroll); the photo follows the drag and slides in from that side
    swipe(stage, () => stage.querySelector(pvid.hidden ? '#pdimg' : '#pdvid'), d => showP(pc + d));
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
