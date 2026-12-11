// Home view: the opening film, the brand line and one screen per series.
// Registered in C.views for router.js. Needs shared.js.
(() => {
  const C = window.CAELUM, T = C.tiers;
  C.views = C.views || {};

  C.views.index = {
    title: 'CAELUM',
    render(el) {
      el.innerHTML = `
<section class="hero" id="top">
  <video id="film" src="media/caelum-opening.mp4" poster="media/caelum-opening-poster.webp" muted playsinline loop preload="metadata" aria-label="CAELUM opening film: Astrum, Aurora, Nox, Umbra, then the CAELUM logo"></video>
</section>
<section class="credits" id="about">
  <div class="over">
    <h1>The sky, in four amplifier series</h1>
    <div>
      <p>Caelum is Latin for the sky, the heavens: the umbrella over every series, each one a body or phase of the sky. Scroll to rise from the star to the core shadow. The higher the series, the darker the sky.</p>
      <div class="cta"><a class="btn solid" href="#astrum">Start with Astrum</a><a class="btn ask" href="${C.ask()}" target="_blank" rel="noopener">Request info</a></div>
    </div>
  </div>
</section>
${T.map((t, i) => {
  const nx = T[i + 1] ? `<a class="next" href="#${T[i + 1].k}">↓ Up to ${T[i + 1].name}</a>` : '<a class="next" href="#contact">↓ Contact</a>';
  const go = `<a class="btn solid" href="${t.k}.html">Explore ${t.name}</a>`;
  // the home page shows only the series' name and sky; product photos live on each series page
  return `
<section class="screen s${i + 1}" id="${t.k}"><div class="in">
  <span class="tag">${t.lvl}</span><a class="wl" href="${t.k}.html"><img class="word copper" src="img/word-${t.k}.webp" alt="${t.name.toUpperCase()}"${i ? ' loading="lazy"' : ''}></a><h2 class="mean">${t.mean}</h2><p class="desc">${t.d}</p>${go}
</div>${nx}</section>`;
}).join('')}`;
      const v = el.querySelector('#film');
      const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
      return {
        labels: Object.assign({about: 'About'}, Object.fromEntries(T.map(t => [t.k, `${t.name} <small>· ${t.mean}</small>`]))),
        show() { if (!still()) v.play().catch(() => {}); },
        hide() { v.pause(); }
      };
    }
  };
})();
