// Shared data and the layout picker for every CAELUM layout preview page.
window.CAELUM = {
  tiers: [
    {k: 'astrum', n: 1, name: 'Astrum', mean: 'Bintang', lvl: 'Seri 1, titik awal', d: 'Titik cahaya pertama yang terlihat di langit. Astrum adalah pintu masuk ke CAELUM: amplifier empat kanal dengan panel depan ringkas.'},
    {k: 'aurora', n: 2, name: 'Aurora', mean: 'Cahaya fajar', lvl: 'Seri 2', d: 'Cahaya yang menyapu langit setelah bintang. Aurora adalah langkah naik pertama dari Astrum.'},
    {k: 'nox', n: 3, name: 'Nox', mean: 'Malam', lvl: 'Seri 3', d: 'Saat langit hening dan terasa luas. Nox untuk sistem yang mengejar latar tenang dan panggung suara yang lapang.'},
    {k: 'umbra', n: 4, name: 'Umbra', mean: 'Bayangan', lvl: 'Seri 4, tertinggi', d: 'Bagian langit yang paling dalam dan paling pekat. Umbra adalah puncak CAELUM, untuk sistem yang menuntut kendali sampai detail terdalam.'}
  ],
  figs: [['4', 'kanal, CH1 sampai CH4'], ['4', 'input RCA berlapis emas'], ['2', 'kontrol LEVEL, satu per pasang kanal'], ['8', 'terminal speaker sekrup, (+) dan (−)']],
  spec: [
    ['Seri', 'Astrum, seri 1 dari 4'],
    ['Kanal', '4, berlabel CH1, CH2, CH3, CH4'],
    ['Input sinyal', '4 × RCA berlapis emas'],
    ['Pengatur gain', '2 × LEVEL (MIN sampai MAX): CH1/CH2 dan CH3/CH4'],
    ['Output speaker', '2 blok terminal sekrup, (+) dan (−) untuk setiap kanal'],
    ['Terminal daya', 'Di sisi samping unit'],
    ['Finishing', 'Tutup hijau gelap, bodi hitam, plakat dan sekrup berwarna emas'],
    ['Pemasangan', 'Braket kaki berlubang di keempat sudut']
  ],
  specNote: 'Disusun dari foto unit. Data daya, impedansi minimum dan dimensi belum dimasukkan di preview ini.',
  shots: [
    {f: 'front', c: 'Panel depan: semua koneksi di satu sisi.'},
    {f: 'angle', c: 'Sudut depan: soket RCA dan terminal berlapis emas.'},
    {f: 'top', c: 'Tampak atas: tutup hijau gelap dengan plakat CAELUM.'},
    {f: 'side-left', c: 'Tampak atas dari sudut, panel depan di ujung kanan.'},
    {f: 'side-right', c: 'Sisi terminal daya, dengan braket pemasangan di kedua ujung.'}
  ],
  // Wire a contact form whose fields carry the ids <prefix>-nama and <prefix>-seri.
  form(formId, okId, prefix) {
    const form = document.getElementById(formId), ok = document.getElementById(okId);
    if (!form) return;
    form.addEventListener('submit', e => {
      e.preventDefault();
      const nama = document.getElementById(prefix + '-nama').value.trim();
      if (!nama) { ok.textContent = 'Isi nama dulu, ya.'; document.getElementById(prefix + '-nama').focus(); return; }
      ok.textContent = `Terima kasih, ${nama}. Ini masih preview, jadi permintaan untuk seri ${document.getElementById(prefix + '-seri').value} belum benar-benar terkirim.`;
    });
  },
  // Play/pause + sound toggle for a muted autoplay film.
  film(videoId, playId, soundId) {
    const v = document.getElementById(videoId), play = document.getElementById(playId), snd = document.getElementById(soundId);
    if (!v) return;
    const sync = () => { if (play) play.textContent = v.paused ? 'Putar' : 'Jeda'; if (snd) snd.textContent = v.muted ? 'Nyalakan suara' : 'Matikan suara'; };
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
    ['index.html', '★', 'Final: sinematik + satu seri satu layar'],
    ['layout-klasik.html', 'A', 'Klasik'],
    ['layout-sinematik.html', 'B', 'Sinematik'],
    ['layout-seri.html', 'C', 'Satu seri satu layar'],
    ['layout-katalog.html', 'D', 'Katalog']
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
  box.innerHTML = `<nav id="lp-list" aria-label="Pilih layout" hidden>${pages.map(p => `<a href="${p[0]}"${p === cur ? ' aria-current="page"' : ''}><b>${p[1]}</b>${p[2]}</a>`).join('')}</nav>
<button type="button" aria-expanded="false" aria-controls="lp-list"><b>${cur[1]}</b>Layout: ${cur[2]}</button>`;
  document.body.appendChild(box);
  const list = box.querySelector('nav'), btn = box.querySelector('button');
  const open = o => { list.hidden = !o; btn.setAttribute('aria-expanded', o); };
  btn.addEventListener('click', e => { e.stopPropagation(); open(list.hidden); });
  document.addEventListener('click', e => { if (!e.target.closest('.lp')) open(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') open(false); });
})();
