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
  <div class="cta"><a class="btn solid ask price" href="${C.ask(t.name)}" target="_blank" rel="noopener" aria-label="Price ${t.price}, ask David on WhatsApp">${t.price}</a><a class="btn" href="#specs">Specification</a></div></div>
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

  const detail = k === 'astrum' ? `
<section class="detail" id="detail">
  <div class="wrap">
    <h2>Astrum, up close</h2>
    <div class="dgrid">
      <div>
        <div class="panel" id="panel"><img src="img/astrum-front.webp" alt="CAELUM Astrum front panel: two LEVEL controls, four RCA inputs, two speaker terminal blocks and the CAELUM ASTRUM logo"></div>
        <ul class="keys" id="keys"></ul>
      </div>
      <div>
        <div class="figs" id="figs"></div>
        <table id="specs"><tbody id="spec"></tbody></table>
        <p class="note" id="note"></p>
      </div>
    </div>
  </div>
</section>` : `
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
</div></section>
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

  el.innerHTML = hero + storyHtml + detail + media + line;

  if (k === 'astrum') {
    const pins = [
      {x: 23.7, y: 23.3, t: 'LEVEL controls', d: 'Set the gain from MIN to MAX. Left for CH1 and CH2, right for CH3 and CH4.'},
      {x: 46.9, y: 24.6, t: 'RCA inputs CH1 to CH4', d: 'Four gold-plated RCA sockets for the signal from a head unit or processor.'},
      {x: 28.4, y: 66, t: 'Speaker terminals', d: 'Two screw terminal blocks, (+) and (−) for every channel.'},
      {x: 51, y: 74.3, t: 'CAELUM ASTRUM badge', d: 'The diamond emblem and series name, printed at the center of the front panel.'}
    ];
    const panel = $('panel'), keys = $('keys');
    panel.insertAdjacentHTML('beforeend', pins.map((p, n) => `<button class="pin" type="button" data-i="${n}" style="left:${p.x}%;top:${p.y}%" aria-label="${p.t}">${n + 1}</button>`).join(''));
    keys.innerHTML = pins.map((p, n) => `<li data-i="${n}"><b>${n + 1}</b><span><strong>${p.t}</strong>${p.d}</span></li>`).join('');
    const pick = n => el.querySelectorAll('.pin,.keys li').forEach(el => el.classList.toggle('on', el.dataset.i == n));
    panel.addEventListener('click', e => { const b = e.target.closest('.pin'); if (b) pick(b.dataset.i); });
    keys.addEventListener('click', e => { const l = e.target.closest('li'); if (l) pick(l.dataset.i); });
    keys.addEventListener('mouseover', e => { const l = e.target.closest('li'); if (l) pick(l.dataset.i); });
    pick(0);
    $('figs').innerHTML = C.figs.map(f => `<div><b>${f[0]}</b><span>${f[1]}</span></div>`).join('');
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
  // photos: a sliding strip; each photo opens the full-screen viewer
  const strip = $('strip');
  if (strip && photos.length) {
    const step = d => { const f = strip.querySelector('figure'); strip.scrollBy({left: d * (f.getBoundingClientRect().width + 16), behavior: reduce ? 'auto' : 'smooth'}); };
    const pb = $('prev'), nb = $('next');
    if (pb) { pb.addEventListener('click', () => step(-1)); nb.addEventListener('click', () => step(1)); }
    strip.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); } if (e.key === 'ArrowRight') { e.preventDefault(); step(1); } });
    const lb = $('lb'), img = $('lbimg');
    let cur = 0;
    const show = n => {
      cur = (n + photos.length) % photos.length;
      const p = photos[cur];
      img.src = p.src; img.alt = p.c || `${t.name} photo ${cur + 1}`;
      lb.classList.toggle('scene', !!p.scene);
      $('lbcap').textContent = p.c || '';
      $('lbn').textContent = `${cur + 1} / ${photos.length}`;
    };
    // the viewer is a history step: Close, Esc, a tap outside and Back all go back
    overlays.lb = {
      open(n) { show(+n || 0); if (!lb.open) lb.showModal(); },
      update(n) { show(+n || 0); },
      close(refocus) { if (lb.open) lb.close(); const b = strip.querySelector(`button[data-n="${cur}"]`); if (refocus && b) b.focus({preventScroll: true}); }
    };
    const go = n => C.router.update((n + photos.length) % photos.length);
    strip.addEventListener('click', e => { const b = e.target.closest('button[data-n]'); if (b) C.router.open('lb', +b.dataset.n); });
    $('lbx').addEventListener('click', () => C.router.close());
    $('lbp').addEventListener('click', () => go(cur - 1));
    $('lbnx').addEventListener('click', () => go(cur + 1));
    lb.addEventListener('click', e => { if (e.target === lb) C.router.close(); });
    lb.addEventListener('cancel', e => { e.preventDefault(); C.router.close(); });
    lb.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') go(cur - 1); if (e.key === 'ArrowRight') go(cur + 1); });
    const one = photos.length < 2;
    $('lbp').hidden = one; $('lbnx').hidden = one;
  }

  return {
    labels: {
      hero: `${t.name} <small>· ${t.mean}</small>`, story: 'The name',
      detail: k === 'astrum' ? 'Up close' : 'Details', media: 'Film and photos', line: 'The CAELUM line'
    },
    overlays,
    hide() { const v = $('sfv'); if (v) v.pause(); }
  };
}
})();
