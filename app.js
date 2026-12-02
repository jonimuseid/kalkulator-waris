// app.js — Antarmuka Kalkulator Waris (Faraid) Interaktif.
// Satu halaman statis: form dinamis, localStorage, salin & unduh ringkasan.
import { computeFaraid, HEIR_TYPES } from './faraid.js';

const STORAGE_KEY = 'faraid-v1';

const elHarta = document.getElementById('harta');
const elDaftar = document.getElementById('daftar-waris');
const elHasil = document.getElementById('hasil');
const elForm = document.getElementById('form-waris');
const elContoh = document.getElementById('pilih-contoh');

// ---------------------------------------------------------------------------
// Contoh baku (harta Rp120.000.000)
// ---------------------------------------------------------------------------
const CONTOH = [
  {
    nama: 'Suami + 2 anak perempuan (radd)',
    estate: 120000000,
    heirs: [{ type: 'suami', count: 1 }, { type: 'anak_perempuan', count: 2 }],
  },
  {
    nama: 'Istri + anak laki-laki + anak perempuan',
    estate: 120000000,
    heirs: [{ type: 'istri', count: 1 }, { type: 'anak_laki', count: 1 }, { type: 'anak_perempuan', count: 1 }],
  },
  {
    nama: 'Ayah + ibu + anak perempuan',
    estate: 120000000,
    heirs: [{ type: 'ayah', count: 1 }, { type: 'ibu', count: 1 }, { type: 'anak_perempuan', count: 1 }],
  },
  {
    nama: "'Awl: suami + 2 anak perempuan + ibu + ayah",
    estate: 120000000,
    heirs: [{ type: 'suami', count: 1 }, { type: 'anak_perempuan', count: 2 }, { type: 'ibu', count: 1 }, { type: 'ayah', count: 1 }],
  },
  {
    nama: 'Radd: ibu + anak perempuan',
    estate: 120000000,
    heirs: [{ type: 'ibu', count: 1 }, { type: 'anak_perempuan', count: 1 }],
  },
  {
    nama: 'Umariyatain: istri + ibu + ayah',
    estate: 120000000,
    heirs: [{ type: 'istri', count: 1 }, { type: 'ibu', count: 1 }, { type: 'ayah', count: 1 }],
  },
];

for (const [i, c] of CONTOH.entries()) {
  const opt = document.createElement('option');
  opt.value = String(i);
  opt.textContent = c.nama;
  elContoh.appendChild(opt);
}

// ---------------------------------------------------------------------------
// Format rupiah
// ---------------------------------------------------------------------------
const fmtRp = (n) => `Rp${Number(n).toLocaleString('id-ID')}`;
const parseRp = (s) => {
  const digits = String(s || '').replace(/\D/g, '');
  return digits === '' ? 0 : Number(digits);
};
const formatRibuan = (s) => {
  const digits = String(s || '').replace(/\D/g, '').replace(/^0+(?=\d)/, '');
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
};
elHarta.addEventListener('input', () => {
  const pos = elHarta.selectionStart;
  const before = elHarta.value.length;
  elHarta.value = formatRibuan(elHarta.value);
  const after = elHarta.value.length;
  try { elHarta.setSelectionRange(pos + (after - before), pos + (after - before)); } catch (_) { /* abaikan */ }
});

// ---------------------------------------------------------------------------
// Baris ahli waris (dinamis)
// ---------------------------------------------------------------------------
function buatBaris(type = 'anak_laki', count = 1) {
  const row = document.createElement('div');
  row.className = 'baris-waris';

  const sel = document.createElement('select');
  sel.setAttribute('aria-label', 'Jenis ahli waris');
  for (const h of HEIR_TYPES) {
    const opt = document.createElement('option');
    opt.value = h.type;
    opt.textContent = h.label;
    if (h.type === type) opt.selected = true;
    sel.appendChild(opt);
  }

  const num = document.createElement('input');
  num.type = 'number';
  num.min = '1';
  num.max = '20';
  num.value = String(count);
  num.setAttribute('aria-label', 'Jumlah orang');

  const hapus = document.createElement('button');
  hapus.type = 'button';
  hapus.className = 'hapus-baris';
  hapus.textContent = '✕';
  hapus.setAttribute('aria-label', 'Hapus baris ahli waris');
  hapus.addEventListener('click', () => {
    row.remove();
    simpanState();
  });

  sel.addEventListener('change', simpanState);
  num.addEventListener('input', simpanState);

  row.append(sel, num, hapus);
  return row;
}

function bacaForm() {
  const estate = parseRp(elHarta.value);
  const heirs = [];
  for (const row of elDaftar.querySelectorAll('.baris-waris')) {
    const type = row.querySelector('select').value;
    const count = Math.max(0, Math.floor(Number(row.querySelector('input').value) || 0));
    if (count > 0) heirs.push({ type, count });
  }
  return { estate, heirs };
}

function isiForm({ estate, heirs }) {
  elHarta.value = estate ? formatRibuan(String(estate)) : '';
  elDaftar.textContent = '';
  for (const h of heirs) elDaftar.appendChild(buatBaris(h.type, h.count));
  if (heirs.length === 0) elDaftar.appendChild(buatBaris());
}

function simpanState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bacaForm()));
  } catch (_) { /* penyimpanan penuh / tidak tersedia — abaikan */ }
}

function muatState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || typeof data.estate !== 'number' || !Array.isArray(data.heirs)) return null;
    return data;
  } catch (_) {
    return null;
  }
}

document.getElementById('tambah-waris').addEventListener('click', () => {
  elDaftar.appendChild(buatBaris());
  elDaftar.lastElementChild.querySelector('select').focus();
});
document.getElementById('reset').addEventListener('click', () => {
  isiForm({ estate: 0, heirs: [] });
  elHasil.innerHTML = '';
  const kosong = document.createElement('div');
  kosong.className = 'kosong';
  kosong.innerHTML = '<span class="bintang-besar" aria-hidden="true">✦</span><p><strong>Belum ada perhitungan.</strong><br>Isi harta dan ahli waris, lalu tekan “Hitung pembagian”.</p>';
  elHasil.appendChild(kosong);
  try { localStorage.removeItem(STORAGE_KEY); } catch (_) { /* abaikan */ }
  elHarta.focus();
});
document.getElementById('muat-contoh').addEventListener('click', () => {
  if (elContoh.value === '') return;
  const c = CONTOH[Number(elContoh.value)];
  isiForm(c);
  hitung();
});

// ---------------------------------------------------------------------------
// Ringkasan teks (untuk salin & unduh)
// ---------------------------------------------------------------------------
function bangunRingkasan(res) {
  const lines = [];
  lines.push('RINGKASAN PEMBAGIAN WARIS (FARAID)');
  lines.push(`Harta peninggalan: ${fmtRp(res.estate)}`);
  lines.push('');
  for (const r of res.results) {
    const orang = r.count > 1 ? ` (${r.count} orang, tiap orang ${r.perPersonShareText} = ${fmtRp(r.perPersonAmount)})` : '';
    lines.push(`- ${r.label}: ${r.shareText}${orang} = ${fmtRp(r.amount)}`);
  }
  const terbagi = res.results.reduce((a, r) => a + r.amount, 0);
  lines.push('');
  lines.push(`Total terbagi: ${fmtRp(terbagi)} dari ${fmtRp(res.estate)}.`);
  if (res.status === 'needs-ruling' && res.remainder && res.remainder.n > 0) {
    const sisa = res.estate - terbagi;
    lines.push(`Sisa belum terbagi: ${fmtRp(sisa)} — butuh penetapan (lihat pemberitahuan di atas).`);
  }
  if (res.awl) lines.push("Catatan: terjadi 'awl — bagian dikecilkan secara proporsional.");
  if (res.radd) lines.push('Catatan: terjadi radd — sisa dikembalikan kepada dzawil furudh selain suami/istri.');
  if (res.umariyatain) lines.push('Catatan: kasus Umariyatain — ibu mendapat sepertiga dari sisa setelah bagian suami/istri.');
  lines.push('');
  lines.push('Ini alat bantu belajar dan musyawarah keluarga, bukan fatwa atau putusan pengadilan. Untuk penetapan resmi, hubungi Pengadilan Agama.');
  return lines.join('\n');
}

// ---------------------------------------------------------------------------
// Render hasil
// ---------------------------------------------------------------------------
function lencana(teks, kelas) {
  const s = document.createElement('span');
  s.className = `lencana ${kelas}`;
  s.textContent = teks;
  return s;
}

function hitung() {
  const input = bacaForm();
  simpanState();
  const res = computeFaraid(input);
  elHasil.textContent = '';

  if (res.status === 'error') {
    const box = document.createElement('div');
    box.className = 'pemberitahuan';
    const p = document.createElement('p');
    p.textContent = res.message;
    box.appendChild(p);
    elHasil.appendChild(box);
    return;
  }

  // Lencana status
  const barisLencana = document.createElement('p');
  if (res.awl) barisLencana.appendChild(lencana("Terjadi 'awl", 'lencana-awl'));
  if (res.radd) barisLencana.appendChild(lencana('Terjadi radd', 'lencana-radd'));
  if (res.umariyatain) barisLencana.appendChild(lencana('Kasus Umariyatain', 'lencana-umari'));
  if (res.status === 'needs-ruling') barisLencana.appendChild(lencana('Butuh penetapan', 'lencana-perlu'));
  if (barisLencana.childNodes.length) elHasil.appendChild(barisLencana);

  // Pemberitahuan (kasus butuh penetapan + info)
  for (const ntc of res.notices || []) {
    const box = document.createElement('div');
    box.className = ntc.code === 'kakek-saudara' || ntc.code === 'baitul-mal'
      ? 'pemberitahuan' : 'pemberitahuan info';
    const p = document.createElement('p');
    p.textContent = ntc.text;
    box.appendChild(p);
    elHasil.appendChild(box);
  }

  if (res.results && res.results.length) {
    // Tabel buku besar
    const table = document.createElement('table');
    table.className = 'hasil';
    const cap = document.createElement('caption');
    cap.textContent = `Pembagian dari ${fmtRp(res.estate)}`;
    table.appendChild(cap);
    const thead = document.createElement('thead');
    const trH = document.createElement('tr');
    for (const [teks, cls] of [['Ahli waris', ''], ['Bagian', ''], ['Pecahan', 'pecahan'], ['Rupiah', 'rp'], ['Dalil', 'dalil']]) {
      const th = document.createElement('th');
      th.textContent = teks;
      if (cls) th.className = cls;
      if (teks === 'Rupiah') th.scope = 'col';
      trH.appendChild(th);
    }
    thead.appendChild(trH);
    table.appendChild(thead);

    const tbody = document.createElement('tbody');
    for (const r of res.results) {
      const tr = document.createElement('tr');
      const tdNama = document.createElement('td');
      tdNama.textContent = r.count > 1 ? `${r.label} × ${r.count}` : r.label;
      if (r.kind === 'ashabah' || r.kind === 'furudh-plus-ashabah') {
        const ket = document.createElement('div');
        ket.className = 'jenis-ashabah';
        ket.textContent = r.kind === 'ashabah' ? '’ashabah (sisa)' : '1/6 + sisa (’ashabah)';
        tdNama.appendChild(ket);
      }
      const tdBagian = document.createElement('td');
      tdBagian.textContent = r.count > 1
        ? `tiap orang ${r.perPersonShareText} (${fmtRp(r.perPersonAmount)})`
        : '1 orang';
      const tdPecahan = document.createElement('td');
      tdPecahan.className = 'pecahan';
      tdPecahan.textContent = r.shareText;
      const tdRp = document.createElement('td');
      tdRp.className = 'rp';
      tdRp.textContent = fmtRp(r.amount);
      const tdDalil = document.createElement('td');
      tdDalil.className = 'dalil';
      tdDalil.textContent = r.dalil;
      tr.append(tdNama, tdBagian, tdPecahan, tdRp, tdDalil);
      tbody.appendChild(tr);
    }
    table.appendChild(tbody);

    const tfoot = document.createElement('tfoot');
    const trF = document.createElement('tr');
    const tdTotal = document.createElement('td');
    tdTotal.colSpan = 3;
    tdTotal.textContent = res.status === 'needs-ruling' ? 'Total yang terbagi (sisa belum dibagikan)' : 'Total terbagi';
    const tdTotalRp = document.createElement('td');
    tdTotalRp.className = 'rp';
    tdTotalRp.textContent = fmtRp(res.results.reduce((a, r) => a + r.amount, 0));
    const tdKosong = document.createElement('td');
    tdKosong.className = 'dalil';
    tdKosong.textContent = res.status === 'ok' ? 'Sama dengan harta ✓' : '';
    trF.append(tdTotal, tdTotalRp, tdKosong);
    tfoot.appendChild(trF);
    const gulung = document.createElement('div');
    gulung.className = 'gulung';
    gulung.appendChild(table);
    elHasil.appendChild(gulung);

    // Batang proporsi
    const batang = document.createElement('div');
    batang.className = 'batang';
    batang.setAttribute('aria-hidden', 'true');
    for (const r of res.results) {
      const persen = (r.share.n / r.share.d) * 100;
      const baris = document.createElement('div');
      baris.className = 'batang-baris';
      const nama = document.createElement('span');
      nama.className = 'nama';
      nama.textContent = r.count > 1 ? `${r.label} × ${r.count}` : r.label;
      const rel = document.createElement('span');
      rel.className = 'batang-rel';
      const isi = document.createElement('span');
      isi.className = 'batang-isi';
      isi.style.display = 'block';
      isi.style.width = `${Math.max(persen, 0)}%`;
      rel.appendChild(isi);
      const pct = document.createElement('span');
      pct.className = 'persen';
      pct.textContent = `${persen % 1 === 0 ? persen : persen.toFixed(1)}%`;
      baris.append(nama, rel, pct);
      batang.appendChild(baris);
    }
    elHasil.appendChild(batang);

    // Ringkasan + aksi salin/unduh
    const ring = document.createElement('div');
    ring.className = 'ringkasan';
    const h3 = document.createElement('h3');
    h3.textContent = 'Ringkasan';
    ring.appendChild(h3);
    const pRing = document.createElement('p');
    const kalimat = res.results.map((r) =>
      r.count > 1
        ? `${r.label} (${r.count} orang) mendapat ${r.shareText} atau ${fmtRp(r.amount)} — tiap orang ${fmtRp(r.perPersonAmount)}`
        : `${r.label} mendapat ${r.shareText} atau ${fmtRp(r.amount)}`,
    );
    pRing.textContent = `Dari harta ${fmtRp(res.estate)}, ${kalimat.join('; ')}.`;
    ring.appendChild(pRing);
    const aksi = document.createElement('div');
    aksi.className = 'aksi-hasil';
    const btnSalin = document.createElement('button');
    btnSalin.type = 'button';
    btnSalin.className = 'tombol tombol-emas';
    btnSalin.textContent = 'Salin ringkasan';
    const btnUnduh = document.createElement('button');
    btnUnduh.type = 'button';
    btnUnduh.className = 'tombol tombol-hias';
    btnUnduh.textContent = 'Unduh ringkasan (.txt)';
    const pesan = document.createElement('p');
    pesan.className = 'pesan-salin';
    pesan.setAttribute('aria-live', 'polite');
    btnSalin.addEventListener('click', async () => {
      const teks = bangunRingkasan(res);
      try {
        await navigator.clipboard.writeText(teks);
        pesan.textContent = 'Ringkasan disalin — siap ditempel.';
      } catch (_) {
        pesan.textContent = 'Gagal menyalin otomatis; gunakan tombol unduh.';
      }
    });
    btnUnduh.addEventListener('click', () => {
      const blob = new Blob([bangunRingkasan(res)], { type: 'text/plain;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'ringkasan-waris-faraid.txt';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      pesan.textContent = 'Ringkasan diunduh sebagai ringkasan-waris-faraid.txt.';
    });
    aksi.append(btnSalin, btnUnduh);
    ring.append(aksi, pesan);
    elHasil.appendChild(ring);
  }

  // Terhijab
  if (res.blocked && res.blocked.length) {
    const box = document.createElement('div');
    box.className = 'terhijab';
    const h3 = document.createElement('h3');
    h3.textContent = 'Tidak mendapat bagian (terhijab)';
    box.appendChild(h3);
    const ul = document.createElement('ul');
    for (const b of res.blocked) {
      const li = document.createElement('li');
      const label = HEIR_TYPES.find((h) => h.type === b.type)?.label || b.type;
      li.textContent = `${label}${b.count > 1 ? ` × ${b.count}` : ''} — ${b.reason}`;
      ul.appendChild(li);
    }
    box.appendChild(ul);
    elHasil.appendChild(box);
  }

  elHasil.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

elForm.addEventListener('submit', (ev) => {
  ev.preventDefault();
  hitung();
});
elHarta.addEventListener('input', simpanState);

// ---------------------------------------------------------------------------
// Muat awal: state tersimpan, atau contoh 2 sebagai demo
// ---------------------------------------------------------------------------
const tersimpan = muatState();
if (tersimpan && tersimpan.heirs.length > 0) {
  isiForm(tersimpan);
} else {
  isiForm(CONTOH[1]);
}
hitung();
