// About, Distribution and Contact pages. Registered in C.views for router.js.
// Needs shared.js and site.js (C.distHTML, C.renderContact).
(() => {
  const C = window.CAELUM, T = C.tiers;
  C.views = C.views || {};

  // About: what Caelum means, then one screen per series, the sky darkening as you rise
  // About: one screen. The description on one side, the series lineup on the
  // other, drawn as a small solar system: the CAELUM emblem is the sun, each
  // series a planet on its own orbit, Astrum closest, Umbra on the outer edge.
  const ORBIT = {astrum: {r: 34, a: 250}, aurora: {r: 52, a: 138}, nox: {r: 71, a: 36}, umbra: {r: 90, a: 312}};
  C.views.about = {
    title: 'CAELUM: About',
    render(el) {
      const planets = T.map((t, i) => {
        const o = ORBIT[t.k] || {r: 34 + i * 18, a: i * 90};
        const rad = o.a * Math.PI / 180, x = 50 + o.r / 2 * Math.sin(rad), y = 50 - o.r / 2 * Math.cos(rad);
        return `<a class="planet p-${t.k}" href="${t.k}.html" style="left:${x.toFixed(2)}%;top:${y.toFixed(2)}%" aria-label="${t.name}: ${C.esc(t.mean)}">
      <i class="ball" aria-hidden="true"></i>
      <span class="plabel"><img class="copper" src="img/word-${t.k}.webp" alt=""><small>${C.esc(t.mean)}</small></span></a>`;
      }).join('');
      const rings = T.map((t, i) => `<i class="ring" style="--d:${(ORBIT[t.k] || {r: 34 + i * 18}).r}%;--t:${90 + i * 40}s;--o:-${[20, 75, 30, 160][i] || 0}s" aria-hidden="true"><b></b></i>`).join('');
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
    ${rings}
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
