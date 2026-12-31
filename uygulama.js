{
const $ = id => document.getElementById(id);
const metinMi = v => typeof v === 'string';
const el = (tag, o = {}, ...c) => { const e = Object.assign(document.createElement(tag), o); e.append(...c); return e; };
const simge = ad => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); s.setAttribute('class', 'i'); u.setAttribute('href', '#i-' + ad); s.append(u); return s; };

/* ---------- Saklama: IndexedDB, yoksa yalnızca bellek ----------
   'pr:<kimlik>' = {id, ad, files, cur, ana, zaman}   'gm:<kimlik>' = sürümler   'ayar' = ayarlar */
let db = null, indirici = null;
const bellek = new Map();
// Bazı tarayıcılar kayıt alanını hiç yanıt vermeden bekletir: her işlem süreyle sınırlı
const sure = (p, ms, ad) => new Promise((r, j) => { const z = setTimeout(() => j(new Error(ad || 'süre doldu')), ms); p.then(v => { clearTimeout(z); r(v); }, e => { clearTimeout(z); j(e); }); });
const dbAc = () => new Promise(r => {
  try {
    // Eski ad bilerek duruyor: değişirse kullanıcıların kayıtlı projeleri görünmez
    const q = indexedDB.open('latex-atolyesi', 1);
    q.onupgradeneeded = () => q.result.createObjectStore('p');
    q.onsuccess = () => { q.result.onclose = () => { db = null; }; r(q.result); };
    q.onerror = () => r(null);
  } catch (e) { r(null); }
});
const islem = (mod, f, ms = 8000) => sure(new Promise((r, j) => { try { const t = db.transaction('p', mod), q = f(t.objectStore('p')); t.oncomplete = () => r(q.result); t.onerror = t.onabort = () => j(t.error); } catch (e) { j(e); } }), ms);
const oku = k => db ? islem('readonly', s => s.get(k)).catch(() => null) : Promise.resolve(bellek.get(k));
const yaz = (k, v) => { if (/^(pr:|klasorler$|etiketler$)/.test(k)) yedekIste(); return db ? islem('readwrite', s => s.put(v, k)) : Promise.resolve(bellek.set(k, structuredClone(v))); };
const sil = k => db ? islem('readwrite', s => s.delete(k)).catch(() => {}) : Promise.resolve(bellek.delete(k));
const anahtarlar = () => db ? islem('readonly', s => s.getAllKeys()).catch(() => []) : Promise.resolve([...bellek.keys()]);
let proje = { id: '', ad: '', files: {}, cur: '', ana: '', zaman: 0 };
let kayitZ = 0;
async function kaydetHemen() {
  clearTimeout(kayitZ); kayitZ = 0;
  if (!proje.id) return;
  if (degisti) proje.zaman = Date.now(); degisti = false;
  try { await yaz('pr:' + proje.id, { ...proje }); }
  catch (e) { durum('Bu tarayıcıya kaydedilemedi. Kapatmadan önce kodu kopyalayın.', 'hata'); }
}
let degisti = false;
const kaydet = (d = true) => { degisti ||= d; clearTimeout(kayitZ); kayitZ = setTimeout(kaydetHemen, 300); };
addEventListener('pagehide', () => kayitZ && kaydetHemen());
document.addEventListener('visibilitychange', () => document.hidden && kayitZ && kaydetHemen());

/* ---------- Durum çubuğu, sorular, menüler ---------- */
function durum(yazi, tur, oran) {
  $('durumYazi').textContent = yazi; $('durum').className = tur || ''; $('eylem').hidden = true;
  const p = $('ilerleme'); p.hidden = oran === undefined;
  if (oran === null) p.removeAttribute('value'); else if (oran !== undefined) p.value = oran;
}
function eylem(ad, is) { const b = $('eylem'); b.textContent = ad; b.hidden = false; b.onclick = () => { b.hidden = true; is(); }; }
function sor({ baslik, yazi = '', deger, evet = 'Tamam' }) {
  return new Promise(r => {
    const d = $('sorD'), g = $('sorGir'); let y = null;
    $('sorBas').textContent = baslik; $('sorYazi').textContent = yazi; $('sorYazi').hidden = !yazi; $('sorEvet').textContent = evet;
    g.hidden = deger === undefined; g.value = deger ?? '';
    $('sorF').onsubmit = e => { e.preventDefault(); if (!g.hidden && !g.value.trim()) return; y = g.hidden ? true : g.value.trim(); d.close(); };
    d.onclose = () => r(y); d.showModal(); if (!g.hidden) { g.focus(); g.select(); }
  });
}
function menu(baslik, secenek) {
  $('menuBas').textContent = baslik;
  $('menuListe').replaceChildren(...secenek.filter(Boolean).map(([t, f]) => el('button', { textContent: t, onclick: () => { $('menuD').close(); f(); } })), el('button', { textContent: 'Kapat', onclick: () => $('menuD').close() }));
  $('menuD').showModal();
}
for (const b of document.querySelectorAll('[data-kapat]')) b.onclick = () => b.closest('dialog').close();

/* ---------- Ayarlar ---------- */
const kalem = matchMedia('(pointer:fine)').matches;
const ayar = { oto: false, tamam: true, tema: '', boy: kalem ? '14' : '16', pdfw: '', gorunum: '' };
const koyuMu = () => { const t = ayar.gorunum || document.documentElement.dataset.theme; return t ? t === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches; };
function ayarUygula() {
  document.documentElement.style.colorScheme = ayar.gorunum; $('a-gorunum').value = ayar.gorunum;
  for (const b of document.querySelectorAll('.temaBtn')) { b.title = koyuMu() ? 'Açık görünüme geç' : 'Koyu görünüme geç'; b.setAttribute('aria-label', b.title); }
  $('kod').classList.remove('acikTema', 'koyuTema'); if (ayar.tema) $('kod').classList.add(ayar.tema);
  $('ed').style.setProperty('--yazi', ayar.boy + 'px'); if (ayar.pdfw) $('govde').style.setProperty('--pdfw', ayar.pdfw);
  $('a-oto').checked = ayar.oto; $('a-tamam').checked = ayar.tamam; $('a-tema').value = ayar.tema; $('a-boy').value = ayar.boy;
}
const ayarYaz = () => { ayarUygula(); yaz('ayar', { ...ayar }).catch(() => {}); };
$('a-oto').onchange = e => { ayar.oto = e.target.checked; ayarYaz(); };
$('a-tamam').onchange = e => { ayar.tamam = e.target.checked; ayarYaz(); };
$('a-gorunum').onchange = e => { ayar.gorunum = e.target.value; ayarYaz(); };
for (const b of document.querySelectorAll('.temaBtn')) b.onclick = () => { ayar.gorunum = koyuMu() ? 'light' : 'dark'; ayarYaz(); };
$('a-tema').onchange = e => { ayar.tema = e.target.value; ayarYaz(); };
$('a-boy').onchange = e => { ayar.boy = e.target.value; ayarYaz(); };
$('a-ana').onchange = e => { proje.ana = e.target.value; kaydet(); agacCiz(); };
$('ayarBtn').onclick = () => { $('a-ana').replaceChildren(...Object.keys(proje.files).filter(anaMi).map(n => new Option(n, n, false, n === proje.ana))); $('ayarD').showModal(); };

/* ---------- Projeler sayfası ---------- */
let sablonlar = [];
const kimlik = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const oncesi = t => { const d = (Date.now() - t) / 6e4; return d < 1 ? 'az önce' : d < 60 ? Math.floor(d) + ' dakika önce' : d < 1440 ? Math.floor(d / 60) + ' saat önce' : d < 43200 ? Math.floor(d / 1440) + ' gün önce' : d < 525600 ? Math.floor(d / 43200) + ' ay önce' : Math.floor(d / 525600) + ' yıl önce'; };
const zamanYaz = t => new Date(t).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
async function projeListe() { const r = []; for (const k of await anahtarlar()) if (String(k).startsWith('pr:')) { const p = await oku(k); if (p?.files) r.push(p); } return r.sort((a, b) => b.zaman - a.zaman); }
async function evAc() {
  if (calisiyor) iptal?.();
  if (kayitZ) await kaydetHemen();
  proje = { id: '', files: {}, cur: '', ana: '' }; $('atolye').hidden = true; $('ev').hidden = false; await gorunumAc('projeler');
}
let gorunum = 'projeler';
function gorunumAc(g, suz) {
  gorunum = g; if (!suz) etkSuz = ''; acikGrup = ''; secili.clear();
  for (const b of $('evnav').children) b.dataset.g === g && !etkSuz ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
  $('galeri').classList.toggle('tam', g === 'sablonlar'); $('galeri').hidden = $('sabUst').hidden = g === 'cop'; $('sabBas').textContent = g === 'sablonlar' ? 'Şablonlar' : 'Şablonla başla';
  $('projeBolum').hidden = g === 'sablonlar'; $('listeBaslik').textContent = g === 'cop' ? 'Çöp kutusu' : etkSuz === 'yok' ? 'Etiketsiz projeler' : etiketler.find(e => e.id === etkSuz)?.ad || 'Projeler'; $('evana').scrollTop = 0;
  return projeCiz();
}
for (const b of $('evnav').children) b.onclick = () => gorunumAc(b.dataset.g);
const kopyala = async p => { await projeKur(p.ad + ' (kopya)', { ...p.files }, p.ana || p.cur, { klasor: p.klasor, klasorler: p.klasorler }); projeCiz(); };
const copeAt = async (p, at) => { await yaz('pr:' + p.id, { ...p, cop: at }); projeCiz(); };
/* Etiketler: 'etiketler' = [{id, ad, renk}], projede p.etiket = [kimlikler] */
const RENK = ['#e5484d', '#f08c2e', '#e0b400', '#30a46c', '#2f9fd0', '#4a7dff', '#a05ce0', '#d957a0', '#8b93a3'];
let etiketler = [], etkSuz = '', sira = { s: 'zaman', y: -1 };
let prKlasor = [], acikGrup = '';
const secili = new Set();
const nokta = e => { const n = el('span', { className: 'nokta' }); n.style.setProperty('--r', RENK.includes(e.renk) ? e.renk : RENK[8]); return n; };
const etkYaz = () => yaz('etiketler', etiketler).catch(() => {});
async function etkOlustur(ad) {
  ad = ad.trim().slice(0, 60); if (!ad) return null; const v = etiketler.find(e => e.ad.toLocaleLowerCase('tr') === ad.toLocaleLowerCase('tr')); if (v) return v;
  const e = { id: kimlik(), ad, renk: RENK[etiketler.length % RENK.length] }; etiketler.push(e); await etkYaz(); return e;
}
function etkCiz(hepsi) {
  const y = async () => { const a = await sor({ baslik: 'Yeni etiketin adı', deger: '', evet: 'Oluştur' }); if (a) { await etkOlustur(a); projeCiz(); } };
  const satir = (id, ad, n, e) => { const d = el('div', { className: 'satir' }, el('button', { onclick: () => { etkSuz = etkSuz === id ? '' : id; gorunumAc('projeler', true); } }, e ? nokta(e) : '', el('span', { textContent: ad }), el('span', { className: 'dim', textContent: n }))); if (etkSuz === id && gorunum === 'projeler') d.setAttribute('aria-current', 'true');
    if (e) { const m = el('button', { className: 'simgeli', onclick: () => menu(e.ad, [
      ['Yeniden adlandır', async () => { const a = await sor({ baslik: 'Etiketin yeni adı', deger: e.ad, evet: 'Kaydet' }); if (a) { e.ad = a.slice(0, 60); await etkYaz(); projeCiz(); } }],
      ['Rengini değiştir', async () => { e.renk = RENK[(RENK.indexOf(e.renk) + 1) % RENK.length]; await etkYaz(); projeCiz(); }],
      ['Etiketi sil', async () => { if (!await sor({ baslik: `“${e.ad}” etiketi silinsin mi?`, yazi: 'Projeler silinmez, yalnızca etiketleri kalkar.', evet: 'Etiketi sil' })) return; etiketler = etiketler.filter(x => x !== e); await etkYaz(); for (const p of await projeListe()) if (p.etiket?.includes(e.id)) await yaz('pr:' + p.id, { ...p, etiket: p.etiket.filter(x => x !== e.id) }); if (etkSuz === e.id) etkSuz = ''; projeCiz(); }],
    ]) }, simge('uc')); m.setAttribute('aria-label', e.ad + ' etiketi seçenekleri'); d.append(m); } return d; };
  const say = f => hepsi.filter(p => !p.cop && f(p)).length, arti = el('button', { className: 'simgeli', title: 'Yeni etiket', onclick: y }, simge('art')); arti.setAttribute('aria-label', 'Yeni etiket');
  $('etkYan').replaceChildren(el('div', { className: 'baslik' }, el('b', { textContent: 'Etiketler' }), arti), ...etiketler.map(e => satir(e.id, e.ad, say(p => p.etiket?.includes(e.id)), e)), etiketler.length ? satir('yok', 'Etiketsiz', say(p => !p.etiket?.length)) : '', el('button', { className: 'yeni', textContent: 'Yeni etiket', onclick: y }));
}
function etiketle(l) {
  const ciz = isa => $('etkSec').replaceChildren(...etiketler.map(e => { const n = l.filter(p => p.etiket?.includes(e.id)).length, k = el('input', { type: 'checkbox', value: e.id, checked: isa.has(e.id) || n === l.length, indeterminate: !isa.has(e.id) && n > 0 && n < l.length }); return el('label', { className: 'kutu' }, k, nokta(e), e.ad); }), etiketler.length ? '' : el('p', { className: 'dim', textContent: 'Henüz etiket yok. Aşağıya adını yazıp ekleyin.' }));
  const kutular = () => [...$('etkSec').querySelectorAll('input')];
  ciz(new Set()); $('etkBas').textContent = l.length === 1 ? l[0].ad : `${l.length} projeyi etiketle`; $('etkYeni').value = '';
  const ekle = async () => { const y = $('etkYeni').value; $('etkYeni').value = ''; const e = await etkOlustur(y); if (!e) return; const a = new Set(kutular().filter(k => k.checked).map(k => k.value)); a.add(e.id); ciz(a); };
  $('etkEkle').onclick = ekle; $('etkYeni').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); ekle(); } };
  $('etiketF').onsubmit = async e => {
    e.preventDefault(); if ($('etkYeni').value.trim()) await ekle(); const k = kutular();
    for (const p of l) { const g = new Set(p.etiket || []); for (const x of k) if (!x.indeterminate) x.checked ? g.add(x.value) : g.delete(x.value); await yaz('pr:' + p.id, { ...p, etiket: [...g] }); }
    $('etiketD').close(); secili.clear(); projeCiz();
  };
  $('etiketD').showModal();
}
const grpYaz = () => yaz('klasorler', prKlasor).catch(() => {});
async function grpOlustur(ad) { ad = ad.trim().slice(0, 60); if (!ad) return null; const v = prKlasor.find(g => g.ad.toLocaleLowerCase('tr') === ad.toLocaleLowerCase('tr')); if (v) return v; const g = { id: kimlik(), ad }; prKlasor.push(g); await grpYaz(); return g; }
function grupAc(id) { acikGrup = id; secili.clear(); $('evana').scrollTop = 0; projeCiz(); }
$('grupYeni').onclick = async () => { const a = await sor({ baslik: 'Yeni klasörün adı', deger: '', evet: 'Oluştur' }); if (a) { await grpOlustur(a); projeCiz(); } };
$('grupGeri').onclick = () => grupAc('');
function grubaTasi(l) {
  const git = async id => { for (const p of l) await yaz('pr:' + p.id, { ...p, klasor: id }); secili.clear(); projeCiz(); };
  menu(l.length === 1 ? `“${l[0].ad}” nereye taşınsın?` : `${l.length} proje nereye taşınsın?`, [l.some(p => p.klasor) && ['Klasör dışına', () => git('')], ...prKlasor.filter(g => l.some(p => p.klasor !== g.id)).map(g => [g.ad, () => git(g.id)]), ['Yeni klasör…', async () => { const a = await sor({ baslik: 'Yeni klasörün adı', deger: '', evet: 'Taşı' }), g = a && await grpOlustur(a); if (g) git(g.id); }]]);
}
function grupSatiri(g, n, hepsi) {
  const m = el('button', { className: 'simgeli', onclick: () => menu(g.ad, [
    ['Aç', () => grupAc(g.id)],
    ['Yeniden adlandır', async () => { const a = await sor({ baslik: 'Klasörün yeni adı', deger: g.ad, evet: 'Kaydet' }); if (a) { g.ad = a.slice(0, 60); await grpYaz(); projeCiz(); } }],
    ['Klasörü sil', async () => { if (n && !await sor({ baslik: `“${g.ad}” klasörü silinsin mi?`, yazi: 'Projeler silinmez, klasörün dışına çıkar.', evet: 'Klasörü sil' })) return; prKlasor = prKlasor.filter(x => x !== g); await grpYaz(); for (const p of hepsi) if (p.klasor === g.id) await yaz('pr:' + p.id, { ...p, klasor: '' }); projeCiz(); }],
  ]) }, simge('uc')); m.setAttribute('aria-label', g.ad + ' klasörü seçenekleri');
  return el('li', { className: 'grup' }, simge('klasor'), el('div', { className: 'orta' }, el('button', { className: 'ad', textContent: g.ad, onclick: () => grupAc(g.id) })), el('span', { className: 'dim', textContent: n + ' proje' }), m);
}
async function kaliciSil(l) {
  if (!await sor({ baslik: l.length === 1 ? `“${l[0].ad}” kalıcı olarak silinsin mi?` : `${l.length} proje kalıcı olarak silinsin mi?`, yazi: 'Projeler ve sürüm geçmişleri bu cihazdan silinir, geri alınamaz.' + (ydAcik() ? ' Gizli depodaki yedekler silinmez.' : ''), evet: 'Kalıcı sil' })) return;
  for (const p of l) { await sil('pr:' + p.id); await sil('gm:' + p.id); } secili.clear(); projeCiz();
}
async function projeCiz() {
  const tum = await projeListe(), cop = gorunum === 'cop', q = $('projeAra').value.toLocaleLowerCase('tr'), hepsi = tum.filter(p => !!p.cop === cop);
  if (!prKlasor.some(g => g.id === acikGrup)) acikGrup = '';
  const duz = !q && !etkSuz && !cop, kok = p => !prKlasor.some(g => g.id === p.klasor); // arama ve etiket bütün klasörlere bakar
  $('grupYeni').hidden = cop || !!acikGrup; $('grupGeri').hidden = !acikGrup; if (!cop && !etkSuz) $('listeBaslik').textContent = prKlasor.find(g => g.id === acikGrup)?.ad || 'Projeler';
  const l = hepsi.filter(p => p.ad.toLocaleLowerCase('tr').includes(q) && (!duz || (acikGrup ? p.klasor === acikGrup : kok(p))) && (cop || !etkSuz || (etkSuz === 'yok' ? !p.etiket?.length : p.etiket?.includes(etkSuz)))), say = p => Object.keys(p.files).length;
  l.sort((a, b) => sira.y * (sira.s === 'ad' ? a.ad.localeCompare(b.ad, 'tr', { numeric: true }) : sira.s === 'dosya' ? say(a) - say(b) : a.zaman - b.zaman));
  for (const i of secili) if (!l.some(p => p.id === i)) secili.delete(i);
  etkCiz(tum);
  for (const b of document.querySelectorAll('#projeBasi [data-s]')) { const k = b.dataset.s; b.textContent = { ad: 'Ad', dosya: 'Dosya', zaman: 'Son değişiklik' }[k] + (sira.s === k ? sira.y < 0 ? ' ↓' : ' ↑' : ''); b.onclick = () => { sira = { s: k, y: sira.s === k ? -sira.y : k === 'ad' ? 1 : -1 }; projeCiz(); }; }
  const topluCiz = () => { const n = secili.size; $('toplu').hidden = !n; $('topluSay').textContent = n + ' seçili'; $('hepsiSec').checked = n > 0 && n === l.length; $('hepsiSec').indeterminate = n > 0 && n < l.length;
    for (const b of $('toplu').querySelectorAll('button')) b.hidden = { etiket: cop, tasi: cop, cop, geri: !cop, sil: !cop, zip: !indirici }[b.dataset.t] || false; };
  const dugme = (t, i, f) => { const b = el('button', { className: 'simgeli hizli', title: t, onclick: f }, simge(i)); b.setAttribute('aria-label', t); return b; };
  const gl = duz && !acikGrup ? [...prKlasor].sort((a, b) => a.ad.localeCompare(b.ad, 'tr', { numeric: true })) : [];
  $('projeler').replaceChildren(...gl.map(g => grupSatiri(g, hepsi.filter(p => p.klasor === g.id).length, tum)), ...l.map(p => {
    const n = say(p), k = el('input', { type: 'checkbox', checked: secili.has(p.id) }); k.setAttribute('aria-label', p.ad + ' projesini seç');
    const ad = cop ? el('span', { className: 'ad', textContent: p.ad }) : el('button', { className: 'ad', textContent: p.ad, onclick: () => projeAc(p.id) });
    const zm = el('time', { className: 'sz', textContent: oncesi(p.zaman), title: zamanYaz(p.zaman) }), et = (p.etiket || []).map(i => etiketler.find(e => e.id === i)).filter(Boolean).map(e => el('span', { className: 'etk' }, nokta(e), e.ad));
    const li = el('li', { className: secili.has(p.id) ? 'sec' : '' }, k, el('div', { className: 'orta' }, ad, ...et, el('small', { textContent: `${oncesi(p.zaman)} · ${n} dosya` })), el('span', { className: 'sg', textContent: n }), zm);
    k.onchange = () => { k.checked ? secili.add(p.id) : secili.delete(p.id); li.classList.toggle('sec', k.checked); topluCiz(); };
    if (cop) li.append(el('button', { textContent: 'Geri al', onclick: () => copeAt(p, false) }), el('button', { textContent: 'Kalıcı sil', onclick: () => kaliciSil([p]) }));
    else {
      const m = el('button', { className: 'simgeli', onclick: () => menu(p.ad, [
        ['Aç', () => projeAc(p.id)],
        ['Etiketle', () => etiketle([p])],
        ['Klasöre taşı', () => grubaTasi([p])],
        ['Yeniden adlandır', async () => { const ad = await sor({ baslik: 'Projenin yeni adı', deger: p.ad, evet: 'Kaydet' }); if (ad) { await yaz('pr:' + p.id, { ...p, ad }); projeCiz(); } }],
        ['Kopyasını oluştur', () => kopyala(p)],
        indirici && ['Zip olarak indir', () => zipIndir(p)],
        ['Çöpe at', () => copeAt(p, true)],
      ]) }, simge('uc')); m.setAttribute('aria-label', p.ad + ' seçenekleri');
      li.append(indirici ? dugme('Zip olarak indir', 'indir', () => zipIndir(p)) : '', m);
    }
    return li;
  }));
  if (!l.length && !gl.length) $('projeler').append(el('li', { className: 'bos dim', textContent: q || etkSuz && !cop ? 'Buna uyan proje yok.' : cop ? 'Çöp kutusu boş.' : acikGrup ? 'Bu klasör boş. Yeni proje açın ya da bir projeyi menüsünden buraya taşıyın.' : 'Henüz proje yok. Aşağıdan bir şablon seçin ya da .tex veya .zip dosyanızı buraya sürükleyin.' }));
  $('hepsiSec').onchange = e => { l.forEach(p => e.target.checked ? secili.add(p.id) : secili.delete(p.id)); projeCiz(); };
  for (const b of $('toplu').querySelectorAll('button')) b.onclick = async () => {
    const sec = l.filter(p => secili.has(p.id)), t = b.dataset.t;
    if (t === 'etiket') return etiketle(sec); if (t === 'tasi') return grubaTasi(sec); if (t === 'sil') return kaliciSil(sec); if (t === 'zip') return sec.length === 1 ? zipIndir(sec[0]) : yedekle(sec, 'texgah-projeler.zip');
    if (t !== 'bos') for (const p of sec) await yaz('pr:' + p.id, { ...p, cop: t === 'cop' }); secili.clear(); projeCiz();
  };
  topluCiz();
  $('yedek').hidden = !indirici || cop || !hepsi.length;
}
async function sablondan(s) {
  if (s.belge) return belgeIndir(s);
  const ad = await sor({ baslik: 'Projenin adı', deger: s.ad, evet: 'Oluştur' }); if (!ad) return;
  if (!s.zip) return projeAc(await projeKur(ad, { [s.dosya]: s.metin }, s.dosya));
  gizliYaz(`${s.ad} indiriliyor…`);
  try { const f = {}; for (const [n, u] of await zipAc(await gizliDosya(s.zip, s.surum))) dosyaKoy(f, n, u); gizliYaz(''); projeAc(await projeKur(ad, f, s.dosya)); }
  catch (e) { gizliYaz(gizliHata(e), true); }
}
/* Gizli depodaki hazır belgeler (Word, PDF formları) proje olmaz, olduğu gibi iner */
async function belgeIndir(s) {
  if (!indirici) return gizliYaz('Bu ortam dosya indiremiyor.', true);
  gizliYaz(`${s.ad} indiriliyor…`);
  try { const u = await gizliDosya(s.belge, s.surum); await indirici.save({ filename: s.belge.split('/').pop(), data: new Blob([u], { type: /\.pdf$/i.test(s.belge) ? 'application/pdf' : 'application/octet-stream' }) }); gizliYaz(`${s.ad} indirildi.`); }
  catch (e) { gizliYaz(gizliHata(e), true); }
}
$('yeniProje').onclick = () => menu('Yeni proje', [...sablonlar.map(s => [s.ad, () => sablondan(s)]), gizliSablon.length && ['Kendi şablonlarım…', () => gorunumAc('sablonlar')], ['Tex veya zip yükle', () => $('zipGir').click()]]);
/* Gizli şablonlar: kullanıcının özel GitHub deposundan kendi anahtarıyla okunur. Bu depoda (texgah) yalnızca uygulama durur.
   Depoda sablonlar.json (liste), onizleme.zip ve sablonlar/*.zip bulunur. Anahtar yalnızca bu cihazda saklanır. */
const GA = 'texgah.gizli', gizli = { sahip: '', depo: 'texgah-veri', anahtar: '' };
let gizliSablon = [], gizliResim = {};
try { Object.assign(gizli, JSON.parse(localStorage.getItem(GA) || '{}')); } catch (e) {}
const gizliYaz = (t, hata) => { for (const i of ['gizliDurum', 'gizliNot']) { $(i).textContent = t; $(i).hidden = !t; $(i).classList.toggle('kotu', !!hata); } };
const gizliHata = e => e.acik ? `“${gizli.depo}” herkese açık bir depo. Şablonlar için özel deponuzu yazın.` : e.durum === 401 ? 'Erişim anahtarı geçersiz ya da süresi dolmuş.' : e.durum === 403 || e.durum === 404 ? 'Depo bulunamadı ya da anahtarın bu depoya erişimi yok.' : e instanceof TypeError ? 'Bağlantı kurulamadı. Daha önce açılmış şablonlar internetsiz de çalışır.' : e.message;
const gizliAl = (yol, ham) => gizliIste(yol && '/contents/' + yol.split('/').map(encodeURIComponent).join('/'), { ham });
async function gizliIste(yol, { ham, govde, m } = {}) {
  const r = await sure(fetch(`https://api.github.com/repos/${encodeURIComponent(gizli.sahip)}/${encodeURIComponent(gizli.depo)}${yol}`, { method: m || 'GET', body: govde && JSON.stringify(govde), cache: 'no-store', headers: { Authorization: 'Bearer ' + gizli.anahtar, Accept: ham ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' } }), govde ? 180000 : 60000, 'GitHub yanıt vermedi.');
  if (!r.ok) throw Object.assign(new Error('GitHub hatası ' + r.status), { durum: r.status, yavas: r.status === 429 || r.status === 403 && (r.headers.has('retry-after') || r.headers.get('x-ratelimit-remaining') === '0') });
  return ham ? new Uint8Array(await sure(r.arrayBuffer(), 120000, 'İndirme yarıda kaldı.')) : r.json();
}
async function gizliDosya(yol, surum) {
  const k = `gz:${yol}:${surum}`, v = await oku(k); if (v) return v;
  const u = await gizliAl(yol, true); yaz(k, u).catch(() => {}); return u;
}
async function gizliGoster(l, zip) {
  for (const u of Object.values(gizliResim)) URL.revokeObjectURL(u); gizliResim = {};
  for (const [n, d] of await zipAc(zip)) gizliResim[n.replace(/\.png$/, '')] = URL.createObjectURL(new Blob([d], { type: 'image/png' }));
  gizliSablon = l; galeriCiz();
}
async function gizliBaglan() {
  if (!gizli.anahtar || !gizli.sahip || !gizli.depo) return;
  const eski = await oku('gz:liste'); if (eski) await gizliGoster(eski.l, eski.zip).catch(() => {});
  try {
    if ((await gizliAl('')).private !== true) throw Object.assign(new Error('açık'), { acik: true });
    const l = JSON.parse(new TextDecoder().decode(await gizliAl('sablonlar.json', true))), zip = await gizliAl('onizleme.zip', true);
    await gizliGoster(l, zip); await yaz('gz:liste', { l, zip }).catch(() => {}); gizliYaz('');
    const kal = new Set(l.map(s => `gz:${s.zip || s.belge}:${s.surum}`)); for (const k of await anahtarlar()) if (/^gz:(sab|belge)/.test(k) && !kal.has(k)) sil(k);
    $('gizliDurum').hidden = false; $('gizliDurum').textContent = `Bağlı: ${gizli.sahip}/${gizli.depo}, ${l.length} şablon.`; ydYaz(); clearTimeout(ydZ); ydZ = 0; yedekIste(1500);
  } catch (e) { gizliYaz(gizliHata(e), true); }
}
const gizliKaydet = () => { try { localStorage.setItem(GA, JSON.stringify(gizli)); } catch (e) {} };
function gizliAyar() { $('g-sahip').value = gizli.sahip; $('g-depo').value = gizli.depo; $('g-anahtar').value = ''; $('g-anahtar').placeholder = gizli.anahtar ? 'Kayıtlı. Değiştirmek için yenisini yapıştırın.' : 'github_pat_…'; $('gizliKes').hidden = !gizli.anahtar; $('g-yedek').checked = gizli.yedek !== false; if (!$('gizliD').open) $('gizliD').showModal(); }
$('gizliBtn').onclick = gizliAyar; $('gizliBtn').hidden = !!window.claude; // Claude içindeki sayfa GitHub'a bağlanamaz
$('gizliF').onsubmit = async e => {
  e.preventDefault(); const a = $('g-anahtar').value.trim(); gizli.sahip = $('g-sahip').value.trim(); gizli.depo = $('g-depo').value.trim(); if (a) gizli.anahtar = a; gizli.yedek = $('g-yedek').checked;
  if (!gizli.sahip || !gizli.depo || !gizli.anahtar) return gizliYaz('Üç alanı da doldurun.', true);
  gizliKaydet(); gizliYaz('Bağlanıyor…'); await gizliBaglan(); if (!$('gizliDurum').classList.contains('kotu')) $('gizliD').close();
};
$('gizliKes').onclick = async () => { gizli.anahtar = ''; gizliKaydet(); for (const k of await anahtarlar()) if (String(k).startsWith('gz:')) await sil(k); gizliSablon = []; galeriCiz(); gizliYaz(''); clearTimeout(ydZ); ydZ = 0; ydYaz(''); $('gizliD').close(); };

/* ---------- Projelerin gizli depoya yedeği ----------
   projeler/<kimlik>/proje.json ve projeler/<kimlik>/dosya/... Değişen her proje ayrı bir commit olur, eski hâlleri depo geçmişinde kalır.
   'yd:durum' = {depo, iz: {<kimlik>: son yedeğin izi}}. İz, git'in dosya özetlerinden çıkar: aynıysa hiçbir şey gönderilmez.
   Depodaki kopya son yedekten beri başka cihazda değiştiyse üstüne yazılmaz. Cihazdaki proje silinince yedeği silinmez. */
let ydZ = 0, ydSurer = false, ydYine = false, ydSon = 0, ydFark = [];
const ydAcik = () => !!(gizli.anahtar && gizli.sahip && gizli.depo && gizli.yedek !== false);
function yedekIste(ms = 45000) { if (ydSurer) { ydYine = true; return; } if (ydAcik() && !ydZ) ydZ = setTimeout(() => yedekGonder(), ms); }
function ydYaz(t, hata) {
  const a = ydAcik(); $('ydSatir').hidden = !a; $('evNot').textContent = a ? 'Projeler bu tarayıcıda saklanır ve gizli deponuza yedeklenir.' : 'Projeler yalnızca bu tarayıcıda saklanır. Tarayıcı verileri silinirse onlar da gider, arada yedek alın.';
  if (t !== undefined) { $('ydYazi').textContent = t; $('ydYazi').classList.toggle('kotu', !!hata); }
  $('ydSimdi').disabled = $('ydGeri').disabled = ydSurer;
}
const ydHata = e => e.salt ? 'Yedeklenemedi: anahtar yalnızca okuyabiliyor. GitHub’da anahtarın Contents iznini “Read and write” yapın.' : e.durum === 429 || e.yavas ? 'GitHub çok fazla istek aldı, yedekleme birazdan sürecek.' : e instanceof TypeError ? 'İnternet yok. Bağlantı gelince yedeklenecek.' : 'Yedeklenemedi: ' + gizliHata(e);
const ydOzet = async u => { const b = new TextEncoder().encode(`blob ${u.length}\0`), t = new Uint8Array(b.length + u.length); t.set(b); t.set(u, b.length); return [...new Uint8Array(await crypto.subtle.digest('SHA-1', t))].map(x => x.toString(16).padStart(2, '0')).join(''); };
const ydIz = l => l.map(d => d.path + '\0' + d.sha).sort().join('\n');
const ydB64 = u => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
async function ydPaket(p) {
  const ikili = Object.keys(p.files).filter(n => !metinMi(p.files[n])).sort();
  const bilgi = { ad: p.ad, ana: p.ana || '', zaman: p.zaman || 0, klasor: prKlasor.find(g => g.id === p.klasor)?.ad || '', etiket: (p.etiket || []).map(i => etiketler.find(e => e.id === i)?.ad).filter(Boolean).sort(), cop: !!p.cop, bosKlasor: [...(p.klasorler || [])].sort(), ikili };
  const l = [{ path: 'proje.json', v: JSON.stringify(bilgi, null, 1) + '\n' }, ...Object.entries(p.files).map(([n, v]) => ({ path: 'dosya/' + n, v }))];
  for (const d of l) { d.u = metinMi(d.v) ? new TextEncoder().encode(d.v) : new Uint8Array(d.v); d.sha = await ydOzet(d.u); }
  return l;
}
async function ydUzak() {
  const d = await gizliIste(''); if (d.private !== true) throw Object.assign(new Error('açık'), { acik: true });
  const ref = '/git/ref/heads/' + d.default_branch, uc = (await gizliIste(ref)).object.sha, agac = (await gizliIste('/git/commits/' + uc)).tree.sha, t = await gizliIste(`/git/trees/${agac}?recursive=1`);
  if (t.truncated) throw new Error('depoda çok fazla dosya var.');
  const pr = {}, var_ = new Set();
  for (const x of t.tree) if (x.type === 'blob') { var_.add(x.sha); const m = /^projeler\/([^/]+)\/(.+)$/s.exec(x.path); if (m) (pr[m[1]] ||= []).push({ path: m[2], sha: x.sha }); }
  return { dal: d.default_branch, uc, agac, pr, var_ };
}
async function ydDurum() { const d = await oku('yd:durum'), depo = gizli.sahip + '/' + gizli.depo; return d?.depo === depo ? d : { depo, iz: {} }; }
const ydGonder = async (yol, govde, m = 'POST') => { try { return await gizliIste(yol, { govde, m }); } catch (e) { if (e.durum === 403 && !e.yavas) e.salt = true; throw e; } };
async function ydProje(p, l, u) {
  const agac = [];
  for (const d of l) {
    const o = { path: d.path, mode: '100644', type: 'blob' };
    if (u.var_.has(d.sha)) o.sha = d.sha; else if (metinMi(d.v) && d.u.length < 2e5) o.content = d.v; else { o.sha = (await ydGonder('/git/blobs', { content: ydB64(d.u), encoding: 'base64' })).sha; u.var_.add(o.sha); }
    agac.push(o);
  }
  const alt = await ydGonder('/git/trees', { tree: agac }), kok = await ydGonder('/git/trees', { base_tree: u.agac, tree: [{ path: 'projeler/' + p.id, mode: '040000', type: 'tree', sha: alt.sha }] });
  const c = await ydGonder('/git/commits', { message: 'Yedek: ' + p.ad, tree: kok.sha, parents: [u.uc] });
  try { await ydGonder('/git/refs/heads/' + u.dal, { sha: c.sha, force: false }, 'PATCH'); } catch (e) { if (e.durum === 409 || e.durum === 422) e.yaris = true; throw e; }
  u.uc = c.sha; u.agac = kok.sha;
}
/* Çakışan projeler ydFark'a girer, zorla = kullanıcının "bu cihazdakini yedekle" dediği kimlik */
async function ydTur(zorla) {
  const u = await ydUzak(), s = await ydDurum(), fark = [], bozuk = []; let n = 0;
  for (const { id } of await projeListe()) {
    const p = await oku('pr:' + id); if (!p?.files) continue;
    const l = await ydPaket(p), iz = ydIz(l), r = u.pr[id] && ydIz(u.pr[id]), e = s.iz[id];
    if (r !== iz) {
      if (r && r !== e && id !== zorla) { fark.push({ id, ad: p.ad, yeni: iz === e }); continue; }
      ydYaz(`Yedekleniyor: ${p.ad}`);
      try { await ydProje(p, l, u); n++; } catch (x) { if (!x.yaris && (x.durum === 422 || x.durum === 413)) { bozuk.push(p.ad); continue; } throw x; }
    }
    if (e !== iz) { s.iz[id] = iz; await yaz('yd:durum', s).catch(() => {}); }
  }
  ydFark = fark; ydSon = Date.now();
  ydYaz(bozuk.length ? `Yedeklenemeyen proje: ${bozuk.join(', ')}. Dosya adlarını ve boyutlarını kontrol edin.` : fark.length ? `Başka cihazda değişmiş, üstüne yazılmadı: ${fark.map(f => f.ad).join(', ')}. “Yedekten al” ile seçin.` : `Projeler gizli depoda yedekli (${zamanYaz(ydSon)}).`, bozuk.length || fark.length);
  return n;
}
async function yedekGonder(zorla) {
  clearTimeout(ydZ); ydZ = 0; if (!ydAcik() || ydSurer) return; ydSurer = true; ydYine = false; ydYaz('Yedek denetleniyor…');
  const is = async () => { for (let i = 0; ; i++) try { return await ydTur(zorla); } catch (e) { if (!e.yaris || i > 2) throw e; } };
  let bek = 45000;
  try { if (kayitZ) await kaydetHemen(); ydYine = false; await (navigator.locks ? navigator.locks.request('texgah-yedek', is) : is()); }
  catch (e) { ydYaz(ydHata(e), true); if (!e.salt && ![401, 404].includes(e.durum) && !e.acik) { ydYine = true; bek = 300000; } }
  ydSurer = false; ydYaz(); if (ydYine) { ydYine = false; yedekIste(bek); }
}
$('ydSimdi').onclick = () => yedekGonder();
addEventListener('online', () => { clearTimeout(ydZ); ydZ = 0; yedekIste(2000); });
document.addEventListener('visibilitychange', () => { if (document.hidden && ydZ) yedekGonder(); });

const ydBlob = sha => gizliIste('/git/blobs/' + sha, { ham: true }), ydCoz = u => new TextDecoder('utf-8', { ignoreBOM: true }).decode(u);
const ydBilgi = async l => { const b = l.find(d => d.path === 'proje.json'); return b ? JSON.parse(ydCoz(await ydBlob(b.sha))) : null; };
async function ydSirayla(l, f, n = 6) { const r = []; let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < l.length) { const k = i++; r[k] = await f(l[k]); } })); return r; }
/* yeniKimlik: çakışmada yedekteki, cihazdakine dokunmadan ayrı bir proje olarak gelir */
async function ydAl(x, yeniKimlik) {
  const files = {}, b = x.b, ikili = new Set(b.ikili || []), l = x.l.filter(d => d.path.startsWith('dosya/'));
  const v = await ydSirayla(l, d => ydBlob(d.sha)); l.forEach((d, i) => { const n = d.path.slice(6); files[n] = ikili.has(n) ? v[i] : ydCoz(v[i]); });
  const et = []; for (const a of b.etiket || []) { const e = await etkOlustur(String(a)); if (e) et.push(e.id); }
  const g = b.klasor ? await grpOlustur(String(b.klasor)) : null, id = yeniKimlik ? kimlik() : x.id;
  // İndirme sürerken cihazdaki değiştiyse üstüne yazma
  const simdi = !yeniKimlik && await oku('pr:' + id); if (simdi && ydIz(await ydPaket(simdi)) !== x.iz) throw new Error('proje bu sırada değişti, yeniden deneyin.');
  await yaz('pr:' + id, { id, ad: String(b.ad || 'Proje') + (yeniKimlik ? ' (yedek)' : ''), files, ana: b.ana || '', cur: b.ana || '', zaman: b.zaman || Date.now(), klasor: g?.id || '', etiket: et, klasorler: b.bosKlasor || [], cop: !!b.cop });
  if (!yeniKimlik) { const s = await ydDurum(); s.iz[id] = ydIz(x.l); await yaz('yd:durum', s); }
}
async function ydGeriAl() {
  if (ydSurer) return; clearTimeout(ydZ); ydZ = 0; ydSurer = true; ydYaz('Yedekler okunuyor…'); let l = [];
  const bitir = (t, h) => { ydSurer = false; ydYaz(t, h); };
  try {
    const u = await ydUzak(), s = await ydDurum();
    for (const [id, a] of Object.entries(u.pr)) { const p = await oku('pr:' + id), iz = p ? ydIz(await ydPaket(p)) : ''; if (iz !== ydIz(a)) l.push({ id, l: a, iz, tur: !p ? 'yok' : iz === s.iz[id] ? 'yeni' : ydIz(a) === s.iz[id] ? 'eski' : 'fark' }); }
    l = l.filter(x => x.tur !== 'eski'); await ydSirayla(l, async x => { x.b = await ydBilgi(x.l); }); l = l.filter(x => x.b).sort((a, b) => (b.b.zaman || 0) - (a.b.zaman || 0));
  } catch (e) { return bitir(ydHata(e).replace('Yedeklenemedi', 'Yedek okunamadı'), true); }
  bitir(l.length ? `Yedekte bu cihazdan farklı ${l.length} proje var.` : 'Yedekteki bütün projeler bu cihazda var.'); if (!l.length) return;
  const al = async (k, yeniKimlik) => { if (ydSurer) return; ydSurer = true; try { for (const x of k) { ydYaz(`Yedekten alınıyor: ${x.b.ad}`); await ydAl(x, yeniKimlik); } bitir(k.length === 1 ? `“${k[0].b.ad}” yedekten alındı.` : `${k.length} proje yedekten alındı.`); } catch (e) { bitir(ydHata(e).replace('Yedeklenemedi', 'Yedekten alınamadı'), true); } projeCiz(); };
  const yok = l.filter(x => x.tur === 'yok');
  menu('Yedekten al', [yok.length > 1 && [`Cihazda olmayan ${yok.length} projenin hepsi`, () => al(yok)], ...l.map(x => [`${x.b.ad} · ${zamanYaz(x.b.zaman)}${x.tur === 'yeni' ? ' (yedekteki daha yeni)' : x.tur === 'fark' ? ' (iki yerde de değişmiş)' : x.b.cop ? ' (çöp kutusunda)' : ''}`,
    () => x.tur !== 'fark' ? al([x]) : menu(`“${x.b.ad}” iki yerde de değişmiş`, [['Yedektekini ayrı proje olarak al', () => al([x], true)], ['Bu cihazdakini yedekle', () => yedekGonder(x.id)]])])]);
}
$('ydGeri').onclick = ydGeriAl;
$('projeAra').oninput = projeCiz;
async function projeKur(ad, files, ana, ek) {
  const id = kimlik(), p = { id, ad, files, cur: ana, ana, zaman: Date.now(), klasor: acikGrup, ...ek };
  try { await yaz('pr:' + id, p); } catch (e) { bellek.set('pr:' + id, p); }
  return id;
}
/* Şablon başlıkları açılıp kapanır, seçim bu cihazda hatırlanır. İlk açılışta yalnızca genel şablonlar açıktır. */
let grAcik = {}; try { grAcik = JSON.parse(localStorage.getItem('texgah.gruplar') || '{}') || {}; } catch (e) {}
function galeriCiz() {
  const kart = s => el('button', { onclick: () => sablondan(s) }, el('img', { src: s.zip || s.belge ? gizliResim[s.id] || '' : `onizleme/${s.id}.png`, alt: '', loading: 'lazy' }), el('b', { textContent: s.ad }), el('small', { textContent: s.aciklama }));
  const gr = [...new Set(gizliSablon.map(s => s.grup))];
  if (!gr.length) return $('galeri').replaceChildren(...sablonlar.map(kart));
  $('galeri').replaceChildren(...[['Genel şablonlar', sablonlar], ...gr.map(g => [g, gizliSablon.filter(s => s.grup === g)])].flatMap(([g, l], i) => {
    const kartlar = l.map(kart), h = el('h3'), b = el('button', {}, el('span', { textContent: g }), el('span', { className: 'dim', textContent: l.length }));
    const ciz = () => { const a = grAcik[g] ?? !i; h.className = a ? '' : 'kapali'; b.setAttribute('aria-expanded', a); for (const k of kartlar) k.hidden = !a; };
    b.onclick = () => { grAcik[g] = !(grAcik[g] ?? !i); try { localStorage.setItem('texgah.gruplar', JSON.stringify(grAcik)); } catch (e) {} ciz(); };
    h.append(b); ciz(); return [h, ...kartlar];
  }));
}
async function projeAc(id) {
  const p = await oku('pr:' + id) || bellek.get('pr:' + id); if (!p) return projeCiz();
  proje = p; $('ev').hidden = true; $('atolye').hidden = false; $('projeAd').textContent = p.ad;
  if (!anaMi(p.ana)) p.ana = Object.keys(p.files).find(anaMi) || '';
  if (!metinMi(p.files[p.cur])) p.cur = p.ana || Object.keys(p.files).find(n => metinMi(p.files[n])) || '';
  if (!p.cur) { p.files['main.tex'] = ''; p.cur = 'main.tex'; }
  pdfTemizle(); dosyaAc(p.cur); $('yan').classList.remove('acik');
  sekmeAc(listeVar(kaynak.value) ? 'liste' : 'kod');
  durum(db ? 'Bu cihazda kayıtlı' : 'Bu tarayıcı kayıt yapmıyor. Kapatmadan önce kodu kopyalayın.', db ? '' : 'hata');
}
$('evBtn').onclick = evAc;
$('projeAd').onclick = async () => { const ad = await sor({ baslik: 'Projenin yeni adı', deger: proje.ad, evet: 'Kaydet' }); if (ad) { proje.ad = ad; $('projeAd').textContent = ad; kaydet(); } };

/* ---------- Sekmeler ve yan bölüm ---------- */
const genis = () => matchMedia('(min-width:900px)').matches;
const SEKME = ['kod', 'liste', 'pdf'];
let sekme = 'kod';
function sekmeAc(ad) {
  if (ad === 'pdf' && genis()) return pdfCizGerekirse();
  sekme = ad; oneriKapat();
  for (const s of SEKME) { $(s).classList.toggle('acik', s === ad); $('sekme-' + s).setAttribute('aria-selected', s === ad); }
  if (ad === 'liste') listeCiz();
  if (ad === 'kod') boya();
  if (ad === 'pdf') pdfCizGerekirse();
}
for (const s of SEKME) $('sekme-' + s).onclick = () => { $('yan').classList.remove('acik'); sekmeAc(s); };
$('yanBtn').onclick = () => { genis() ? $('atolye').classList.toggle('yansiz') : $('yan').classList.toggle('acik'); setTimeout(pdfCizGerekirse); };
const yanKapat = () => { if (!genis()) $('yan').classList.remove('acik'); };
{
  const a = $('ayrac'), g = $('govde');
  const ayarla = px => { const w = g.clientWidth; ayar.pdfw = Math.min(70, Math.max(22, px / w * 100)).toFixed(1) + '%'; g.style.setProperty('--pdfw', ayar.pdfw); };
  a.onpointerdown = e => { a.setPointerCapture(e.pointerId); a.onpointermove = m => ayarla(g.getBoundingClientRect().right - m.clientX); };
  a.onpointerup = a.onpointercancel = () => { a.onpointermove = null; ayarYaz(); pdfCizGerekirse(); };
  a.onkeydown = e => { const y = { ArrowLeft: 30, ArrowRight: -30 }[e.key]; if (y) { e.preventDefault(); ayarla($('pdf').clientWidth + y); ayarYaz(); pdfCizGerekirse(); } };
}

/* ---------- Editör ---------- */
const kaynak = $('kaynak'), renk = $('renk');
let hataliSatir = 0, simdi = 0;
const kac = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const RE = /(\\%)|(%.*)|(\\(?:begin|end)\{[^}]*\}?)|(\$(?:\\.|[^$\\])*\$)|(\\(?:[a-zA-Z@]+\*?|.))|([{}\[\]])/g;
function boya() {
  renk.innerHTML = kaynak.value.split('\n').map((l, i) => {
    let h = '', j = 0;
    for (const m of l.matchAll(RE)) { const [t, , y, o, f, , p] = m; h += `${kac(l.slice(j, m.index))}<span class="${y ? 'y' : o ? 'o' : f ? 'm' : p ? 'p' : 'k'}">${kac(t)}</span>`; j = m.index + t.length; }
    h += kac(l.slice(j));
    return `<div${i + 1 === hataliSatir ? ' class="yanlis"' : ''}>${h || '\u200b'}</div>`;
  }).join(''); simdi = 0; satirIsaretle();
}
function satirIsaretle() {
  if (document.activeElement !== kaynak) return;
  const n = kaynak.value.slice(0, kaynak.selectionStart).split('\n').length;
  if (n !== simdi) { renk.children[simdi - 1]?.classList.remove('simdi'); renk.children[n - 1]?.classList.add('simdi'); simdi = n; }
}
document.addEventListener('selectionchange', satirIsaretle);
/* Geri alma geçmişi: elle yazılanı da liste formunu da kapsar */
let gecmis = [], gelecek = [], sonYazi = 0, otoZ = 0, sayZ = 0;
function yazildi() {
  const eski = proje.files[proje.cur], an = Date.now();
  if (eski !== kaynak.value) { if (an - sonYazi > 700 || !gecmis.length) { gecmis.push(eski); if (gecmis.length > 200) gecmis.shift(); } sonYazi = an; gelecek = []; }
  uygula();
}
function gez(al, ver) {
  if (!al.length) return durum('Başka değişiklik yok.');
  const y = kaynak.value, x = al.pop(); ver.push(y); let i = 0; while (i < x.length && x[i] === y[i]) i++;
  kaynak.value = x; sonYazi = 0; uygula(); listeCiz(); kaynak.focus({ preventScroll: true }); kaynak.setSelectionRange(i, i); secimeGit();
}
function uygula() {
  proje.files[proje.cur] = kaynak.value; hataliSatir = 0; boya(); kaydet();
  clearTimeout(sayZ); sayZ = setTimeout(taslakCiz, 400);
  clearTimeout(otoZ); if (ayar.oto) otoZ = setTimeout(() => calisiyor ? uygulaOto() : derle(true), 2500);
}
const uygulaOto = () => { otoZ = setTimeout(() => calisiyor ? uygulaOto() : derle(true), 1500); };
kaynak.addEventListener('input', () => { yazildi(); oneriAc(); });
const belgeMi = t => metinMi(t) && /^[^%\n]*\\documentclass/m.test(t);
const anaMi = ad => belgeMi(proje.files[ad]);
function dosyaAc(ad) {
  gecmis = []; gelecek = []; proje.cur = ad; if (!anaMi(proje.ana) && anaMi(ad)) proje.ana = ad;
  kaynak.value = proje.files[ad] ?? ''; hataliSatir = 0; $('kaydir').scrollTop = 0;
  boya(); agacCiz(); taslakCiz(); kaydet(false);
  const v = listeVar(kaynak.value); $('sekme-liste').hidden = !v; if (!v && sekme === 'liste') sekmeAc('kod'); else listeCiz();
}
function ekleMetin(t, geri = 0) {
  const a = kaynak.selectionStart, b = kaynak.selectionEnd;
  kaynak.focus({ preventScroll: true }); kaynak.setRangeText(t, a, b, 'end'); yazildi();
  if (geri) { const c = kaynak.selectionEnd - geri; kaynak.setSelectionRange(c, c); }
  secimeGit(true);
}
const SARPAKET = { sout: ['ulem', '\\usepackage[normalem]{ulem}\n'], uwave: ['ulem', '\\usepackage[normalem]{ulem}\n'], uuline: ['ulem', '\\usepackage[normalem]{ulem}\n'] };
SARPAKET.vurgula = SARPAKET.sout;
/* Seçimi bir komutla sarar. Seçim zaten o komutun içindeyse komutu kaldırır. */
function sarIle(on, son) {
  const a = kaynak.selectionStart, b = kaynak.selectionEnd, v = kaynak.value, s = v.slice(a, b); sonYazi = 0;
  if (s && v.slice(a - on.length, a) === on && v.slice(b, b + son.length) === son) { kaynak.setSelectionRange(a - on.length, b + son.length); ekleMetin(s); kaynak.setSelectionRange(a - on.length, b - on.length); return; }
  ekleMetin(on + s + son); const c = a + on.length; kaynak.setSelectionRange(c, c + s.length);
}
function sar(k) {
  sarIle(`\\${k}{`, '}');
  if (SARPAKET[k]) paketEkle(...SARPAKET[k]);
  // soul paketinin \hl komutu içinde renk varken hata verir, bu tanım vermez
  if (k === 'vurgula') { paketEkle('xcolor'); if (!/\\newcommand\{\\vurgula\}/.test(proje.files[proje.ana] || '')) onsozEkle('% \\vurgula{metin}: fosforlu kalem\n\\newcommand{\\vurgula}[1]{\\bgroup\\markoverwith{\\textcolor{yellow}{\\rule[-.6ex]{2pt}{2.6ex}}}\\ULon{#1}}\n'); }
}
$('bicimMenu').onclick = () => {
  const a = kaynak.selectionStart, b = kaynak.selectionEnd, S = f => () => { kaynak.focus({ preventScroll: true }); kaynak.setSelectionRange(a, b); f(); }, alt = (t, l) => [t, () => menu(t, l)];
  const cevre = o => S(() => { const s = kaynak.value.slice(a, b), i = `\\begin{${o}}\n`, e = `\n\\end{${o}}`, x = a && kaynak.value[a - 1] !== '\n' ? '\n' : ''; sonYazi = 0; ekleMetin(x + i + s + e + (kaynak.value[b] === '\n' || b === kaynak.value.length ? '' : '\n')); const c = a + x.length + i.length; kaynak.setSelectionRange(c, c + s.length); });
  menu('Biçim', [
    alt('Yazı rengi', [['Kırmızı', 'red'], ['Mavi', 'blue'], ['Yeşil', 'green!50!black'], ['Turuncu', 'orange'], ['Mor', 'violet'], ['Gri', 'gray']].map(([t, r]) => [t, S(() => { sarIle(`\\textcolor{${r}}{`, '}'); paketEkle('xcolor'); })])),
    alt('Yazı boyutu', [['Çok küçük', 'scriptsize'], ['Küçük', 'small'], ['Büyük', 'large'], ['Daha büyük', 'Large'], ['Çok büyük', 'huge']].map(([t, k]) => [t, S(() => sarIle(`{\\${k} `, '}'))])),
    alt('Hizalama', [['Sola', cevre('flushleft')], ['Ortaya', cevre('center')], ['Sağa', cevre('flushright')]]),
    ['Küçük büyük harf', S(() => sar('textsc'))], ['Dalgalı altı çizili', S(() => sar('uwave'))], ['Çift altı çizili', S(() => sar('uuline'))],
    ['Dipnot', S(() => sar('footnote'))], ['Alıntı', cevre('quote')], ['Kod bloğu', cevre('verbatim')], ['Yeni sayfa', S(() => { kaynak.setSelectionRange(b, b); blok('\\newpage\n'); })],
  ]);
};
function paketEkle(ad, p) {
  // Gereken paket ana belgede yoksa başlangıç bölümüne ekler
  if (!new RegExp('^[^%\\n]*\\\\usepackage(\\[[^\\]]*\\])?\\{[^}]*\\b' + ad + '\\b', 'm').test(proje.files[proje.ana] || '')) onsozEkle(p || `\\usepackage{${ad}}\n`);
}
function onsozEkle(satir) {
  const m = proje.ana, s = proje.files[m], i = s ? s.indexOf('\\begin{document}') : -1; if (i < 0) return;
  const y = s.slice(0, i) + satir + s.slice(i);
  if (m === proje.cur) { const c = kaynak.selectionStart, e = kaynak.selectionEnd, k = x => x >= i ? x + satir.length : x; kaynak.value = y; kaynak.setSelectionRange(k(c), k(e)); yazildi(); } else { proje.files[m] = y; kaydet(); }
}
const blok = (t, geri) => { const c = kaynak.selectionStart, o = kaynak.value[c - 1]; sonYazi = 0; ekleMetin((c && o !== '\n' ? '\n' : '') + t, geri); };
for (const b of document.querySelectorAll('.arac button')) b.addEventListener('pointerdown', e => e.preventDefault());
for (const b of document.querySelectorAll('[data-sar]')) b.onclick = () => sar(b.dataset.sar);
$('baslikSec').onchange = e => { if (e.target.value) sar(e.target.value); e.target.value = ''; };
$('formul').onclick = () => { const s = kaynak.value.slice(kaynak.selectionStart, kaynak.selectionEnd); sonYazi = 0; ekleMetin(`$${s}$`, s ? 0 : 1); };
$('bagEkle').onclick = async () => { const a = kaynak.selectionStart, b = kaynak.selectionEnd, u = await sor({ baslik: 'Bağlantı adresi', deger: 'https://', evet: 'Ekle' }); if (!u) return; kaynak.setSelectionRange(a, b); const s = kaynak.value.slice(a, b); sonYazi = 0; ekleMetin(`\\href{${u.replace(/[%#]/g, '\\$&')}}{${s || 'bağlantı metni'}}`); paketEkle('hyperref'); };
$('maddeEkle').onclick = () => blok('\\begin{itemize}\n  \\item \n\\end{itemize}\n', 15);
$('sayiliEkle').onclick = () => blok('\\begin{enumerate}\n  \\item \n\\end{enumerate}\n', 17);
/* ---------- Tablo düzenleyici ---------- */
let tab = null; // { h: hücreler, z: sütun hizaları, yer: düzenlenen aralık ya da null, imlec }
let tSec = [0, 0];
// $...$ dışındaki özel işaretlerin önüne \ koyar, önceden konmuşsa dokunmaz
const hucreTex = t => t.trim().split(/(\$(?:\\.|[^$\\])+\$)/).map((p, i) => i % 2 ? p : p.replace(/(\\.)|([&%#_$])/g, (m, a, b) => a || '\\' + b)).join('');
function tabloOku(v, c) {
  // İmleci içine alan tabular ortamını bulur
  const b = v.lastIndexOf('\\begin{tabular}', c + 15); if (b < 0) return null;
  const e = v.indexOf('\\end{tabular}', b); if (e < 0 || c > e + 13) return null;
  const g = gruplar(v, b + 15, 1); if (!g) return { hata: 1 };
  const z = g.g[0].replace(/[@!]\{(?:[^{}]|\{[^{}]*\})*\}|\||\s/g, '').match(/[lcr]|p\{[^{}]*\}/g), kalan = g.g[0].replace(/[@!]\{(?:[^{}]|\{[^{}]*\})*\}|\||\s|[lcr]|p\{[^{}]*\}/g, '');
  const ic = v.slice(g.son, e); if (!z || kalan || /\\(begin|multicolumn|multirow|cline|cmidrule|rowcolor|input)\b|(^|[^\\])%/.test(ic)) return { hata: 1 };
  const h = ic.split(/\\\\(?:\[[^\]]*\])?/).map(x => x.replace(/\\(hline|toprule|midrule|bottomrule)\b/g, '').trim()), son = h.pop(); if (son) h.push(son);
  const cel = h.map(x => x.replace(/\\&/g, '\u0001').split('&').map(y => y.replace(/\u0001/g, '\\&').trim())); if (!cel.length || cel.some(x => x.length > z.length)) return { hata: 1 };
  for (const x of cel) while (x.length < z.length) x.push('');
  const cizgi = /\\toprule/.test(ic) ? 'kitap' : /\\hline/.test(ic) ? 'tam' : 'yok', ilk = /\\midrule/.test(ic) || cel[0].every(x => !x || /^\\textbf\{.*\}$/.test(x)) && cel[0].some(Boolean);
  if (ilk) cel[0] = cel[0].map(x => x.replace(/^\\textbf\{(.*)\}$/, '$1'));
  return { h: cel, z, yer: [b, e + 13], cizgi, ilk };
}
function tabloCiz(odak) {
  const T = { l: 'sola', c: 'ortaya', r: 'sağa' }, ilk = $('t-ilk').checked;
  $('tkap').replaceChildren(el('table', {}, el('tr', {}, ...tab.z.map((z, k) => { const b = el('button', { type: 'button', textContent: T[z] || 'sabit genişlik', onclick: () => { tab.z[k] = { l: 'c', c: 'r', r: 'l' }[z] || 'l'; tabloCiz(); } }); b.setAttribute('aria-label', `${k + 1}. sütunun hizası: ${b.textContent}. Değiştir`); return el('th', {}, b); })),
    ...tab.h.map((s, i) => el('tr', { className: ilk && !i ? 'bs' : '' }, ...s.map((x, k) => {
      const g = el('input', { value: x, autocapitalize: 'off', oninput: e => { tab.h[i][k] = e.target.value; }, onfocus: () => { tSec = [i, k]; } });
      g.setAttribute('aria-label', `${i + 1}. satır, ${k + 1}. sütun`);
      g.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); if (i + 1 === tab.h.length) tab.h.push(tab.z.map(() => '')); tabloCiz([i + 1, k]); } };
      g.onpaste = e => {
        const t = e.clipboardData?.getData('text/plain') || ''; if (!/[\t\n]/.test(t.trimEnd())) return; e.preventDefault();
        t.replace(/\r/g, '').replace(/\n+$/, '').split('\n').slice(0, 300).forEach((l, a) => l.split('\t').slice(0, 40).forEach((d, b) => {
          while (tab.h.length <= i + a) tab.h.push(tab.z.map(() => '')); while (tab.z.length <= k + b) { tab.z.push('l'); tab.h.forEach(x => x.push('')); }
          tab.h[i + a][k + b] = hucreTex(d.replace(/\\/g, '')); }));
        tabloCiz([i, k]);
      };
      return el('td', {}, g);
    })))));
  if (odak) { const g = $('tkap').querySelectorAll('tr')[odak[0] + 1]?.children[odak[1]]?.firstChild; g?.focus(); }
}
$('tabloEkle').onclick = () => {
  const c = kaynak.selectionStart, v = tabloOku(kaynak.value, c);
  if (v?.hata) return durum('Bu tabloda birleşik hücre veya özel komut var, kodda düzenleyin.');
  tab = v || { h: Array.from({ length: 3 }, () => ['', '', '']), z: ['l', 'l', 'l'], yer: null }; tab.imlec = c; tab.metin = kaynak.value;
  $('t-cizgi').value = v?.cizgi || 'kitap'; $('t-ilk').checked = v ? v.ilk : true; $('t-baslik').value = ''; $('t-baslikL').hidden = !!v;
  $('tabloBas').textContent = v ? 'Tabloyu düzenle' : 'Tablo ekle'; $('t-tamam').textContent = v ? 'Güncelle' : 'Ekle';
  tSec = [0, 0]; tabloCiz(); $('tabloD').showModal(); tabloCiz([0, 0]);
};
$('t-ilk').onchange = () => tabloCiz();
$('t-satir').onclick = () => { tab.h.splice(tSec[0] + 1, 0, tab.z.map(() => '')); tabloCiz([tSec[0] + 1, tSec[1]]); };
$('t-sutun').onclick = () => { const k = tSec[1] + 1; tab.z.splice(k, 0, 'l'); tab.h.forEach(x => x.splice(k, 0, '')); tabloCiz([tSec[0], k]); };
$('t-satirsil').onclick = () => { if (tab.h.length < 2) return; tab.h.splice(tSec[0], 1); tabloCiz([Math.min(tSec[0], tab.h.length - 1), tSec[1]]); };
$('t-sutunsil').onclick = () => { if (tab.z.length < 2) return; tab.z.splice(tSec[1], 1); tab.h.forEach(x => x.splice(tSec[1], 1)); tabloCiz([tSec[0], Math.min(tSec[1], tab.z.length - 1)]); };
$('tabloF').onsubmit = e => {
  e.preventDefault(); const cz = $('t-cizgi').value, ilk = $('t-ilk').checked, tam = cz === 'tam', kitap = cz === 'kitap', y = tab.yer;
  const a = y ? /[^\n]*$/.exec(tab.metin.slice(0, y[0]))[0].match(/^\s*/)[0] : '  ', S = x => a + '  ' + x + '\n';
  const sat = tab.h.map((x, i) => S(x.map(t => { const m = hucreTex(t); return m && ilk && !i ? `\\textbf{${m}}` : m; }).join(' & ') + ' \\\\') + (tam ? S('\\hline') : kitap && ilk && !i && tab.h.length > 1 ? S('\\midrule') : '')).join('');
  const g = `\\begin{tabular}{${tam ? '|' + tab.z.join('|') + '|' : tab.z.join('')}}\n${tam ? S('\\hline') : kitap ? S('\\toprule') : ''}${sat}${kitap ? S('\\bottomrule') : ''}${a}\\end{tabular}`;
  $('tabloD').close(); sonYazi = 0;
  if (y) { kaynak.setSelectionRange(...y); ekleMetin(g); }
  else { const b = $('t-baslik').value.trim(); kaynak.setSelectionRange(tab.imlec, tab.imlec); blok(`\\begin{table}[htbp]\n  \\centering\n${b ? `  \\caption{${hucreTex(b)}}\n` : ''}  ${g}\n\\end{table}\n`); }
  if (kitap) paketEkle('booktabs'); durum(y ? 'Tablo güncellendi.' : 'Tablo eklendi.');
};
const RESIM = /\.(png|jpe?g|pdf)$/i;
$('resimEkle').onclick = () => {
  const c = kaynak.selectionStart, l = Object.keys(proje.files).filter(n => RESIM.test(n));
  const koy = n => { kaynak.setSelectionRange(c, c); blok(`\\begin{figure}[htbp]\n  \\centering\n  \\includegraphics[width=0.8\\linewidth]{${n}}\n  \\caption{Resim açıklaması}\n\\end{figure}\n`); paketEkle('graphicx'); };
  menu('Resim ekle', [...l.map(n => [n, () => koy(n)]), ['Cihazdan resim seç', () => { resimSonra = koy; $('yukle').click(); }]]);
};
let resimSonra = null;
for (const [et, t, g] of [['\\', '\\'], ['{ }', '{}', 1], ['[ ]', '[]', 1], ['$', '$'], ['&', '&'], ['%', '%'], ['_', '_'], ['^', '^'], ['#', '#'], ['~', '~'], ['\\\\', '\\\\'], ['=', '=']]) {
  const b = el('button', { textContent: et, onclick: () => { ekleMetin(t, g); oneriAc(); } }); b.onpointerdown = e => e.preventDefault(); $('simgeler').append(b);
}
$('geri').onclick = () => gez(gecmis, gelecek);
$('ileri').onclick = () => gez(gelecek, gecmis);
kaynak.addEventListener('keydown', e => {
  if (!$('oneri').hidden) {
    const l = [...$('oneri').children], i = l.findIndex(x => x.ariaSelected === 'true');
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const j = (i + (e.key === 'ArrowDown' ? 1 : -1) + l.length) % l.length; l[i].ariaSelected = 'false'; l[j].ariaSelected = 'true'; l[j].scrollIntoView({ block: 'nearest' }); return; }
    if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey || e.key === 'Tab') { e.preventDefault(); l[i].click(); return; }
    if (e.key === 'Escape') { e.preventDefault(); oneriKapat(); return; }
  }
  if (!(e.ctrlKey || e.metaKey) || e.altKey) return; const k = e.key.toLowerCase(), is = {
    z: () => e.shiftKey ? gez(gelecek, gecmis) : gez(gecmis, gelecek), y: () => gez(gelecek, gecmis), b: () => sar('textbf'), i: () => sar('textit'), u: () => sar('underline'), x: e.shiftKey && (() => sar('sout')),
    f: () => { $('araKutu').hidden = false; $('araMetin').focus(); }, '/': yorumla }[k];
  if (is) { e.preventDefault(); is(); }
});
function yorumla() {
  const v = kaynak.value, a = v.lastIndexOf('\n', kaynak.selectionStart - 1) + 1; let b = v.indexOf('\n', Math.max(kaynak.selectionEnd - 1, a)); if (b < 0) b = v.length;
  const s = v.slice(a, b).split('\n'), hep = s.every(x => /^\s*%/.test(x) || !x.trim()), y = s.map(x => hep ? x.replace(/^(\s*)% ?/, '$1') : '% ' + x).join('\n');
  sonYazi = 0; kaynak.setRangeText(y, a, b, 'select'); yazildi();
}
kaynak.addEventListener('blur', () => setTimeout(oneriKapat, 150));
function satiraGit(n) {
  sekmeAc('kod'); hataliSatir = n; boya();
  const v = kaynak.value.split('\n'), b = v.slice(0, n - 1).join('\n').length + (n > 1 ? 1 : 0);
  kaynak.focus({ preventScroll: true }); kaynak.setSelectionRange(b, b);
  renk.children[n - 1]?.scrollIntoView({ block: 'center' });
}
function secimeGit(yakin) { const n = kaynak.value.slice(0, kaynak.selectionStart).split('\n').length; renk.children[n - 1]?.scrollIntoView({ block: yakin ? 'nearest' : 'center' }); }
$('araBtn').onclick = () => { const k = $('araKutu'); k.hidden = !k.hidden; if (!k.hidden) $('araMetin').focus(); };
function bul() {
  const a = $('araMetin').value; if (!a) return;
  const v = kaynak.value.toLocaleLowerCase('tr'), q = a.toLocaleLowerCase('tr'), es = v.length === kaynak.value.length, m = es ? v : kaynak.value, w = es ? q : a;
  let i = m.indexOf(w, kaynak.selectionEnd); if (i < 0) i = m.indexOf(w);
  if (i < 0) return durum(`“${a}” bulunamadı.`);
  kaynak.focus({ preventScroll: true }); kaynak.setSelectionRange(i, i + a.length); secimeGit();
}
$('bul').onclick = bul;
$('araMetin').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); bul(); } if (e.key === 'Escape') $('araKutu').hidden = true; };
$('degistir').onclick = () => {
  const s = kaynak.value.slice(kaynak.selectionStart, kaynak.selectionEnd);
  if (s && s.toLocaleLowerCase('tr') === $('araMetin').value.toLocaleLowerCase('tr')) ekleMetin($('degMetin').value);
  bul();
};
$('tumu').onclick = () => {
  const a = $('araMetin').value; if (!a) return;
  const p = kaynak.value.split(a);
  if (p.length > 1) { sonYazi = 0; kaynak.value = p.join($('degMetin').value); yazildi(); }
  durum(`${p.length - 1} yer değiştirildi.`);
};
$('kopya').onclick = async () => {
  try { await navigator.clipboard.writeText(kaynak.value); durum('Kod kopyalandı.'); }
  catch (e) { kaynak.focus(); kaynak.select(); durum('Kod seçildi. Cihazınızın Kopyala seçeneğini kullanın.'); }
};

/* ---------- Komut tamamlama ---------- */
const KOMUT = 'section{} subsection{} subsubsection{} chapter{} paragraph{} textbf{} textit{} underline{} sout{} uwave{} textsuperscript{} textsubscript{} emph{} texttt{} textsc{} textcolor{}{} begin{} end{} item label{} ref{} eqref{} pageref{} cite{} footnote{} caption{} includegraphics[width=\\linewidth]{} input{} include{} usepackage{} documentclass{} title{} author{} date{} today maketitle tableofcontents newpage clearpage centering hline toprule midrule bottomrule multicolumn{}{}{} multirow{}{}{} href{}{} url{} frac{}{} sqrt{} sum int lim infty alpha beta gamma delta epsilon theta lambda mu pi sigma phi omega Delta Sigma Omega leq geq neq approx times cdot rightarrow left right quad qquad hspace{} vspace{} hfill vfill noindent newcommand{}{} renewcommand{}{} setlength{}{} large Large LARGE huge Huge small footnotesize bibliography{} bibliographystyle{} bibitem{} urun{}{}{}{}'.split(' ');
const ORTAM = 'document itemize enumerate description table tabular tabularx longtable figure equation equation* align align* center flushleft flushright abstract quote verbatim lstlisting minipage titlepage thebibliography tikzpicture cases matrix pmatrix bmatrix'.split(' ');
const PAKET = 'amsmath amssymb amsthm graphicx xcolor geometry hyperref babel booktabs longtable tabularx multirow array fancyhdr titlesec enumitem ulem soul caption subcaption float wrapfig listings siunitx setspace parskip microtype natbib cleveref url tikz pgfplots multicol lipsum'.split(' ');
let oneriVar = [];
const oneriKapat = () => { $('oneri').hidden = true; };
const tumMetin = () => Object.values(proje.files).filter(metinMi).join('\n');
const topla = re => [...new Set([...tumMetin().matchAll(re)].map(m => m[1]))];
function oneriAc() {
  oneriKapat(); if (!ayar.tamam) return;
  const c = kaynak.selectionStart, once = kaynak.value.slice(kaynak.value.lastIndexOf('\n', c - 1) + 1, c); let m, l;
  if ((m = /\\(begin|end)\{([a-zA-Z*]*)$/.exec(once))) l = ORTAM.map(x => [x, x, m[1]]);
  else if ((m = /\\(ref|eqref|pageref|cref|autoref)\{([^{}]*)$/.exec(once))) l = topla(/\\label\{([^}]+)\}/g).map(x => [x, x]);
  else if ((m = /\\(cite[a-z]*)\*?(?:\[[^\]]*\])?\{(?:[^{}]*,)?([^{},]*)$/.exec(once))) l = [...topla(/\\bibitem(?:\[[^\]]*\])?\{([^}]+)\}/g), ...topla(/@\w+\s*\{\s*([^,\s]+)\s*,/g)].map(x => [x, x]);
  else if ((m = /\\(includegraphics)(?:\[[^\]]*\])?\{([^{}]*)$/.exec(once))) l = Object.keys(proje.files).filter(n => RESIM.test(n)).map(x => [x, x]);
  else if ((m = /\\(input|include)\{([^{}]*)$/.exec(once))) l = Object.keys(proje.files).filter(n => /\.tex$/.test(n) && n !== proje.cur).map(x => [x, x.replace(/\.tex$/, '')]);
  else if ((m = /\\(usepackage)(?:\[[^\]]*\])?\{(?:[^{}]*,)?([^{},]*)$/.exec(once))) l = PAKET.map(x => [x, x]);
  else if ((m = /(\\)([a-zA-Z]+)$/.exec(once)) && !/\\\\[a-zA-Z]*$/.test(once)) l = [...KOMUT, ...topla(/\\newcommand\{\\([a-zA-Z]+)\}/g).filter(x => !KOMUT.some(k => k.startsWith(x)))].map(x => ['\\' + x, x]);
  if (!l) return;
  const q = m[2], ad = x => x[1].match(/^[^{\[]*/)[0];
  l = l.filter(x => m[1] === '\\' ? x[1].startsWith(q) : x[1].toLowerCase().includes(q.toLowerCase())).sort((a, b) => (b[1].startsWith(q) - a[1].startsWith(q)) || (m[1] === '\\' ? ad(a).length - ad(b).length : 0)).slice(0, 8);
  if (!l.length || l.length === 1 && l[0][1] === q) return;
  const o = $('oneri');
  o.replaceChildren(...l.map((x, i) => { const li = el('li', { textContent: x[0] }); li.role = 'option'; li.ariaSelected = i ? 'false' : 'true'; li.onpointerdown = e => e.preventDefault(); li.onclick = () => oneriSec(x, q, m[1]); return li; }));
  o.hidden = false;
  const n = kaynak.value.slice(0, c).split('\n').length, r = document.createRange(), w = document.createTreeWalker(renk.children[n - 1], NodeFilter.SHOW_TEXT); let k = once.length, t;
  while ((t = w.nextNode())) { if (k <= t.length) { r.setStart(t, k); r.collapse(true); break; } k -= t.length; }
  const kd = $('kaydir'), kr = kd.getBoundingClientRect(), b = r.getBoundingClientRect(), alt = b.bottom - kr.top + kd.scrollTop + 3;
  o.style.left = Math.max(4, Math.min(b.left - kr.left, kd.clientWidth - o.offsetWidth - 6)) + 'px';
  o.style.top = (b.bottom + o.offsetHeight + 6 > kr.bottom && b.top - o.offsetHeight > kr.top ? b.top - kr.top + kd.scrollTop - o.offsetHeight - 3 : alt) + 'px';
}
function oneriSec([, t], q, tur) {
  oneriKapat(); const c = kaynak.selectionStart, v = kaynak.value; let ek = t, geri = 0; sonYazi = 0;
  kaynak.setSelectionRange(c - q.length, c);
  if (tur === '\\') { const i = t.indexOf('{}'); if (i >= 0) geri = t.length - i - 1; if (v[c] === '{') { ek = t.match(/^[^{\[]*/)[0]; geri = 0; } }
  else { const kap = v[c] === '}'; if (kap) kaynak.setSelectionRange(c - q.length, c + 1); ek = t + '}'; if (tur === 'begin') { const s = `\n  ${/itemize|enumerate|description/.test(t) ? '\\item ' : ''}`, e = `\n\\end{${t}}`; ek += s + e; geri = e.length; } }
  ekleMetin(ek, geri); if (tur === '\\' && geri) oneriAc();
}

/* ---------- Dosya ağacı ve belge taslağı ---------- */
const adTemiz = s => s.trim().replace(/^[\/.]+/, '').replace(/[^\p{L}\p{N}._\/-]+/gu, '-');
const bosAd = (ad, f = proje.files) => { if (!(ad in f)) return ad; const [, k, u] = /^(.*?)(\.[^.\/]*)?$/.exec(ad); let i = 2; while (`${k}-${i}${u || ''}` in f) i++; return `${k}-${i}${u || ''}`; };
/* Klasörler dosya yollarından çıkar. Boş olanlar proje.klasorler içinde ayrıca tutulur. */
const kapali = new Set(), ustu = ad => ad.includes('/') ? ad.slice(0, ad.lastIndexOf('/')) : '', sonAd = ad => ad.split('/').pop();
const yolTemiz = s => adTemiz(s).split('/').filter(Boolean).join('/');
function klasorler() {
  const r = new Set(), ekle = k => { for (; k; k = ustu(k)) r.add(k); };
  Object.keys(proje.files).forEach(ad => ekle(ustu(ad))); (proje.klasorler || []).forEach(ekle);
  return [...r].sort((a, b) => a.localeCompare(b, 'tr', { numeric: true }));
}
function agacCiz() {
  const kl = klasorler(), dosya = Object.keys(proje.files).sort((a, b) => a.localeCompare(b, 'tr', { numeric: true })), r = [];
  const satir = (ad, ic, derin, is, menuAc, sinif) => {
    const b = el('button', { className: 'd', title: ad, onclick: is }, ...ic), u = el('button', { className: 'simgeli', onclick: menuAc }, simge('uc'));
    b.style.paddingInlineStart = 11 + derin * 16 + 'px'; u.setAttribute('aria-label', ad + ' seçenekleri'); r.push(el('li', { className: sinif }, b, u)); return b;
  };
  const ciz = (k, derin) => {
    for (const a of kl.filter(x => ustu(x) === k)) {
      const kp = kapali.has(proje.id + a);
      satir(a, [simge('klasor'), el('span', { textContent: sonAd(a) })], derin, () => { kp ? kapali.delete(proje.id + a) : kapali.add(proje.id + a); agacCiz(); }, () => klasorMenu(a), kp ? 'klasor kapali' : 'klasor').setAttribute('aria-expanded', !kp);
      if (!kp) ciz(a, derin + 1);
    }
    for (const ad of dosya.filter(x => ustu(x) === k)) {
      const m = metinMi(proje.files[ad]);
      satir(ad, [simge(m ? 'dosya' : 'resim'), el('span', { textContent: sonAd(ad) }), ad === proje.ana ? el('em', { textContent: 'ana' }) : ''], derin, () => { if (m) { dosyaAc(ad); if (sekme === 'pdf') sekmeAc('kod'); yanKapat(); } else onizle(ad); }, () => dosyaMenu(ad), ad === proje.cur ? 'acikdosya' : '');
    }
  };
  ciz('', 0); $('agac').replaceChildren(...r);
}
function dosyaTasi(ad, y) {
  const t = proje.files[ad]; delete proje.files[ad]; proje.files[y] = t; if (proje.ana === ad) proje.ana = y; if (proje.cur === ad) proje.cur = y;
}
const yolUyar = () => durum('Taşındı. Belgede bu dosyaların yolu geçiyorsa (\\input, \\includegraphics) onu da güncelleyin.');
async function klasorEkle(ust = '') {
  let ad = await sor({ baslik: ust ? `${ust} içinde yeni klasör` : 'Yeni klasörün adı', deger: 'bolumler', evet: 'Oluştur' }); ad = ad && yolTemiz(ad); if (!ad) return;
  if (ust) ad = ust + '/' + ad; if (klasorler().includes(ad) || ad in proje.files) return durum(`${ad} zaten var.`, 'hata');
  proje.klasorler = [...(proje.klasorler || []), ad]; for (let k = ustu(ad); k; k = ustu(k)) kapali.delete(proje.id + k); kaydet(); agacCiz(); durum(`${ad} klasörü oluşturuldu.`);
}
function klasorMenu(k) {
  const ic = Object.keys(proje.files).filter(a => a.startsWith(k + '/'));
  menu(k, [
    ['Yeni dosya', () => dosyaEkle(k)],
    ['Yeni alt klasör', () => klasorEkle(k)],
    ['Yeniden adlandır', async () => {
      let y = await sor({ baslik: 'Klasörün yeni adı', deger: k, evet: 'Kaydet' }); y = y && yolTemiz(y); if (!y || y === k) return;
      if (y.startsWith(k + '/') || klasorler().includes(y) || y in proje.files) return durum(`${y} adı kullanılamaz.`, 'hata');
      for (const a of ic) dosyaTasi(a, y + a.slice(k.length));
      proje.klasorler = [...(proje.klasorler || []).map(a => a === k || a.startsWith(k + '/') ? y + a.slice(k.length) : a), y]; kaydet(); agacCiz(); if (ic.length) yolUyar();
    }],
    ['Klasörü sil', async () => {
      if (ic.length && !Object.keys(proje.files).some(a => !ic.includes(a) && metinMi(proje.files[a]))) return durum('Bütün metin dosyaları bu klasörde, silinemez.', 'hata');
      if (ic.length && !await sor({ baslik: `${k} silinsin mi?`, yazi: `İçindeki ${ic.length} dosya da silinir. Geri alınamaz.`, evet: 'Sil' })) return;
      for (const a of ic) delete proje.files[a]; proje.klasorler = (proje.klasorler || []).filter(a => a !== k && !a.startsWith(k + '/'));
      if (!(proje.ana in proje.files)) proje.ana = Object.keys(proje.files).find(anaMi) || '';
      if (!(proje.cur in proje.files)) dosyaAc(proje.ana || Object.keys(proje.files).find(n => metinMi(proje.files[n]))); kaydet(); agacCiz();
    }],
  ]);
}
function dosyaMenu(ad) {
  menu(ad, [
    anaMi(ad) && ad !== proje.ana && ['Ana belge yap', () => { proje.ana = ad; kaydet(); agacCiz(); }],
    ad !== proje.ana && ['Klasöre taşı', () => {
      const git = k => { dosyaTasi(ad, bosAd((k ? k + '/' : '') + sonAd(ad))); if (ustu(ad)) proje.klasorler = [...new Set([...(proje.klasorler || []), ustu(ad)])]; kaydet(); agacCiz(); yolUyar(); };
      menu(`${sonAd(ad)} nereye taşınsın?`, [ustu(ad) && ['Ana klasör', () => git('')], ...klasorler().filter(k => k !== ustu(ad)).map(k => [k, () => git(k)]), ['Yeni klasör…', async () => { let k = await sor({ baslik: 'Yeni klasörün adı', deger: 'bolumler', evet: 'Taşı' }); k = k && yolTemiz(k); if (k) k in proje.files ? durum(`${k} adında bir dosya var.`, 'hata') : git(k); }]]);
    }],
    ['Yeniden adlandır', async () => {
      let y = await sor({ baslik: 'Yeni dosya adı', deger: ad, evet: 'Kaydet' }); y = y && adTemiz(y); if (!y || y === ad) return; y = bosAd(y);
      const t = proje.files[ad]; delete proje.files[ad]; proje.files[y] = t; if (proje.ana === ad) proje.ana = y; if (proje.cur === ad) proje.cur = y; kaydet(); agacCiz();
    }],
    indirici && ['İndir', () => { const m = metinMi(proje.files[ad]); dosyaIndir(ad.split('/').pop() + (m && window.claude?.use && !/\.(txt|csv|md)$/.test(ad) ? '.txt' : ''), m ? proje.files[ad] || ' ' : new Blob([proje.files[ad]]), 'Dosya indirildi.'); }],
    ['Sil', async () => {
      if (metinMi(proje.files[ad]) && Object.values(proje.files).filter(metinMi).length < 2) return durum('Son metin dosyası silinemez.', 'hata');
      if (!await sor({ baslik: `${ad} silinsin mi?`, yazi: 'Geri alınamaz.', evet: 'Sil' })) return;
      delete proje.files[ad]; if (proje.ana === ad) proje.ana = Object.keys(proje.files).find(anaMi) || '';
      if (proje.cur === ad) dosyaAc(proje.ana || Object.keys(proje.files).find(n => metinMi(proje.files[n]))); else { kaydet(); agacCiz(); }
    }],
  ]);
}
let onizU = '';
function onizle(ad) {
  if (!/\.(png|jpe?g|gif|webp)$/i.test(ad)) return dosyaMenu(ad);
  URL.revokeObjectURL(onizU); onizU = URL.createObjectURL(new Blob([proje.files[ad]], { type: 'image/' + (/png$/i.test(ad) ? 'png' : 'jpeg') }));
  $('onizBas').textContent = ad; $('onizImg').src = onizU; $('onizD').showModal();
}
function taslakCiz() {
  const D = { part: 0, chapter: 0, section: 1, subsection: 2, subsubsection: 3 }, r = [];
  kaynak.value.split('\n').forEach((l, i) => { const m = /^[^%]*?\\(part|chapter|section|subsection|subsubsection)\*?(?:\[[^\]]*\])?\{(.*)/.exec(l); if (m && !/\\(new|renew)command|\\title(format|spacing)/.test(l)) { let d = 1, j = 0; for (; j < m[2].length; j++) { if (m[2][j] === '{') d++; if (m[2][j] === '}' && !--d) break; } r.push([D[m[1]], m[2].slice(0, j).replace(/\\[a-zA-Z]+\s?|[{}]/g, ''), i + 1]); } });
  const en = Math.min(...r.map(x => x[0]));
  $('taslak').replaceChildren(...r.map(([d, t, n]) => el('button', { textContent: t || '(boş başlık)', style: `padding-inline-start:${14 + (d - en) * 14}px`, onclick: () => { yanKapat(); satiraGit(n); hataliSatir = 0; boya(); } })));
  if (!r.length) $('taslak').append(el('p', { className: 'yanbas', textContent: 'Bu dosyada bölüm başlığı yok.' }));
  const g = kaynak.value.replace(/(^|[^\\])%.*/g, '$1').replace(/^[\s\S]*\\begin\{document\}/, '').replace(/\\(begin|end|label|ref|cite|includegraphics)(\[[^\]]*\])?\{[^}]*\}|\\[a-zA-Z]+|[^\p{L}\p{N}\s]/gu, ' ');
  $('sayac').textContent = (g.match(/\S+/g) || []).length + ' kelime';
}
async function dosyaEkle(k = '') { let ad = await sor({ baslik: k ? `${k} içinde yeni dosya` : 'Yeni dosyanın adı', deger: 'bolum.tex', evet: 'Oluştur' }); ad = ad && yolTemiz(ad); if (!ad) return; if (!/\.\w+$/.test(ad)) ad += '.tex'; ad = bosAd((k ? k + '/' : '') + ad); proje.files[ad] = ''; kapali.delete(proje.id + k); kaydet(); dosyaAc(ad); yanKapat(); sekmeAc('kod'); }
$('yeniDosya').onclick = () => dosyaEkle(); $('yeniKlasor').onclick = () => klasorEkle();
$('yukleBtn').onclick = () => { resimSonra = null; $('yukle').click(); };
const METIN = /\.(tex|bib|sty|cls|bst|txt|csv|cfg|def|ltx|md|clo|fd|json)$/i;
const dosyaKoy = (f, ad, u) => { f[ad] = METIN.test(ad) ? new TextDecoder().decode(u) : u; };
async function dosyalariAl(liste, f) {
  const yeni = [];
  for (const x of liste) {
    const u = new Uint8Array(await x.arrayBuffer());
    if (/\.zip$/i.test(x.name)) { for (const [n, d] of await zipAc(u)) { const ad = bosAd(adTemiz(n), f); dosyaKoy(f, ad, d); yeni.push(ad); } }
    else { const ad = bosAd(adTemiz(x.name).replace(/\.(tex|bib|sty|cls)\.txt$/i, '.$1'), f); dosyaKoy(f, ad, u); yeni.push(ad); }
  }
  return yeni;
}
async function projeyeEkle(l) {
  try {
    const y = await dosyalariAl(l, proje.files), t = y.find(n => /\.tex$/i.test(n)), r = y.find(n => RESIM.test(n)); if (!y.length) return;
    kaydet(); agacCiz(); durum(y.length === 1 ? `${y[0]} eklendi.` : `${y.length} dosya eklendi.`);
    if (resimSonra && r) resimSonra(r); else if (t) { dosyaAc(t); if (sekme !== 'kod') sekmeAc('kod'); durum(`${y.length} dosya eklendi. Derlenen ana belge: ${proje.ana}`); if (t !== proje.ana && anaMi(t)) eylem('Bunu ana belge yap', () => { proje.ana = t; kaydet(); agacCiz(); durum(`Ana belge: ${t}`); }); }
  } catch (h) { durum(h.message || 'Dosya okunamadı.', 'hata'); }
  resimSonra = null;
}
$('yukle').onchange = async e => { const l = [...e.target.files]; e.target.value = ''; projeyeEkle(l); };

/* ---------- Zip ---------- */
const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = u => { let c = ~0; for (const b of u) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return ~c >>> 0; };
function zipYap(files) {
  const p = [], m = []; let yer = 0; const T = new Date(), gun = (T.getFullYear() - 1980) << 9 | (T.getMonth() + 1) << 5 | T.getDate(), saat = T.getHours() << 11 | T.getMinutes() << 5;
  for (const ad in files) {
    const n = new TextEncoder().encode(ad), d = metinMi(files[ad]) ? new TextEncoder().encode(files[ad]) : files[ad], ortak = [20, 0x800, 0, saat, gun], c = crc(d);
    const h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); ortak.forEach((x, i) => h.setUint16(4 + i * 2, x, true)); h.setUint32(14, c, true); h.setUint32(18, d.length, true); h.setUint32(22, d.length, true); h.setUint16(26, n.length, true);
    const g = new DataView(new ArrayBuffer(46)); g.setUint32(0, 0x02014b50, true); g.setUint16(4, 20, true); ortak.forEach((x, i) => g.setUint16(6 + i * 2, x, true)); g.setUint32(16, c, true); g.setUint32(20, d.length, true); g.setUint32(24, d.length, true); g.setUint16(28, n.length, true); g.setUint32(42, yer, true);
    p.push(h, n, d); m.push(g, n); yer += 30 + n.length + d.length;
  }
  const s = new DataView(new ArrayBuffer(22)), k = Object.keys(files).length, b = m.reduce((a, x) => a + x.byteLength, 0); s.setUint32(0, 0x06054b50, true); s.setUint16(8, k, true); s.setUint16(10, k, true); s.setUint32(12, b, true); s.setUint32(16, yer, true);
  return new Blob([...p, ...m, s], { type: 'application/zip' });
}
async function zipAc(u) {
  const v = new DataView(u.buffer, u.byteOffset, u.length), hata = () => new Error('Zip dosyası açılamadı.'); let e = u.length - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw hata();
  let y = v.getUint32(e + 16, true), r = [], top = 0; const n = v.getUint16(e + 10, true); if (n > 3000) throw new Error('Zip içinde çok fazla dosya var.');
  for (let i = 0; i < n; i++) {
    if (y + 46 > u.length || v.getUint32(y, true) !== 0x02014b50) throw hata();
    const yon = v.getUint16(y + 10, true), b = v.getUint32(y + 20, true), son = v.getUint32(y + 24, true), al = v.getUint16(y + 28, true), yer = v.getUint32(y + 42, true), ad = new TextDecoder().decode(u.subarray(y + 46, y + 46 + al));
    y += 46 + al + v.getUint16(y + 30, true) + v.getUint16(y + 32, true);
    if (ad.endsWith('/') || /(^|\/)(__MACOSX|\.)/.test(ad)) continue;
    if ((top += son) > 400e6) throw new Error('Zip çok büyük (en çok 400 MB).');
    const bas = yer + 30 + v.getUint16(yer + 26, true) + v.getUint16(yer + 28, true), d = u.slice(bas, bas + b);
    if (yon !== 0 && yon !== 8) throw hata();
    r.push([ad, yon ? new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()) : d]);
  }
  const k = r[0]?.[0].split('/')[0] + '/'; return r.length && r.every(x => x[0].startsWith(k)) ? r.map(([a, d]) => [a.slice(k.length), d]) : r;
}
const zipIndir = p => dosyaIndir(adTemiz(p.ad).replace(/\//g, '-') + '.zip', zipYap(p.files), 'Zip indirildi.');
$('zipAl').onclick = () => $('zipGir').click();
const adKisalt = n => n.replace(/^.*\//, '').replace(/\.zip$/i, '').replace(/\.txt$/i, '').replace(/\.tex$/i, '');
const zipMi = n => /\.zip$/i.test(n);
/* Her zip ayrı projedir. İçinde yalnızca zip'ler olan dosya (Overleaf'in toplu indirmesi) da açılır. */
async function projeYukle(l) {
  if (!l.length) return; durum('');
  const acilan = [], olmayan = [];
  const kur = async (ad, girdi) => {
    const f = {}; for (const [n, d] of girdi) { const y = bosAd(adTemiz(n).replace(/\.(tex|bib|sty|cls)\.txt$/i, '.$1'), f); dosyaKoy(f, y, d); }
    if (metinMi(f['atolye-yedek.json'])) {
      for (const p of JSON.parse(f['atolye-yedek.json']).projeler) {
        const k = p.klasor + '/', d = Object.fromEntries(Object.entries(f).filter(([a]) => a.startsWith(k)).map(([a, v]) => [a.slice(k.length), v])); if (!Object.values(d).some(metinMi)) continue;
        const e = []; for (const a of p.etiket || []) { const x = await etkOlustur(String(a)); if (x) e.push(x.id); }
        const gr = p.grup && await grpOlustur(String(p.grup));
        acilan.push(await projeKur(String(p.ad), d, String(p.ana || ''), { etiket: e, klasor: gr?.id || acikGrup, klasorler: Array.isArray(p.bosKlasor) ? p.bosKlasor.map(x => yolTemiz(String(x))).filter(Boolean) : [], ...(p.zaman > 0 ? { zaman: +p.zaman } : {}) }));
      } return;
    }
    const y = Object.keys(f), ana = [y.find(n => /(^|\/)main\.tex$/.test(n) && belgeMi(f[n])), y.find(n => !n.includes('/') && belgeMi(f[n])), y.find(n => belgeMi(f[n]))].find(Boolean);
    if (!ana) { olmayan.push(`${ad}: \\documentclass içeren .tex yok`); return; }
    acilan.push(await projeKur(ad, f, ana));
  };
  const tek = [];
  for (const x of l) try {
    const u = new Uint8Array(await x.arrayBuffer()); if (!zipMi(x.name)) { tek.push([x.name, u]); continue; }
    const g = await zipAc(u);
    if (g.length && g.every(([n]) => zipMi(n))) for (const [n, d] of g) { try { await kur(adKisalt(n), await zipAc(d)); } catch (h) { olmayan.push(`${adKisalt(n)}: ${h.message}`); } }
    else await kur(adKisalt(x.name), g);
  } catch (h) { olmayan.push(`${x.name}: ${h.message || 'okunamadı'}`); }
  if (tek.length) await kur(adKisalt((tek.find(([n]) => /\.tex(\.txt)?$/i.test(n)) || tek[0])[0]), tek);
  if (acilan.length === 1 && !olmayan.length) return projeAc(acilan[0]);
  await gorunumAc('projeler');
  sor({ baslik: acilan.length ? `${acilan.length} proje eklendi` : 'Yüklenemedi', yazi: olmayan.length ? `Eklenemeyen: ${olmayan.slice(0, 8).join('; ')}${olmayan.length > 8 ? ` ve ${olmayan.length - 8} tane daha` : ''}` : '' });
}
$('zipGir').onchange = async e => { const l = [...e.target.files]; e.target.value = ''; projeYukle(l); };
async function yedekle(pl, dosya) {
  const f = {}, l = [], ad = new Set();
  for (const p of pl) { let k = adTemiz(p.ad).replace(/\//g, '-') || 'proje', i = 2; const t = k; while (ad.has(k)) k = `${t}-${i++}`; ad.add(k); l.push({ klasor: k, ad: p.ad, ana: p.ana, zaman: p.zaman, etiket: (p.etiket || []).map(i => etiketler.find(e => e.id === i)?.ad).filter(Boolean), grup: prKlasor.find(g => g.id === p.klasor)?.ad, bosKlasor: p.klasorler }); for (const n in p.files) f[k + '/' + n] = p.files[n]; }
  f['atolye-yedek.json'] = JSON.stringify({ surum: 1, projeler: l }, null, 1);
  await dosyaIndir(dosya, zipYap(f), 'Yedek indirildi.');
}
$('yedek').onclick = async () => yedekle((await projeListe()).filter(p => !p.cop), 'texgah-yedek.zip');
$('projeZip').onclick = () => { if (kayitZ) kaydetHemen(); zipIndir(proje); };
let suruk = 0;
const dosyaliMi = e => [...(e.dataTransfer?.types || [])].includes('Files');
addEventListener('dragenter', e => { if (dosyaliMi(e)) { e.preventDefault(); suruk++; $('birak').hidden = false; } });
addEventListener('dragover', e => { if (dosyaliMi(e)) e.preventDefault(); });
addEventListener('dragleave', e => { if (dosyaliMi(e) && --suruk <= 0) { suruk = 0; $('birak').hidden = true; } });
addEventListener('drop', e => {
  suruk = 0; $('birak').hidden = true; if (!dosyaliMi(e)) return; e.preventDefault(); const l = [...e.dataTransfer.files];
  if (proje.id) projeyeEkle(l); else projeYukle(l);
});

/* ---------- Sürüm geçmişi ---------- */
const metinler = f => Object.fromEntries(Object.entries(f).filter(([, v]) => metinMi(v)));
async function surumEkle(etiket, zorla) {
  const k = 'gm:' + proje.id, f = metinler(proje.files), l = await oku(k) || []; if (!zorla && l[0] && JSON.stringify(l[0].files) === JSON.stringify(f)) return;
  l.unshift({ zaman: Date.now(), etiket, files: f }); await yaz(k, l.slice(0, 25)).catch(() => {});
}
async function gecmisCiz() {
  const l = await oku('gm:' + proje.id) || [], s = f => Object.values(f).join('\n').split('\n').length, su = s(metinler(proje.files));
  $('gecmisListe').replaceChildren(...l.map(x => { const f = s(x.files) - su; return el('li', {}, el('span', {}, zamanYaz(x.zaman), el('small', { className: 'dim', textContent: ` ${x.etiket}${f ? `, şimdikinden ${Math.abs(f)} satır ${f > 0 ? 'uzun' : 'kısa'}` : ''}` })), el('button', { textContent: 'Geri yükle', onclick: async () => {
    await surumEkle('Geri yüklemeden önce'); for (const n of Object.keys(proje.files)) if (metinMi(proje.files[n]) && !(n in x.files)) delete proje.files[n];
    Object.assign(proje.files, x.files); if (!anaMi(proje.ana)) proje.ana = Object.keys(proje.files).find(anaMi) || ''; dosyaAc(proje.cur in proje.files ? proje.cur : proje.ana || Object.keys(x.files)[0]); $('gecmisD').close(); durum('Sürüm geri yüklendi. Önceki hâl geçmişte duruyor.');
  } })); }));
  if (!l.length) $('gecmisListe').append(el('li', { className: 'dim', textContent: 'Henüz sürüm yok.' }));
}
$('gecmisBtn').onclick = async () => { yanKapat(); await gecmisCiz(); $('gecmisD').showModal(); };
$('surumKaydet').onclick = async () => { await surumEkle('Elle kaydedildi', true); gecmisCiz(); };

/* ---------- Ürün listesi: \urun{..}{..}{..}{..} ve üstteki bilgiler ---------- */
const OZEL = { '\\': '\\textbackslash{}', '{': '\\{', '}': '\\}', '&': '\\&', '%': '\\%', '$': '\\$', '#': '\\#', '_': '\\_', '~': '\\textasciitilde{}', '^': '\\textasciicircum{}' };
const TERS = Object.fromEntries(Object.entries(OZEL).map(([a, b]) => [b, a]));
const tex = s => s.trim().replace(/[\\{}&%$#_~^]/g, c => OZEL[c]);
const duz = s => s.replace(/\\textbackslash\{\}|\\textasciitilde\{\}|\\textasciicircum\{\}|\\[{}&%$#_]/g, m => TERS[m]);
const cokTex = s => s.split('\n').map(tex).filter(Boolean).join(' \\newline ');
const cokDuz = s => s.split(/\s*\\newline\s*/).map(duz).join('\n');
function gruplar(s, i, n) {
  const g = [];
  while (g.length < n) {
    while (/\s/.test(s[i])) i++;
    if (s[i] !== '{') return null;
    let d = 0, j = i;
    for (; j < s.length; j++) { if (s[j] === '\\') { j++; continue; } if (s[j] === '{') d++; else if (s[j] === '}' && !--d) break; }
    if (j >= s.length) return null;
    g.push(s.slice(i + 1, j)); i = j + 1;
  }
  return { g, son: i };
}
function urunleriOku(s) {
  const r = [], re = /^[ \t]*\\urun(?=\s*\{)/gm; let m;
  while ((m = re.exec(s))) {
    const x = gruplar(s, re.lastIndex, 4); if (!x) continue;
    const son = s[x.son] === '\n' ? x.son + 1 : x.son;
    r.push({ bas: m.index, son, g: x.g, form: x.g.every((t, i) => (i < 3 ? tex(duz(t)) === t.trim() : cokTex(cokDuz(t)) === t.trim())) });
    re.lastIndex = x.son;
  }
  return r;
}
const BILGI = { kurum: 'Kurum / firma', belgeadi: 'Belge adı', belgeno: 'Belge no', tasimatarihi: 'Taşıma tarihi', nereden: 'Nereden', nereye: 'Nereye', hazirlayan: 'Hazırlayan' };
function bilgiBul(s, ad) {
  const m = new RegExp('^[ \\t]*\\\\newcommand\\{\\\\' + ad + '\\}(?=\\{)', 'm').exec(s); if (!m) return null;
  const x = gruplar(s, m.index + m[0].length, 1); if (!x || tex(duz(x.g[0])) !== x.g[0].trim()) return null;
  return { bas: m.index + m[0].length + 1, son: x.son - 1, deger: duz(x.g[0]) };
}
const listeVar = s => /\\newcommand\{\\urun\}/.test(s);
function metniYaz(s) { kaynak.value = s; yazildi(); }
function listeCiz() {
  const s = kaynak.value, var_ = listeVar(s);
  if (!var_) return;
  const alan = $('bilgiAlan');
  if (!alan.contains(document.activeElement)) alan.replaceChildren(...Object.entries(BILGI).flatMap(([ad, et]) => {
    const b = bilgiBul(s, ad); if (!b) return [];
    const l = document.createElement('label'), i = document.createElement('input');
    l.textContent = et; i.id = 'b-' + ad; i.value = b.deger;
    i.oninput = () => { const v = kaynak.value, q = bilgiBul(v, ad); if (q) metniYaz(v.slice(0, q.bas) + tex(i.value) + v.slice(q.son)); };
    l.append(i); return [l];
  }));
  const u = urunleriOku(s);
  $('adet').textContent = u.length;
  $('urunler').replaceChildren(...u.map((x, n) => {
    const li = document.createElement('li'), no = document.createElement('span'), d = document.createElement('div'), b = document.createElement('b'), p = document.createElement('p');
    no.className = 'no'; no.textContent = n + 1;
    b.textContent = duz(x.g[2]) || [x.g[0], x.g[1]].map(duz).join(' ').trim() || '(isimsiz)';
    p.className = 'dim'; p.textContent = [duz(x.g[0] + ' ' + x.g[1]).trim(), ...cokDuz(x.g[3]).split('\n')].filter(Boolean).join(' · ');
    d.append(b, p);
    const e = document.createElement('button'), k = document.createElement('button');
    e.textContent = 'Düzenle'; k.textContent = 'Sil'; k.setAttribute('aria-label', b.textContent + ' ürününü sil');
    e.onclick = () => {
      if (x.form) return urunAc(n);
      satiraGit(s.slice(0, x.bas).split('\n').length); durum('Bu satırda özel LaTeX komutu var, kodda düzenleyin.');
    };
    k.onclick = () => {
      const v = kaynak.value; sonYazi = 0; metniYaz(v.slice(0, x.bas) + v.slice(x.son)); listeCiz();
      const simdi = kaynak.value; durum('Ürün silindi.');
      eylem('Geri al', () => { if (kaynak.value === simdi) { metniYaz(v); listeCiz(); durum('Ürün geri getirildi.'); } else durum('Belge değişti. Kod sekmesindeki geri al düğmesini kullanın.', 'hata'); });
    };
    li.append(no, d, e, k); return li;
  }));
}
let duzenlenen = -1;
const UA = ['marka', 'model', 'isim', 'seri', 'tip', 'acik'];
function urunAc(n) {
  duzenlenen = n;
  const v = Object.fromEntries(UA.map(a => [a, '']));
  if (n >= 0) {
    const g = urunleriOku(kaynak.value)[n].g; [v.marka, v.model, v.isim] = g.slice(0, 3).map(duz);
    const kalan = []; for (const l of cokDuz(g[3]).split('\n')) { const m = /^(Seri|Tip) no: (.*)$/.exec(l), k = m && (m[1] === 'Seri' ? 'seri' : 'tip'); if (m && !v[k]) v[k] = m[2]; else kalan.push(l); }
    v.acik = kalan.join('\n');
  }
  for (const a of UA) $('u-' + a).value = v[a];
  $('urunBas').textContent = n < 0 ? 'Ürün ekle' : `${n + 1}. ürünü düzenle`; $('urunSonraki').hidden = n >= 0;
  if (!$('urunD').open) $('urunD').showModal(); $('u-marka').focus();
}
function urunYaz() {
  const v = Object.fromEntries(UA.map(a => [a, $('u-' + a).value.trim()]));
  if (!Object.values(v).some(Boolean)) { $('u-marka').focus(); return false; }
  const ac = [v.seri && 'Seri no: ' + v.seri, v.tip && 'Tip no: ' + v.tip, v.acik].filter(Boolean).join('\n');
  const satir = `  \\urun{${tex(v.marka)}}{${tex(v.model)}}{${tex(v.isim)}}{${cokTex(ac)}}\n`;
  const s = kaynak.value, u = urunleriOku(s);
  let a, b;
  if (duzenlenen >= 0) ({ bas: a, son: b } = u[duzenlenen]);
  else if (u.length) a = b = u.at(-1).son;
  else { const m = /\\endlastfoot[^\n]*\n(?:[ \t]*%[^\n]*\n)*/.exec(s); if (!m) { durum('Tablonun yeri bulunamadı, Kod sekmesinden ekleyin.', 'hata'); return false; } a = b = m.index + m[0].length; }
  metniYaz(s.slice(0, a) + (a && s[a - 1] !== '\n' ? '\n' : '') + satir + s.slice(b)); listeCiz();
  durum('Kaydedildi.'); return true;
}
$('ekleBtn').onclick = () => urunAc(-1);
$('urunF').onsubmit = e => { e.preventDefault(); if (urunYaz()) $('urunD').close(); };
$('urunSonraki').onclick = () => { if (urunYaz()) urunAc(-1); };

/* ---------- Derleyici ---------- */
let isci = null, hazir = null, mesaj = null;
const ekPaket = new Set();
const AD = { 'kaynakca': 'Kaynakça paketleri', 'sablon-paket': 'Şablon paketleri', 'sablon-yazi': 'Şablon yazı tipleri', 'sablon-yazi-2': 'Şablon yazı tipleri', 'sunum': 'Sunum paketleri', 'paketler': 'Ek paketler', 'yazitipi-2': 'Ek yazı tipleri', 'cizim': 'Çizim paketleri', 'yazitipi-ek': 'Ek yazı tipleri', 'yazitipi-cm': 'Ek yazı tipleri' };
const MOTOR = [['tex/pdftex-worker.js', 'text'], ['tex/pdftex.wasm', 'arrayBuffer'], ['tex/bicim.json', 'text'], ['tex/temel.json', 'text'], ['tex/yazitipi.json', 'text']], SURUM = 'm7:';
const motorAd = u => SURUM + u + (u === 'tex/temel.json' ? '#2' : ''); // tek dosya değişince ötekiler yeniden inmesin
const mb = n => (n / 1e6).toFixed(1).replace('.', ',') + ' MB';
/* Önce cihazda saklanan kopyaya bakar, yoksa indirir. Bağlantı 25 saniye susarsa yeniden dener. */
const yerel = !!window.YEREL;
async function yerelOku(u) { const v = window.VERI ??= {}; if (!(u in v)) await betik('veri/' + u.replace(/\//g, '_') + '.js'); const x = v[u]; delete v[u]; if (x === undefined) throw new Error(u); return x; }
async function indir(u, tur, olay) {
  if (yerel) { const x = await yerelOku(u); if (tur === 'text') return x; const b = atob(x), t = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) t[i] = b.charCodeAt(i); return t.buffer; }
  if (db) { const v = await islem('readonly', s => s.get(motorAd(u)), 12000).catch(() => null); if (v) return tur === 'text' ? new TextDecoder().decode(v) : v.slice(0); }
  for (let k = 1; ; k++) {
    let n = 0; const ip = new AbortController();
    try {
      const r = await sure(fetch(u, { signal: ip.signal }), 25000); if (!r.ok) throw new Error(u + ' ' + r.status);
      let b;
      if (r.body) {
        const o = r.body.getReader(), p = [];
        for (;;) { const { done, value } = await sure(o.read(), 25000); if (done) break; p.push(value); n += value.length; olay?.(value.length); }
        const t = new Uint8Array(n); let i = 0; for (const x of p) { t.set(x, i); i += x.length; } b = t.buffer;
      } else { b = await sure(r.arrayBuffer(), 120000); olay?.(b.byteLength); }
      if (db) islem('readwrite', s => s.put(b.slice(0), motorAd(u)), 30000).catch(() => {});
      return tur === 'text' ? new TextDecoder().decode(b) : b;
    } catch (e) { ip.abort(); olay?.(-n); if (k >= 3) throw e; await new Promise(r => setTimeout(r, 1000 * k)); }
  }
}
function betik(u) { return new Promise((r, j) => { const s = document.createElement('script'); s.src = u; s.onload = r; s.onerror = () => { s.remove(); j(new Error(u)); }; document.head.append(s); }); }
let pdfHazir = null;
const pdfKur = () => pdfHazir ??= sure(betik('pdf/pdf.min.js').then(() => yerel && betik('pdf/pdf.worker.min.js')), 60000).then(() => { pdfjsLib.GlobalWorkerOptions.workerSrc = 'pdf/pdf.worker.min.js'; }).catch(e => { pdfHazir = null; throw e; });
function iscikur() {
  return hazir ??= (async () => {
    let n = 0; const ol = k => { n += k; durum(`Derleyici indiriliyor: ${mb(n)}`, '', null); };
    durum('Derleyici hazırlanıyor…', '', null); pdfKur().catch(() => {});
    const [js, wasm, fmt, a, b, ...ek] = await Promise.all([...MOTOR.map(([u, t]) => indir(u, t, ol)), ...[...ekPaket].map(k => indir(`tex/${k}.json`, 'text', ol))]);
    durum('Derleyici başlatılıyor…', '', null);
    const u = URL.createObjectURL(new Blob([js], { type: 'text/javascript' }));
    isci = new Worker(u);
    await sure(new Promise((r, j) => {
      isci.onerror = e => j(new Error(e.message || 'Derleyici başlamadı'));
      isci.onmessage = e => e.data.ev === 'ready' ? r() : e.data.ev === 'crash' && j(new Error('Derleyici başlamadı'));
      isci.postMessage({ wasm, fmt, packs: [a, b, ...ek] }, [wasm]);
    }), 90000, 'Derleyici başlamadı');
    if (db) islem('readwrite', s => { const q = s.getAllKeys(); q.onsuccess = () => { for (const k of q.result) if (/^m\d+:/.test(k) && !String(k).startsWith(SURUM) || k === SURUM + 'tex/temel.json') s.delete(k); }; return q; }).catch(() => {});
    isci.onmessage = e => mesaj?.(e.data);
    isci.onerror = e => { e.preventDefault(); mesaj?.({ ev: 'crash', log: '' }); };
  })().catch(e => { iscikapat(); throw e; });
}
function iscikapat() { isci?.terminate(); isci = null; hazir = null; }
let calisiyor = false, iptal = null, sonLog = '';
async function derle(sessiz) {
  if (calisiyor) { if (!sessiz) iptal?.(); return; }
  clearTimeout(otoZ);
  if (kayitZ) kaydetHemen();
  const main = anaMi(proje.ana) ? proje.ana : Object.keys(proje.files).find(anaMi), kim = proje.id;
  if (!main) return durum('Derlenecek belge yok: hiçbir dosyada \\documentclass bulunmuyor.', 'hata');
  if (main.includes('/')) return durum('Ana belge bir klasörün içinde olamaz.', 'hata');
  calisiyor = true; derleDugme(true);
  // TeX dosya adında Türkçe harf veya boşluk sorun çıkarır: ana dosya hep belge.tex olarak derlenir
  const files = { ...proje.files }, bas = performance.now(); delete files[main]; files['belge.tex'] = proje.files[main];
  try {
    let d, deneme = 0;
    for (;;) {
      const ip = new Promise((_, j) => { iptal = () => j(new Error('durdur')); });
      await Promise.race([iscikur(), ip]);
      durum('Derleniyor…', '', null);
      d = await Promise.race([ip, new Promise(r => {
        mesaj = m => { if (m.ev === 'run') durum(`Derleniyor… (${m.n}. geçiş)`, '', null); else r(m); };
        isci.postMessage({ cmd: 'compile', main: 'belge.tex', files });
      })]);
      const yeni = (d.need || []).filter(k => !ekPaket.has(k));
      if (d.ev === 'crash') iscikapat();
      if (!yeni.length || ++deneme > 12) break; // her turda en az bir yeni paket iner
      for (const k of yeni) {
        durum(`${AD[k] || k} yükleniyor…`, '', null); ekPaket.add(k);
        if (isci) { let t; try { t = await Promise.race([ip, indir(`tex/${k}.json`, 'text')]); } catch (e) { ekPaket.delete(k); throw e; } isci.postMessage({ cmd: 'pack', text: t }); }
      }
    }
    if (proje.id === kim) sonuc(d, main, performance.now() - bas, sessiz === true);
  } catch (e) {
    iscikapat();
    if (e.message === 'durdur') durum('Derleme durduruldu.');
    else { console.error(e); durum(/başlamadı/.test(e.message) ? 'Derleyici bu tarayıcıda başlamadı. Diğer sekmeleri kapatıp yeniden deneyin.' : 'Derleyici indirilemedi. Bağlantınızı kontrol edin.', 'hata'); eylem('Yeniden dene', () => derle()); }
  }
  calisiyor = false; iptal = null; derleDugme(false);
}
$('derle').onclick = $('derle2').onclick = $('derleP').onclick = () => derle();
function derleDugme(c) { for (const b of document.querySelectorAll('.derleD')) { b.textContent = c ? 'Durdur' : 'Derle'; b.classList.toggle('dur', c); } }
$('derleMenu').onclick = () => menu('Derleme', [
  [ayar.oto ? 'Otomatik derlemeyi kapat' : 'Otomatik derlemeyi aç', () => { ayar.oto = !ayar.oto; ayarYaz(); durum(ayar.oto ? 'Yazmayı bırakınca kendiliğinden derlenir.' : 'Otomatik derleme kapalı.'); }],
  ['Derleyiciyi yeniden başlatıp derle', () => { if (calisiyor) return; iscikapat(); derle(); }],
]);
addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && (e.key === 'Enter' || e.key === 's') && !$('atolye').hidden) { e.preventDefault(); if (!calisiyor) derle(); } });

function logCoz(s) {
  // TeX, UTF-8 baytlarını ^^c3^^bc biçiminde yazar
  return s.replace(/(?:\^\^[0-9a-f]{2})+/g, m => { try { return new TextDecoder().decode(Uint8Array.from(m.match(/[0-9a-f]{2}/g), h => parseInt(h, 16))); } catch (e) { return m; } });
}
const IPUCU = [
  [/keyval Error/, () => 'Belgede \\usepackage[turkish]{babel} varsa = işareti bozulur. Şöyle yazın: \\usepackage[turkish,shorthands=off]{babel}. Yoksa seçeneğin yazımını kontrol edin.'],
  [/File `([^']+)' not found/, m => /\.(sty|cls)$/.test(m[1]) ? `${m[1]} paketi bu sayfada yok. Gerekmiyorsa ilgili \\usepackage satırını silin. Dosyası sizdeyse dosya listesinden ekleyin.` : `${m[1]} bulunamadı. Dosyayı dosya listesinden ekleyin veya adını kontrol edin.`],
  [/Undefined control sequence/, () => 'Tanınmayan bir komut var. Yazımını kontrol edin veya gereken paketi ekleyin.'],
  [/Missing \$ inserted/, () => 'Metinde _ veya ^ işareti olabilir. Önüne \\ koyun (\\_). Formül yazıyorsanız $…$ arasına alın.'],
  [/Misplaced alignment tab|Extra alignment tab/, () => 'Fazladan bir & işareti var. Metinde & yazmak için \\& kullanın.'],
  [/macro parameter character/, () => 'Metinde # yazmak için \\# kullanın.'],
  [/Unicode character (.+?) \(/, m => `“${m[1]}” karakteri bu yazı tipinde yok. Başka bir karşılığını yazın (örneğin ₺ yerine TL).`],
  [/Runaway argument|File ended while scanning|Paragraph ended before/, () => 'Kapanmamış bir { olabilir. Süslü parantezleri kontrol edin. Metinde % yazmak için \\% kullanın.'],
  [/Too many \}|Extra \}/, () => 'Fazladan bir } var.'],
  [/Environment (.+?) undefined/, m => `${m[1]} ortamı tanımlı değil. Yazımını kontrol edin veya paketini ekleyin.`],
  [/\\begin\{(.+?)\}.*ended by \\end\{(.+?)\}/, m => `\\begin{${m[1]}} ile \\end{${m[2]}} eşleşmiyor.`],
  [/Emergency stop|no legal \\end/, () => 'Belge beklenmedik biçimde bitti. Sonda \\end{document} olduğundan emin olun.'],
];
/* Hatanın geçtiği dosya: TeX açtığı her dosyayı "(ad" ile, kapattığını ")" ile yazar */
function hangiDosya(metin, main) {
  const y = [], re = /\((?:\.\/)?([^\s()]+\.\w+)?|\)/g; let m;
  while ((m = re.exec(metin))) m[0] === ')' ? y.pop() : y.push(m[1] || null);
  for (const x of y.reverse()) { if (x === 'belge.tex') return main; if (x in proje.files) return x; }
  return main;
}
function logOku(log, main, oldu) {
  const s = log.split('\n'), r = [], i = s.findIndex(l => /^!/.test(l));
  if (!oldu) {
    const h = i >= 0 ? s.slice(i, i + 3).join(' ') : '', blk = s.slice(Math.max(0, i - 4), i + 12).join('\n'), ls = s.slice(Math.max(i, 0)).find(l => /^l\.\d+/.test(l)), n = ls ? +ls.match(/\d+/)[0] : 0;
    const ip = IPUCU.map(([re, f]) => { const m = re.exec(h) || re.exec(blk); return m && f(m); }).find(Boolean), dosya = i >= 0 ? hangiDosya(s.slice(0, i).join('\n'), main) : main;
    const satirda = n && n <= proje.files[dosya].split('\n').length;
    r.push({ h: 1, bas: 'PDF oluşturulamadı', kod: (i >= 0 ? s[i].replace(/^!\s*(LaTeX Error:\s*)?/, '') : 'Derleyici beklenmedik biçimde durdu.') + (ls ? '\n' + ls : ''), ip: ip || 'Ayrıntılar aşağıdaki ham günlükte.', dosya, n: satirda ? n : 0 });
  }
  if (!oldu) return r;
  const g = new Set(), ek = (bas, kod, n) => { const k = bas + kod; if (!g.has(k)) { g.add(k); r.push({ bas, kod, n, dosya: main }); } };
  for (let j = 0; j < s.length; j++) {
    const l = s[j]; let m;
    if (/^(LaTeX|Package|Class|pdfTeX).*[Ww]arning/.test(l)) { let t = l; for (let q = j + 1; q < Math.min(j + 4, s.length) && s[q].trim() && !/^[(\[]|Warning/.test(s[q]); q++) t += s[q].startsWith('(') ? '' : s[q]; if (/Rerun|rerunfilecheck/.test(t)) continue; const n = /input line (\d+)/.exec(t); ek('Uyarı', t.trim(), n ? +n[1] : 0); }
    else if ((m = /^(Overfull|Underfull) \\[hv]box.*?(?:lines? (\d+))?/.exec(l)) && m[1] === 'Overfull') { const n = /lines? (\d+)/.exec(l); ek('Satır kenar boşluğuna taşıyor', l.trim(), n ? +n[1] : 0); }
  }
  return r;
}
function gunlukCiz(k) {
  const say = k.filter(x => !x.h).length, hata = k.some(x => x.h), z = $('rozet'); z.hidden = !k.length; z.textContent = hata ? '!' : say; z.className = hata ? 'h' : '';
  z.setAttribute('aria-label', hata ? 'hata var' : say + ' uyarı');
  $('gunluk').replaceChildren(...k.slice(0, 60).map(x => {
    const a = el('article', { className: x.h ? 'h' : '' }, el('b', { textContent: x.bas }), el('code', { textContent: x.kod })); if (x.ip) a.append(el('p', { textContent: x.ip }));
    if (x.n && metinMi(proje.files[x.dosya])) a.append(el('button', { style: 'margin-top:8px', textContent: `${x.dosya === proje.ana && Object.keys(metinler(proje.files)).length < 2 ? '' : x.dosya + ', '}${x.n}. satıra git`, onclick: () => { if (proje.cur !== x.dosya) dosyaAc(x.dosya); satiraGit(x.n); } }));
    return a;
  }), k.length ? '' : el('p', { className: 'dim', textContent: 'Hata veya uyarı yok.' }), el('details', {}, el('summary', { textContent: 'Ham günlük' }), el('pre', { textContent: sonLog })));
}
function gunlukGoster(a) { $('gunluk').hidden = !a; $('gunlukBtn').setAttribute('aria-expanded', a); $('sayfalar').hidden = a || !belge; $('pdfBos').hidden = a || !!belge; if (!a) pdfCizGerekirse(); }
$('gunlukBtn').onclick = () => gunlukGoster($('gunluk').hidden);
let pdfVeri = null, pdfAd = 'belge.pdf';
async function sonuc(d, main, ms, sessiz) {
  const log = logCoz(d.log || ''), oldu = d.ev === 'done' && d.status === 0 && !!d.pdf; sonLog = log.trim() || 'Günlük boş.';
  const k = logOku(log, main, oldu); gunlukCiz(k);
  if (!oldu) {
    const n = k[0].n; durum(n ? `Hata: ${k[0].dosya}, ${n}. satır` : 'Hata var', 'hata'); if (belge) $('sayfaBilgi').textContent = 'Önceki PDF';
    if (!sessiz) { gunlukGoster(true); sekmeAc('pdf'); } return;
  }
  pdfVeri = new Uint8Array(d.pdf); pdfAd = adTemiz(proje.ad).replace(/\//g, '-') + '.pdf'; $('pdfIndir').disabled = false;
  durum(`PDF hazır (${(ms / 1000).toFixed(1).replace('.', ',')} sn)`); surumEkle('Derlendi');
  if (!sessiz) sekmeAc('pdf');
  try { await pdfAc(); } catch (e) { console.error(e); durum('PDF oluştu ama önizleme açılamadı. İndirip açabilirsiniz.', 'hata'); }
}

/* ---------- PDF önizleme ---------- */
let belge = null, yakin = 1, cizNo = 0, cizGen = 0, izle = null;
async function pdfAc() {
  await pdfKur();
  const eski = belge; belge = await pdfjsLib.getDocument({ data: pdfVeri.slice(), isEvalSupported: false }).promise; eski?.destroy();
  gunlukGoster(false); $('sayfaBilgi').textContent = belge.numPages + ' sayfa';
  cizGen = 0; await pdfCiz();
}
function pdfTemizle() { belge?.destroy(); belge = null; pdfVeri = null; cizNo++; $('sayfalar').replaceChildren(); $('sayfaBilgi').textContent = ''; $('pdfIndir').disabled = true; sonLog = ''; gunlukCiz([]); $('gunluk').replaceChildren(el('p', { className: 'dim', textContent: 'Henüz derlenmedi.' })); gunlukGoster(false); }
async function pdfCiz() {
  const k = $('sayfalar'), g = k.clientWidth - 24; if (!belge || g < 50) return;
  const no = ++cizNo, oran = k.scrollTop / (k.scrollHeight || 1); cizGen = g; izle?.disconnect();
  const kutu = [];
  for (let n = 1; n <= belge.numPages; n++) {
    const s = await belge.getPage(n); if (no !== cizNo) return;
    const v = s.getViewport({ scale: 1 }), en = Math.min(g, 900) * yakin, c = document.createElement('canvas');
    c.style.width = en + 'px'; c.style.height = en * v.height / v.width + 'px'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', n + '. sayfa'); c.sayfa = s; c.olcek = en / v.width; kutu.push(c);
  }
  k.replaceChildren(...kutu); k.scrollTop = oran * k.scrollHeight;
  izle = new IntersectionObserver(es => { for (const { target: c, isIntersecting } of es) if (isIntersecting && !c.cizildi) {
    c.cizildi = true; const v = c.sayfa.getViewport({ scale: c.olcek * Math.min(devicePixelRatio || 1, 2.5) });
    c.width = v.width; c.height = v.height; c.sayfa.render({ canvasContext: c.getContext('2d'), viewport: v }).promise.catch(() => {});
  } }, { root: k, rootMargin: '600px' });
  kutu.forEach(c => { izle.observe(c); c.ondblclick = e => koddaBul(c, e); });
}
/* PDF'te çift tıklanan yazıyı kaynak dosyalarda arar */
async function koddaBul(c, e) {
  const k = c.getBoundingClientRect(), v = c.sayfa.getViewport({ scale: 1 }), [x, y] = v.convertToPdfPoint((e.clientX - k.left) / k.width * v.width, (e.clientY - k.top) / k.height * v.height);
  const l = (await c.sayfa.getTextContent()).items.filter(i => i.str?.trim()), i = l.find(i => { const [, , , , a, b] = i.transform; return x >= a - 2 && x <= a + i.width + 2 && y >= b - 3 && y <= b + (i.height || 10) + 2; });
  if (!i) return;
  const s = i.str.normalize('NFC').trim(), kel = s.split(/\s+/), oran = Math.min(kel.length - 1, Math.floor((x - i.transform[4]) / (i.width || 1) * kel.length)), aday = [s, kel.slice(Math.max(0, oran - 1), oran + 2).join(' '), kel[oran]].filter(a => a && a.length > 2);
  const d = [proje.cur, ...Object.keys(proje.files)].filter((n, i, a) => metinMi(proje.files[n]) && a.indexOf(n) === i);
  for (const a of aday) for (const n of d) {
    const g = proje.files[n].indexOf('\\begin{document}'), m = proje.files[n]; let p = m.indexOf(a, Math.max(g, 0)); if (p < 0) p = m.indexOf(a); if (p < 0) continue;
    if (n !== proje.cur) dosyaAc(n); sekmeAc('kod'); kaynak.focus({ preventScroll: true }); kaynak.setSelectionRange(p, p + a.length); secimeGit(); satirIsaretle(); return;
  }
  durum('Bu yazının koddaki yeri bulunamadı.');
}
function pdfCizGerekirse() { if (belge && Math.abs($('sayfalar').clientWidth - 24 - cizGen) > 4) pdfCiz(); }
let boyZ; addEventListener('resize', () => { clearTimeout(boyZ); boyZ = setTimeout(() => { if (genis() && sekme === 'pdf') sekmeAc('kod'); pdfCizGerekirse(); }, 200); });
$('buyut').onclick = () => { yakin = Math.min(yakin * 1.25, 4); pdfCiz(); };
$('sigdir').onclick = () => { yakin = 1; pdfCiz(); };
$('kucult').onclick = () => { yakin = Math.max(yakin / 1.25, .5); pdfCiz(); };

/* ---------- İndirme ---------- */

async function dosyaIndir(ad, veri, oldu) {
  try { await indirici.save({ filename: ad, data: veri }); durum(oldu); }
  catch (e) {
    if (e?.code === 'declined') durum('İndirme iptal edildi.');
    else if (e?.code === 'host_unavailable') durum('Bu uygulama dosya kaydedemiyor. Sayfayı telefonun tarayıcısında açın.', 'hata');
    else durum('Dosya indirilemedi. Biraz sonra yeniden deneyin.', 'hata');
  }
}
$('pdfIndir').onclick = () => dosyaIndir(pdfAd, new Blob([pdfVeri], { type: 'application/pdf' }), 'PDF indirildi.');
(async () => {
  if (window.claude?.use) indirici = await claude.use('downloads').catch(() => null);
  else indirici = { save: async ({ filename, data }) => { const a = document.createElement('a'); a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data])); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); } };
  $('pdfIndir').hidden = $('projeZip').hidden = !indirici; if (!proje.id) projeCiz();
})();

/* ---------- Açılış ---------- */
async function dbHazir() { prKlasor = await oku('klasorler') || []; gizliBaglan();
  Object.assign(ayar, await oku('ayar') || {}); ayarUygula(); etiketler = await oku('etiketler') || etiketler;
  // Kayıt alanı geç açıldıysa bu arada oluşturulan projeleri oraya taşı
  for (const [k, v] of bellek) await yaz(k, v).catch(() => {});
  // Bu sayfanın ilk sürümünde tek proje vardı: varsa projelere taşı
  const eski = await oku('proje');
  if (eski?.files && !eski.tasindi) try { await projeKur('Taşınanlar', eski.files, eski.ana || eski.cur); await yaz('proje', { tasindi: true }); } catch (e) {}
  $('kayitYok').hidden = true; if (!proje.id) gorunumAc(gorunum);
}
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', ayarUygula);
/* Kendi adresinde açıldığında uygulama gibi kurulabilir. Claude içinde ve yerel dosyada bu bölüm çalışmaz. */
if (!yerel && !window.claude && 'serviceWorker' in navigator && isSecureContext) {
  const bag = (rel, href) => document.head.append(el('link', { rel, href }));
  bag('manifest', 'uygulama.webmanifest'); bag('apple-touch-icon', 'ikon/apple-180.png'); document.head.append(el('meta', { name: 'theme-color', content: '#12151c' }));
  navigator.serviceWorker.register('sw.js').catch(e => console.warn('İnternetsiz kip açılamadı', e));
  navigator.storage?.persist?.().catch(() => {});
  $('cevrimdisi').hidden = false;
  let teklif = null; const kurulu = matchMedia('(display-mode:standalone)').matches || navigator.standalone;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); teklif = e; $('kur').hidden = false; });
  addEventListener('appinstalled', () => { $('kur').hidden = true; });
  if (!kurulu && /iPhone|iPad|Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1) $('kur').hidden = false;
  $('kur').onclick = async () => { if (teklif) { const t = teklif; teklif = null; await t.prompt(); $('kur').hidden = true; } else sor({ baslik: 'Ana ekrana ekle', yazi: 'Safari’de Paylaş düğmesine basın, sonra “Ana Ekrana Ekle” seçeneğine dokunun. Ana ekrandaki uygulamanın projeleri Safari’dekilerden ayrı olabilir, önce yedek alın.' }); };
  $('hepsiIndir').onclick = async () => {
    const b = $('hepsiIndir'), y = $('hepsiYazi'); if (!db) { y.textContent = 'Tarayıcı kayıt alanını açmadığı için indirilemez.'; return; }
    b.disabled = true; let n = 0;
    try { for (const [u, t] of [...MOTOR, ...Object.keys(AD).map(k => [`tex/${k}.json`, 'text'])]) { await indir(u, t, k => { n += k; y.textContent = `İndiriliyor: ${mb(n)}`; }); } await new Promise(r => setTimeout(r, 1500)); y.textContent = 'Tamam. Artık internet olmadan da derleyebilirsiniz.'; }
    catch (e) { y.textContent = 'İndirme yarıda kaldı. Yeniden denerseniz kaldığı dosyadan devam eder.'; }
    b.disabled = false;
  };
}
ayarUygula(); $('kipYazi').textContent = yerel ? 'Bu bilgisayarda, internetsiz' : '';
(yerel ? yerelOku('sablon.json').then(JSON.parse) : fetch('sablon.json').then(r => r.json())).then(l => { sablonlar = l; galeriCiz(); }).catch(() => { $('galeri').textContent = 'Şablonlar yüklenemedi. Sayfayı yenileyin.'; });
{
  const q = dbAc();
  sure(q, 3000).catch(() => null).then(async d => {
    if (d) { db = d; return dbHazir(); }
    $('kayitYok').hidden = false; gorunumAc(gorunum);
    const gec = await q; if (gec) { db = gec; dbHazir(); }
  });
}
$('yukleniyor')?.remove(); window.acildi = true;
}
