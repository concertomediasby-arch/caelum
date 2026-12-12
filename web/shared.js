// Shared data and the layout picker for every CAELUM layout preview page.
window.CAELUM = {
  tiers: [
    {k: 'astrum', n: 1, name: 'Astrum', price: '$1300 USD', mean: 'Star', lvl: 'Series 1, the starting point', d: 'The first series: a point of light, the start of the journey. A four-channel Class AB amplifier: 100 W × 4 at 4 Ω.'},
    {k: 'aurora', n: 2, name: 'Aurora', mean: 'Dawn, morning light', lvl: 'Series 2', d: 'One step up: a wider, warmer light.'},
    {k: 'nox', n: 3, name: 'Nox', mean: 'Night', lvl: 'Series 3', d: 'Into the depths: darker, greater power.'},
    {k: 'umbra', n: 4, name: 'Umbra', mean: 'The core shadow', lvl: 'Series 4, the flagship', d: 'The deepest part of a shadow, like the darkest shadow of an eclipse. The highest series: the peak of depth and power.'}
  ],
  figs: [['100 W', '× 4 channels at 4 Ω'], ['140 W', '× 4 channels at 2 Ω'], ['280 W', '× 2 channels, 4 Ω bridged'], ['>90 dB', 'signal-to-noise ratio']],
  spec: [
    ['Series', 'Astrum, series 1 of 4'],
    ['Type', '4-channel Class AB amplifier'],
    ['Output power, 4 Ω', '100 W × 4 channels'],
    ['Output power, 2 Ω', '140 W × 4 channels'],
    ['Output power, 4 Ω bridged', '280 W × 2 channels'],
    ['THD (A-weighted)', '0.03%'],
    ['S/N ratio', '> 90 dB'],
    ['Gain', '0.25 V to 7 V'],
    ['Signal input', '4 × gold-plated RCA'],
    ['Gain control', '2 × LEVEL (MIN to MAX): CH1/CH2 and CH3/CH4'],
    ['Speaker output', '2 screw terminal blocks, (+) and (−) for each channel'],
    ['Power terminal', 'On the side of the unit'],
    ['Finish', 'Dark green top, black body, gold-colored badge and screws'],
    ['Mounting', 'Slotted bracket feet at all four corners']
  ],
  specNote: 'Electrical figures from the CAELUM specification sheet; connections and finish described from the unit. Dimensions and weight to be added.',
  shots: [
    {f: 'front', c: 'Front panel: every connection on one side.'},
    {f: 'angle', c: 'Three-quarter front view: gold-plated RCA sockets and terminals.'},
    {f: 'top', c: 'Top view: dark green lid with the CAELUM badge.'},
    {f: 'side-left', c: 'Angled top view, front panel at the right end.'},
    {f: 'side-right', c: 'Power terminal side, with mounting brackets at both ends.'}
  ],
  // Wire a contact form whose fields carry the ids <prefix>-nama and <prefix>-seri.
  form(formId, okId, prefix) {
    const form = document.getElementById(formId), ok = document.getElementById(okId);
    if (!form) return;
    form.addEventListener('submit', e => {
      e.preventDefault();
      const nama = document.getElementById(prefix + '-nama').value.trim();
      if (!nama) { ok.textContent = 'Please enter your name.'; document.getElementById(prefix + '-nama').focus(); return; }
      ok.textContent = `Thank you, ${nama}. This is still a preview, so your request has not actually been sent.`;
    });
  },
  // Play/pause + sound toggle for a muted autoplay film.
  film(videoId, playId, soundId) {
    const v = document.getElementById(videoId), play = document.getElementById(playId), snd = document.getElementById(soundId);
    if (!v) return;
    const sync = () => { if (play) play.textContent = v.paused ? 'Play' : 'Pause'; if (snd) snd.textContent = v.muted ? 'Sound on' : 'Sound off'; };
    if (play) play.addEventListener('click', () => { v.paused ? v.play().catch(() => {}) : v.pause(); });
    if (snd) snd.addEventListener('click', () => { if (v.muted) { v.muted = false; v.currentTime = 0; v.play().catch(() => {}); } else v.muted = true; sync(); });
    ['play', 'pause', 'volumechange'].forEach(ev => v.addEventListener(ev, sync));
    if (!matchMedia('(prefers-reduced-motion:reduce)').matches) v.play().catch(() => {});
    sync();
  }
};

// Layout picker: a small floating button bottom-left that links the layout pages.
(() => {
  if (document.documentElement.hasAttribute('data-nopicker')) return;
  const pages = [
    ['index.html', '★', 'Final: cinematic + one series per screen'],
    ['layout-klasik.html', 'A', 'Classic'],
    ['layout-sinematik.html', 'B', 'Cinematic'],
    ['layout-seri.html', 'C', 'One series per screen'],
    ['layout-katalog.html', 'D', 'Catalog']
  ];
  const here = (location.pathname.split('/').pop() || 'index.html');
  const cur = pages.find(p => p[0] === here) || pages[1];
  const css = `.lp{position:fixed;z-index:30;left:16px;bottom:16px;display:flex;flex-direction:column;align-items:flex-start;gap:8px;font:400 15px Jost,system-ui,sans-serif}
.lp>button,.lp nav{background:rgba(8,12,24,.88);backdrop-filter:blur(12px);box-shadow:0 0 0 1px rgba(255,255,255,.14),0 16px 40px -16px rgba(0,0,0,.6);color:#fff}
.lp>button{display:inline-flex;align-items:center;gap:10px;min-height:44px;padding:0 18px 0 8px;border:0;border-radius:999px;font:inherit;cursor:pointer}
.lp>button b,.lp nav b{display:grid;place-items:center;width:28px;height:28px;border-radius:50%;background:linear-gradient(180deg,#f7c7a2,#d39775);color:#2a160b;font-weight:500;font-size:13px;flex:none}
.lp nav{display:grid;gap:2px;padding:8px;border-radius:16px;min-width:230px}
.lp nav[hidden]{display:none}
.lp nav a{display:flex;align-items:center;gap:10px;min-height:44px;padding:0 12px 0 8px;border-radius:10px;color:#fff;text-decoration:none}
.lp nav a:hover{background:rgba(255,255,255,.1)}
.lp nav a[aria-current=page]{background:rgba(247,199,162,.18)}
.lp nav a:not([aria-current]) b{background:transparent;color:#f7c7a2;box-shadow:inset 0 0 0 1px rgba(247,199,162,.6)}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const box = document.createElement('div'); box.className = 'lp';
  box.innerHTML = `<nav id="lp-list" aria-label="Choose a layout" hidden>${pages.map(p => `<a href="${p[0]}"${p === cur ? ' aria-current="page"' : ''}><b>${p[1]}</b>${p[2]}</a>`).join('')}</nav>
<button type="button" aria-expanded="false" aria-controls="lp-list"><b>${cur[1]}</b>Layout: ${cur[2]}</button>`;
  document.body.appendChild(box);
  const list = box.querySelector('nav'), btn = box.querySelector('button');
  const open = o => { list.hidden = !o; btn.setAttribute('aria-expanded', o); };
  btn.addEventListener('click', e => { e.stopPropagation(); open(list.hidden); });
  document.addEventListener('click', e => { if (!e.target.closest('.lp')) open(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') open(false); });
})();
