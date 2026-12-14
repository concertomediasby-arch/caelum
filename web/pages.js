// About, Distribution and Contact pages. Registered in C.views for router.js.
// Needs shared.js and site.js (C.distHTML, C.renderContact).
(() => {
  const C = window.CAELUM, T = C.tiers;
  C.views = C.views || {};

  // About: what Caelum means, then one screen per series, the sky darkening as you rise
  // About: one screen. The description on one side, the series lineup on the
  // other, drawn as a small solar system: the CAELUM emblem is the sun, each
  // series a planet on its own orbit, Astrum closest, Umbra on the outer edge.
  // r: orbit diameter (% of the system), a: starting angle, t: seconds per turn
  const ORBIT = {astrum: {r: 42, a: 250, t: 70}, aurora: {r: 58, a: 138, t: 105}, nox: {r: 72, a: 36, t: 150}, umbra: {r: 86, a: 312, t: 210}};
  C.views.about = {
    title: 'CAELUM: About',
    render(el) {
      // each planet rides an invisible orbit that turns around the sun; the
      // planet turns back the other way at the same pace, so its name stays upright
      const planets = T.map((t, i) => {
        const o = ORBIT[t.k] || {r: 34 + i * 16, a: i * 90, t: 70 + i * 40};
        const st = `--d:${o.r}%;--t:${o.t}s;--o:-${(o.a / 360 * o.t).toFixed(2)}s`;
        return `<div class="orb" style="${st}"><a class="planet p-${t.k}" href="${t.k}.html" aria-label="${t.name}: ${C.esc(t.mean)}">
      <i class="ball" aria-hidden="true"></i>
      <span class="plabel"><img class="copper" src="img/word-${t.k}.webp" alt=""><small>${C.esc(t.mean)}</small></span></a></div>`;
      }).join('');
      el.innerHTML = `
<section class="solarpage pagetop" id="about"><div class="solarin">
  <div class="abtext">
    <span class="tag">About CAELUM</span>
    <h1>The sky, in four amplifier series</h1>
    <p>Caelum is Latin for the sky, the heavens: the umbrella over every series, each one a body or phase of the sky.</p>
    <p>From the star closest to the centre out to the core shadow at the edge: the higher the series, the darker the sky.</p>
    <div class="cta"><a class="btn solid" href="${T[0].k}.html">Start with ${T[0].name}</a><a class="btn" href="distribution.html">Distribution</a>${C.shareBtn('about')}</div>
  </div>
  <div class="solar" role="group" aria-label="The CAELUM series lineup">
    <img class="sun copper" src="img/emblem.webp" alt="CAELUM">
    ${planets}
  </div>
</div></section>`;
      return {labels: {about: 'About'}};
    }
  };

  C.views.distribution = {
    title: 'CAELUM: Distribution',
    render(el) { el.innerHTML = C.distHTML(); return {labels: {distribution: 'Distribution'}}; }
  };

  C.views.contact = {
    title: 'CAELUM: Contact',
    render(el) {
      el.innerHTML = '<section class="reach pagetop" id="contact"><div class="wrap"><div id="constellation"></div><div class="shrow center">' + C.shareBtn('contact') + '</div></div></section>';
      C.renderContact(el.querySelector('#constellation'));
      return {labels: {contact: 'Contact'}};
    }
  };
})();
