// Home view: the opening film alone, centred on a dark stage, with its sound.
// Browsers may refuse sound before the visitor has interacted with the site;
// then the film starts muted and its sound comes on at the first click, tap or
// key press anywhere.
// Registered in C.views for router.js. Needs shared.js.
(() => {
  const C = window.CAELUM;
  C.views = C.views || {};

  C.views.index = {
    title: 'CAELUM | Handcrafted car audio amplifiers from Korea',
    render(el) {
      el.innerHTML = `
<section class="hero stage" id="top">
  <video id="film" src="media/caelum-opening.mp4" poster="media/caelum-opening-poster.webp" playsinline loop preload="auto" aria-label="CAELUM opening film: Astrum, Aurora, Nox, Umbra, then the CAELUM logo"></video>
  <h1 class="sr">CAELUM: handcrafted car audio amplifiers from Korea, in four series: Astrum, Aurora, Nox and Umbra</h1>
  <p class="filmmarks"><span>Made in Korea</span><i aria-hidden="true">·</i><span>Handcrafted</span><i class="br" aria-hidden="true">·</i><span>Designed from scratch</span></p>
</section>`;
      const v = el.querySelector('#film');
      const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
      let active = false;      // the home view is on screen
      const start = () => {
        if (still()) return;
        v.muted = false;
        v.play().catch(() => { v.muted = true; v.play().catch(() => {}); });
      };
      // first interaction anywhere lets the browser play sound
      const unlock = e => {
        if (!active || !v.muted) return;
        v.muted = false; if (v.paused && !still()) v.play().catch(() => {});
      };
      ['pointerdown', 'keydown', 'touchstart'].forEach(ev => addEventListener(ev, unlock, {passive: true}));
      return {
        labels: {},
        show() { active = true; start(); },
        hide() { active = false; v.pause(); }
      };
    }
  };
})();
