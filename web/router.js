// In-site navigation with the History API, so the browser or phone Back
// button, the iPhone edge swipe and the page's own Back / Close buttons all
// walk the same history:
//   - a view (home, astrum ... umbra, about, distribution, contact) is swapped inside #app without
//     reloading; views already seen are kept, so going back shows them exactly
//     as they were, at the same scroll position;
//   - jumping to a section (#contact, #astrum, ...) is a step;
//   - opening the menu, the series panel or the photo viewer is a step, and
//     every way of closing them (Close, ✕, Esc, a tap outside) is history.back();
//   - a multi-step form, if one is added, can use step()/onStep().
// On iPhone, where Safari's own edge swipe is missing (home-screen app,
// Instagram / WhatsApp / Facebook in-app browsers), a left-edge swipe goes back.
(() => {
  const C = window.CAELUM, T = C.tiers;
  const VIEWS = ['index', ...T.map(t => t.k), 'about', 'distribution', 'contact'];
  const root = document.documentElement;
  const app = document.getElementById('app');
  const reduce = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

  const globalOv = {};          // overlays of the chrome (menu, series panel)
  let viewOv = {};              // overlays of the current view (photo viewer)
  const stepFns = [];
  const cache = new Map();      // view key -> {k, el, api}
  let current = null;           // the view on screen
  let state = null;             // history.state of the entry on screen

  const viewOf = url => {
    const f = new URL(url, location.href).pathname.split('/').pop();
    if (!f) return 'index';
    const k = f.replace(/\.html?$/, '');
    return VIEWS.includes(k) ? k : null;
  };
  const urlFor = s => `${s.v}.html${s.h ? '#' + s.h : ''}`;
  const ov = name => viewOv[name] || globalOv[name];

  // ----- scroll -----
  let unsnapped = false;
  const resnap = () => { if (!unsnapped) return; unsnapped = false; root.style.scrollSnapType = ''; };
  ['wheel', 'touchstart', 'keydown'].forEach(ev => addEventListener(ev, resnap, {passive: true}));
  const scrollToY = y => {
    // Scroll snapping would pull a restored position to the nearest section;
    // switch it off until the visitor scrolls again.
    root.style.scrollSnapType = 'none'; unsnapped = true;
    window.scrollTo({top: y, left: 0, behavior: 'instant'});
  };
  const scrollToHash = (h, smooth) => {
    const el = h && document.getElementById(h);
    if (!el) return false;
    if (!smooth) { root.style.scrollSnapType = 'none'; unsnapped = true; }
    el.scrollIntoView({behavior: smooth && !reduce() ? 'smooth' : 'instant', block: 'start'});
    return true;
  };
  // keep the entry's scroll position current, so Back from another site or a reload lands here too
  let saveT = 0;
  const save = () => { if (!state) return; state = {...state, y: Math.round(scrollY)}; history.replaceState(state, '', location.href); };
  addEventListener('scroll', () => { clearTimeout(saveT); saveT = setTimeout(save, 400); }, {passive: true});
  addEventListener('pagehide', save);

  // ----- views -----
  function showView(k) {
    if (current && current.k === k) return false;
    if (current) { current.api.hide && current.api.hide(); current.el.remove(); }
    let c = cache.get(k);
    if (!c) {
      const el = document.createElement('div');
      el.className = 'view';
      el.dataset.view = k;
      app.append(el);
      c = {k, el, api: C.views[k].render(el) || {}};
      cache.set(k, c);
    } else app.append(c.el);
    current = c;
    viewOv = c.api.overlays || {};
    document.title = C.views[k].title;
    if (!reduce()) { c.el.classList.remove('enter'); void c.el.offsetWidth; c.el.classList.add('enter'); }
    c.api.show && c.api.show();
    return true;
  }

  // Bring the page in line with a history entry. how: 'push' (a new step:
  // scroll to its section or the top), 'pop' (Back/Forward: restore the
  // scroll position saved in the entry) or 'load'.
  function apply(s, how, prev) {
    // overlays: close any that the entry does not have, open the one it has
    Object.entries({...globalOv, ...viewOv}).forEach(([n, o]) => { if (n !== s.ov && o.isOpen) { o.isOpen = false; o.close(how === 'pop'); } });
    const changed = showView(s.v);
    C.chrome.setView(s.v, current.api.labels, s.i > 0);
    current.api.hash && current.api.hash(s.h || '');
    stepFns.forEach(f => f(s.step || null));
    if (s.ov && ov(s.ov)) { const o = ov(s.ov); if (o.isOpen) o.update && o.update(s.arg); else { o.isOpen = true; o.open(s.arg); } }

    if (how === 'pop') {
      // closing an overlay or a form step leaves the page where it is
      const sameSpot = prev && prev.v === s.v && prev.h === s.h && !changed && (prev.ov !== s.ov || prev.step !== s.step);
      if (!sameSpot && typeof s.y === 'number') scrollToY(s.y);
    } else if (how === 'push') {
      if (s.ov || s.step) return;
      if (!scrollToHash(s.h, !changed)) if (changed) scrollToY(0);
    } else {
      if (typeof s.y === 'number') scrollToY(s.y); else scrollToHash(s.h, false);
    }
  }

  function push(next, replace) {
    save();
    const prev = state;
    state = {app: 1, i: replace ? state.i : state.i + 1, v: state.v, h: state.h, y: Math.round(scrollY), ov: null, arg: null, step: state.step, ...next};
    history[replace ? 'replaceState' : 'pushState'](state, '', urlFor(state));
    apply(state, 'push', prev);
  }

  addEventListener('popstate', e => {
    const s = e.state;
    const prev = state;
    if (!s || !s.app) {
      // an entry the router did not make (an old hash link): treat it as a fresh step
      const v = viewOf(location.href) || 'index';
      state = {app: 1, i: prev ? prev.i + 1 : 0, v, h: decodeURIComponent(location.hash.slice(1)), y: null, ov: null, arg: null, step: null};
      history.replaceState(state, '', location.href);
      apply(state, 'push', prev);
      return;
    }
    state = s;
    apply(s, 'pop', prev);
  });

  // ----- links -----
  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest('a[href]');
    if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
    const href = a.getAttribute('href');
    const url = new URL(href, location.href);
    if (url.origin !== location.origin) return;
    const v = href.startsWith('#') ? state.v : viewOf(url.href);
    if (!v) return;
    e.preventDefault();
    const h = decodeURIComponent(url.hash.slice(1));
    // a link inside the menu or the series panel replaces that step, so Back
    // returns to the page under it rather than to the open menu
    const fromOverlay = !!state.ov && !!ov(state.ov);
    if (v === state.v && h === state.h && !state.ov && !state.step) { scrollToHash(h, true) || window.scrollTo({top: 0, behavior: reduce() ? 'instant' : 'smooth'}); return; }
    push({v, h, ov: null, arg: null, step: null}, fromOverlay);
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && state.ov && globalOv[state.ov]) C.router.close();
  });

  // ----- public API -----
  C.router = {
    overlay(name, o) { globalOv[name] = o; },
    // a second open of the same overlay with a new argument is its own history step
    // (the photo viewer inside the specification page); another overlay replaces it
    open(name, arg) { arg = arg ?? null; if (state.ov === name && state.arg === arg) return; push({ov: name, arg}, !!state.ov && state.ov !== name); },
    update(arg) { state = {...state, arg}; history.replaceState(state, '', location.href); const o = ov(state.ov); if (o && o.update) o.update(arg); },
    close() { if (state.ov) history.back(); },
    step(name) { push({step: name}); },
    onStep(f) { stepFns.push(f); },
    // the page's own Back button: the same as the browser's, or home when the
    // visitor arrived straight on this page
    back() {
      if (state.i > 0) history.back();
      else if (state.v !== 'index') push({v: 'index', h: '', ov: null, step: null}, true);
    },
    // a view that shows its parts one at a time (About) keeps the address in step
    hash(h) { state = {...state, h}; history.replaceState(state, '', urlFor(state)); },
    get state() { return state; }
  };

  // ----- iPhone edge swipe -----
  const ua = navigator.userAgent;
  const iOS = /iP(hone|od|ad)/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const standalone = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  const inApp = /Instagram|FBAN|FBAV|FB_IAB|WhatsApp|Line\/|Snapchat|TikTok|musical_ly|Twitter|LinkedInApp/i.test(ua);
  // In Safari itself the system swipe already walks this history; adding ours
  // there would go back twice, so it only runs where the system one is missing.
  if (iOS && (standalone || inApp)) {
    root.classList.add('edge-swipe');
    const EDGE = 24, GO = 90;
    const hint = document.createElement('div');
    hint.className = 'swipe-hint';
    hint.setAttribute('aria-hidden', 'true');
    hint.innerHTML = '<span>‹</span>';
    document.body.append(hint);
    let g = null;
    const reset = () => {
      if (!g) return;
      hint.style.transition = app.style.transition = 'transform .25s, opacity .25s';
      hint.style.transform = ''; hint.style.opacity = ''; app.style.transform = '';
      g = null;
    };
    document.addEventListener('touchstart', e => {
      if (e.touches.length !== 1) return;
      const p = e.touches[0];
      if (p.clientX > EDGE) return;
      g = {x: p.clientX, y: p.clientY, t: e.timeStamp, dir: null, dx: 0};
      hint.style.transition = app.style.transition = 'none';
    }, {passive: true});
    document.addEventListener('touchmove', e => {
      if (!g) return;
      const p = e.touches[0], dx = p.clientX - g.x, dy = p.clientY - g.y;
      if (!g.dir && Math.hypot(dx, dy) > 10) g.dir = dx > Math.abs(dy) * 1.2 ? 'h' : 'v';
      if (g.dir === 'v') { reset(); return; }
      if (g.dir !== 'h') return;
      e.preventDefault();
      g.dx = Math.max(0, dx);
      const k = Math.min(g.dx / GO, 1);
      hint.style.opacity = k;
      hint.style.transform = `translate(${Math.min(g.dx, GO) * .6}px,-50%) scale(${.7 + k * .3})`;
      app.style.transform = `translateX(${Math.min(g.dx, 160) * .25}px)`;
    }, {passive: false});
    document.addEventListener('touchend', e => {
      if (!g) return;
      const fast = g.dx > 40 && g.dx / Math.max(e.timeStamp - g.t, 1) > .5;
      const go = g.dir === 'h' && (g.dx >= GO || fast);
      reset();
      if (go) C.router.back();
    });
    document.addEventListener('touchcancel', reset);   // the system took the gesture
  }

  // ----- start -----
  C.chrome.build();
  const fileView = viewOf(location.href) || document.body.dataset.view || 'index';
  const s = history.state;
  if (s && s.app && s.v === fileView) state = s;
  else {
    state = {app: 1, i: 0, v: fileView, h: decodeURIComponent(location.hash.slice(1)), y: null, ov: null, arg: null, step: null};
    history.replaceState(state, '', location.href);
  }
  apply(state, 'load');
})();
