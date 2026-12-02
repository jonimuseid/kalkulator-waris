// faraid.js — Mesin hitung faraid (KHI + fikih klasik).
//
// Prinsip: JANGAN mengarang hukum. Aturan yang masih diperselisihkan atau
// bergantung pada penetapan (mis. kakek bersama saudara kandung/seayah,
// sisa harta bila hanya suami/istri yang tersisa) TIDAK dihitung asal —
// fungsi mengembalikan status 'needs-ruling' beserta penjelasannya.
//
// Dalil dikutip hanya yang diyakini benar (QS An-Nisa: 11, 12, 176;
// KHI Pasal 176 dan Pasal 185). Selebihnya ditulis aturan umumnya saja.
//
// Penggunaan:
//   import { computeFaraid } from './faraid.js';
//   computeFaraid({ estate: 120000000,
//     heirs: [{ type: 'suami', count: 1 }, { type: 'anak_perempuan', count: 2 }] })

// ---------------------------------------------------------------------------
// Pecahan rasional kecil (pembilang/penyebut bilangan bulat, selalu disederhanakan)
// ---------------------------------------------------------------------------
const gcd = (a, b) => {
  a = Math.abs(a); b = Math.abs(b);
  while (b) { const t = a % b; a = b; b = t; }
  return a || 1;
};
export const F = (n, d = 1) => {
  if (d < 0) { n = -n; d = -d; }
  const g = gcd(n, d);
  return { n: n / g, d: d / g };
};
const add = (a, b) => F(a.n * b.d + b.n * a.d, a.d * b.d);
const sub = (a, b) => F(a.n * b.d - b.n * a.d, a.d * b.d);
const mul = (a, b) => F(a.n * b.n, a.d * b.d);
const div = (a, b) => F(a.n * b.d, a.d * b.n);
const isZero = (a) => a.n === 0;
const cmp = (a, b) => a.n * b.d - b.n * a.d;
const fracText = (a) => (a.d === 1 ? String(a.n) : `${a.n}/${a.d}`);
const fracValue = (a) => a.n / a.d;

// ---------------------------------------------------------------------------
// Jenis ahli waris
// ---------------------------------------------------------------------------
export const HEIR_TYPES = [
  { type: 'suami', label: 'Suami', max: 1 },
  { type: 'istri', label: 'Istri', max: 4 },
  { type: 'anak_laki', label: 'Anak laki-laki' },
  { type: 'anak_perempuan', label: 'Anak perempuan' },
  { type: 'ayah', label: 'Ayah', max: 1 },
  { type: 'ibu', label: 'Ibu', max: 1 },
  { type: 'kakek', label: 'Kakek (dari ayah)', max: 1 },
  { type: 'nenek', label: 'Nenek', max: 2 },
  { type: 'cucu_laki', label: 'Cucu laki-laki (dari anak laki-laki)' },
  { type: 'cucu_perempuan', label: 'Cucu perempuan (dari anak laki-laki)' },
  { type: 'sdr_kandung_laki', label: 'Saudara kandung laki-laki' },
  { type: 'sdr_kandung_perempuan', label: 'Saudara kandung perempuan' },
  { type: 'sdr_seayah_laki', label: 'Saudara seayah laki-laki' },
  { type: 'sdr_seayah_perempuan', label: 'Saudara seayah perempuan' },
  { type: 'sdr_seibu_laki', label: 'Saudara seibu laki-laki' },
  { type: 'sdr_seibu_perempuan', label: 'Saudara seibu perempuan' },
];
export const HEIR_LABELS = Object.fromEntries(HEIR_TYPES.map((h) => [h.type, h.label]));

// ---------------------------------------------------------------------------
// Pembagian rupiah: jumlah nominal tiap kelompok HARUS tepat sama dengan harta.
// Dipakai metode sisa terbesar (largest remainder) pada satuan rupiah.
// ---------------------------------------------------------------------------
function splitRupiah(estate, fractions) {
  const raws = fractions.map((f) => estate * fracValue(f));
  const floors = raws.map((r) => Math.floor(r));
  let left = estate - floors.reduce((a, b) => a + b, 0);
  const order = raws
    .map((r, i) => ({ i, frac: r - Math.floor(r) }))
    .sort((a, b) => b.frac - a.frac || a.i - b.i);
  const amounts = [...floors];
  for (let k = 0; k < order.length && left > 0; k += 1) {
    amounts[order[k].i] += 1;
    left -= 1;
  }
  return amounts;
}

// ---------------------------------------------------------------------------
// computeFaraid
// ---------------------------------------------------------------------------
export function computeFaraid({ estate, heirs }) {
  const notices = [];
  const blocked = [];

  // ---- Validasi ------------------------------------------------------------
  if (!Number.isFinite(estate) || estate <= 0) {
    return { status: 'error', message: 'Masukkan jumlah harta peninggalan (Rp) yang lebih dari 0.', estate, heirs: heirs || [] };
  }
  if (!Array.isArray(heirs) || heirs.length === 0) {
    return { status: 'error', message: 'Belum ada ahli waris. Tambahkan minimal satu ahli waris.', estate, heirs: [] };
  }

  // ---- Agregasi jumlah per jenis -------------------------------------------
  const count = {};
  for (const h of heirs) {
    if (!h || !HEIR_LABELS[h.type]) {
      notices.push({ code: 'unknown-heir', text: `Jenis ahli waris tidak dikenal dan diabaikan: ${h && h.type ? h.type : '(kosong)'}.` });
      continue;
    }
    const c = Math.max(0, Math.floor(Number(h.count) || 0));
    if (c > 0) count[h.type] = (count[h.type] || 0) + c;
  }
  const n = (t) => count[t] || 0;
  if (Object.keys(count).length === 0) {
    return { status: 'error', message: 'Belum ada ahli waris dengan jumlah lebih dari 0.', estate, heirs };
  }

  // Batas jumlah yang pasti: suami/ayah/ibu/kakek hanya 1 orang.
  for (const t of ['suami', 'ayah', 'ibu', 'kakek']) {
    if (n(t) > 1) {
      notices.push({ code: 'count-clamped', text: `${HEIR_LABELS[t]} hanya bisa 1 orang — dihitung 1 orang.` });
      count[t] = 1;
    }
  }
  if (n('istri') > 4) {
    notices.push({ code: 'istri-lebih-4', text: 'Istri lebih dari 4 orang tidak sesuai syariat — periksa kembali input. Bagian istri tetap dibagi rata sesuai jumlah yang dimasukkan, dan kasus ini butuh penetapan.' });
  }
  if (n('nenek') > 2) {
    notices.push({ code: 'nenek-lebih-2', text: 'Nenek yang mendapat bagian paling banyak 2 orang (dari pihak ayah dan ibu) — dihitung 2 orang.' });
    count['nenek'] = 2;
  }

  const hasSon = n('anak_laki') > 0;
  const hasDaughter = n('anak_perempuan') > 0;
  const hasGrandson = n('cucu_laki') > 0;
  const hasGranddaughter = n('cucu_perempuan') > 0;
  const hasFather = n('ayah') > 0;
  const hasMother = n('ibu') > 0;
  const hasGrandfather = n('kakek') > 0;
  const hasSpouse = n('suami') > 0 || n('istri') > 0;
  const siblingTotal =
    n('sdr_kandung_laki') + n('sdr_kandung_perempuan') +
    n('sdr_seayah_laki') + n('sdr_seayah_perempuan') +
    n('sdr_seibu_laki') + n('sdr_seibu_perempuan');
  const hasKandungOrSeayah =
    n('sdr_kandung_laki') + n('sdr_kandung_perempuan') +
    n('sdr_seayah_laki') + n('sdr_seayah_perempuan') > 0;

  // ---- Kasus yang butuh penetapan: kakek + saudara kandung/seayah -----------
  // Kakek tidak menghijab saudara kandung/seayah menurut sebagian ulama dan
  // menghijab menurut sebagian lain — perselisihan klasik (khilafiyah).
  if (hasGrandfather && !hasFather && !hasSon && !hasGrandson && hasKandungOrSeayah) {
    return {
      status: 'needs-ruling',
      estate,
      notices: [
        ...notices,
        {
          code: 'kakek-saudara',
          text: 'Kasus kakek bersama saudara kandung/seayah masih diperselisihkan ulama (sebagian menghijab, sebagian berbagi) — butuh penetapan ulama atau pengadilan. Mesin tidak menghitung kasus ini.',
        },
      ],
      blocked, results: [], totalDistributed: F(0), remainder: F(1),
      awl: false, radd: false, umariyatain: false,
    };
  }

  // ---- Hijab (penghalang) ----------------------------------------------------
  const eff = { ...count };
  const block = (t, reason) => {
    if (eff[t]) {
      blocked.push({ type: t, count: eff[t], reason });
      delete eff[t];
    }
  };
  const e = (t) => eff[t] || 0;

  if (hasFather) block('kakek', 'Terhijab oleh ayah.');
  if (hasMother) block('nenek', 'Terhijab oleh ibu.');
  if (hasSon) {
    block('cucu_laki', 'Terhijab oleh anak laki-laki.');
    block('cucu_perempuan', 'Terhijab oleh anak laki-laki.');
    for (const t of ['sdr_kandung_laki', 'sdr_kandung_perempuan', 'sdr_seayah_laki', 'sdr_seayah_perempuan', 'sdr_seibu_laki', 'sdr_seibu_perempuan']) {
      block(t, 'Terhijab oleh anak laki-laki.');
    }
  }
  if (!hasSon && hasGrandson) {
    for (const t of ['sdr_kandung_laki', 'sdr_kandung_perempuan', 'sdr_seayah_laki', 'sdr_seayah_perempuan', 'sdr_seibu_laki', 'sdr_seibu_perempuan']) {
      block(t, 'Terhijab oleh cucu laki-laki.');
    }
  }
  if (hasFather || hasGrandfather) {
    for (const t of ['sdr_kandung_laki', 'sdr_kandung_perempuan', 'sdr_seayah_laki', 'sdr_seayah_perempuan', 'sdr_seibu_laki', 'sdr_seibu_perempuan']) {
      if (eff[t]) block(t, hasFather ? 'Terhijab oleh ayah.' : 'Terhijab oleh kakek.');
    }
  }
  // Saudara kandung laki-laki menghijab saudara seayah.
  if (e('sdr_kandung_laki') > 0) {
    block('sdr_seayah_laki', 'Terhijab oleh saudara kandung laki-laki.');
    block('sdr_seayah_perempuan', 'Terhijab oleh saudara kandung laki-laki.');
  }

  const hasDescendant = e('anak_laki') > 0 || e('anak_perempuan') > 0 || e('cucu_laki') > 0 || e('cucu_perempuan') > 0;
  const fatherFigure = e('ayah') > 0 ? 'ayah' : (e('kakek') > 0 ? 'kakek' : null);

  // ---- Bagian tetap (dzawil furudh) -------------------------------------------
  // fixed[type] = { share, dalil, kind: 'furudh' }
  const fixed = {};
  const setFixed = (t, share, dalil) => { fixed[t] = { share, dalil, kind: 'furudh' }; };

  if (e('suami') > 0) {
    setFixed('suami', hasDescendant ? F(1, 4) : F(1, 2),
      'QS An-Nisa: 12; KHI Pasal 179 — suami mendapat seperdua bila pewaris tidak meninggalkan anak/cucu, seperempat bila ada anak/cucu.');
  }
  if (e('istri') > 0) {
    setFixed('istri', hasDescendant ? F(1, 8) : F(1, 4),
      'QS An-Nisa: 12; KHI Pasal 180 — istri mendapat seperempat bila pewaris tidak meninggalkan anak/cucu, seperdelapan bila ada anak/cucu; dibagi rata bila istri lebih dari satu.');
  }

  // Anak
  if (e('anak_laki') > 0) {
    // 'Ashabah bersama anak perempuan (2:1) — ditangani di bagian 'ashabah.
  } else if (e('anak_perempuan') > 0) {
    setFixed('anak_perempuan', e('anak_perempuan') === 1 ? F(1, 2) : F(2, 3),
      'QS An-Nisa: 11; KHI Pasal 176 — anak perempuan seorang mendapat seperdua; dua orang atau lebih mendapat dua pertiga.');
  }

  // Cucu dari anak laki-laki (menggantikan anak bila anak laki-laki tiada)
  if (!hasSon) {
    if (e('cucu_laki') > 0) {
      // 'Ashabah bersama cucu perempuan (2:1).
    } else if (e('cucu_perempuan') > 0) {
      if (e('anak_perempuan') === 1) {
        setFixed('cucu_perempuan', F(1, 6),
          'Fikih klasik; KHI Pasal 185 (ahli waris pengganti) — cucu perempuan mendapat seperenam sebagai pelengkap dua pertiga bila bersama satu anak perempuan.');
      } else if (e('anak_perempuan') >= 2) {
        blocked.push({ type: 'cucu_perempuan', count: e('cucu_perempuan'), reason: 'Tidak mendapat bagian: dua pertiga sudah habis oleh dua anak perempuan atau lebih.' });
        delete eff['cucu_perempuan'];
      } else {
        setFixed('cucu_perempuan', e('cucu_perempuan') === 1 ? F(1, 2) : F(2, 3),
          'Fikih klasik; KHI Pasal 185 (ahli waris pengganti) — cucu perempuan menggantikan kedudukan anak perempuan: seperdua bila seorang, dua pertiga bila dua orang atau lebih.');
      }
    }
  }

  // Ayah / kakek (menggantikan ayah)
  let fatherMode = null; // 'sixth' | 'sixth-plus-residue' | 'asabah'
  if (fatherFigure) {
    const label = fatherFigure === 'ayah' ? 'Ayah' : 'Kakek (dari ayah)';
    if (e('anak_laki') > 0 || e('cucu_laki') > 0) {
      fatherMode = 'sixth';
      setFixed(fatherFigure, F(1, 6),
        `QS An-Nisa: 11; KHI Pasal 177 — ${label.toLowerCase()} mendapat seperenam bila pewaris meninggalkan anak laki-laki atau cucu laki-laki.`);
    } else if (e('anak_perempuan') > 0 || e('cucu_perempuan') > 0) {
      fatherMode = 'sixth-plus-residue';
      setFixed(fatherFigure, F(1, 6),
        `QS An-Nisa: 11 — ${label.toLowerCase()} mendapat seperenam ditambah sisa harta sebagai 'ashabah bila pewaris hanya meninggalkan anak/cucu perempuan.`);
    } else {
      fatherMode = 'asabah';
    }
  }

  // Ibu — termasuk kasus Umariyatain
  let umariyatain = false;
  if (e('ibu') > 0) {
    // Umariyatain: ahli waris yang hadir HANYA suami/istri + ibu + ayah/kakek.
    const presentTypes = Object.keys(eff).filter((t) => eff[t] > 0);
    const onlyThree =
      presentTypes.length === 3 &&
      presentTypes.includes('ibu') &&
      (presentTypes.includes('suami') || presentTypes.includes('istri')) &&
      (presentTypes.includes('ayah') || presentTypes.includes('kakek'));
    if (onlyThree) {
      umariyatain = true;
      const spouseShare = fixed['suami'] ? fixed['suami'].share : fixed['istri'].share;
      setFixed('ibu', div(sub(F(1), spouseShare), F(3)),
        'KHI Pasal 178 ayat (2); ijtihad Umar bin Khattab (kasus Umariyatain) — ibu mendapat sepertiga dari sisa harta setelah bagian suami/istri.');
      notices.push({ code: 'umariyatain', text: 'Kasus Umariyatain: ibu mendapat sepertiga dari sisa setelah bagian suami/istri, bukan sepertiga dari seluruh harta.' });
    } else if (hasDescendant || siblingTotal >= 2) {
      setFixed('ibu', F(1, 6),
        'QS An-Nisa: 11; KHI Pasal 178 — ibu mendapat seperenam bila pewaris meninggalkan anak/cucu, atau dua saudara atau lebih.');
    } else {
      setFixed('ibu', F(1, 3),
        'QS An-Nisa: 11; KHI Pasal 178 — ibu mendapat sepertiga bila pewaris tidak meninggalkan anak/cucu dan kurang dari dua saudara.');
    }
  }

  // Nenek
  if (e('nenek') > 0) {
    setFixed('nenek', F(1, 6),
      'Fikih klasik — nenek mendapat seperenam bila ibu tiada; dibagi rata bila nenek lebih dari satu.');
  }

  // Saudara seibu
  if (e('sdr_seibu_laki') + e('sdr_seibu_perempuan') > 0) {
    const total = e('sdr_seibu_laki') + e('sdr_seibu_perempuan');
    const totalShare = total >= 2 ? F(1, 3) : F(1, 6);
    const dalil = 'QS An-Nisa: 12; KHI Pasal 181 — saudara seibu mendapat seperenam tiap orang, paling banyak sepertiga seluruh harta; laki-laki dan perempuan sama besar.';
    if (e('sdr_seibu_laki') > 0) setFixed('sdr_seibu_laki', mul(totalShare, F(e('sdr_seibu_laki'), total)), dalil);
    if (e('sdr_seibu_perempuan') > 0) setFixed('sdr_seibu_perempuan', mul(totalShare, F(e('sdr_seibu_perempuan'), total)), dalil);
  }

  // Saudara kandung
  let kandungAsabah = false; // 'ashabah bil-ghair (ada saudara laki-laki) atau ma'al-ghair (bersama anak perempuan)
  if (e('sdr_kandung_laki') > 0) {
    kandungAsabah = true;
  } else if (e('sdr_kandung_perempuan') > 0) {
    if (e('anak_perempuan') > 0 || e('cucu_perempuan') > 0) {
      kandungAsabah = true; // 'ashabah ma'al-ghair
    } else {
      setFixed('sdr_kandung_perempuan', e('sdr_kandung_perempuan') === 1 ? F(1, 2) : F(2, 3),
        'QS An-Nisa: 176; KHI Pasal 182 — saudara kandung perempuan seorang mendapat seperdua; dua orang atau lebih mendapat dua pertiga.');
    }
  }

  // Saudara seayah
  let seayahAsabah = false;
  if (e('sdr_seayah_laki') > 0) {
    seayahAsabah = true;
  } else if (e('sdr_seayah_perempuan') > 0) {
    if (e('sdr_kandung_perempuan') === 1 && !hasDaughter && !hasGranddaughter && !kandungAsabah) {
      // Pelengkap dua pertiga: satu saudara kandung perempuan 1/2 + seayah 1/6.
      setFixed('sdr_seayah_perempuan', F(1, 6),
        'Fikih klasik — saudara seayah perempuan mendapat seperenam sebagai pelengkap dua pertiga bila bersama satu saudara kandung perempuan.');
    } else if (e('sdr_kandung_perempuan') >= 2) {
      blocked.push({ type: 'sdr_seayah_perempuan', count: e('sdr_seayah_perempuan'), reason: 'Tidak mendapat bagian: dua pertiga sudah habis oleh dua saudara kandung perempuan atau lebih.' });
      delete eff['sdr_seayah_perempuan'];
    } else if (e('sdr_kandung_perempuan') === 1 && (hasDaughter || hasGranddaughter)) {
      blocked.push({ type: 'sdr_seayah_perempuan', count: e('sdr_seayah_perempuan'), reason: 'Tidak mendapat bagian: saudara kandung perempuan menjadi \'ashabah bersama anak/cucu perempuan.' });
      delete eff['sdr_seayah_perempuan'];
    } else if (hasDaughter || hasGranddaughter) {
      seayahAsabah = true; // 'ashabah ma'al-ghair
    } else {
      setFixed('sdr_seayah_perempuan', e('sdr_seayah_perempuan') === 1 ? F(1, 2) : F(2, 3),
        'QS An-Nisa: 176; KHI Pasal 182 — saudara seayah perempuan seorang mendapat seperdua; dua orang atau lebih mendapat dua pertiga.');
    }
  }

  // ---- Jumlah bagian tetap ---------------------------------------------------
  let fixedSum = F(0);
  for (const t of Object.keys(fixed)) fixedSum = add(fixedSum, fixed[t].share);

  // ---- 'Ashabah (penerima sisa) ----------------------------------------------
  // Prioritas: anak laki-laki > cucu laki-laki > ayah/kakek > saudara kandung > saudara seayah.
  let asabahPlan = null;
  if (e('anak_laki') > 0) {
    asabahPlan = { kind: 'anak', male: 'anak_laki', female: 'anak_perempuan', dalil: 'QS An-Nisa: 11 — bagian anak laki-laki dua berbanding satu dengan anak perempuan; anak laki-laki sebagai \'ashabah mengambil sisa harta.' };
  } else if (e('cucu_laki') > 0) {
    asabahPlan = { kind: 'cucu', male: 'cucu_laki', female: 'cucu_perempuan', dalil: 'Fikih klasik; KHI Pasal 185 — cucu laki-laki sebagai \'ashabah mengambil sisa harta, berbagi dengan cucu perempuan 2:1.' };
  } else if (fatherFigure && (fatherMode === 'sixth-plus-residue' || fatherMode === 'asabah')) {
    asabahPlan = {
      kind: 'bapak', male: fatherFigure, female: null,
      dalil: fatherMode === 'asabah'
        ? 'Fikih klasik — ayah/kakek sebagai \'ashabah mengambil seluruh sisa harta bila pewaris tidak meninggalkan anak/cucu.'
        : 'QS An-Nisa: 11 — ayah/kakek mengambil seperenam ditambah sisa harta sebagai \'ashabah.',
    };
  } else if (kandungAsabah) {
    asabahPlan = {
      kind: 'sdr_kandung', male: 'sdr_kandung_laki', female: 'sdr_kandung_perempuan',
      dalil: e('sdr_kandung_laki') > 0
        ? 'QS An-Nisa: 176 — saudara kandung laki-laki sebagai \'ashabah mengambil sisa harta, berbagi dengan saudara kandung perempuan 2:1.'
        : 'Fikih klasik — saudara kandung perempuan menjadi \'ashabah bersama anak/cucu perempuan (ma\'al-ghair) dan mengambil sisa harta.',
    };
  } else if (seayahAsabah) {
    asabahPlan = {
      kind: 'sdr_seayah', male: 'sdr_seayah_laki', female: 'sdr_seayah_perempuan',
      dalil: e('sdr_seayah_laki') > 0
        ? 'QS An-Nisa: 176 — saudara seayah laki-laki sebagai \'ashabah mengambil sisa harta, berbagi dengan saudara seayah perempuan 2:1.'
        : 'Fikih klasik — saudara seayah perempuan menjadi \'ashabah bersama anak/cucu perempuan (ma\'al-ghair) dan mengambil sisa harta.',
    };
  }

  // ---- 'Awl, radd, dan pembagian akhir ----------------------------------------
  let finalShares = {}; // type -> { share, kind, dalil }
  for (const t of Object.keys(fixed)) {
    finalShares[t] = { share: fixed[t].share, kind: 'furudh', dalil: fixed[t].dalil };
  }
  let awl = false;
  let radd = false;
  let remainder = sub(F(1), fixedSum);

  if (cmp(fixedSum, F(1)) > 0) {
    // 'AWL: jumlah bagian tetap melebihi 1 — semua bagian dikecilkan proporsional.
    awl = true;
    notices.push({ code: 'awl', text: `Terjadi 'awl: jumlah bagian tetap ${fracText(fixedSum)} melebihi seluruh harta, sehingga setiap bagian dikecilkan secara proporsional (KHI Pasal 192). 'Ashabah tidak mendapat sisa.` });
    for (const t of Object.keys(finalShares)) {
      finalShares[t].share = div(finalShares[t].share, fixedSum);
      finalShares[t].kind = 'awl';
    }
    remainder = F(0);
    // 'Ashabah tetap dicatat dengan bagian 0 agar transparan.
    if (asabahPlan) {
      for (const t of [asabahPlan.male, asabahPlan.female]) {
        if (t && e(t) > 0 && !finalShares[t]) {
          finalShares[t] = { share: F(0), kind: 'awl', dalil: `${asabahPlan.dalil} Dalam kasus 'awl ini tidak ada sisa harta untuk 'ashabah.` };
        }
      }
    }
  } else if (asabahPlan) {
    // Sisa untuk 'ashabah.
    const residue = remainder;
    if (asabahPlan.kind === 'bapak') {
      const t = asabahPlan.male;
      const base = finalShares[t] ? finalShares[t].share : F(0);
      finalShares[t] = { share: add(base, residue), kind: fatherMode === 'asabah' ? 'ashabah' : 'furudh-plus-ashabah', dalil: asabahPlan.dalil };
    } else {
      const maleN = e(asabahPlan.male);
      const femaleN = asabahPlan.female ? e(asabahPlan.female) : 0;
      const parts = 2 * maleN + femaleN;
      if (maleN > 0) {
        finalShares[asabahPlan.male] = { share: mul(residue, F(2 * maleN, parts)), kind: 'ashabah', dalil: asabahPlan.dalil };
      }
      if (femaleN > 0) {
        finalShares[asabahPlan.female] = { share: mul(residue, F(femaleN, parts)), kind: 'ashabah', dalil: asabahPlan.dalil };
      }
    }
    remainder = F(0);
  } else if (cmp(fixedSum, F(1)) < 0) {
    // RADD: tidak ada 'ashabah dan bagian tetap kurang dari 1.
    const spouseShare = add(
      fixed['suami'] ? fixed['suami'].share : F(0),
      fixed['istri'] ? fixed['istri'].share : F(0),
    );
    const eligible = Object.keys(fixed).filter((t) => t !== 'suami' && t !== 'istri');
    if (eligible.length === 0) {
      // Hanya suami/istri yang tersisa — sisa ke Baitul Mal menurut KHI.
      const unallocated = sub(F(1), fixedSum);
      // Di sini jumlah TIDAK dipaksa sama dengan harta: sisanya memang
      // tidak dibagikan (menunggu penetapan Baitul Mal).
      const amounts = Object.keys(finalShares).map((t) => Math.round(estate * fracValue(finalShares[t].share)));
      const results = Object.keys(finalShares).map((t, i) => toResult(t, finalShares[t], amounts[i]));
      return {
        status: 'needs-ruling',
        estate,
        notices: [
          ...notices,
          { code: 'baitul-mal', text: 'Sisa harta diserahkan ke Baitul Mal menurut KHI — butuh penetapan. Mesin hanya menghitung bagian suami/istri dan tidak membagi sisa harta.' },
        ],
        blocked, results,
        totalDistributed: fixedSum, remainder: unallocated,
        awl: false, radd: false, umariyatain,
      };
    }
    radd = true;
    const nonSpouseTotal = sub(F(1), spouseShare);
    let eligibleSum = F(0);
    for (const t of eligible) eligibleSum = add(eligibleSum, fixed[t].share);
    for (const t of eligible) {
      finalShares[t] = {
        share: mul(div(fixed[t].share, eligibleSum), nonSpouseTotal),
        kind: 'radd',
        dalil: `${fixed[t].dalil} Sisa harta dikembalikan (radd) kepada ahli waris ini menurut jumhur, karena tidak ada 'ashabah (KHI Pasal 193).`,
      };
    }
    notices.push({ code: 'radd', text: 'Terjadi radd: tidak ada \'ashabah dan bagian tetap kurang dari seluruh harta, sehingga sisa harta dikembalikan kepada dzawil furudh selain suami/istri (jumhur; KHI Pasal 193).' });
    remainder = F(0);
  }

  // ---- Susun hasil -------------------------------------------------------------
  const types = Object.keys(finalShares);
  const amounts = splitRupiah(estate, types.map((t) => finalShares[t].share));
  const results = types.map((t, i) => toResult(t, finalShares[t], amounts[i]));

  function toResult(t, entry, amount) {
    const countN = e(t) || 0;
    const perPersonShare = countN > 0 ? div(entry.share, F(countN)) : entry.share;
    const perPersonAmount = countN > 0 ? Math.round(amount / countN) : amount;
    return {
      type: t,
      label: HEIR_LABELS[t],
      count: countN,
      kind: entry.kind,
      share: entry.share,
      shareText: fracText(entry.share),
      perPersonShare,
      perPersonShareText: fracText(perPersonShare),
      amount,
      perPersonAmount,
      dalil: entry.dalil,
    };
  }

  let totalDistributed = F(0);
  for (const r of results) totalDistributed = add(totalDistributed, r.share);

  return {
    status: 'ok',
    estate,
    notices,
    blocked,
    results,
    totalDistributed,
    remainder,
    awl, radd, umariyatain,
  };
}
