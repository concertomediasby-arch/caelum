// About, Distribution and Contact pages. Registered in C.views for router.js.
// Needs shared.js and site.js (C.distHTML, C.renderContact).
(() => {
  const C = window.CAELUM, T = C.tiers;
  C.views = C.views || {};

  // About: what Caelum means, then one screen per series, the sky darkening as you rise
  C.views.about = {
    title: 'CAELUM: About',
    render(el) {
      el.innerHTML = `
<section class="credits pagetop" id="about">
  <div class="over">
    <h1>The sky, in four amplifier series</h1>
    <div>
      <p>Caelum is Latin for the sky, the heavens: the umbrella over every series, each one a body or phase of the sky. Scroll to rise from the star to the core shadow. The higher the series, the darker the sky.</p>
      <div class="cta"><a class="btn solid" href="#astrum">Start with Astrum</a><a class="btn" href="distribution.html">Distribution</a>${C.shareBtn('about')}</div>
    </div>
  </div>
</section>
${T.map((t, i) => {
  const nx = T[i + 1] ? `<a class="next" href="#${T[i + 1].k}">↓ Up to ${T[i + 1].name}</a>` : '<a class="next" href="distribution.html">↓ Distribution</a>';
  return `
<section class="screen s${i + 1}" id="${t.k}"><div class="in">
  <span class="tag">${C.esc(t.lvl)}</span><a class="wl" href="${t.k}.html"><img class="word copper" src="img/word-${t.k}.webp" alt="${t.name.toUpperCase()}"${i ? ' loading="lazy"' : ''}></a><h2 class="mean">${C.esc(t.mean)}</h2><p class="desc">${C.esc(t.d)}</p><div class="cta center"><a class="btn solid" href="${t.k}.html">Explore ${t.name}</a>${C.shareBtn(t.k)}</div>
</div>${nx}</section>`;
}).join('')}`;
      return {labels: Object.assign({about: 'About'}, Object.fromEntries(T.map(t => [t.k, `${t.name} <small>· ${C.esc(t.mean)}</small>`])))};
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
