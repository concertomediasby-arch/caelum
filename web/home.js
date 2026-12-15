// Home view: the opening film alone, centred on a dark stage, with its sound.
// Browsers may refuse sound before the visitor has interacted with the site;
// then the film starts muted and its sound comes on at the first click, tap or
// key press anywhere. A small speaker button mutes and unmutes it.
// Registered in C.views for router.js. Needs shared.js.
(() => {
  const C = window.CAELUM;
  C.views = C.views || {};
  const ON = '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>';
  const OFF = '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="m16 9.5 5 5m0-5-5 5"/>';

  C.views.index = {
    title: 'CAELUM',
    render(el) {
      el.innerHTML = `
<section class="hero stage" id="top">
  <video id="film" src="media/caelum-opening.mp4" poster="media/caelum-opening-poster.webp" playsinline loop preload="auto" aria-label="CAELUM opening film: Astrum, Aurora, Nox, Umbra, then the CAELUM logo"></video>
  <p class="filmmarks"><span>Made in Korea</span><i aria-hidden="true">·</i><span>Handcrafted</span><i class="br" aria-hidden="true">·</i><span>Designed from scratch</span></p>
  <button class="snd" type="button" id="snd" aria-pressed="false"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"></svg><span class="sr"></span></button>
</section>`;
      const v = el.querySelector('#film'), btn = el.querySelector('#snd');
      const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
      let wantSound = true;    // the visitor's choice; the browser may still hold sound back
      let active = false;      // the home view is on screen
      const paint = () => {
        const on = !v.muted;
        btn.querySelector('svg').innerHTML = on ? ON : OFF;
        btn.querySelector('.sr').textContent = on ? 'Mute the film' : 'Turn the sound on';
        btn.setAttribute('aria-pressed', String(on));
      };
      const start = () => {
        if (still()) { paint(); return; }
        v.muted = !wantSound;
        v.play().then(paint, () => { v.muted = true; v.play().catch(() => {}); paint(); });
      };
      // first interaction anywhere lets the browser play sound
      const unlock = e => {
        if (e && e.target && e.target.closest && e.target.closest('#snd')) return;
        if (!active || !wantSound || !v.muted) return;
        v.muted = false; if (v.paused && !still()) v.play().catch(() => {});
        paint();
      };
      ['pointerdown', 'keydown', 'touchstart'].forEach(ev => addEventListener(ev, unlock, {passive: true}));
      btn.addEventListener('click', () => {
        wantSound = v.muted;
        v.muted = !wantSound;
        if (v.paused) v.play().catch(() => {});
        paint();
      });
      paint();
      return {
        labels: {},
        show() { active = true; start(); },
        hide() { active = false; v.pause(); }
      };
    }
  };
})();
