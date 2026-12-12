/* Log Promil & Ibadah Suami-Istri — semua data disimpan di localStorage HP.
   Opsional: sinkron ke Google Sheets lewat Google Apps Script (lihat apps-script/Code.gs). */
'use strict';

/* ======================= KONFIGURASI ISIAN ======================= */
// [nilai disimpan (sama persis dengan Excel), label di tombol, warna, khusus-istri?]
const OPT = {
  wajib: [
    ['Tepat Waktu / Berjamaah', 'Tepat / Jamaah', 'g'],
    ['Munfarid / Akhir Waktu', 'Sendiri / Akhir', 'y'],
    ['Qadha', 'Qadha', 'o'],
    ['Terlewat', 'Terlewat', 'r'],
    ['Udzur (Haid)', 'Udzur', 'n', 'istri'],
  ],
  sunnah: [['Ya (Rutin)', 'Ya', 'g'], ['Tidak', 'Tidak', 'r'], ['Udzur (Haid)', 'Udzur', 'n', 'istri']],
  ytd: [['Ya', 'Ya', 'g'], ['Sebagian', 'Sebagian', 'y'], ['Tidak', 'Tidak', 'r']],
  yt: [['Ya', 'Ya', 'g'], ['Tidak', 'Tidak', 'r']],
  puasa: [['Ya', 'Puasa', 'g'], ['Tidak', 'Tidak', 'n'], ['Udzur', 'Udzur', 'n', 'istri']],
  air: [
    ['< 1.5 Liter', '< 1,5 L', 'r'], ['1.5 - 2 Liter', '1,5–2 L', 'y'],
    ['2 - 2.5 Liter (Ideal)', '2–2,5 L ✓', 'g'], ['> 2.5 Liter', '> 2,5 L', 'g'],
  ],
  olahraga: [
    ['Tidak Olahraga', 'Tidak', 'r'], ['Jalan Santai (30 mnt)', 'Jalan santai', 'g'],
    ['Jogging / Kardio', 'Jogging / kardio', 'g'], ['Yoga / Pilates Promil', 'Yoga / pilates', 'g'],
    ['Angkat Beban / Kekuatan', 'Angkat beban', 'g'], ['Berenang / Bersepeda', 'Renang / sepeda', 'g'],
  ],
  tidur: [
    ['Sangat Nyenyak (7-8 jam)', 'Nyenyak 7–8 j', 'g'], ['Cukup (6-7 jam)', 'Cukup 6–7 j', 'y'],
    ['Kurang Tidur (<6 jam)', 'Kurang < 6 j', 'r'], ['Sering Terbangun', 'Sering bangun', 'r'],
  ],
  mood: [['Tenang / Bahagia', 'Tenang 😊', 'g'], ['Normal', 'Normal', 'y'], ['Agak Stres', 'Agak stres', 'o'], ['Stres Tinggi', 'Stres tinggi', 'r']],
  fase: [
    ['Haid / Menstruasi', 'Haid', 'r'], ['Fase Folikuler', 'Folikuler', 'n'], ['Masa Subur / Ovulasi', 'Masa subur', 'g'],
    ['Fase Luteal (TWW)', 'Luteal / TWW', 'y'], ['Tidak Tahu', 'Tidak tahu', 'n'],
  ],
  lh: [['Positif', 'Positif', 'g'], ['Samar', 'Samar', 'y'], ['Negatif', 'Negatif', 'n']],
  lendir: [['Kering', 'Kering', 'n'], ['Lengket', 'Lengket', 'n'], ['Krim', 'Krim', 'y'], ['Licin / bening (putih telur)', 'Licin / bening', 'g']],
  jamTidur: [['Sebelum 22.00', '< 22.00', 'g'], ['22.00 - 23.00', '22–23', 'g'], ['23.00 - 00.00', '23–24', 'y'], ['00.00 - 01.00', '00–01', 'o'], ['Lewat 01.00', '> 01.00', 'r']],
  testpack: [['Positif', 'Positif ✨', 'g'], ['Samar', 'Samar', 'y'], ['Negatif', 'Negatif', 'n']],
};
const TIDUR_AWAL = ['Sebelum 22.00', '22.00 - 23.00'];

const SECTIONS = [
  { id: 'wajib', title: '🕌 Shalat 5 Waktu', fields: [
    { k: 'subuh', l: 'Subuh', o: 'wajib' }, { k: 'dzuhur', l: 'Dzuhur', o: 'wajib' },
    { k: 'ashar', l: 'Ashar', o: 'wajib' }, { k: 'maghrib', l: 'Maghrib', o: 'wajib' }, { k: 'isya', l: 'Isya', o: 'wajib' },
  ] },
  { id: 'sunnah', title: '🤲 Ibadah Sunnah & Dzikir', fields: [
    { k: 'tahajud', l: 'Tahajud', o: 'sunnah' }, { k: 'dhuha', l: 'Dhuha', o: 'sunnah' },
    { k: 'dzikir', l: 'Dzikir pagi-petang', o: 'ytd' },
    { k: 'tilawah', l: 'Tilawah Al-Qur\'an', t: 'num', unit: 'halaman', step: 1, max: 604, isNew: 1 },
    { k: 'doa', l: 'Doa memohon keturunan', o: 'yt', isNew: 1, help: 'QS. Al-Anbiya 89 / Ali \'Imran 38 — teks ada di menu Lainnya' },
    { k: 'istighfar', l: 'Istighfar 100x', o: 'ytd', isNew: 1 },
    { k: 'sedekah', l: 'Sedekah', o: 'yt', isNew: 1 },
    { k: 'puasa', l: 'Puasa sunnah', o: 'puasa', isNew: 1, help: 'Senin-Kamis, Ayyamul Bidh, dll.' },
  ] },
  { id: 'sehat', title: '🥗 Gaya Hidup Sehat & Promil', fields: [
    { k: 'makan', l: 'Pola makan sehat (real food)', o: 'ytd', help: 'Minim gula, tepung & gorengan' },
    { k: 'suplemen', l: 'Suplemen promil', o: 'ytd', help: 'Asam folat, Vit D, Zinc, dll.' },
    { k: 'air', l: 'Air putih', o: 'air' },
    { k: 'olahraga', l: 'Olahraga', o: 'olahraga' },
    { k: 'tidur', l: 'Kualitas tidur', o: 'tidur', help: 'Tidur tadi malam (malam sebelum tanggal ini)' },
    { k: 'jamTidur', l: 'Jam mulai tidur', o: 'jamTidur', isNew: 1, help: 'Tidur sebelum jam 23.00 paling baik untuk hormon kesuburan' },
    { k: 'mood', l: 'Mood / stres', o: 'mood' },
    { k: 'rokok', l: 'Bebas rokok / kafein', o: 'ytd' },
    { k: 'panas', l: 'Hindari panas di area reproduksi', o: 'yt', only: 'suami', isNew: 1, help: 'Laptop di pangkuan, sauna/air panas, celana terlalu ketat' },
    { k: 'gadget', l: 'Tidur tanpa HP 1 jam sebelumnya', o: 'yt', isNew: 1 },
    { k: 'bb', l: 'Berat badan', t: 'num', unit: 'kg', step: 0.1, max: 250, isNew: 1, help: 'Cukup isi seminggu sekali' },
  ] },
  { id: 'siklus', title: '🌸 Siklus & Masa Subur', only: 'istri', fields: [
    { k: 'haidMulai', l: 'Hari ini hari pertama haid', t: 'check', isNew: 1, help: 'Penting: dipakai untuk memperkirakan masa subur' },
    { k: 'fase', l: 'Fase siklus', o: 'fase' },
    { k: 'lh', l: 'Tes ovulasi (LH)', o: 'lh', isNew: 1 },
    { k: 'lendir', l: 'Lendir serviks', o: 'lendir', isNew: 1 },
    { k: 'bbt', l: 'Suhu basal (BBT)', t: 'num', unit: '°C', step: 0.05, max: 40, isNew: 1, help: 'Ukur saat bangun tidur sebelum beraktivitas — grafiknya ada di menu Siklus' },
    { k: 'jima', l: 'Berhubungan hari ini', t: 'check', isNew: 1 },
    { k: 'testpack', l: 'Hasil test pack', o: 'testpack', isNew: 1, help: 'Isi hanya di hari melakukan test pack' },
  ] },
  { id: 'catatan', title: '📝 Catatan Harian', fields: [
    { k: 'catatan', l: 'Catatan / evaluasi / rasa syukur hari ini', t: 'text' },
  ] },
];

const IBADAH_KEYS = ['subuh', 'dzuhur', 'ashar', 'maghrib', 'isya', 'tahajud', 'dhuha', 'dzikir'];
const SEHAT_KEYS = ['makan', 'suplemen', 'air', 'olahraga', 'tidur', 'mood', 'rokok'];
const WAJIB = ['subuh', 'dzuhur', 'ashar', 'maghrib', 'isya'];
const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

/* ======================= WAKTU SHALAT (hitungan astronomi, parameter Kemenag RI) ======================= */
const KOTA = {
  'Jakarta': [-6.2088, 106.8456, 7], 'Bogor': [-6.5971, 106.806, 7], 'Depok': [-6.4025, 106.7942, 7], 'Tangerang': [-6.1783, 106.6319, 7],
  'Bekasi': [-6.2383, 106.9756, 7], 'Bandung': [-6.9175, 107.6191, 7], 'Semarang': [-6.9667, 110.4167, 7], 'Yogyakarta': [-7.7956, 110.3695, 7],
  'Surabaya': [-7.2575, 112.7521, 7], 'Malang': [-7.9666, 112.6326, 7], 'Banda Aceh': [5.5483, 95.3238, 7], 'Medan': [3.5952, 98.6722, 7],
  'Padang': [-0.9471, 100.4172, 7], 'Pekanbaru': [0.5071, 101.4478, 7], 'Batam': [1.0456, 104.0305, 7], 'Palembang': [-2.9761, 104.7754, 7],
  'Bandar Lampung': [-5.3971, 105.2668, 7], 'Pontianak': [-0.0263, 109.3425, 7], 'Denpasar': [-8.6705, 115.2126, 8], 'Mataram': [-8.5833, 116.1167, 8],
  'Kupang': [-10.1772, 123.607, 8], 'Banjarmasin': [-3.3186, 114.5944, 8], 'Balikpapan': [-1.2379, 116.8529, 8], 'Samarinda': [-0.5022, 117.1536, 8],
  'Makassar': [-5.1477, 119.4327, 8], 'Manado': [1.4748, 124.8421, 8], 'Ambon': [-3.6954, 128.1814, 9], 'Jayapura': [-2.5337, 140.7181, 9],
  'Tanjung Selor': [2.8375, 117.3653, 8], 'Tarakan': [3.3, 117.6333, 8], 'Nunukan': [4.1361, 117.6656, 8], 'Malinau': [3.585, 116.6375, 8],
  'Berau (Tanjung Redeb)': [2.1500, 117.4833, 8], 'Palangka Raya': [-2.2096, 113.9136, 7], 'Jambi': [-1.6101, 103.6131, 7], 'Bengkulu': [-3.7928, 102.2608, 7],
  'Pangkalpinang': [-2.1316, 106.1169, 7], 'Tanjung Pinang': [0.9186, 104.4554, 7], 'Serang': [-6.12, 106.1503, 7], 'Cirebon': [-6.732, 108.5523, 7],
  'Tasikmalaya': [-7.3274, 108.2207, 7], 'Purwokerto': [-7.4245, 109.2302, 7], 'Solo': [-7.5755, 110.8243, 7], 'Kediri': [-7.848, 112.0178, 7],
  'Jember': [-8.1724, 113.7004, 7], 'Bima': [-8.4606, 118.727, 8], 'Palu': [-0.8917, 119.8707, 8], 'Kendari': [-3.9985, 122.513, 8],
  'Gorontalo': [0.5435, 123.0568, 8], 'Mamuju': [-2.6748, 118.8885, 8], 'Ternate': [0.7893, 127.3753, 9], 'Sorong': [-0.8762, 131.2558, 9],
  'Manokwari': [-0.8615, 134.062, 9], 'Merauke': [-8.4932, 140.4018, 9],
  'Kuala Lumpur': [3.139, 101.6869, 8], 'Singapura': [1.3521, 103.8198, 8],
};
const SHALAT_NAMA = { subuh: 'Subuh', terbit: 'Terbit', dzuhur: 'Dzuhur', ashar: 'Ashar', maghrib: 'Maghrib', isya: 'Isya' };
function lokasi() {
  if (db.set.lat != null && db.set.lng != null) return [db.set.lat, db.set.lng, db.set.tz ?? 7];
  return KOTA[db.set.kota] || null;
}
// hasil: { subuh: 'HH.MM', ... } dalam jam lokal kota
function waktuShalat(dateISO) {
  const loc = lokasi(); if (!loc) return null;
  const [lat, lng, tz] = loc;
  const D = Math.PI / 180;
  const sin = (d) => Math.sin(d * D); const cos = (d) => Math.cos(d * D); const tan = (d) => Math.tan(d * D);
  const fix = (a, b) => { a -= b * Math.floor(a / b); return a < 0 ? a + b : a; };
  const [y0, m0, d0] = dateISO.split('-').map(Number);
  let y = y0; let m = m0; if (m <= 2) { y -= 1; m += 12; }
  const A = Math.floor(y / 100); const B = 2 - A + Math.floor(A / 4);
  const jd = Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d0 + B - 1524.5 - lng / 360 + 0.5;
  const Dd = jd - 2451545.0;
  const g = fix(357.529 + 0.98560028 * Dd, 360); const q = fix(280.459 + 0.98564736 * Dd, 360);
  const L = fix(q + 1.915 * sin(g) + 0.020 * sin(2 * g), 360);
  const e = 23.439 - 0.00000036 * Dd;
  const RA = fix(Math.atan2(cos(e) * sin(L), cos(L)) / D / 15, 24);
  const eqt = q / 15 - RA;
  const decl = Math.asin(sin(e) * sin(L)) / D;
  const dhuhr = fix(12 - eqt, 24) + tz - lng / 15;
  const ha = (alt) => Math.acos((sin(alt) - sin(lat) * sin(decl)) / (cos(lat) * cos(decl))) / D / 15;
  const asrAlt = Math.atan(1 / (1 + tan(Math.abs(lat - decl)))) / D;
  const ih = 2 / 60; // ihtiyath 2 menit seperti jadwal Kemenag
  const t = {
    subuh: dhuhr - ha(-20) + ih, terbit: dhuhr - ha(-0.833) - ih, dzuhur: dhuhr + ih,
    ashar: dhuhr + ha(asrAlt) + ih, maghrib: dhuhr + ha(-0.833) + ih, isya: dhuhr + ha(-18) + ih,
  };
  const out = {};
  for (const k in t) { const mins = Math.round(t[k] * 60); out[k] = `${pad(Math.floor(mins / 60) % 24)}.${pad(mins % 60)}`; }
  return out;
}
// shalat berikutnya untuk hari ini, memakai jam lokal kota
function shalatBerikutnya() {
  const loc = lokasi(); if (!loc) return null;
  const now = new Date(); const utcMin = now.getUTCHours() * 60 + now.getUTCMinutes();
  let local = utcMin + loc[2] * 60; let dayShift = 0;
  if (local >= 1440) { local -= 1440; dayShift = 1; } else if (local < 0) { local += 1440; dayShift = -1; }
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + dayShift));
  const todayLoc = d.toISOString().slice(0, 10);
  const w = waktuShalat(todayLoc);
  for (const k of ['subuh', 'dzuhur', 'ashar', 'maghrib', 'isya']) {
    const [h, mm] = w[k].split('.').map(Number); const diff = h * 60 + mm - local;
    if (diff >= 0) return { k, jam: w[k], sisa: diff };
  }
  return { k: 'subuh', jam: waktuShalat(addDays(todayLoc, 1)).subuh, besok: true };
}

/* ======================= PENYIMPANAN ======================= */
const LS_KEY = 'promil.v1';
let db = load();
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(LS_KEY));
    if (d && d.rec) return d;
  } catch (e) { /* abaikan */ }
  return { rec: {}, set: { suami: '', istri: '', siklus: 28, tilawah: 5, url: '', token: '', auto: true, who: 'istri', lastSync: 0 } };
}
function persist() {
  try { localStorage.setItem(LS_KEY, JSON.stringify(db)); }
  catch (e) { toast('Gagal menyimpan: memori browser penuh?'); }
}
const keyOf = (who, date) => `${who}|${date}`;
const getRec = (who, date) => db.rec[keyOf(who, date)] || {};
function setField(who, date, k, v) {
  const key = keyOf(who, date);
  const r = { ...(db.rec[key] || {}) };
  if (v === '' || v === null || v === undefined || v === false) delete r[k]; else r[k] = v;
  r._u = Date.now();
  db.rec[key] = r;
  persist();
  flashSaved();
  scheduleSync();
}

/* ======================= TANGGAL ======================= */
const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
const diffDays = (a, b) => Math.round((parse(b) - parse(a)) / 86400000);
const todayISO = () => iso(new Date());
const fmtLong = (s) => { const d = parse(s); return `${HARI[d.getDay()]}, ${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`; };
const fmtShort = (s) => { const d = parse(s); return `${d.getDate()} ${BULAN[d.getMonth()].slice(0, 3)}`; };

/* ======================= SKOR (sama dengan rumus Excel) ======================= */
function skorIbadah(r) {
  if (!IBADAH_KEYS.some((k) => r[k])) return null;
  let s = 0;
  for (const k of WAJIB) {
    const v = r[k];
    if (v === 'Tepat Waktu / Berjamaah' || v === 'Udzur (Haid)') s += 1;
    else if (v === 'Munfarid / Akhir Waktu') s += 0.8;
    else if (v === 'Qadha') s += 0.5;
  }
  for (const k of ['tahajud', 'dhuha']) if (r[k] === 'Ya (Rutin)' || r[k] === 'Udzur (Haid)') s += 1;
  s += r.dzikir === 'Ya' ? 1 : r.dzikir === 'Sebagian' ? 0.5 : 0;
  return s / 8;
}
function skorSehat(r) {
  if (!SEHAT_KEYS.some((k) => r[k])) return null;
  const ytd = (v) => (v === 'Ya' ? 1 : v === 'Sebagian' ? 0.5 : 0);
  let s = ytd(r.makan) + ytd(r.suplemen) + ytd(r.rokok);
  s += (r.air === '2 - 2.5 Liter (Ideal)' || r.air === '> 2.5 Liter') ? 1 : r.air === '1.5 - 2 Liter' ? 0.6 : 0.2;
  s += r.olahraga && r.olahraga !== 'Tidak Olahraga' ? 1 : 0;
  s += r.tidur === 'Sangat Nyenyak (7-8 jam)' ? 1 : r.tidur === 'Cukup (6-7 jam)' ? 0.7 : 0.3;
  s += r.mood === 'Tenang / Bahagia' ? 1 : r.mood === 'Normal' ? 0.8 : 0.4;
  return s / 7;
}
const pct = (x) => (x === null || x === undefined ? '–' : Math.round(x * 100) + '%');

/* ======================= STATE UI ======================= */
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
let state = { who: db.set.who || 'istri', date: todayISO(), view: 'isi', month: todayISO().slice(0, 7), cal: todayISO().slice(0, 7), range: 'month' };
const openSections = JSON.parse(sessionStorage.getItem('promil.open') || '{"wajib":true}');

function esc(s) { return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function nama(who) { return db.set[who] || (who === 'suami' ? 'Suami' : 'Istri'); }

/* ======================= VIEW: ISI HARIAN ======================= */
function renderIsi() {
  $('#date-text').textContent = fmtLong(state.date);
  $('#date-input').value = state.date;
  $('#go-today').hidden = state.date === todayISO();
  $('#next-day').disabled = false;

  const r = getRec(state.who, state.date);
  setRing('#ring-ibadah', skorIbadah(r));
  setRing('#ring-sehat', skorSehat(r));
  $('#streak').textContent = streak(state.who);

  // petunjuk siklus
  const hint = $('#cycle-hint');
  const cyc = cycleInfo(state.date);
  if (cyc && cyc.preg) {
    hint.innerHTML = `🤰 Alhamdulillah — usia kehamilan <b>${cyc.preg.minggu} minggu ${cyc.preg.hari} hari</b> · HPL ${fmtShort(cyc.preg.hpl)} ${cyc.preg.hpl.slice(0, 4)}`;
    hint.hidden = false;
  } else if (cyc) {
    let t = `🌸 Hari ke-<b>${cyc.day}</b> siklus.`;
    if (cyc.inFertile) t += ' <b>Perkiraan masa subur</b> — waktu yang baik untuk berikhtiar. 💞';
    else if (cyc.tww) t += ` <b>Two Week Wait</b> · ${cyc.dpo} hari setelah ovulasi. ${state.date >= cyc.testDate ? 'Sudah bisa test pack 🤲' : `Test pack paling akurat ${fmtShort(cyc.testDate)}.`}`;
    else if (cyc.toFertile > 0 && cyc.toFertile <= 7) t += ` Perkiraan masa subur ${cyc.toFertile} hari lagi.`;
    hint.innerHTML = t; hint.hidden = false;
  } else hint.hidden = true;

  renderShalatBar();
  renderPartner();
  renderPesan();

  const times = waktuShalat(state.date);
  if (times) times.dhuha = `mulai ${addMin(times.terbit, 15)}`;
  const html = [];
  for (const sec of SECTIONS) {
    if (sec.only && sec.only !== state.who) continue;
    const fields = sec.fields.filter((f) => !f.only || f.only === state.who);
    const filled = fields.filter((f) => r[f.k] !== undefined && r[f.k] !== '').length;
    const isOpen = openSections[sec.id] !== undefined ? openSections[sec.id] : sec.id === 'wajib';
    html.push(`<details class="sec" data-sec="${sec.id}" ${isOpen ? 'open' : ''}>
      <summary>${sec.title}<span class="prog ${filled === fields.length ? 'full' : ''}">${filled}/${fields.length}</span></summary>
      <div class="sec-body">${secTools(sec, r)}${fields.map((f) => fieldHTML(f, r, times)).join('')}</div></details>`);
  }
  $('#form').innerHTML = html.join('');
}
const addMin = (hhmm, n) => { const [h, m] = hhmm.split('.').map(Number); const t = h * 60 + m + n; return `${pad(Math.floor(t / 60) % 24)}.${pad(t % 60)}`; };

function renderShalatBar() {
  const el = $('#shalat-bar');
  if (!lokasi()) {
    el.innerHTML = '🕌 <button class="linkish" data-goto-view="lain">Atur kota</button> untuk menampilkan jadwal shalat';
    el.hidden = false; return;
  }
  const nx = shalatBerikutnya();
  const lokNama = db.set.lat != null ? 'lokasi saya' : db.set.kota;
  if (state.date !== todayISO() || !nx) { el.innerHTML = `🕌 Jadwal shalat · ${esc(lokNama)}`; el.hidden = false; return; }
  const sisa = nx.besok ? 'besok' : nx.sisa < 60 ? `${nx.sisa} menit lagi` : `${Math.floor(nx.sisa / 60)} j ${nx.sisa % 60} m lagi`;
  el.innerHTML = `🕌 Berikutnya <b>${SHALAT_NAMA[nx.k]} ${nx.jam}</b> · ${sisa} <span class="muted">(${esc(lokNama)})</span>`;
  el.hidden = false;
}

/* ---------- Pasangan: ringkasan isian & pesan semangat ---------- */
const lawan = (w) => (w === 'suami' ? 'istri' : 'suami');
function renderPartner() {
  const p = lawan(state.who);
  const r = getRec(p, state.date);
  const n = Object.keys(r).filter((k) => k !== '_u').length;
  const dots = WAJIB.map((k) => {
    const v = r[k]; const c = v === 'Tepat Waktu / Berjamaah' ? 'g' : v === 'Munfarid / Akhir Waktu' ? 'y' : v === 'Qadha' ? 'o' : v === 'Terlewat' ? 'r' : v === 'Udzur (Haid)' ? 'n' : '';
    return `<i class="dot ${c}" title="${cap(k)}: ${esc(v || 'belum')}"></i>`;
  }).join('');
  const icon = p === 'suami' ? '👨' : '👩';
  const status = n
    ? `sudah isi <b>${n}</b> · ibadah <b>${pct(skorIbadah(r))}</b> · sehat <b>${pct(skorSehat(r))}</b>`
    : (state.date === todayISO() ? 'belum mengisi hari ini' : 'tidak ada isian');
  $('#partner-card').innerHTML = `<div class="pc-top"><span>${icon} <b>${esc(nama(p))}</b> ${status}</span>
    <button class="mini-btn solid" id="btn-semangat">💌 Semangati</button></div>
    <div class="pc-dots"><span class="small muted">Shalat:</span>${dots}</div>
    <div class="semangat" id="semangat-box" hidden>
      <div class="chips">${PESAN_CEPAT[p].map((t) => `<button class="chip n" data-msg="${esc(t)}">${esc(t)}</button>`).join('')}</div>
      <div class="msg-row"><input type="text" id="msg-text" maxlength="200" placeholder="Tulis pesan sendiri…"><button class="btn primary" id="msg-send">Kirim</button></div>
      ${db.set.url ? '' : '<p class="small muted">Pesan baru sampai ke HP pasangan jika sinkron Google Sheets sudah diatur.</p>'}
    </div>`;
}
const PESAN_CEPAT = {
  istri: ['Semangat tahajud malam ini ya sayang 🤲', 'Jangan lupa minum suplemen 💊', 'Sudah dhuha belum? ☀️', 'Minum air putihnya ya 💧', 'Aku doakan kamu selalu 🤍'],
  suami: ['Semangat tahajud malam ini ya sayang 🤲', 'Jangan lupa suplemennya ya 💊', 'Yuk shalat berjamaah 🕌', 'Tidur jangan kemalaman ya 😴', 'Aku doakan kamu selalu 🤍'],
};
function kirimPesan(text) {
  text = (text || '').trim(); if (!text) return;
  db.rec['pesan|' + Date.now().toString(36)] = { dari: state.who, ke: lawan(state.who), teks: text, tgl: todayISO(), _u: Date.now() };
  persist(); scheduleSync(); if (db.set.url) sync(false);
  toast(`Pesan terkirim ke ${nama(lawan(state.who))} 💌`);
  $('#semangat-box').hidden = true;
}
function renderPesan() {
  const read = db.set.dibaca || [];
  const msgs = Object.entries(db.rec).filter(([k, v]) => k.startsWith('pesan|') && v.ke === state.who && !v._del && !read.includes(k))
    .sort((a, b) => a[1]._u - b[1]._u).slice(-3);
  $('#pesan-masuk').innerHTML = msgs.map(([k, v]) => `<div class="pesan"><div>💌 <b>Dari ${esc(nama(v.dari))}</b> <span class="muted small">${fmtShort(v.tgl)}</span><br>${esc(v.teks)}</div>
    <button class="mini-btn solid" data-baca="${k}">Aamiin 🤍</button></div>`).join('');
}
document.addEventListener('click', (e) => {
  if (e.target.id === 'btn-semangat') { const b = $('#semangat-box'); b.hidden = !b.hidden; return; }
  const m = e.target.closest('[data-msg]'); if (m) return kirimPesan(m.dataset.msg);
  if (e.target.id === 'msg-send') return kirimPesan($('#msg-text').value);
  const rd = e.target.closest('[data-baca]');
  if (rd) { db.set.dibaca = [...(db.set.dibaca || []), rd.dataset.baca].slice(-300); persist(); renderPesan(); return; }
  const gv = e.target.closest('[data-goto-view]'); if (gv) go(gv.dataset.gotoView);
});
function secTools(sec, r) {
  if (sec.id === 'wajib') {
    const b = ['<button class="mini-btn" data-fill="wajib-tepat">Semua tepat waktu</button>'];
    if (state.who === 'istri') b.push('<button class="mini-btn" data-fill="udzur">Sedang haid → isi Udzur</button>');
    return `<div class="sec-tools">${b.join('')}</div>`;
  }
  if (sec.id === 'sehat') {
    const y = addDays(state.date, -1);
    if (Object.keys(getRec(state.who, y)).some((k) => SEHAT_KEYS.includes(k)))
      return '<div class="sec-tools"><button class="mini-btn" data-fill="copy-sehat">Salin dari kemarin</button></div>';
  }
  return '';
}
function fieldHTML(f, r, times) {
  const v = r[f.k];
  const ptime = times && times[f.k] ? `<span class="ptime">🕐 ${times[f.k]}</span>` : '';
  const label = `<div class="field-label">${esc(f.l)}${ptime}${f.isNew ? ' <span class="tag-new">baru</span>' : ''}</div>${f.help ? `<div class="field-help">${esc(f.help)}</div>` : ''}`;
  if (f.t === 'num') {
    return `<div class="field">${label}<div class="num-wrap">
      <button class="stepper" data-step="-" data-k="${f.k}" aria-label="kurangi">−</button>
      <input type="number" inputmode="decimal" step="${f.step}" min="0" max="${f.max}" data-k="${f.k}" value="${v ?? ''}">
      <button class="stepper" data-step="+" data-k="${f.k}" aria-label="tambah">+</button>
      <span class="unit">${f.unit}${f.k === 'tilawah' && db.set.tilawah ? ` · target ${db.set.tilawah}` : ''}</span></div></div>`;
  }
  if (f.t === 'check') {
    return `<div class="field"><label class="toggle"><input type="checkbox" data-k="${f.k}" ${v ? 'checked' : ''}> ${esc(f.l)}${f.isNew ? ' <span class="tag-new">baru</span>' : ''}</label>${f.help ? `<div class="field-help" style="margin:4px 0 0 34px">${esc(f.help)}</div>` : ''}</div>`;
  }
  if (f.t === 'text') {
    return `<div class="field">${label}<textarea rows="3" data-k="${f.k}" placeholder="Tulis di sini…">${esc(v || '')}</textarea></div>`;
  }
  const chips = OPT[f.o].filter((o) => !o[3] || o[3] === state.who)
    .map(([val, lab, col]) => `<button class="chip ${col} ${v === val ? 'on' : ''}" data-k="${f.k}" data-v="${esc(val)}">${esc(lab)}</button>`).join('');
  return `<div class="field">${label}<div class="chips">${chips}</div></div>`;
}
function setRing(sel, val) {
  const el = $(sel);
  const p = val === null ? 0 : Math.round(val * 100);
  el.style.setProperty('--p', p);
  el.style.setProperty('--c', val === null ? 'var(--line)' : p >= 80 ? 'var(--g)' : p >= 50 ? 'var(--y)' : 'var(--r)');
  el.querySelector('span').textContent = pct(val);
}
function streak(who) {
  let n = 0; let d = todayISO();
  if (!Object.keys(getRec(who, d)).some((k) => k !== '_u')) d = addDays(d, -1); // hari ini belum diisi tak memutus streak
  while (Object.keys(getRec(who, d)).some((k) => IBADAH_KEYS.includes(k) || SEHAT_KEYS.includes(k))) { n++; d = addDays(d, -1); }
  return n;
}

// interaksi form (event delegation)
document.addEventListener('click', (e) => {
  const chip = e.target.closest('.chip');
  if (chip && $('#form').contains(chip)) {
    const cur = getRec(state.who, state.date)[chip.dataset.k];
    setField(state.who, state.date, chip.dataset.k, cur === chip.dataset.v ? '' : chip.dataset.v); // tap lagi = batal
    return renderIsi();
  }
  const st = e.target.closest('.stepper');
  if (st) {
    const f = SECTIONS.flatMap((s) => s.fields).find((x) => x.k === st.dataset.k);
    const cur = parseFloat(getRec(state.who, state.date)[f.k]);
    let base = isNaN(cur) ? (f.k === 'bbt' ? 36.5 : f.k === 'bb' ? lastValue(f.k) || 60 : 0) : cur;
    base = st.dataset.step === '+' ? base + f.step : base - f.step;
    base = Math.max(0, Math.round(base * 100) / 100);
    setField(state.who, state.date, f.k, base || '');
    return renderIsi();
  }
  const fill = e.target.closest('[data-fill]');
  if (fill) {
    const t = fill.dataset.fill;
    if (t === 'wajib-tepat') WAJIB.forEach((k) => setField(state.who, state.date, k, 'Tepat Waktu / Berjamaah'));
    if (t === 'udzur') {
      [...WAJIB, 'tahajud', 'dhuha'].forEach((k) => setField(state.who, state.date, k, 'Udzur (Haid)'));
      setField(state.who, state.date, 'fase', 'Haid / Menstruasi');
    }
    if (t === 'copy-sehat') {
      const y = getRec(state.who, addDays(state.date, -1));
      SEHAT_KEYS.forEach((k) => y[k] && setField(state.who, state.date, k, y[k]));
      toast('Disalin dari kemarin — ubah yang berbeda');
    }
    return renderIsi();
  }
});
document.addEventListener('change', (e) => {
  const el = e.target;
  if (!$('#form').contains(el) || !el.dataset.k) return;
  if (el.type === 'checkbox') setField(state.who, state.date, el.dataset.k, el.checked ? true : '');
  else if (el.type === 'number') setField(state.who, state.date, el.dataset.k, el.value === '' ? '' : parseFloat(el.value));
  else setField(state.who, state.date, el.dataset.k, el.value.trim());
  if (el.dataset.k === 'haidMulai' && el.checked) setField(state.who, state.date, 'fase', 'Haid / Menstruasi');
  renderIsi();
});
let textTimer;
document.addEventListener('input', (e) => {
  const el = e.target;
  if (el.tagName === 'TEXTAREA' && $('#form').contains(el)) {
    clearTimeout(textTimer);
    textTimer = setTimeout(() => setField(state.who, state.date, el.dataset.k, el.value.trim()), 600);
  }
});
document.addEventListener('toggle', (e) => {
  const d = e.target;
  if (d.classList && d.classList.contains('sec')) { openSections[d.dataset.sec] = d.open; sessionStorage.setItem('promil.open', JSON.stringify(openSections)); }
}, true);
function lastValue(k) {
  const keys = Object.keys(db.rec).filter((x) => x.startsWith(state.who + '|')).sort().reverse();
  for (const x of keys) if (db.rec[x][k]) return db.rec[x][k];
  return null;
}

let savedTimer;
function flashSaved() { const n = $('#saved-note'); n.classList.add('show'); clearTimeout(savedTimer); savedTimer = setTimeout(() => n.classList.remove('show'), 1200); }

/* ======================= VIEW: REKAP ======================= */
function daysInRange() {
  if (state.range === '30') { const out = []; for (let i = 29; i >= 0; i--) out.push(addDays(todayISO(), -i)); return out; }
  const [y, m] = state.month.split('-').map(Number);
  const n = new Date(y, m, 0).getDate();
  return Array.from({ length: n }, (_, i) => `${state.month}-${pad(i + 1)}`);
}
const avg = (arr) => { const a = arr.filter((x) => x !== null); return a.length ? a.reduce((p, c) => p + c, 0) / a.length : null; };

function renderRekap() {
  const [y, m] = state.month.split('-').map(Number);
  $('#month-text').textContent = state.range === '30' ? '30 hari terakhir' : `${BULAN[m - 1]} ${y}`;
  $('#prev-month').disabled = $('#next-month').disabled = state.range === '30';
  const days = daysInRange();
  const R = { suami: days.map((d) => getRec('suami', d)), istri: days.map((d) => getRec('istri', d)) };
  const sc = {};
  for (const w of ['suami', 'istri']) sc[w] = { ib: R[w].map(skorIbadah), se: R[w].map(skorSehat) };

  const stat = (cls, k, v) => `<div class="stat ${cls}"><div class="k">${k}</div><div class="v">${pct(v)}</div><div class="bar"><i style="width:${v === null ? 0 : Math.round(v * 100)}%"></i></div></div>`;
  $('#avg-cards').innerHTML =
    stat('s', `Ibadah ${esc(nama('suami'))}`, avg(sc.suami.ib)) + stat('i', `Ibadah ${esc(nama('istri'))}`, avg(sc.istri.ib)) +
    stat('s', `Sehat ${esc(nama('suami'))}`, avg(sc.suami.se)) + stat('i', `Sehat ${esc(nama('istri'))}`, avg(sc.istri.se));

  const chart = (key) => days.map((d, i) => {
    const a = sc.suami[key][i]; const b = sc.istri[key][i];
    return `<div class="d" title="${fmtShort(d)}: ${pct(a)} / ${pct(b)}"><i class="s" style="height:${(a || 0) * 100}%"></i><i class="i" style="height:${(b || 0) * 100}%"></i></div>`;
  }).join('');
  $('#chart-ibadah').innerHTML = chart('ib');
  $('#chart-sehat').innerHTML = chart('se');

  const cnt = (w, fn) => R[w].filter(fn).length;
  const rows = [
    ['grp', 'Shalat wajib tepat waktu'],
    ...WAJIB.map((k) => [cap(k), (r) => r[k] === 'Tepat Waktu / Berjamaah', 'berjamaah / awal waktu']),
    ['Terlewat (semua waktu)', null, 'usahakan 0', (w) => R[w].reduce((s, r) => s + WAJIB.filter((k) => r[k] === 'Terlewat').length, 0)],
    ['grp', 'Sunnah & dzikir'],
    ['Tahajud', (r) => r.tahajud === 'Ya (Rutin)', 'doa di sepertiga malam'],
    ['Dhuha', (r) => r.dhuha === 'Ya (Rutin)', 'pembuka pintu rezeki'],
    ['Dzikir pagi-petang', (r) => r.dzikir === 'Ya'],
    ['Doa keturunan', (r) => r.doa === 'Ya'],
    ['Sedekah', (r) => r.sedekah === 'Ya'],
    ['Puasa sunnah', (r) => r.puasa === 'Ya'],
    ['Tilawah (total hal.)', null, db.set.tilawah ? `target ${db.set.tilawah}/hari` : '', (w) => R[w].reduce((s, r) => s + (parseFloat(r.tilawah) || 0), 0)],
    ['grp', 'Hidup sehat'],
    ['Suplemen promil', (r) => r.suplemen === 'Ya', 'asam folat, vit D, zinc'],
    ['Makan sehat', (r) => r.makan === 'Ya', 'minim gula & tepung'],
    ['Air ≥ 2 liter', (r) => r.air === '2 - 2.5 Liter (Ideal)' || r.air === '> 2.5 Liter'],
    ['Olahraga', (r) => r.olahraga && r.olahraga !== 'Tidak Olahraga', 'min. 3–4x seminggu'],
    ['Tidur 7–8 jam', (r) => r.tidur === 'Sangat Nyenyak (7-8 jam)', 'regulasi hormon'],
    ['Tidur sebelum 23.00', (r) => TIDUR_AWAL.includes(r.jamTidur), 'baik untuk hormon kesuburan'],
    ['Tidur lewat 00.00', (r) => r.jamTidur === '00.00 - 01.00' || r.jamTidur === 'Lewat 01.00', 'semakin kecil semakin baik'],
    ['Bebas rokok/kafein', (r) => r.rokok === 'Ya'],
    ['Stres (agak/tinggi)', (r) => r.mood === 'Agak Stres' || r.mood === 'Stres Tinggi', 'semakin kecil semakin baik'],
  ];
  let t = `<tr><th>Indikator</th><th class="n">${esc(nama('suami'))}</th><th class="n">${esc(nama('istri'))}</th></tr>`;
  for (const row of rows) {
    if (row[0] === 'grp') { t += `<tr class="grp"><td colspan="3">${row[1]}</td></tr>`; continue; }
    const [label, fn, tgt, custom] = row;
    const a = custom ? custom('suami') : cnt('suami', fn);
    const b = custom ? custom('istri') : cnt('istri', fn);
    t += `<tr><td>${label}${tgt ? `<span class="tgt">${tgt}</span>` : ''}</td><td class="n s">${a}</td><td class="n i">${b}</td></tr>`;
  }
  $('#rekap-table').innerHTML = t;
  renderBerat();
}
function bmiInfo(kg, cm) {
  if (!kg || !cm) return '';
  const b = kg / ((cm / 100) ** 2);
  // kategori Asia-Pasifik (WHO), umum dipakai di Indonesia
  const [kat, c] = b < 18.5 ? ['kurang', 'y'] : b < 23 ? ['normal', 'g'] : b < 25 ? ['berlebih', 'y'] : ['obesitas', 'r'];
  return ` · BMI <b>${b.toFixed(1)}</b> <span class="pill ${c}">${kat}</span>`;
}
function renderBerat() {
  const end = todayISO(); const days = []; for (let d = addDays(end, -119); d <= end; d = addDays(d, 1)) days.push(d);
  const series = ['suami', 'istri'].map((w) => ({ w, cls: w === 'suami' ? 's' : 'i', pts: days.map((d) => ({ d, y: parseFloat(getRec(w, d).bb) })).filter((p) => !isNaN(p.y)) }));
  const has = series.some((s) => s.pts.length);
  const info = series.map((s) => {
    const last = s.pts[s.pts.length - 1];
    if (!last) return `<div>${esc(nama(s.w))}: <span class="muted">belum ada data</span></div>`;
    const first = s.pts[0]; const delta = last.y - first.y;
    const tinggi = parseFloat(db.set['tinggi_' + s.w]);
    return `<div><span class="lg lg-${s.cls}"></span> ${esc(nama(s.w))}: <b>${last.y} kg</b>${s.pts.length > 1 ? ` <span class="muted">(${delta > 0 ? '+' : ''}${delta.toFixed(1)} kg)</span>` : ''}${bmiInfo(last.y, tinggi)}</div>`;
  }).join('');
  const hint = !db.set.tinggi_suami || !db.set.tinggi_istri ? '<p class="small muted">Isi tinggi badan di menu Lainnya agar BMI tampil.</p>' : '';
  $('#berat-card').innerHTML = `<h3>Berat badan &amp; BMI <span class="small muted">(120 hari)</span></h3>
    <div class="berat-info">${info}</div>
    ${has && series.some((s) => s.pts.length >= 2) ? lineChart(days, series.filter((s) => s.pts.length), { dec: 1, unit: ' kg' }) : '<p class="small muted">Isi <b>Berat badan</b> di bagian Gaya Hidup Sehat (cukup seminggu sekali) untuk melihat grafiknya.</p>'}
    ${hint}<p class="small muted">BMI ideal untuk promil: 18,5–22,9. Berat badan yang terlalu rendah maupun berlebih bisa memengaruhi kesuburan.</p>`;
}
const cap = (s) => s[0].toUpperCase() + s.slice(1);

/* ======================= SIKLUS ======================= */
function haidStarts() {
  return Object.keys(db.rec).filter((k) => k.startsWith('istri|') && db.rec[k].haidMulai).map((k) => k.slice(6)).sort();
}
function cycleLength(starts) {
  const gaps = [];
  for (let i = 1; i < starts.length; i++) { const g = diffDays(starts[i - 1], starts[i]); if (g >= 20 && g <= 45) gaps.push(g); }
  const last = gaps.slice(-6);
  return last.length ? Math.round(last.reduce((a, b) => a + b, 0) / last.length) : (parseInt(db.set.siklus, 10) || 28);
}
// info siklus untuk tanggal tertentu, berdasarkan haid terakhir <= tanggal itu
function cycleInfo(date) {
  const starts = haidStarts().filter((s) => s <= date);
  if (!starts.length) return null;
  const last = starts[starts.length - 1];
  const len = cycleLength(haidStarts());
  const day = diffDays(last, date) + 1;
  // test pack positif setelah haid terakhir -> mode kehamilan (HPHT = hari pertama haid terakhir)
  const pos = istriDates(last, date).find((d) => getRec('istri', d).testpack === 'Positif');
  if (pos) {
    const hari = diffDays(last, date);
    return { last, len, day, preg: { pos, minggu: Math.floor(hari / 7), hari: hari % 7, hpl: addDays(last, 280) } };
  }
  if (day > len + 20) return null;
  const nextHaid = addDays(last, len);
  // ovulasi: sehari setelah LH positif pertama di siklus ini; kalau tidak ada, perkiraan kalender
  const lhPos = istriDates(last, date).find((d) => getRec('istri', d).lh === 'Positif');
  const ovul = lhPos ? addDays(lhPos, 1) : addDays(nextHaid, -14);
  const fStart = addDays(ovul, -5); const fEnd = addDays(ovul, 1);
  const dpo = diffDays(ovul, date);
  const testDate = addDays(ovul, 14);
  return {
    last, len, day, nextHaid, ovul, lhPos, fStart, fEnd, dpo, testDate, testEarly: addDays(ovul, 10),
    inFertile: date >= fStart && date <= fEnd, toFertile: diffDays(date, fStart), tww: dpo >= 1 && dpo <= 18,
  };
}
// tanggal-tanggal istri yang punya isian, dari a s/d b
function istriDates(a, b) {
  return Object.keys(db.rec).filter((k) => k.startsWith('istri|')).map((k) => k.slice(6)).filter((d) => d >= a && d <= b).sort();
}
function renderSiklus() {
  const today = todayISO();
  const c = cycleInfo(today);
  const starts = haidStarts();
  $('#cycle-now').innerHTML = c && c.preg
    ? `<div class="small muted">Alhamdulillah 🤲</div><div class="day">🤰 ${c.preg.minggu} minggu ${c.preg.hari} hari</div>
       <div class="small">usia kehamilan dihitung dari hari pertama haid terakhir (${fmtShort(c.last)})</div>
       <div class="row2">
         <div>Perkiraan lahir (HPL)<b>${fmtLong(c.preg.hpl)}</b></div>
         <div>Test pack positif<b>${fmtShort(c.preg.pos)}</b></div>
       </div>
       <p class="small">Segera periksa ke dokter kandungan / bidan untuk memastikan kehamilan dan mulai kontrol rutin. Semoga sehat ibu dan janinnya.</p>
       <p class="small muted">Kalau ternyata belum hamil, hapus isian "test pack positif" itu atau tandai hari pertama haid berikutnya.</p>`
    : c && c.tww && today > c.fEnd
    ? `<div class="small muted">Two Week Wait (masa menunggu)</div><div class="day">${c.dpo} DPO</div>
       <div class="small">hari ke-${c.dpo} setelah ${c.lhPos ? 'ovulasi (dari tes LH positif)' : 'perkiraan ovulasi'} · hari ke-${c.day} siklus</div>
       <div class="row2">
         <div>Test pack paling cepat<b>${fmtShort(c.testEarly)}</b><span class="muted">hasil bisa masih samar</span></div>
         <div>Test pack paling akurat<b>${fmtShort(c.testDate)}</b><span class="muted">pakai urin pagi</span></div>
         <div>Perkiraan haid<b>${fmtShort(c.nextHaid)}</b></div>
         <div>${c.day > c.len ? '<b>Terlambat ' + (c.day - c.len) + ' hari</b>Saatnya test pack 🤲' : 'Tetap tenang, perbanyak doa 🤍'}</div>
       </div>`
    : c
    ? `<div class="small muted">Hari ini</div><div class="day">Hari ke-${c.day}</div>
       <div class="small">siklus · rata-rata ${c.len} hari${starts.length < 3 ? ' (perkiraan akan makin akurat setelah 2–3 siklus tercatat)' : ''}</div>
       <div class="row2">
         <div>Perkiraan masa subur<b>${fmtShort(c.fStart)} – ${fmtShort(c.fEnd)}</b></div>
         <div>${c.lhPos ? 'Ovulasi (dari tes LH+)' : 'Perkiraan ovulasi'}<b>${fmtShort(c.ovul)}</b></div>
         <div>Perkiraan haid berikutnya<b>${fmtShort(c.nextHaid)}</b></div>
         <div>${c.day > c.len ? '<b>Terlambat ' + (c.day - c.len) + ' hari</b>Pertimbangkan test pack 🤲' : 'Haid terakhir<b>' + fmtShort(c.last) + '</b>'}</div>
       </div>`
    : `<h3>Belum ada data haid</h3><p class="small">Di menu <b>Isi</b> (pilih 👩 Istri), buka bagian <b>Siklus &amp; Masa Subur</b> lalu centang <b>"Hari ini hari pertama haid"</b> pada tanggal haid terakhir. Setelah itu perkiraan masa subur akan muncul di sini.</p>`;

  const [y, m] = state.cal.split('-').map(Number);
  $('#cal-text').textContent = `${BULAN[m - 1]} ${y}`;
  const first = new Date(y, m - 1, 1);
  const lead = (first.getDay() + 6) % 7; // Senin = 0
  const n = new Date(y, m, 0).getDate();
  let html = '<button class="blank"></button>'.repeat(lead);
  for (let i = 1; i <= n; i++) {
    const d = `${state.cal}-${pad(i)}`;
    const r = getRec('istri', d);
    const ci = cycleInfo(d);
    const cls = [];
    if (r.fase === 'Haid / Menstruasi' || r.haidMulai || r.subuh === 'Udzur (Haid)') cls.push('haid');
    else if (ci && !ci.preg && d === ci.ovul) cls.push('ovul');
    else if (ci && !ci.preg && ci.inFertile) cls.push('subur');
    if (d === today) cls.push('today');
    const mk = (r.jima ? '💞' : '') + (r.lh === 'Positif' ? '🔆' : '') + (r.testpack === 'Positif' ? '✨' : '');
    html += `<button class="${cls.join(' ')}" data-goto="${d}">${i}<span class="mk">${mk}</span></button>`;
  }
  $('#cal').innerHTML = html;
  renderBBT(c);

  const items = Object.entries(db.rec).filter(([k, v]) => k.startsWith('medis|') && !v._del).map(([k, v]) => ({ id: k, ...v }))
    .sort((a, b) => (b.tgl || '').localeCompare(a.tgl || ''));
  $('#medis-list').innerHTML = items.length
    ? items.map((x) => `<li><div class="when">${x.tgl ? fmtShort(x.tgl) + '<br>' + x.tgl.slice(0, 4) : ''}${x.tgl > today ? '<br><b>akan datang</b>' : ''}</div><div class="what"><b>${esc(x.judul)}</b>${x.catatan ? '\n' + esc(x.catatan) : ''}</div><button class="del" data-del="${x.id}" aria-label="hapus">×</button></li>`).join('')
    : '<li class="small muted">Belum ada catatan. Simpan jadwal kontrol, hasil USG, analisa sperma, HSG, lab hormon, dsb.</li>';
}
/* ---------- Grafik garis sederhana (SVG) ---------- */
// series: [{ cls, pts: [{ d: 'YYYY-MM-DD', y }] }]; days: daftar tanggal sumbu-x; marks: [{ d, cls, label }]
function lineChart(days, series, { marks = [], dec = 1, unit = '' } = {}) {
  const W = 340; const H = 170; const L = 36; const R = 8; const T = 12; const B = 24;
  const all = series.flatMap((s) => s.pts.map((p) => p.y));
  if (!all.length) return '';
  let lo = Math.min(...all); let hi = Math.max(...all);
  const padY = Math.max((hi - lo) * 0.15, dec === 2 ? 0.1 : 0.5); lo -= padY; hi += padY;
  const x = (d) => L + (days.indexOf(d) / Math.max(days.length - 1, 1)) * (W - L - R);
  const y = (v) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  let g = '';
  for (let i = 0; i <= 3; i++) {
    const v = lo + ((hi - lo) * i) / 3;
    g += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="grid"/><text x="${L - 4}" y="${y(v) + 3}" class="ax" text-anchor="end">${v.toFixed(dec)}</text>`;
  }
  const step = Math.ceil(days.length / 6);
  days.forEach((d, i) => { if (i % step === 0) g += `<text x="${x(d)}" y="${H - 6}" class="ax" text-anchor="middle">${fmtShort(d).replace(' ', ' ')}</text>`; });
  marks.forEach((m, i) => {
    if (!days.includes(m.d)) return;
    const xm = x(m.d); const right = xm > W - 70; // label di kiri garis kalau dekat tepi kanan
    g += `<line x1="${xm}" x2="${xm}" y1="${T}" y2="${H - B}" class="mk ${m.cls}"/><text x="${right ? xm - 3 : xm + 3}" y="${T + 9 + (i % 2) * 11}" text-anchor="${right ? 'end' : 'start'}" class="ax ${m.cls}">${m.label}</text>`;
  });
  for (const s of series) {
    const pts = s.pts.filter((p) => days.includes(p.d));
    if (!pts.length) continue;
    g += `<polyline class="ln ${s.cls}" points="${pts.map((p) => `${x(p.d)},${y(p.y)}`).join(' ')}"/>`;
    g += pts.map((p) => `<circle class="pt ${s.cls}" cx="${x(p.d)}" cy="${y(p.y)}" r="3"><title>${fmtShort(p.d)}: ${p.y}${unit}</title></circle>`).join('');
  }
  return `<svg viewBox="0 0 ${W} ${H}" class="lchart" role="img">${g}</svg>`;
}
function renderBBT(c) {
  const end = todayISO();
  const start = c && !c.preg ? c.last : addDays(end, -34);
  const days = []; for (let d = start; d <= end; d = addDays(d, 1)) days.push(d);
  const pts = days.map((d) => ({ d, y: parseFloat(getRec('istri', d).bbt) })).filter((p) => !isNaN(p.y));
  const marks = [];
  if (c && !c.preg) marks.push({ d: c.ovul, cls: 'ov', label: c.lhPos ? 'ovulasi' : 'perk. ovulasi' });
  days.forEach((d) => { if (getRec('istri', d).lh === 'Positif') marks.push({ d, cls: 'lh', label: 'LH+' }); });
  let note = '';
  if (pts.length >= 6) {
    // pola bifasik: rata-rata 3 hari terakhir naik >= 0.2°C dibanding 6 hari sebelumnya
    const v = pts.map((p) => p.y); const n = v.length;
    const a = v.slice(-3).reduce((s, x) => s + x, 0) / 3; const b = v.slice(-9, -3).reduce((s, x) => s + x, 0) / v.slice(-9, -3).length;
    if (a - b >= 0.2) note = `<p class="small">📈 Suhu naik ±${(a - b).toFixed(2)}°C dibanding hari-hari sebelumnya — tanda ovulasi kemungkinan sudah terjadi.</p>`;
  }
  $('#bbt-chart').innerHTML = pts.length >= 2
    ? lineChart(days, [{ cls: 'i', pts }], { marks, dec: 2, unit: '°C' }) + note
    : '<p class="small muted">Belum cukup data. Isi <b>Suhu basal (BBT)</b> setiap pagi di bagian Siklus &amp; Masa Subur — minimal 2 hari agar grafik muncul.</p>';
}

$('#cal').addEventListener('click', (e) => {
  const b = e.target.closest('[data-goto]'); if (!b) return;
  state.date = b.dataset.goto; state.who = 'istri'; go('isi');
});
$('#medis-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const id = 'medis|' + Date.now().toString(36);
  db.rec[id] = { tgl: $('#medis-tgl').value, judul: $('#medis-judul').value.trim(), catatan: $('#medis-cat').value.trim(), _u: Date.now() };
  persist(); scheduleSync();
  e.target.reset(); $('#medis-tgl').value = todayISO();
  renderSiklus(); toast('Catatan ditambahkan');
});
$('#medis-list').addEventListener('click', (e) => {
  const b = e.target.closest('[data-del]'); if (!b) return;
  if (!confirm('Hapus catatan ini?')) return;
  db.rec[b.dataset.del] = { _del: 1, _u: Date.now() }; // tanda hapus agar ikut tersinkron
  persist(); scheduleSync(); renderSiklus();
});

/* ======================= VIEW: LAINNYA ======================= */
function renderLain() {
  $('#set-suami').value = db.set.suami || '';
  $('#set-istri').value = db.set.istri || '';
  $('#set-siklus').value = db.set.siklus || 28;
  $('#set-tilawah').value = db.set.tilawah ?? 5;
  $('#set-tinggi-suami').value = db.set.tinggi_suami || '';
  $('#set-tinggi-istri').value = db.set.tinggi_istri || '';
  $('#set-kota').innerHTML = '<option value="">— pilih kota —</option>'
    + `<option value="__gps" ${db.set.lat != null ? 'selected' : ''}>📍 Lokasi saya (GPS)</option>`
    + Object.keys(KOTA).sort((a, b) => a.localeCompare(b)).map((k) => `<option ${db.set.kota === k && db.set.lat == null ? 'selected' : ''}>${k}</option>`).join('');
  const w = waktuShalat(todayISO());
  $('#jadwal-hari-ini').innerHTML = w ? Object.entries(w).map(([k, v]) => `<div><small>${SHALAT_NAMA[k]}</small><b>${v}</b></div>`).join('') : '';
  $('#set-url').value = db.set.url || '';
  $('#set-token').value = db.set.token || '';
  $('#set-auto').checked = !!db.set.auto;
  const n = Object.keys(db.rec).filter((k) => /^(suami|istri)\|/.test(k)).length;
  $('#data-info').textContent = `${n} hari-isian tersimpan di HP ini.` + (db.set.lastSync ? ` Sinkron terakhir: ${new Date(db.set.lastSync).toLocaleString('id-ID')}.` : '');
}
const bindSet = (sel, key, fn = (v) => v) => $(sel).addEventListener('change', (e) => {
  db.set[key] = fn(e.target.type === 'checkbox' ? e.target.checked : e.target.value.trim()); persist(); applyNames();
});
bindSet('#set-suami', 'suami'); bindSet('#set-istri', 'istri');
bindSet('#set-siklus', 'siklus', (v) => parseInt(v, 10) || 28);
bindSet('#set-tilawah', 'tilawah', (v) => parseInt(v, 10) || 0);
bindSet('#set-tinggi-suami', 'tinggi_suami', (v) => parseFloat(v) || '');
bindSet('#set-tinggi-istri', 'tinggi_istri', (v) => parseFloat(v) || '');
$('#set-kota').addEventListener('change', (e) => {
  if (e.target.value === '__gps') { if (db.set.lat == null) $('#btn-gps').click(); return; }
  db.set.kota = e.target.value; delete db.set.lat; delete db.set.lng; delete db.set.tz;
  persist(); renderLain();
});
$('#btn-gps').onclick = () => {
  if (!navigator.geolocation) return toast('HP ini tidak mendukung lokasi');
  toast('Mencari lokasi…');
  navigator.geolocation.getCurrentPosition((p) => {
    db.set.lat = +p.coords.latitude.toFixed(4); db.set.lng = +p.coords.longitude.toFixed(4);
    db.set.tz = -new Date().getTimezoneOffset() / 60;
    persist(); renderLain(); toast('Lokasi tersimpan ✓');
  }, () => { toast('Izin lokasi ditolak — aktifkan izin lokasi untuk browser, atau pilih kota terdekat'); renderLain(); }, { timeout: 15000, enableHighAccuracy: false });
};
bindSet('#set-url', 'url'); bindSet('#set-token', 'token'); bindSet('#set-auto', 'auto');

function download(name, text, type) {
  const blob = new Blob([text], { type });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
$('#btn-backup').onclick = () => download(`promil-cadangan-${todayISO()}.json`, JSON.stringify({ app: 'promil', v: 1, rec: db.rec, set: { ...db.set, token: '' } }, null, 1), 'application/json');
$('#btn-restore').onclick = () => $('#file-json').click();
$('#file-json').onchange = async (e) => {
  const f = e.target.files[0]; if (!f) return;
  try {
    const d = JSON.parse(await f.text());
    if (!d.rec) throw new Error('format tidak dikenali');
    const n = mergeRecords(d.rec);
    for (const k of ['suami', 'istri', 'siklus', 'tilawah']) if (d.set && d.set[k] && !db.set[k]) db.set[k] = d.set[k];
    persist(); refresh(); toast(`${n} isian dipulihkan`);
  } catch (err) { toast('Gagal membaca cadangan: ' + err.message); }
  e.target.value = '';
};
$('#btn-wipe').onclick = () => {
  if (!confirm('Hapus SEMUA data di HP ini? (Data di Google Sheets tidak ikut terhapus)')) return;
  if (!confirm('Yakin? Tindakan ini tidak bisa dibatalkan. Unduh cadangan dulu jika ragu.')) return;
  db.rec = {}; db.set.lastSync = 0; persist(); refresh(); toast('Data dihapus');
};

// CSV pakai pemisah titik koma agar langsung rapi di Excel berbahasa Indonesia
const CSV_COLS = [['subuh', 'Subuh'], ['dzuhur', 'Dzuhur'], ['ashar', 'Ashar'], ['maghrib', 'Maghrib'], ['isya', 'Isya'], ['tahajud', 'Tahajud'], ['dhuha', 'Dhuha'], ['dzikir', 'Dzikir / Tilawah'],
  ['tilawah', 'Tilawah (hal)'], ['doa', 'Doa Keturunan'], ['istighfar', 'Istighfar'], ['sedekah', 'Sedekah'], ['puasa', 'Puasa Sunnah'],
  ['makan', 'Pola Makan Sehat'], ['suplemen', 'Suplemen Promil'], ['air', 'Air Putih'], ['olahraga', 'Olahraga'], ['tidur', 'Kualitas Tidur'], ['mood', 'Kondisi Mood/Stres'], ['rokok', 'Bebas Rokok/Kafein'],
  ['jamTidur', 'Jam Mulai Tidur'], ['panas', 'Hindari Panas'], ['gadget', 'Tidur Tanpa HP'], ['bb', 'Berat Badan (kg)'],
  ['haidMulai', 'Hari Pertama Haid'], ['fase', 'Fase Siklus / Ovulasi'], ['lh', 'Tes LH'], ['lendir', 'Lendir Serviks'], ['bbt', 'Suhu Basal'], ['jima', 'Berhubungan'], ['testpack', 'Test Pack'], ['catatan', 'Catatan Harian']];
$('#btn-csv').onclick = () => {
  const q = (v) => { const s = v === true ? 'Ya' : String(v ?? '').replace('.', ','); return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const lines = [['Orang', 'Tanggal', 'Hari', ...CSV_COLS.map((c) => c[1]), 'Skor Ibadah (%)', 'Skor Sehat (%)'].join(';')];
  const keys = Object.keys(db.rec).filter((k) => /^(suami|istri)\|/.test(k)).sort((a, b) => a.slice(a.indexOf('|')).localeCompare(b.slice(b.indexOf('|'))) || a.localeCompare(b));
  for (const k of keys) {
    const [w, d] = k.split('|'); const r = db.rec[k];
    const si = skorIbadah(r); const ss = skorSehat(r);
    lines.push([nama(w), d, HARI[parse(d).getDay()], ...CSV_COLS.map((c) => (c[0] === 'tilawah' || c[0] === 'bb' || c[0] === 'bbt') ? q(r[c[0]]) : q(r[c[0]])),
      si === null ? '' : Math.round(si * 100), ss === null ? '' : Math.round(ss * 100)].join(';'));
  }
  download(`promil-log-${todayISO()}.csv`, '﻿' + lines.join('\r\n'), 'text/csv;charset=utf-8');
};

/* ---------- Impor dari Excel lama (pakai SheetJS dari CDN, dimuat saat dibutuhkan) ---------- */
const XLSX_HEAD = {
  'Subuh': 'subuh', 'Dzuhur': 'dzuhur', 'Ashar': 'ashar', 'Maghrib': 'maghrib', 'Isya': 'isya', 'Tahajud': 'tahajud', 'Dhuha': 'dhuha',
  'Dzikir / Tilawah': 'dzikir', 'Pola Makan Sehat': 'makan', 'Suplemen Promil': 'suplemen', 'Air Putih': 'air', 'Olahraga': 'olahraga',
  'Kualitas Tidur': 'tidur', 'Kondisi Mood/Stres': 'mood', 'Bebas Rokok/Kafein': 'rokok', 'Fase Siklus / Ovulasi': 'fase', 'Catatan Harian': 'catatan',
};
function loadScript(src) {
  return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('tidak bisa memuat pembaca Excel (cek internet)')); document.head.appendChild(s); });
}
$('#btn-import-xlsx').onclick = () => $('#file-xlsx').click();
$('#file-xlsx').onchange = async (e) => {
  const f = e.target.files[0]; if (!f) return;
  try {
    if (!window.XLSX) await loadScript('https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js');
    const wb = XLSX.read(await f.arrayBuffer(), { type: 'array' });
    const incoming = {};
    for (const [sheet, who] of [['Log_Suami', 'suami'], ['Log_Istri', 'istri']]) {
      const ws = wb.Sheets[sheet]; if (!ws) continue;
      const rows = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: null });
      const hi = rows.findIndex((r) => r && r[0] === 'Tanggal');
      if (hi < 0) continue;
      const head = rows[hi];
      for (const row of rows.slice(hi + 1)) {
        if (!row || typeof row[0] !== 'number') continue;
        const d = new Date(Date.UTC(1899, 11, 30) + Math.round(row[0]) * 86400000).toISOString().slice(0, 10);
        const r = {};
        head.forEach((h, i) => { const k = XLSX_HEAD[h]; const v = row[i]; if (k && v !== null && v !== '' && !(typeof v === 'string' && v.startsWith('='))) r[k] = typeof v === 'string' ? v.trim() : v; });
        if (Object.keys(r).length) incoming[keyOf(who, d)] = r;
      }
    }
    let n = 0;
    for (const [k, r] of Object.entries(incoming)) {
      const cur = db.rec[k] || {}; let changed = false;
      for (const [f2, v] of Object.entries(r)) if (cur[f2] === undefined) { cur[f2] = v; changed = true; } // isian di aplikasi diutamakan
      if (changed) { cur._u = Date.now(); db.rec[k] = cur; n++; }
    }
    persist(); refresh(); scheduleSync();
    toast(n ? `${n} hari diimpor dari Excel ✓` : 'Tidak ada data baru di file Excel');
  } catch (err) { toast('Gagal impor: ' + err.message); }
  e.target.value = '';
};

/* ======================= SINKRON GOOGLE SHEETS ======================= */
function mergeRecords(remote) {
  let n = 0;
  for (const [k, r] of Object.entries(remote || {})) {
    const cur = db.rec[k];
    if (!cur || (r._u || 0) > (cur._u || 0)) { db.rec[k] = r; n++; }
  }
  return n;
}
let syncTimer; let syncing = false;
function scheduleSync() {
  if (!db.set.auto || !db.set.url) return;
  clearTimeout(syncTimer); syncTimer = setTimeout(() => sync(false), 4000);
}
function dot(s) { $('#sync-dot').className = 'sync-dot ' + s; }
async function sync(manual) {
  if (!db.set.url) { if (manual) toast('Isi URL Apps Script dulu'); dot(''); return; }
  if (syncing) return; syncing = true; dot('busy');
  $('#sync-status').textContent = 'Menyinkronkan…';
  try {
    const res = await fetch(db.set.url, {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // text/plain = tanpa preflight CORS
      body: JSON.stringify({ token: db.set.token, records: db.rec }),
    });
    const j = await res.json();
    if (j.error) throw new Error(j.error);
    const n = mergeRecords(j.records);
    db.set.lastSync = Date.now(); persist(); dot('ok');
    $('#sync-status').textContent = `✓ Tersinkron ${new Date().toLocaleTimeString('id-ID')}${n ? ` · ${n} isian baru diterima` : ''}`;
    if (n) refresh(true);
    if (manual) toast('Sinkron berhasil ✓');
  } catch (err) {
    dot('err');
    $('#sync-status').textContent = '✗ Gagal: ' + err.message;
    if (manual) toast('Sinkron gagal: ' + err.message);
  } finally { syncing = false; }
}
$('#btn-sync').onclick = () => sync(true);
window.addEventListener('online', () => scheduleSync());
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && db.set.url && db.set.auto) sync(false); });

/* ======================= NAVIGASI ======================= */
function go(view) {
  state.view = view;
  $$('.view').forEach((v) => { v.hidden = v.id !== 'view-' + view; });
  $$('.bottom-nav button').forEach((b) => b.classList.toggle('on', b.dataset.view === view));
  refresh();
  window.scrollTo({ top: 0 });
}
function applyNames() {
  $('#nama-suami').textContent = nama('suami');
  $('#nama-istri').textContent = nama('istri');
  $$('.who-btn').forEach((b) => b.classList.toggle('on', b.dataset.who === state.who));
  $('.topbar .who').style.visibility = state.view === 'isi' ? 'visible' : 'hidden';
}
function refresh(keepFocus) {
  if (keepFocus && document.activeElement && document.activeElement.tagName === 'TEXTAREA') return; // jangan ganggu saat mengetik
  applyNames();
  if (state.view === 'isi') renderIsi();
  if (state.view === 'rekap') renderRekap();
  if (state.view === 'siklus') renderSiklus();
  if (state.view === 'lain') renderLain();
}
$$('.bottom-nav button').forEach((b) => (b.onclick = () => go(b.dataset.view)));
$$('.who-btn').forEach((b) => (b.onclick = () => { state.who = b.dataset.who; db.set.who = state.who; persist(); refresh(); }));
$('#prev-day').onclick = () => { state.date = addDays(state.date, -1); renderIsi(); };
$('#next-day').onclick = () => { state.date = addDays(state.date, 1); renderIsi(); };
$('#go-today').onclick = () => { state.date = todayISO(); renderIsi(); };
$('#date-input').onchange = (e) => { if (e.target.value) { state.date = e.target.value; renderIsi(); } };
const shiftMonth = (ym, n) => { const [y, m] = ym.split('-').map(Number); const d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
$('#prev-month').onclick = () => { state.month = shiftMonth(state.month, -1); renderRekap(); };
$('#next-month').onclick = () => { state.month = shiftMonth(state.month, 1); renderRekap(); };
$('#prev-cal').onclick = () => { state.cal = shiftMonth(state.cal, -1); renderSiklus(); };
$('#next-cal').onclick = () => { state.cal = shiftMonth(state.cal, 1); renderSiklus(); };
$$('#range-seg button').forEach((b) => (b.onclick = () => { state.range = b.dataset.range; $$('#range-seg button').forEach((x) => x.classList.toggle('on', x === b)); renderRekap(); }));

// geser kiri/kanan untuk ganti hari
let tx = null; let ty = null;
$('#view-isi').addEventListener('touchstart', (e) => { if (e.target.closest('input,textarea')) return; tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
$('#view-isi').addEventListener('touchend', (e) => {
  if (tx === null) return;
  const dx = e.changedTouches[0].clientX - tx; const dy = e.changedTouches[0].clientY - ty; tx = null;
  if (Math.abs(dx) > 80 && Math.abs(dy) < 50) { state.date = addDays(state.date, dx < 0 ? 1 : -1); renderIsi(); }
}, { passive: true });

let toastTimer;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2600); }

/* ======================= MULAI ======================= */
$('#medis-tgl').value = todayISO();
go('isi');
if (db.set.url && db.set.auto) sync(false); else dot(db.set.url ? '' : '');
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
// perbarui hitung mundur shalat tiap menit
setInterval(() => { if (state.view === 'isi' && state.date === todayISO() && !document.hidden) renderShalatBar(); }, 60000);
document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'msg-text') kirimPesan(e.target.value); });
