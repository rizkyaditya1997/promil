/**
 * Sinkron Log Promil & Ibadah  <->  Google Sheets
 *
 * Cara pasang (sekali saja, oleh salah satu dari suami/istri):
 * 1. Buat Google Sheet baru (nama bebas, mis. "Log Promil").
 * 2. Menu Ekstensi > Apps Script. Hapus isi Code.gs, tempel seluruh file ini.
 * 3. Ganti KODE_RAHASIA di bawah dengan kata sandi buatan sendiri.
 * 4. Klik Deploy > New deployment > pilih jenis "Web app".
 *      Execute as : Me (akun Anda)
 *      Who has access : Anyone
 *    Klik Deploy, izinkan akses, lalu salin "Web app URL" (berakhiran /exec).
 * 5. Di aplikasi (menu Lainnya) pada HP suami DAN istri: tempel URL + kode rahasia yang sama.
 *
 * Data disimpan di sheet "data" (satu baris per orang per tanggal).
 * Sheet "tabel" berisi versi yang mudah dibaca, dibuat ulang setiap sinkron.
 */
const KODE_RAHASIA = 'GANTI_DENGAN_KODE_RAHASIA_ANDA';

const KOLOM = [
  ['subuh', 'Subuh'], ['dzuhur', 'Dzuhur'], ['ashar', 'Ashar'], ['maghrib', 'Maghrib'], ['isya', 'Isya'],
  ['tahajud', 'Tahajud'], ['dhuha', 'Dhuha'], ['dzikir', 'Dzikir'], ['tilawah', 'Tilawah (hal)'], ['doa', 'Doa Keturunan'],
  ['istighfar', 'Istighfar'], ['sedekah', 'Sedekah'], ['puasa', 'Puasa Sunnah'],
  ['makan', 'Pola Makan Sehat'], ['suplemen', 'Suplemen'], ['air', 'Air Putih'], ['olahraga', 'Olahraga'],
  ['tidur', 'Kualitas Tidur'], ['jamTidur', 'Jam Mulai Tidur'], ['mood', 'Mood/Stres'], ['rokok', 'Bebas Rokok/Kafein'], ['panas', 'Hindari Panas'],
  ['gadget', 'Tidur Tanpa HP'], ['bb', 'Berat Badan'], ['haidMulai', 'Hari Pertama Haid'], ['fase', 'Fase Siklus'],
  ['lh', 'Tes LH'], ['lendir', 'Lendir Serviks'], ['bbt', 'Suhu Basal'], ['jima', 'Berhubungan'], ['testpack', 'Test Pack'], ['catatan', 'Catatan'],
];

function doGet() {
  return json_({ ok: true, pesan: 'Server sinkron Log Promil aktif.' });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    const body = JSON.parse(e.postData.contents || '{}');
    if (KODE_RAHASIA === 'GANTI_DENGAN_KODE_RAHASIA_ANDA') return json_({ error: 'Kode rahasia di Code.gs belum diganti' });
    if (body.token !== KODE_RAHASIA) return json_({ error: 'Kode rahasia salah' });

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sh = ss.getSheetByName('data') || ss.insertSheet('data');

    // 1) baca data yang sudah ada
    const map = {};
    const vals = sh.getDataRange().getDisplayValues();
    for (let i = 1; i < vals.length; i++) {
      const key = vals[i][0];
      const raw = vals[i][3];
      if (key && raw) { try { map[key] = JSON.parse(raw); } catch (err) { /* lewati baris rusak */ } }
    }

    // 2) gabungkan: yang paling baru diperbarui (_u) yang dipakai
    const incoming = body.records || {};
    Object.keys(incoming).forEach(function (k) {
      const r = incoming[k];
      if (!map[k] || (r._u || 0) > (map[k]._u || 0)) map[k] = r;
    });

    // 3) tulis ulang sheet "data"
    const keys = Object.keys(map).sort();
    const rows = [['key', 'orang', 'diperbarui', 'data_json']];
    keys.forEach(function (k) {
      rows.push([k, k.split('|')[0], new Date(map[k]._u || 0), JSON.stringify(map[k])]);
    });
    sh.clearContents();
    sh.getRange(1, 4, rows.length, 1).setNumberFormat('@'); // simpan JSON sebagai teks
    sh.getRange(1, 1, rows.length, 4).setValues(rows);

    tulisTabel_(ss, map, keys);
    return json_({ ok: true, records: map });
  } catch (err) {
    return json_({ error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

// Sheet "tabel": tampilan rapi untuk dibaca/difilter di Google Sheets
function tulisTabel_(ss, map, keys) {
  const sh = ss.getSheetByName('tabel') || ss.insertSheet('tabel');
  const head = ['Orang', 'Tanggal'].concat(KOLOM.map(function (c) { return c[1]; }));
  const rows = [head];
  keys.filter(function (k) { return /^(suami|istri)\|/.test(k); })
    .sort(function (a, b) { return a.split('|')[1].localeCompare(b.split('|')[1]) || a.localeCompare(b); })
    .forEach(function (k) {
      const r = map[k];
      const p = k.split('|');
      rows.push([p[0], p[1]].concat(KOLOM.map(function (c) {
        const v = r[c[0]];
        return v === true ? 'Ya' : (v === undefined || v === null ? '' : v);
      })));
    });
  sh.clearContents();
  sh.getRange(1, 2, rows.length, 1).setNumberFormat('@');
  sh.getRange(1, 1, rows.length, head.length).setValues(rows);
  sh.setFrozenRows(1);
  sh.getRange(1, 1, 1, head.length).setFontWeight('bold');
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
