// Series views (astrum.html, aurora.html, nox.html, umbra.html), registered
// in C.views for router.js. Needs shared.js and media.js loaded first.
(() => {
  const C = window.CAELUM, T = C.tiers;
  C.views = C.views || {};
  T.forEach((t, i) => { C.views[t.k] = {title: `CAELUM ${t.name}: ${t.mean}`, render: el => build(el, t.k, i, t)}; });

function build(el, k, i, t) {
  const $ = id => el.querySelector('#' + id);

  // The story behind each name. Only Astrum has product data so far.
  const story = {
    astrum: ['In Latin, <em>astrum</em> means a star: a single point of light in the night sky.',
      'It is where CAELUM begins. Astrum is the first series, the way into the CAELUM sound: a four-channel amplifier with every connection on one compact front panel.'],
    aurora: ['<em>Aurora</em> is Latin for dawn: the first light of morning spreading across the sky.',
      'One step above Astrum, Aurora stands for a wider, warmer light. Where the star is a single point, the dawn fills the whole horizon.'],
    nox: ['<em>Nox</em> is Latin for night: the deep, quiet sky once the light has gone.',
      'Nox takes CAELUM into the depths. The sky darkens, and the power grows with it.'],
    umbra: ['In astronomy, the <em>umbra</em> is the darkest, central part of a shadow. During a solar eclipse it is where the sun is completely hidden.',
      'Umbra is the top of the CAELUM line: the peak of depth and power, the darkest part of the sky.']
  }[k];

  const next = T[i + 1], first = i === 0;
  const hero = k === 'astrum' ? `
<section class="screen s${i + 1} shero" id="hero"><div class="in split">
  <div><span class="tag">${t.lvl}</span><img class="word copper" src="img/word-${k}.webp" alt="${t.name.toUpperCase()}"><h1 class="mean">${t.mean}</h1><p class="desc">${t.d}</p>
  <div class="cta"><a class="btn solid ask price" href="${C.ask(t.name)}" target="_blank" rel="noopener" aria-label="Price ${t.price}, ask David on WhatsApp">${t.price}</a><button class="btn" type="button" id="specbtn" aria-haspopup="dialog">Specification</button></div></div>
  <div class="ph"><img src="img/astrum-side-left.webp" alt="CAELUM Astrum seen from above at an angle: dark green lid with the gold CAELUM badge, front panel at the right end"></div>
</div><a class="next" href="#story">↓ The name</a></section>` : `
<section class="screen s${i + 1} shero" id="hero"><div class="in">
  <span class="tag">${t.lvl}</span><img class="word copper" src="img/word-${k}.webp" alt="${t.name.toUpperCase()}"><h1 class="mean">${t.mean}</h1><p class="desc">${t.d}</p>
  <div class="cta center"><a class="btn solid ask" href="${C.ask(t.name)}" target="_blank" rel="noopener">Distribution inquiry</a><a class="btn" href="#story">The name</a></div>
</div><a class="next" href="#story">↓ The name</a></section>`;

  const storyHtml = `
<section class="story s-${k}" id="story"><div class="wrap sgrid">
  <div><span class="tag">The name</span><h2>${t.name}, ${t.mean.toLowerCase()}</h2></div>
  <div>${story.map(p => `<p>${p}</p>`).join('')}</div>
</div></section>`;

  // Astrum's gallery and specifications live in a full-screen page that only opens
  // from the Specification button; it is a history step, so Back and Close shut it
  const detail = k === 'astrum' ? `
<dialog class="specdlg" id="specdlg" aria-label="${t.name} specifications">
<button class="btn x" id="specx" type="button">Close</button>
<section class="detail pd" id="detail">
  <div class="wrap pdgrid">
    <div class="pdgal">
      <div class="pdstage" id="pdstage" tabindex="0" aria-roledescription="carousel" aria-label="${t.name} photos">
        <button class="pdimg" type="button" id="pdopen" aria-label="Open the photo full screen"><img id="pdimg" alt=""></button>
        <button class="pdnav prev" type="button" id="pdp" aria-label="Previous photo">‹</button>
        <button class="pdnav nextp" type="button" id="pdn" aria-label="Next photo">›</button>
        <span class="pdcount" id="pdcount" aria-live="polite"></span>
      </div>
      <p class="pdcap" id="pdcap"></p>
      <div class="thumbs" id="thumbs"></div>
    </div>
    <aside class="pdinfo">
      <span class="eyebrow">CAELUM · Class AB power amplifier</span>
      <h2>${t.name}</h2>
      <p class="pdsub">4-channel amplifier · Series ${t.n} of ${T.length}</p>
      <div class="sphead"><span>Specifications</span><span class="badge">✓ Official CAELUM data</span></div>
      <table id="specs" class="spt"><tbody id="spec"></tbody></table>
      <p class="note" id="note"></p>
      <p class="maker"><span aria-hidden="true">✓</span> Official CAELUM product · made by ${C.contact.company}, Korea</p>
    </aside>
  </div>
</section>
</dialog>` : `
<section class="detail soon" id="detail">
  <div class="wrap dgrid">
    <div>
      <h2>${t.name} details are coming soon</h2>
      <p>Photos, specifications and pricing for ${t.name} have not been published yet. Distributors can ask David for early details.</p>
      <a class="btn solid ask" href="${C.ask(t.name)}" target="_blank" rel="noopener">Distribution inquiry</a>
    </div>
    <div>
      <table><tbody>${['Channels', 'Power output', 'Minimum impedance', 'Signal input', 'Dimensions', 'Finish'].map(r => `<tr><th scope="row">${r}</th><td>To be announced</td></tr>`).join('')}</tbody></table>
    </div>
  </div>
</section>`;

  // Film and photos, from media.js (written by tools/add_media.py).
  const M = (window.CAELUM_MEDIA || {})[k] || {films: [], photos: []};
  const films = M.films || [], photos = M.photos || [];
  const esc = x => String(x || '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const mins = s => s ? `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}` : '';
  const filmHtml = films.length ? `
    <div class="film" id="sfilm">
      <video id="sfv" src="${films[0].src}" poster="${films[0].poster}" preload="none" playsinline></video>
      <button class="play" id="sfplay" type="button"><span aria-hidden="true"></span>Play the ${t.name} film</button>
    </div>
    <p class="fcap" id="sfcap">${esc(films[0].c)}</p>
    ${films.length > 1 ? `<ul class="reel" id="reel">${films.map((f, n) => `<li><button type="button" data-n="${n}"${n ? '' : ' aria-current="true"'}><img src="${f.poster}" alt="" loading="lazy"><span>${esc(f.c) || `Film ${n + 1}`}<small>${mins(f.s)}</small></span></button></li>`).join('')}</ul>` : ''}` : `
    <div class="film empty s${i + 1}">
      <div><img class="copper" src="img/word-${k}.webp" alt=""><p>The ${t.name} film is in production.</p></div>
    </div>`;
  const photoHtml = photos.length ? `
    <div class="strip" id="strip" tabindex="0" aria-label="${t.name} photos">${photos.map((p, n) => `<figure class="${p.scene ? 'scene' : ''}"><button type="button" data-n="${n}" aria-label="Open photo ${n + 1} of ${photos.length}"><img src="${p.src}" alt="${esc(p.c) || `${t.name} photo ${n + 1}`}" loading="lazy"></button>${p.c ? `<figcaption>${esc(p.c)}</figcaption>` : ''}</figure>`).join('')}</div>` : `
    <div class="strip">${[1, 2, 3].map(() => `<figure class="empty"><div><img src="img/emblem.webp" alt=""><span>Photo coming soon</span></div></figure>`).join('')}</div>`;
  const media = `
<section class="media" id="media"><div class="wrap">
  <span class="tag">Film and photos</span>
  <h2>${t.name} on film</h2>
  ${filmHtml}
  <div class="gal">
    <h3>${t.name} from every side${photos.length ? ` <small>${photos.length} photo${photos.length > 1 ? 's' : ''}</small>` : ''}</h3>
    ${photos.length > 1 ? `<div class="ctrl"><button class="btn" id="prev" type="button" aria-label="Previous photo">‹</button><button class="btn" id="next" type="button" aria-label="Next photo">›</button></div>` : ''}
  </div>
  ${photoHtml}
</div></section>`;
  const viewer = `
<dialog class="lb" id="lb" aria-label="${t.name} photo viewer">
  <button class="btn x" id="lbx" type="button">Close</button>
  <figure><img id="lbimg" alt=""><figcaption><span id="lbcap"></span><small id="lbn"></small></figcaption></figure>
  <button class="btn lbnav prev" id="lbp" type="button" aria-label="Previous photo">‹</button><button class="btn lbnav nextp" id="lbnx" type="button" aria-label="Next photo">›</button>
</dialog>`;

  const line = `
<section class="line" id="line"><div class="wrap">
  <span class="tag">The CAELUM line</span>
  <h2>From the star to the core shadow</h2>
  <ol class="ladder">${T.map((s, j) => `<li><a class="${s.k === k ? 'here' : ''}" href="${s.k}.html"${s.k === k ? ' aria-current="page"' : ''} style="--sky:var(--sky${j + 1})">
    <span class="lvl">Series ${s.n}${s.k === k ? ' · You are here' : ''}</span><img class="copper" src="img/word-${s.k}.webp" alt="${s.name.toUpperCase()}"><small>${s.mean}</small></a></li>`).join('')}</ol>
  ${next ? `<a class="btn" href="${next.k}.html">Up to ${next.name} →</a>` : `<a class="btn" href="${T[0].k}.html">Back to ${T[0].name}, the first series</a>`}
</div></section>`;

  // the film/photo section and the series ladder are no longer shown
  el.innerHTML = hero + storyHtml + detail + (photos.length ? viewer : '');

  if (k === 'astrum') {
    $('spec').innerHTML = C.spec.map(r => `<tr><th scope="row">${r[0]}</th><td>${r[1]}</td></tr>`).join('');
    $('note').textContent = C.specNote;
  }

  const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const overlays = {};
  // film: poster with a play button; plays with sound and native controls
  const fv = $('sfv');
  if (fv) {
    const box = $('sfilm'), play = $('sfplay');
    play.addEventListener('click', () => { box.classList.add('on'); fv.controls = true; fv.play(); });
    const reel = $('reel');
    if (reel) reel.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      const f = films[+b.dataset.n];
      fv.pause(); fv.src = f.src; fv.poster = f.poster;
      $('sfcap').textContent = f.c || '';
      reel.querySelectorAll('button').forEach(x => x.toggleAttribute('aria-current', x === b));
      box.classList.add('on'); fv.controls = true; fv.play();
      box.scrollIntoView({behavior: reduce ? 'auto' : 'smooth', block: 'center'});
    });
  }
  // the specification page (Astrum) and, on top of it, the full-screen photo viewer;
  // overlay 'spec' with no argument is the page, with a number the viewer on that photo
  const sd = $('specdlg'), lb = $('lb');
  if (sd) {
    let cur = 0;
    const show = n => {
      cur = (n + photos.length) % photos.length;
      const p = photos[cur];
      $('lbimg').src = p.src; $('lbimg').alt = p.c || `${t.name} photo ${cur + 1}`;
      lb.classList.toggle('scene', !!p.scene);
      $('lbcap').textContent = p.c || '';
      $('lbn').textContent = `${cur + 1} / ${photos.length}`;
    };
    const viewer = n => {
      if (!lb) return;
      if (n === null || n === undefined) { if (lb.open) { lb.close(); $('pdopen').focus({preventScroll: true}); } return; }
      show(+n); if (!lb.open) lb.showModal();
    };
    overlays.spec = {
      open(n) { if (!sd.open) { sd.showModal(); sd.scrollTop = 0; } viewer(n); },
      update(n) { viewer(n); },
      close(refocus) { viewer(null); if (sd.open) sd.close(); if (refocus) $('specbtn').focus({preventScroll: true}); }
    };
    $('specbtn').addEventListener('click', () => C.router.open('spec'));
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

  // product gallery (Astrum): one large photo, arrows, a counter and thumbnails;
  // the large photo opens the full-screen viewer
  const stage = $('pdstage');
  if (stage && photos.length) {
    const pimg = $('pdimg'), thumbs = $('thumbs');
    let pc = 0;
    thumbs.innerHTML = photos.map((p, n) => `<button type="button" data-n="${n}" aria-label="Photo ${n + 1}: ${(p.c || '').replace(/"/g, '&quot;')}"><img src="${p.src}" alt="" loading="lazy"></button>`).join('');
    const showP = n => {
      pc = (n + photos.length) % photos.length;
      const p = photos[pc];
      pimg.src = p.src; pimg.alt = p.c || `${t.name} photo ${pc + 1}`;
      stage.classList.toggle('scene', !!p.scene);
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
      hero: `${t.name} <small>· ${t.mean}</small>`, story: 'The name',
      detail: k === 'astrum' ? 'Up close' : 'Details'
    },
    overlays,
    hide() { const v = $('sfv'); if (v) v.pause(); }
  };
}
})();
