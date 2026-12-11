// Builds a series page (astrum.html, aurora.html, nox.html, umbra.html) from
// <body data-series="...">. Needs shared.js and site.js loaded first.
(() => {
  const C = window.CAELUM, T = C.tiers;
  const k = document.body.dataset.series;
  const i = T.findIndex(t => t.k === k), t = T[i];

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
  <div class="cta"><a class="btn solid" href="#detail">See the front panel</a><a class="btn" href="#kontak">Request info</a></div></div>
  <div class="ph"><img src="img/astrum-front.webp" alt="CAELUM Astrum front panel"></div>
</div><a class="next" href="#story">↓ The name</a></section>` : `
<section class="screen s${i + 1} shero" id="hero"><div class="in">
  <span class="tag">${t.lvl}</span><img class="word copper" src="img/word-${k}.webp" alt="${t.name.toUpperCase()}"><h1 class="mean">${t.mean}</h1><p class="desc">${t.d}</p>
  <div class="cta center"><a class="btn solid" href="#kontak">Register interest</a><a class="btn" href="#story">The name</a></div>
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
    <div class="gal" id="gallery">
      <h3>Astrum from every side</h3>
      <div class="ctrl"><button class="btn" id="prev" type="button" aria-label="Previous photo">‹</button><button class="btn" id="next" type="button" aria-label="Next photo">›</button></div>
    </div>
    <div class="strip" id="strip" tabindex="0" aria-label="Astrum photo gallery"></div>
  </div>
</section>` : `
<section class="detail soon" id="detail">
  <div class="wrap dgrid">
    <div>
      <h2>${t.name} details are coming soon</h2>
      <p>Photos, specifications and pricing for ${t.name} have not been published yet. Leave your details and we will tell you first when they are.</p>
      <a class="btn solid" href="#kontak">Register interest</a>
    </div>
    <div>
      <table><tbody>${['Channels', 'Power output', 'Minimum impedance', 'Signal input', 'Dimensions', 'Finish'].map(r => `<tr><th scope="row">${r}</th><td>To be announced</td></tr>`).join('')}</tbody></table>
    </div>
  </div>
</section>`;

  const line = `
<section class="line" id="line"><div class="wrap">
  <span class="tag">The CAELUM line</span>
  <h2>From the star to the core shadow</h2>
  <ol class="ladder">${T.map((s, j) => `<li><a class="${s.k === k ? 'here' : ''}" href="${s.k}.html"${s.k === k ? ' aria-current="page"' : ''} style="--sky:var(--sky${j + 1})">
    <span class="lvl">Series ${s.n}${s.k === k ? ' · You are here' : ''}</span><img class="copper" src="img/word-${s.k}.webp" alt="${s.name.toUpperCase()}"><small>${s.mean}</small></a></li>`).join('')}</ol>
  ${next ? `<a class="btn" href="${next.k}.html">Up to ${next.name} →</a>` : `<a class="btn" href="${T[0].k}.html">Back to ${T[0].name}, the first series</a>`}
</div></section>`;

  document.getElementById('series').innerHTML = hero + storyHtml + detail + line;
  document.title = `CAELUM ${t.name}: ${t.mean}`;

  if (k === 'astrum') {
    const pins = [
      {x: 23.7, y: 23.3, t: 'LEVEL controls', d: 'Set the gain from MIN to MAX. Left for CH1 and CH2, right for CH3 and CH4.'},
      {x: 46.9, y: 24.6, t: 'RCA inputs CH1 to CH4', d: 'Four gold-plated RCA sockets for the signal from a head unit or processor.'},
      {x: 28.4, y: 66, t: 'Speaker terminals', d: 'Two screw terminal blocks, (+) and (−) for every channel.'},
      {x: 51, y: 74.3, t: 'CAELUM ASTRUM badge', d: 'The diamond emblem and series name, printed at the center of the front panel.'}
    ];
    const panel = document.getElementById('panel'), keys = document.getElementById('keys');
    panel.insertAdjacentHTML('beforeend', pins.map((p, n) => `<button class="pin" type="button" data-i="${n}" style="left:${p.x}%;top:${p.y}%" aria-label="${p.t}">${n + 1}</button>`).join(''));
    keys.innerHTML = pins.map((p, n) => `<li data-i="${n}"><b>${n + 1}</b><span><strong>${p.t}</strong>${p.d}</span></li>`).join('');
    const pick = n => document.querySelectorAll('.pin,.keys li').forEach(el => el.classList.toggle('on', el.dataset.i == n));
    panel.addEventListener('click', e => { const b = e.target.closest('.pin'); if (b) pick(b.dataset.i); });
    keys.addEventListener('click', e => { const l = e.target.closest('li'); if (l) pick(l.dataset.i); });
    keys.addEventListener('mouseover', e => { const l = e.target.closest('li'); if (l) pick(l.dataset.i); });
    pick(0);
    document.getElementById('figs').innerHTML = C.figs.map(f => `<div><b>${f[0]}</b><span>${f[1]}</span></div>`).join('');
    document.getElementById('spec').innerHTML = C.spec.map(r => `<tr><th scope="row">${r[0]}</th><td>${r[1]}</td></tr>`).join('');
    document.getElementById('note').textContent = C.specNote;
    const strip = document.getElementById('strip');
    strip.innerHTML = C.shots.map(s => `<figure><img src="img/astrum-${s.f}.webp" alt="${s.c}" loading="lazy"><figcaption>${s.c}</figcaption></figure>`).join('');
    const step = d => { const f = strip.querySelector('figure'); strip.scrollBy({left: d * (f.getBoundingClientRect().width + 16), behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth'}); };
    document.getElementById('prev').addEventListener('click', () => step(-1));
    document.getElementById('next').addEventListener('click', () => step(1));
    strip.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); } if (e.key === 'ArrowRight') { e.preventDefault(); step(1); } });
  }

  C.site({here: k, labels: {
    hero: `${t.name} <small>· ${t.mean}</small>`, story: 'The name',
    detail: k === 'astrum' ? 'Up close' : 'Details', line: 'The CAELUM line'
  }});
})();
