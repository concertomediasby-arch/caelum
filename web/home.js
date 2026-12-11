// Home view: the opening film alone, centred on a dark stage. The brand line,
// the series, distribution and contact each have their own page (pages.js,
// series.js). Registered in C.views for router.js. Needs shared.js.
(() => {
  const C = window.CAELUM;
  C.views = C.views || {};

  C.views.index = {
    title: 'CAELUM',
    render(el) {
      el.innerHTML = `
<section class="hero stage" id="top">
  <video id="film" src="media/caelum-opening.mp4" poster="media/caelum-opening-poster.webp" muted playsinline loop preload="metadata" aria-label="CAELUM opening film: Astrum, Aurora, Nox, Umbra, then the CAELUM logo"></video>
</section>`;
      const v = el.querySelector('#film');
      const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
      return {
        labels: {},
        show() { if (!still()) v.play().catch(() => {}); },
        hide() { v.pause(); }
      };
    }
  };
})();
