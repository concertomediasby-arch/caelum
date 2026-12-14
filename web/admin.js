// CAELUM editor (admin.html). Edits the site content (web/content.js) and
// publishes it, with any new photos, as one commit to the GitHub repository
// that GitHub Pages serves. No server: the browser talks to the GitHub API with
// the editor's own fine-grained token, kept in this browser only.
(() => {
  const REPO = {owner: 'concertomediasby-arch', name: 'caelum', branch: 'claude/fervent-hamilton-c4j1om'};
  const SITE = 'https://concertomediasby-arch.github.io/caelum/web/';
  const CONTENT_PATH = 'web/content.js';
  const API = 'https://api.github.com';
  const HEAD = '// CAELUM site content: series texts, prices, specifications, photos, contact and\n// distributors. Written by the editor (admin.html); it can also be edited by hand,\n// as long as everything after "window.CAELUM_CONTENT = " stays valid JSON.\n';
  const MAX_SIDE = 1600;            // longest side of an uploaded photo, in pixels
  const DRAFT_KEY = 'caelum-editor-draft', TOKEN_KEY = 'caelum-gh-token';
  // Access code: on this device only, the GitHub token is kept encrypted with a
  // code, so signing in needs the code alone. The token never leaves the browser.
  const LOCK_KEY = 'caelum-gh-lock';
  const KDF_ITER = 600000;

  const C = window.CAELUM;
  const $ = id => document.getElementById(id);
  const esc = C.esc;
  const clone = o => JSON.parse(JSON.stringify(o));
  const SKY = {astrum: '#2b66ae', aurora: '#d29d85', nox: '#123869', umbra: '#000'};

  // ---------- state ----------
  let token = '', user = '';
  let base = null;          // content as last loaded or published
  let baseSha = '';         // blob sha of web/content.js that base came from ('' = not from GitHub)
  let doc = null;           // the working copy being edited
  const pending = new Map(); // repo path (web/img/...) -> {blob, url, w, h}
  let section = 'astrum';

  // ---------- small helpers ----------
  const toast = msg => {
    const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
    document.body.appendChild(t); setTimeout(() => t.remove(), 2600);
  };
  const ask = (title, text, yes, no) => new Promise(res => {
    const d = $('askdlg');
    $('askttl').textContent = title; $('asktxt').textContent = text;
    $('askyes').textContent = yes; $('askno').textContent = no;
    const done = v => { d.close(); res(v); };
    $('askyes').onclick = () => done(true); $('askno').onclick = () => done(false);
    d.oncancel = e => { e.preventDefault(); done(false); };
    d.showModal();
  });
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const dirty = () => !!doc && (!same(doc, base) || pending.size > 0);
  const sectionDirty = k => {
    if (!doc) return false;
    if (k === 'distributors') return !same(doc.distributors, base.distributors);
    if (k === 'contact') return !same(doc.contact, base.contact);
    const a = doc.series.find(s => s.k === k), b = base.series.find(s => s.k === k);
    return !same(a, b);
  };
  const recent = new Map();  // photos published in this session: shown from memory until GitHub Pages has them
  const imgUrl = src => pending.has('web/' + src) ? pending.get('web/' + src).url : recent.get('web/' + src) || src;

  // UTF-8 text <-> base64
  const b64 = str => { const bytes = new TextEncoder().encode(str); let s = ''; bytes.forEach(b => { s += String.fromCharCode(b); }); return btoa(s); };
  const unb64 = b => new TextDecoder().decode(Uint8Array.from(atob(b.replace(/\s/g, '')), c => c.charCodeAt(0)));
  const blob64 = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(blob); });
  const blobUrl64 = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob); });

  const parseContent = text => {
    const m = /^window\.CAELUM_CONTENT\s*=\s*/m.exec(text);   // at a line start, not the mention in the comment
    if (!m) throw new Error('content.js has no window.CAELUM_CONTENT');
    return JSON.parse(text.slice(m.index + m[0].length).trim().replace(/;\s*$/, ''));
  };
  const serialize = c => HEAD + 'window.CAELUM_CONTENT = ' + JSON.stringify(c, null, 2) + ';\n';

  // ---------- GitHub ----------
  const gh = async (path, opts = {}) => {
    const r = await fetch(API + path, {
      ...opts,
      headers: {Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', Authorization: 'Bearer ' + token, ...(opts.body ? {'Content-Type': 'application/json'} : {})},
      cache: 'no-store'
    });
    if (!r.ok) {
      let m = ''; try { m = (await r.json()).message || ''; } catch (e) {}
      const err = new Error(m || r.statusText); err.status = r.status; throw err;
    }
    return r.status === 204 ? null : r.json();
  };
  const repoPath = `/repos/${REPO.owner}/${REPO.name}`;
  const loadRemote = async () => {
    const f = await gh(`${repoPath}/contents/${CONTENT_PATH}?ref=${encodeURIComponent(REPO.branch)}`);
    return {sha: f.sha, content: parseContent(unb64(f.content))};
  };
  // one commit on the branch: files = [{path, b64}] to write, or {path, remove: true} to delete
  const commitFiles = async (files, message) => {
    const ref = await gh(`${repoPath}/git/ref/heads/${REPO.branch}`);
    const head = ref.object.sha;
    const commit = await gh(`${repoPath}/git/commits/${head}`);
    const tree = [];
    for (const f of files) {
      if (f.remove) { tree.push({path: f.path, mode: '100644', type: 'blob', sha: null}); continue; }
      const blob = await gh(`${repoPath}/git/blobs`, {method: 'POST', body: JSON.stringify({content: f.b64, encoding: 'base64'})});
      tree.push({path: f.path, mode: '100644', type: 'blob', sha: blob.sha});
      f.sha = blob.sha;
    }
    const newTree = await gh(`${repoPath}/git/trees`, {method: 'POST', body: JSON.stringify({base_tree: commit.tree.sha, tree})});
    const newCommit = await gh(`${repoPath}/git/commits`, {method: 'POST', body: JSON.stringify({message, tree: newTree.sha, parents: [head]})});
    await gh(`${repoPath}/git/refs/heads/${REPO.branch}`, {method: 'PATCH', body: JSON.stringify({sha: newCommit.sha})});
    return newCommit;
  };

  // ---------- access code (WebCrypto: PBKDF2-SHA256 -> AES-GCM) ----------
  const bytes64 = u8 => { let s = ''; u8.forEach(b => { s += String.fromCharCode(b); }); return btoa(s); };
  const unbytes64 = b => Uint8Array.from(atob(b), c => c.charCodeAt(0));
  const codeKey = async (code, salt, iter) => {
    const raw = await crypto.subtle.importKey('raw', new TextEncoder().encode(code.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter}, raw, {name: 'AES-GCM', length: 256}, false, ['encrypt', 'decrypt']);
  };
  const sealToken = async (tok, code) => {
    const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await codeKey(code, salt, KDF_ITER);
    const data = new Uint8Array(await crypto.subtle.encrypt({name: 'AES-GCM', iv}, key, new TextEncoder().encode(tok)));
    return {v: 1, iter: KDF_ITER, salt: bytes64(salt), iv: bytes64(iv), data: bytes64(data), set: new Date().toISOString(), by: user || ''};
  };
  const openToken = async (box, code) => {   // throws on a wrong code (GCM tag check)
    const key = await codeKey(code, unbytes64(box.salt), box.iter || KDF_ITER);
    const plain = await crypto.subtle.decrypt({name: 'AES-GCM', iv: unbytes64(box.iv)}, key, unbytes64(box.data));
    return new TextDecoder().decode(plain);
  };
  const loadLock = () => { try { return JSON.parse(localStorage.getItem(LOCK_KEY) || 'null'); } catch (e) { return null; } };
  const strongCode = c => c.length >= 6;

  // ---------- drafts ----------
  const saveDraft = () => {
    try {
      if (dirty()) localStorage.setItem(DRAFT_KEY, JSON.stringify({baseSha, at: new Date().toISOString(), doc, pendingPaths: [...pending.keys()]}));
      else localStorage.removeItem(DRAFT_KEY);
    } catch (e) {}
  };
  const restoreDraft = async () => {
    let d; try { d = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null'); } catch (e) {}
    if (!d || !d.doc || same(d.doc, base)) return;
    const when = new Date(d.at).toLocaleString();
    const keep = await ask('Unpublished changes found', `You have changes from ${when} that were not published. Continue with them?`, 'Continue editing', 'Discard them');
    if (!keep) { localStorage.removeItem(DRAFT_KEY); return; }
    doc = d.doc;
    // photos added in that session were never uploaded; drop them
    const lost = (d.pendingPaths || []).map(p => p.replace(/^web\//, ''));
    if (lost.length) {
      doc.series.forEach(s => {
        s.photos = (s.photos || []).filter(p => !lost.includes(p.src));
        if (lost.includes(s.heroPhoto)) s.heroPhoto = '';
      });
      toast(`${lost.length} new photo${lost.length > 1 ? 's' : ''} from that session must be added again.`);
    }
    if (d.baseSha && baseSha && d.baseSha !== baseSha) toast('The website changed since then. Check your changes before publishing.');
  };

  // ---------- status bar ----------
  const paintStatus = () => {
    const st = $('status');
    const d = dirty();
    st.className = 'status ' + (d ? 'dirty' : 'ok');
    st.innerHTML = `<span class="dot"></span>${d ? 'Unpublished changes' : (baseSha ? 'Everything is published' : 'Viewing the current website content')}${user ? ` · signed in as ${esc(user)}` : ''}`;
    $('publishbtn').disabled = !d;
    $('previewbtn').disabled = !doc;
    $('accountbtn').textContent = token ? 'Sign out' : 'Sign in';
    document.querySelectorAll('#side button[data-s]').forEach(b => {
      const m = b.querySelector('.mark'); if (m) m.hidden = !sectionDirty(b.dataset.s);
    });
  };
  const changed = () => { saveDraft(); paintStatus(); };

  // ---------- navigation ----------
  const renderSide = () => {
    $('side').innerHTML = `<h3>Series</h3>${doc.series.map(s => `<button type="button" data-s="${s.k}"><i style="background:${SKY[s.k] || '#888'};box-shadow:0 0 0 1px rgba(247,199,162,.6)"></i>${esc(s.name)}<span class="mark" hidden></span></button>`).join('')}
<h3>Website</h3><button type="button" data-s="distributors"><i style="background:var(--hi)"></i>Distributors<span class="mark" hidden></span></button><button type="button" data-s="contact"><i style="background:var(--hi)"></i>Contact<span class="mark" hidden></span></button>${token ? `
<h3>Editor</h3><button type="button" data-s="access"><i style="background:var(--hi)"></i>Access code</button>` : ''}`;
  };
  const go = s => {
    section = s;
    document.querySelectorAll('#side button').forEach(b => b.toggleAttribute('aria-current', b.dataset.s === s));
    if (s === 'distributors') renderDistributors();
    else if (s === 'contact') renderContact();
    else if (s === 'access') renderAccess();
    else renderSeries(s);
    $('panel').scrollIntoView({block: 'start'});
    window.scrollTo(0, 0);
    paintStatus();
  };

  // generic bind: inputs with data-bind="path.in.object" write into obj
  const bind = (root, obj) => {
    root.querySelectorAll('[data-bind]').forEach(inp => {
      const keys = inp.dataset.bind.split('.');
      const get = () => keys.reduce((o, k) => (o == null ? o : o[k]), obj);
      const set = v => { let o = obj; keys.slice(0, -1).forEach(k => { o = o[k]; }); o[keys[keys.length - 1]] = v; };
      if (inp.type === 'checkbox') inp.checked = !!get(); else inp.value = get() ?? '';
      inp.addEventListener('input', () => { set(inp.type === 'checkbox' ? inp.checked : inp.value); changed(); if (inp.dataset.live) liveHints(); });
      inp.addEventListener('change', () => { if (inp.type === 'checkbox') { set(inp.checked); changed(); } });
    });
  };
  let liveHints = () => {};

  const field = (label, bindTo, opts = {}) => `<label class="f"><span>${label}</span>${opts.area
    ? `<textarea data-bind="${bindTo}" rows="${opts.rows || 3}"${opts.ph ? ` placeholder="${esc(opts.ph)}"` : ''}></textarea>`
    : `<input type="${opts.type || 'text'}" data-bind="${bindTo}"${opts.ph ? ` placeholder="${esc(opts.ph)}"` : ''}${opts.live ? ' data-live="1"' : ''}>`}${opts.hint ? `<small>${opts.hint}</small>` : ''}</label>`;

  // ---------- series ----------
  function renderSeries(k) {
    const s = doc.series.find(x => x.k === k);
    s.story = s.story || ['', ''];
    while (s.story.length < 2) s.story.push('');
    s.spec = s.spec || []; s.photos = s.photos || [];
    const p = $('panel');
    p.innerHTML = `
<header><div><h1>${esc(s.name)}</h1><img class="word" src="img/word-${k}.webp" alt=""></div><span class="pill" id="mode"></span></header>
<p class="lead">Series ${doc.series.indexOf(s) + 1} of ${doc.series.length}. Everything here appears on <a href="${k}.html" target="_blank" rel="noopener">${k}.html</a>.</p>

<fieldset><legend>Name and story</legend>
  <div class="two">${field('Meaning', 'mean', {hint: 'Shown in the menus, About page and share titles. Example: Star'})}${field('Series label', 'lvl', {hint: 'Small line above the name on the About page'})}</div>
  ${field('Story, first paragraph', 'story.0', {area: true, hint: 'Opening text of the page. Put *stars* around a word to make it copper, like *astrum*.'})}
  ${field('Story, second paragraph', 'story.1', {area: true})}
  ${field('Short description', 'd', {area: true, rows: 2, hint: 'Used on the About page and as the text when the page is shared'})}
</fieldset>

<fieldset><legend>Price and product</legend>
  <div class="two">${field('Price', 'price', {ph: '$1300 USD', hint: 'Leave empty to show a “Distribution inquiry” button instead'})}${field('Product type', 'kind', {ph: 'Class AB power amplifier', hint: 'Small copper line on the specification page'})}</div>
  ${field('Short product line', 'subtitle', {ph: '4-channel amplifier', hint: 'Under the name on the specification page'})}
</fieldset>

<fieldset><legend>Specifications</legend>
  <p class="hint">Rows of the specification table, in order. A series with at least one row or photo gets the full product page.</p>
  <div class="rows" id="specrows"></div>
  <button class="b small addrow" type="button" id="addspec">+ Add row</button>
  ${field('Note under the table', 'specNote', {area: true, rows: 2})}
</fieldset>

<fieldset><legend>Photos</legend>
  <p class="hint">The first photo opens the gallery. The photo marked <b>Main</b> also appears next to the name at the top of the page. Studio photos look best as PNG with a transparent background. Tick “Keep background” for photos in a car or room.</p>
  <div class="photos" id="photos"></div>
</fieldset>`;
    bind(p, s);
    liveHints = () => {
      const on = s.spec.some(r => r.label || r.value) || s.photos.length > 0;
      $('mode').className = 'pill' + (on ? ' on' : '');
      $('mode').textContent = on ? 'Product page is shown' : 'Shows “details coming soon”';
    };
    liveHints();
    renderSpec(s); renderPhotos(s);
  }

  function renderSpec(s) {
    const box = $('specrows');
    box.innerHTML = s.spec.map((r, i) => `<div class="rowe" data-i="${i}">
  <input type="text" aria-label="Row ${i + 1} name" placeholder="Name, e.g. Output power, 4 Ω" value="${esc(r.label)}" data-k="label">
  <input type="text" aria-label="Row ${i + 1} value" placeholder="Value, e.g. 100 W × 4 channels" value="${esc(r.value)}" data-k="value">
  <span class="tools"><button class="b icon" type="button" data-a="up" aria-label="Move row ${i + 1} up"${i ? '' : ' disabled'}>↑</button><button class="b icon" type="button" data-a="down" aria-label="Move row ${i + 1} down"${i < s.spec.length - 1 ? '' : ' disabled'}>↓</button><button class="b icon danger" type="button" data-a="del" aria-label="Delete row ${i + 1}">✕</button></span>
</div>`).join('') || '<p class="hint">No rows yet.</p>';
    box.oninput = e => { const row = e.target.closest('.rowe'); if (!row) return; s.spec[+row.dataset.i][e.target.dataset.k] = e.target.value; changed(); liveHints(); };
    box.onclick = e => {
      const b = e.target.closest('button[data-a]'); if (!b) return;
      const i = +b.closest('.rowe').dataset.i, a = b.dataset.a;
      if (a === 'del') s.spec.splice(i, 1);
      if (a === 'up' && i > 0) [s.spec[i - 1], s.spec[i]] = [s.spec[i], s.spec[i - 1]];
      if (a === 'down' && i < s.spec.length - 1) [s.spec[i + 1], s.spec[i]] = [s.spec[i], s.spec[i + 1]];
      renderSpec(s); changed(); liveHints();
    };
    $('addspec').onclick = () => { s.spec.push({label: '', value: ''}); renderSpec(s); changed(); box.querySelector('.rowe:last-child input').focus(); };
  }

  function renderPhotos(s) {
    const box = $('photos');
    box.innerHTML = s.photos.map((ph, i) => `<div class="ph${ph.scene ? ' scene' : ''}${s.heroPhoto === ph.src ? ' hero' : ''}" data-i="${i}">
  <div class="img"><img src="${esc(imgUrl(ph.src))}" alt="">${i === 0 ? '<span class="tag">Opens the gallery</span>' : ''}${pending.has('web/' + ph.src) ? '<span class="tag new">New</span>' : ''}</div>
  <div class="body">
    <textarea aria-label="Caption for photo ${i + 1}" placeholder="Caption" data-k="caption">${esc(ph.caption)}</textarea>
    <label><input type="radio" name="hero" data-k="hero"${s.heroPhoto === ph.src ? ' checked' : ''}> Main photo at the top</label>
    <label><input type="checkbox" data-k="scene"${ph.scene ? ' checked' : ''}> Keep background (car or room photo)</label>
    <div class="tools"><span><button class="b icon" type="button" data-a="up" aria-label="Move photo ${i + 1} earlier"${i ? '' : ' disabled'}>←</button> <button class="b icon" type="button" data-a="down" aria-label="Move photo ${i + 1} later"${i < s.photos.length - 1 ? '' : ' disabled'}>→</button></span><button class="b small danger" type="button" data-a="del">Remove</button></div>
  </div>
</div>`).join('') + `<label class="drop" id="drop"><input type="file" id="file" accept="image/png,image/jpeg,image/webp" multiple hidden><span><b>+ Add photos</b><br>Click or drop PNG, JPG or WebP files</span><small class="hint">Resized to ${MAX_SIDE} px and saved as WebP</small></label>`;
    box.oninput = e => { const c = e.target.closest('.ph'); if (!c || e.target.dataset.k !== 'caption') return; s.photos[+c.dataset.i].caption = e.target.value; changed(); };
    box.onchange = e => {
      const c = e.target.closest('.ph'); if (!c) return;
      const ph = s.photos[+c.dataset.i];
      if (e.target.dataset.k === 'scene') { ph.scene = e.target.checked; c.classList.toggle('scene', ph.scene); }
      if (e.target.dataset.k === 'hero') { s.heroPhoto = ph.src; box.querySelectorAll('.ph').forEach(x => x.classList.toggle('hero', x === c)); }
      changed();
    };
    box.onclick = async e => {
      const b = e.target.closest('button[data-a]'); if (!b) return;
      const i = +b.closest('.ph').dataset.i, a = b.dataset.a;
      if (a === 'del') {
        const ok = await ask('Remove this photo?', 'It disappears from the website when you publish. You can add it again later.', 'Remove', 'Keep');
        if (!ok) return;
        const [gone] = s.photos.splice(i, 1);
        if (s.heroPhoto === gone.src) s.heroPhoto = s.photos[0] ? s.photos[0].src : '';
        if (pending.has('web/' + gone.src)) { URL.revokeObjectURL(pending.get('web/' + gone.src).url); pending.delete('web/' + gone.src); }
      }
      if (a === 'up' && i > 0) [s.photos[i - 1], s.photos[i]] = [s.photos[i], s.photos[i - 1]];
      if (a === 'down' && i < s.photos.length - 1) [s.photos[i + 1], s.photos[i]] = [s.photos[i], s.photos[i + 1]];
      renderPhotos(s); changed(); liveHints();
    };
    const drop = $('drop'), file = $('file');
    file.onchange = () => { addFiles(s, [...file.files]); file.value = ''; };
    drop.ondragover = e => { e.preventDefault(); drop.classList.add('over'); };
    drop.ondragleave = () => drop.classList.remove('over');
    drop.ondrop = e => { e.preventDefault(); drop.classList.remove('over'); addFiles(s, [...e.dataTransfer.files].filter(f => /^image\//.test(f.type))); };
  }

  // resize in the browser and encode as WebP (PNG/JPEG where WebP is not available)
  const prepare = async file => {
    let bmp;
    try { bmp = await createImageBitmap(file, {imageOrientation: 'from-image'}); }
    catch (e) { bmp = await createImageBitmap(file); }
    const k = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
    const w = Math.round(bmp.width * k), h = Math.round(bmp.height * k);
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(bmp, 0, 0, w, h);
    const enc = type => new Promise(res => cv.toBlob(res, type, 0.86));
    let blob = await enc('image/webp'), ext = 'webp';
    if (!blob || blob.type !== 'image/webp') { const png = file.type === 'image/png'; blob = await enc(png ? 'image/png' : 'image/jpeg'); ext = png ? 'png' : 'jpg'; }
    return {blob, w, h, ext};
  };
  const slug = n => n.replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'photo';
  async function addFiles(s, files) {
    if (!files.length) return;
    toast(`Preparing ${files.length} photo${files.length > 1 ? 's' : ''}…`);
    for (const f of files) {
      try {
        const {blob, w, h, ext} = await prepare(f);
        const src = `img/${s.k}-${slug(f.name)}-${Date.now().toString(36)}.${ext}`;
        pending.set('web/' + src, {blob, url: URL.createObjectURL(blob), w, h});
        s.photos.push({src, caption: '', scene: false, w, h});
        if (!s.heroPhoto) s.heroPhoto = src;
      } catch (e) { toast(`Could not read ${f.name}`); }
    }
    renderPhotos(s); changed(); liveHints();
  }

  // ---------- distributors ----------
  function renderDistributors() {
    const list = doc.distributors;
    const regions = [...new Set(['Asia', 'Europe', 'Middle East', 'North America', 'South America', 'Africa', 'Oceania', ...list.map(d => d.region)])];
    const p = $('panel');
    p.innerHTML = `
<header><h1>Distributors</h1></header>
<p class="lead">Shown on <a href="distribution.html" target="_blank" rel="noopener">distribution.html</a>, grouped by region in this order.</p>
<fieldset class="dist"><legend>Official distributors</legend>
  <datalist id="regions">${regions.map(r => `<option value="${esc(r)}">`).join('')}</datalist>
  <datalist id="codes">${C.flagCodes.map(c => `<option value="${c}">`).join('')}</datalist>
  <div class="rows" id="drows"></div>
  <button class="b small addrow" type="button" id="adddist">+ Add distributor</button>
  <p class="hint">Country code: two letters (ID, JP, TH, VN, …). Flags are drawn for ${C.flagCodes.join(', ')}; other countries show their code until a flag is added.</p>
</fieldset>`;
    const box = $('drows');
    const paint = () => {
      box.innerHTML = list.map((d, i) => `<div class="rowe" data-i="${i}">
  <input type="text" list="regions" aria-label="Region" placeholder="Region" value="${esc(d.region)}" data-k="region">
  <span class="flagbox">${C.flag(d.code)}<input type="text" list="codes" aria-label="Country code" placeholder="ID" maxlength="2" value="${esc(d.code)}" data-k="code"></span>
  <input type="text" aria-label="Country" placeholder="Country" value="${esc(d.country)}" data-k="country">
  <input type="text" aria-label="Company" placeholder="Company" value="${esc(d.company)}" data-k="company">
  <span class="tools"><button class="b icon" type="button" data-a="up" aria-label="Move up"${i ? '' : ' disabled'}>↑</button><button class="b icon" type="button" data-a="down" aria-label="Move down"${i < list.length - 1 ? '' : ' disabled'}>↓</button><button class="b icon danger" type="button" data-a="del" aria-label="Delete">✕</button></span>
</div>`).join('') || '<p class="hint">No distributors yet.</p>';
    };
    paint();
    box.oninput = e => {
      const row = e.target.closest('.rowe'); if (!row) return;
      const d = list[+row.dataset.i], k = e.target.dataset.k;
      d[k] = k === 'code' ? e.target.value.toUpperCase() : e.target.value;
      if (k === 'code') { e.target.value = d.code; row.querySelector('.flagbox').firstElementChild.outerHTML = C.flag(d.code); }
      changed();
    };
    box.onclick = async e => {
      const b = e.target.closest('button[data-a]'); if (!b) return;
      const i = +b.closest('.rowe').dataset.i, a = b.dataset.a;
      if (a === 'del') {
        const d = list[i];
        if ((d.company || d.country) && !(await ask('Remove this distributor?', `${d.company || d.country} disappears from the website when you publish.`, 'Remove', 'Keep'))) return;
        list.splice(i, 1);
      }
      if (a === 'up' && i > 0) [list[i - 1], list[i]] = [list[i], list[i - 1]];
      if (a === 'down' && i < list.length - 1) [list[i + 1], list[i]] = [list[i], list[i + 1]];
      paint(); changed();
    };
    $('adddist').onclick = () => { list.push({region: 'Asia', code: '', country: '', company: ''}); paint(); changed(); box.querySelector('.rowe:last-child [data-k=code]').focus(); };
  }

  // ---------- contact ----------
  function renderContact() {
    const p = $('panel');
    p.innerHTML = `
<header><h1>Contact</h1></header>
<p class="lead">Shown on <a href="contact.html" target="_blank" rel="noopener">contact.html</a>. Every “Distribution inquiry” and price button opens WhatsApp with this number.</p>
<fieldset><legend>Distribution contact</legend>
  <div class="two">${field('Name', 'person')}${field('WhatsApp number', 'whatsapp', {type: 'tel', ph: '+82 10-2369-1511', hint: 'With the country code'})}</div>
  ${field('Email', 'email', {type: 'email'})}
</fieldset>
<fieldset><legend>Factory</legend>
  ${field('Company', 'company')}
  ${field('Address', 'address', {area: true, rows: 2, hint: 'Opens in Google Maps from the website'})}
</fieldset>`;
    bind(p, doc.contact);
  }

  // ---------- checks before publishing ----------
  const problems = () => {
    const out = [];
    doc.series.forEach(s => {
      (s.spec || []).forEach((r, i) => { if (!r.label && r.value) out.push(`${s.name}: specification row ${i + 1} has a value but no name`); });
      if (!(s.story || []).some(Boolean)) out.push(`${s.name}: the story is empty`);
    });
    doc.distributors.forEach((d, i) => { if (!d.country || !d.company) out.push(`Distributor ${i + 1}: country and company are both needed`); });
    if (!/\d{6,}/.test(String(doc.contact.whatsapp).replace(/\D/g, ''))) out.push('Contact: the WhatsApp number looks incomplete');
    if (doc.contact.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(doc.contact.email)) out.push('Contact: the email address looks wrong');
    return out;
  };
  const summary = () => {
    const out = [];
    doc.series.forEach(s => {
      const b = base.series.find(x => x.k === s.k);
      if (!same(s, b)) {
        const parts = [];
        ['mean', 'lvl', 'd', 'price', 'kind', 'subtitle', 'specNote'].forEach(k => { if ((s[k] || '') !== (b[k] || '')) parts.push({mean: 'meaning', lvl: 'series label', d: 'short description', price: 'price', kind: 'product type', subtitle: 'product line', specNote: 'specification note'}[k]); });
        if (!same(s.story, b.story)) parts.push('story');
        if (!same(s.spec, b.spec)) parts.push('specifications');
        if (!same(s.photos, b.photos) || s.heroPhoto !== b.heroPhoto) parts.push('photos');
        out.push(`${s.name}: ${parts.join(', ') || 'changes'}`);
      }
    });
    if (!same(doc.distributors, base.distributors)) out.push('Distributors');
    if (!same(doc.contact, base.contact)) out.push('Contact');
    if (pending.size) out.push(`${pending.size} new photo${pending.size > 1 ? 's' : ''} to upload`);
    return out;
  };

  // ---------- access code settings (this device) ----------
  function renderAccess() {
    const lock = loadLock(), p = $('panel');
    p.innerHTML = `<header><div><h1>Access code</h1></div></header>
<p class="lead">Set an access code for this device. Next time, sign in with the code alone: the GitHub token stays locked in this browser, encrypted with the code, and is never sent anywhere.</p>
<fieldset><legend>On this device</legend><p>${lock ? `An access code is set${lock.set ? ` since ${esc(new Date(lock.set).toLocaleString())}` : ''}.` : 'No access code yet. This device signs in with the GitHub token.'}</p></fieldset>
<fieldset><legend>${lock ? 'Change the access code' : 'Set an access code'}</legend>
  <form id="acform">
  <div class="two">
    <label class="f"><span>New access code</span><input id="ac1" type="password" autocomplete="new-password" spellcheck="false"><small>At least 6 characters. Letters, numbers or both.</small></label>
    <label class="f"><span>Repeat the code</span><input id="ac2" type="password" autocomplete="new-password" spellcheck="false"></label>
  </div>
  <label class="chk"><input type="checkbox" id="acshow"> Show the code</label>
  <p class="err" id="acerr" role="alert"></p>
  <div class="row"><button class="b solid" type="submit">Save access code</button>${lock ? ' <button class="b" type="button" id="acdel">Remove access code</button>' : ''}</div>
  </form>
</fieldset>
<fieldset><legend>Good to know</legend><ul class="notes">
  <li>Each device has its own code. On another computer or phone, sign in once with the token, then set a code there.</li>
  <li>Forgot the code? Choose "Sign in with a GitHub token" on the sign-in screen and set a new code.</li>
  <li>The code works until the GitHub token expires. Then sign in with a new token and set the code again.</li>
</ul></fieldset>`;
    $('acshow').onchange = () => { $('ac1').type = $('ac2').type = $('acshow').checked ? 'text' : 'password'; };
    $('acform').onsubmit = async e => {
      e.preventDefault();
      const c1 = $('ac1').value, c2 = $('ac2').value, err = $('acerr');
      if (!strongCode(c1)) { err.textContent = 'Use at least 6 characters.'; return; }
      if (c1 !== c2) { err.textContent = 'The two codes are not the same.'; return; }
      err.textContent = 'Saving…';
      try {
        localStorage.setItem(LOCK_KEY, JSON.stringify(await sealToken(token, c1)));
        localStorage.removeItem(TOKEN_KEY); sessionStorage.setItem(TOKEN_KEY, token);   // only the locked copy is kept
        toast('Access code saved. Next time, sign in with the code.');
        renderAccess();
      } catch (x) { err.textContent = `Could not save: ${x.message}`; }
    };
    if (lock) $('acdel').onclick = async () => {
      if (!(await ask('Remove the access code?', 'This device will sign in with the GitHub token again.', 'Remove', 'Keep it'))) return;
      localStorage.removeItem(LOCK_KEY); localStorage.setItem(TOKEN_KEY, token);
      toast('Access code removed.'); renderAccess();
    };
  }

  // ---------- publish: one commit with content.js and the new photos ----------
  async function publish(message) {
    // someone else may have published meanwhile
    const remote = await loadRemote();
    if (baseSha && remote.sha !== baseSha) {
      const go = await ask('The website changed meanwhile', 'Someone published other changes since you opened the editor. Publishing now replaces them with your version.', 'Publish my version', 'Cancel');
      if (!go) throw Object.assign(new Error('Cancelled'), {quiet: true});
    }
    // only photos still used are uploaded
    const used = new Set(doc.series.flatMap(s => (s.photos || []).map(p => 'web/' + p.src)));
    const files = [];
    for (const [path, p] of pending) if (used.has(path)) files.push({path, b64: await blob64(p.blob)});
    const cfile = {path: CONTENT_PATH, b64: b64(serialize(doc))};
    files.push(cfile);
    const newCommit = await commitFiles(files, message);
    pending.forEach((p, path) => recent.set(path, p.url)); pending.clear();
    base = clone(doc); baseSha = cfile.sha;
    localStorage.removeItem(DRAFT_KEY);
    return newCommit;
  }

  $('publishbtn').onclick = () => {
    if (!token) { showGate(); return; }
    const d = $('pubdlg'), probs = problems(), sum = summary();
    $('pubbody').innerHTML = `<p>These changes go live on the website:</p><ul>${sum.map(x => `<li>${esc(x)}</li>`).join('')}</ul>${probs.length ? `<p class="err">Please fix first:</p><ul>${probs.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}`;
    const names = sum.filter(x => !/new photo/.test(x)).map(x => x.split(':')[0]);
    $('pubmsg').value = `Editor: update ${names.join(', ') || 'photos'}`;
    $('puberr').textContent = '';
    $('pubgo').disabled = probs.length > 0; $('pubgo').innerHTML = 'Publish to the website';
    d.showModal();
  };
  $('pubcancel').onclick = () => $('pubdlg').close();
  $('pubgo').onclick = async () => {
    const b = $('pubgo'); b.disabled = true; b.innerHTML = '<span class="spin"></span> Publishing…';
    try {
      await publish($('pubmsg').value.trim() || 'Update content from the editor');
      $('pubbody').innerHTML = `<p class="done">Published. The website updates in about 1–2 minutes.</p><p><a href="${SITE}${['distributors', 'contact'].includes(section) ? (section === 'contact' ? 'contact' : 'distribution') : section}.html" target="_blank" rel="noopener">Open the website</a></p>`;
      b.hidden = true; $('pubcancel').textContent = 'Close';
      $('pubcancel').onclick = () => { $('pubdlg').close(); b.hidden = false; $('pubcancel').textContent = 'Cancel'; $('pubcancel').onclick = () => $('pubdlg').close(); };
      go(section);
    } catch (e) {
      b.disabled = false; b.innerHTML = 'Publish to the website';
      if (!e.quiet) $('puberr').textContent = e.status === 401 || e.status === 403 ? 'GitHub refused the change. Check that the token has Contents: Read and write on the caelum repository.' : `Publishing failed: ${e.message}`;
    }
  };

  // ---------- preview: the draft, with new photos inlined, in localStorage ----------
  $('previewbtn').onclick = async () => {
    const page = section === 'distributors' ? 'distribution' : section === 'contact' ? 'contact' : section;
    const copy = clone(doc);
    let inlined = true;
    for (const s of copy.series) for (const p of s.photos || []) {
      const pend = pending.get('web/' + p.src);
      if (pend) { const url = await blobUrl64(pend.blob); if (s.heroPhoto === p.src) s.heroPhoto = url; p.src = url; }
    }
    try { localStorage.setItem('caelum-preview', JSON.stringify(copy)); }
    catch (e) {
      inlined = false;
      const lean = clone(doc); lean.series.forEach(s => { s.photos = (s.photos || []).filter(p => !pending.has('web/' + p.src)); if (pending.has('web/' + s.heroPhoto)) s.heroPhoto = ''; });
      localStorage.setItem('caelum-preview', JSON.stringify(lean));
    }
    window.open(`${page}.html?preview`, '_blank', 'noopener');
    if (!inlined) toast('The new photos are too large to preview; they will appear after publishing.');
  };

  // ---------- sign in / out ----------
  function showGate(msg) {
    $('main').hidden = true; $('gate').hidden = false;
    const lock = loadLock();
    $('codeform').hidden = !lock;
    $('tokenbox').open = !lock;
    if (msg) (lock ? $('codeerr') : $('signerr')).textContent = msg;
    (lock ? $('code') : $('token')).focus();
  }
  async function start(content, sha) {
    base = clone(content); baseSha = sha; doc = clone(content);
    await restoreDraft();
    $('gate').hidden = true; $('main').hidden = false;
    renderSide(); go(doc.series.some(s => s.k === section) || ['distributors', 'contact'].includes(section) || (section === 'access' && token) ? section : doc.series[0].k);
  }
  $('side').addEventListener('click', e => { const b = e.target.closest('button[data-s]'); if (b) go(b.dataset.s); });
  // check a token and open the editor with it
  async function enter(t, keep) {
    token = t;
    try {
      const me = await gh('/user');
      const repo = await gh(repoPath);
      if (!repo.permissions || !repo.permissions.push) throw Object.assign(new Error('This account cannot publish to the caelum repository.'), {status: 403});
      const remote = await loadRemote();
      user = me.login;
      keep(t);
      await start(remote.content, remote.sha);
    } catch (err) { token = ''; throw err; }
  }
  $('signin').onsubmit = async e => {
    e.preventDefault();
    const t = $('token').value.trim(); if (!t) return;
    $('signerr').textContent = 'Signing in…';
    const remember = $('remember').checked;
    try {
      await enter(t, tok => {
        localStorage.removeItem(TOKEN_KEY); sessionStorage.removeItem(TOKEN_KEY);
        if (remember && !loadLock()) localStorage.setItem(TOKEN_KEY, tok); else sessionStorage.setItem(TOKEN_KEY, tok);
      });
      $('token').value = ''; $('signerr').textContent = '';
      if (loadLock()) toast('Signed in. Set a new access code under Editor → Access code if you forgot the old one.');
    } catch (err) { $('signerr').textContent = err.status === 401 ? 'GitHub did not accept this token.' : err.status === 404 ? 'This token cannot see the caelum repository. Give it access to caelum.' : (err.message || 'Could not sign in.'); }
  };
  let misses = 0;
  $('codeform').onsubmit = async e => {
    e.preventDefault();
    const code = $('code').value, err = $('codeerr'), b = $('codeform').querySelector('button[type=submit]'), lock = loadLock();
    if (!code || !lock) return;
    b.disabled = true; err.textContent = 'Checking the code…';
    let t;
    try { t = await openToken(lock, code); }
    catch (x) {
      misses++;
      const wait = misses > 2 ? Math.min(30, 2 ** (misses - 2)) : 0;   // slows down repeated guesses
      err.textContent = wait ? `Wrong access code. Try again in ${wait} s.` : 'Wrong access code.';
      setTimeout(() => { b.disabled = false; if (wait) err.textContent = 'Wrong access code.'; }, wait * 1000);
      $('code').select(); return;
    }
    misses = 0;
    try { await enter(t, tok => sessionStorage.setItem(TOKEN_KEY, tok)); $('code').value = ''; err.textContent = ''; }
    catch (x) { err.textContent = x.status === 401 ? 'The code is right, but the GitHub token behind it has expired. Sign in with a new token, then set the code again.' : x.status === 404 || x.status === 403 ? 'The code is right, but its token can no longer publish to the caelum repository.' : (x.message || 'Could not sign in.'); }
    b.disabled = false;
  };
  $('offline').onclick = () => start(window.CAELUM_CONTENT, '');
  $('accountbtn').onclick = async () => {
    if (!token) { showGate(); return; }
    if (dirty() && !(await ask('Sign out?', 'Your unpublished changes stay saved in this browser.', 'Sign out', 'Stay'))) return;
    localStorage.removeItem(TOKEN_KEY); sessionStorage.removeItem(TOKEN_KEY);   // an access code stays set
    token = ''; user = ''; paintStatus(); if (section === 'access') section = doc.series[0].k; showGate();
  };
  window.addEventListener('beforeunload', e => { if (pending.size) { e.preventDefault(); e.returnValue = ''; } });

  // ---------- boot ----------
  (async () => {
    const saved = localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
    paintStatus();
    if (!saved) { showGate(); return; }
    token = saved;
    try {
      user = (await gh('/user')).login;
      const remote = await loadRemote();
      await start(remote.content, remote.sha);
    } catch (e) {
      token = '';
      showGate(e.status === 401 ? 'Your saved sign-in has expired. Sign in again.' : 'Could not reach GitHub. Try again, or look around without signing in.');
    }
  })();
})();
