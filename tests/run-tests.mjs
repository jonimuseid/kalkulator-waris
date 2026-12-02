// Harness verifikasi mesin hitung faraid — LaunchPad Hacks.
// Mengimpor computeFaraid dari ../faraid.js dan menguji 10 worked-example
// yang dihitung manual di TESTS.md (KHI + fiqh klasik).
//   node tests/run-tests.mjs
// Keluar: 0 = semua PASS, 1 = ada FAIL, 2 = faraid.js tidak ditemukan.
//
// Interface engine yang sebenarnya (faraid.js):
//   computeFaraid({ estate: number, heirs: [{ type, count }] })
//     -> { status: 'ok', estate, notices: [{ code, text }], blocked: [],
//          results: [{ type, label, count, kind,
//                      share: { n, d }, shareText,            // TOTAL kelompok
//                      perPersonShare: { n, d }, perPersonShareText, // PER ORANG
//                      amount, perPersonAmount, dalil }],     // amount = total,
//          totalDistributed: { n, d }, remainder: { n, d },
//          awl: bool, radd: bool, umariyatain: bool }
// Nilai yang diharapkan di TESTS.md adalah PER ORANG, jadi harness
// membandingkan perPersonShare / perPersonAmount dari `results`.
// `fraction` boleh berupa: desimal (0.25), string "1/4", atau { num, den } / { n, d }.

import { pathToFileURL } from 'node:url';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ENGINE_PATH = resolve(__dirname, '..', 'faraid.js');

// ---------------------------------------------------------------------------
// Nilai yang diharapkan — dihitung MANUAL dari aturan faraid (lihat TESTS.md).
// fraction = pecahan PER ORANG dari total harta (setelah 'awl/radd bila ada).
// amount  = rupiah PER ORANG. awl/radd = flag yang diharapkan dari engine.
// ---------------------------------------------------------------------------
const EXPECTED = [
  {
    id: 1, name: 'Suami + 2 anak perempuan (radd, suami tidak ikut)',
    estate: 120_000_000,
    heirs: [{ type: 'suami', count: 1 }, { type: 'anak_perempuan', count: 2 }],
    expect: [
      { type: 'suami', count: 1, fraction: 1 / 4, amount: 30_000_000 },
      { type: 'anak_perempuan', count: 2, fraction: 3 / 8, amount: 45_000_000 },
    ],
    awl: false, radd: true,
  },
  {
    id: 2, name: "Istri + anak laki-laki + anak perempuan ('ashabah 2:1)",
    estate: 120_000_000,
    heirs: [{ type: 'istri', count: 1 }, { type: 'anak_laki', count: 1 }, { type: 'anak_perempuan', count: 1 }],
    expect: [
      { type: 'istri', count: 1, fraction: 1 / 8, amount: 15_000_000 },
      { type: 'anak_laki', count: 1, fraction: 7 / 12, amount: 70_000_000 },
      { type: 'anak_perempuan', count: 1, fraction: 7 / 24, amount: 35_000_000 },
    ],
    awl: false, radd: false,
  },
  {
    id: 3, name: 'Ayah + ibu + anak perempuan (ayah 1/6 + sisa)',
    estate: 120_000_000,
    heirs: [{ type: 'ayah', count: 1 }, { type: 'ibu', count: 1 }, { type: 'anak_perempuan', count: 1 }],
    expect: [
      { type: 'anak_perempuan', count: 1, fraction: 1 / 2, amount: 60_000_000 },
      { type: 'ibu', count: 1, fraction: 1 / 6, amount: 20_000_000 },
      { type: 'ayah', count: 1, fraction: 1 / 3, amount: 40_000_000 },
    ],
    awl: false, radd: false,
  },
  {
    id: 4, name: "'AWL: suami + 2 anak perempuan + ibu + ayah (penyebut 12 -> 15)",
    estate: 120_000_000,
    heirs: [
      { type: 'suami', count: 1 }, { type: 'anak_perempuan', count: 2 },
      { type: 'ibu', count: 1 }, { type: 'ayah', count: 1 },
    ],
    expect: [
      { type: 'suami', count: 1, fraction: 3 / 15, amount: 24_000_000 },
      { type: 'anak_perempuan', count: 2, fraction: 4 / 15, amount: 32_000_000 },
      { type: 'ibu', count: 1, fraction: 2 / 15, amount: 16_000_000 },
      { type: 'ayah', count: 1, fraction: 2 / 15, amount: 16_000_000 },
    ],
    awl: true, radd: false,
  },
  {
    id: 5, name: 'RADD: ibu + anak perempuan',
    estate: 120_000_000,
    heirs: [{ type: 'ibu', count: 1 }, { type: 'anak_perempuan', count: 1 }],
    expect: [
      { type: 'anak_perempuan', count: 1, fraction: 3 / 4, amount: 90_000_000 },
      { type: 'ibu', count: 1, fraction: 1 / 4, amount: 30_000_000 },
    ],
    awl: false, radd: true,
  },
  {
    id: 6, name: 'Umariyatain: istri + ibu + ayah (ibu 1/3 dari sisa)',
    estate: 120_000_000,
    heirs: [{ type: 'istri', count: 1 }, { type: 'ibu', count: 1 }, { type: 'ayah', count: 1 }],
    expect: [
      { type: 'istri', count: 1, fraction: 1 / 4, amount: 30_000_000 },
      { type: 'ibu', count: 1, fraction: 1 / 4, amount: 30_000_000 },
      { type: 'ayah', count: 1, fraction: 1 / 2, amount: 60_000_000 },
    ],
    awl: false, radd: false,
  },
  {
    id: 7, name: "'AWL: suami + ibu + 2 saudara perempuan kandung (penyebut 6 -> 8)",
    estate: 120_000_000,
    heirs: [{ type: 'suami', count: 1 }, { type: 'ibu', count: 1 }, { type: 'sdr_kandung_perempuan', count: 2 }],
    expect: [
      { type: 'suami', count: 1, fraction: 3 / 8, amount: 45_000_000 },
      { type: 'ibu', count: 1, fraction: 1 / 8, amount: 15_000_000 },
      { type: 'sdr_kandung_perempuan', count: 2, fraction: 1 / 4, amount: 30_000_000 },
    ],
    awl: true, radd: false,
  },
  {
    id: 8, name: 'RADD: anak perempuan tunggal + ibu (harta Rp96jt)',
    estate: 96_000_000,
    heirs: [{ type: 'anak_perempuan', count: 1 }, { type: 'ibu', count: 1 }],
    expect: [
      { type: 'anak_perempuan', count: 1, fraction: 3 / 4, amount: 72_000_000 },
      { type: 'ibu', count: 1, fraction: 1 / 4, amount: 24_000_000 },
    ],
    awl: false, radd: true,
  },
  {
    id: 9, name: 'Kakek + ibu + anak perempuan (kakek ganti posisi ayah)',
    estate: 120_000_000,
    heirs: [{ type: 'kakek', count: 1 }, { type: 'ibu', count: 1 }, { type: 'anak_perempuan', count: 1 }],
    expect: [
      { type: 'anak_perempuan', count: 1, fraction: 1 / 2, amount: 60_000_000 },
      { type: 'ibu', count: 1, fraction: 1 / 6, amount: 20_000_000 },
      { type: 'kakek', count: 1, fraction: 1 / 3, amount: 40_000_000 },
    ],
    awl: false, radd: false,
  },
  {
    id: 10, name: 'Istri + ibu + 2 saudara laki-laki seibu (radd, istri tidak ikut)',
    estate: 120_000_000,
    heirs: [{ type: 'istri', count: 1 }, { type: 'ibu', count: 1 }, { type: 'sdr_seibu_laki', count: 2 }],
    expect: [
      { type: 'istri', count: 1, fraction: 1 / 4, amount: 30_000_000 },
      { type: 'ibu', count: 1, fraction: 1 / 4, amount: 30_000_000 },
      { type: 'sdr_seibu_laki', count: 2, fraction: 1 / 4, amount: 30_000_000 },
    ],
    awl: false, radd: true,
  },
];

// ---------------------------------------------------------------------------
// Normalisasi hasil engine ke bentuk kanonik:
//   { perHeir: Map type -> { count, fractionPerPerson, amountPerPerson },
//     total, awl, radd }
// ---------------------------------------------------------------------------
function toDecimalFraction(f) {
  if (typeof f === 'number') return f;
  if (typeof f === 'string') {
    const m = f.trim().match(/^(-?\d+)\s*\/\s*(\d+)$/);
    if (m) return Number(m[1]) / Number(m[2]);
    const n = Number(f);
    if (Number.isFinite(n)) return n;
    return NaN;
  }
  if (f && typeof f === 'object') {
    if (typeof f.num === 'number' && typeof f.den === 'number' && f.den !== 0) return f.num / f.den;
    if (typeof f.n === 'number' && typeof f.d === 'number' && f.d !== 0) return f.n / f.d;
    if (typeof f.numerator === 'number' && typeof f.denominator === 'number' && f.denominator !== 0) {
      return f.numerator / f.denominator;
    }
  }
  return NaN;
}

function normalizeResult(result, estate) {
  // Struktur ASLI engine (faraid.js): result.results = [{ type, count,
  //   share: {n,d} (TOTAL kelompok), perPersonShare: {n,d} (PER ORANG),
  //   amount (TOTAL kelompok), perPersonAmount (PER ORANG), ... }].
  // Nilai yang diharapkan di TESTS.md adalah PER ORANG, jadi pakai
  // perPersonShare / perPersonAmount secara langsung — tanpa deteksi
  // per-kelompok vs per-orang.
  if (Array.isArray(result?.results)) {
    const perHeir = new Map();
    for (const row of result.results) {
      const type = row.type ?? row.heir ?? row.name;
      if (!type) continue;
      const count = row.count ?? 1;
      const fractionPerPerson = toDecimalFraction(row.perPersonShare ?? row.perPersonFraction);
      const amountPerPerson = typeof row.perPersonAmount === 'number'
        ? row.perPersonAmount
        : (typeof row.amount === 'number' && count > 0 ? row.amount / count : NaN);
      perHeir.set(type, { count, fractionPerPerson, amountPerPerson, rows: 1 });
    }
    // Total terdistribusi: engine memberi totalDistributed {n,d} (pecahan
    // dari harta); ubah ke rupiah untuk cek total di runCase().
    let total = null;
    if (result.totalDistributed && typeof result.totalDistributed === 'object') {
      const f = toDecimalFraction(result.totalDistributed);
      if (Number.isFinite(f) && typeof estate === 'number') total = f * estate;
    } else if (typeof result.total === 'number') {
      total = result.total;
    } else if (typeof result.totalAmount === 'number') {
      total = result.totalAmount;
    }
    return {
      perHeir,
      total,
      awl: result.awl ?? result.isAwl ?? null,
      radd: result.radd ?? result.isRadd ?? null,
    };
  }
  const rows = result?.perHeir ?? result?.heirs ?? result?.shares ?? result?.distribution ?? null;
  if (!Array.isArray(rows)) {
    throw new Error('Struktur hasil tidak dikenali: tidak ada array perHeir/heirs/shares/distribution.');
  }
  const perHeir = new Map();
  for (const row of rows) {
    const type = row.type ?? row.heir ?? row.name;
    if (!type) continue;
    const count = row.count ?? 1;
    // fraction/amount bisa per kelompok atau per orang — deteksi dari total.
    const fracRaw = row.fraction ?? row.share ?? row.bagian;
    const amtRaw = row.amount ?? row.rupiah ?? row.nominal;
    const frac = toDecimalFraction(fracRaw);
    const amt = typeof amtRaw === 'number' ? amtRaw : NaN;
    if (!perHeir.has(type)) {
      perHeir.set(type, { count, fractionPerPerson: frac, amountPerPerson: amt, rows: 1 });
    } else {
      // Engine mengembalikan satu baris per orang: gabungkan.
      const prev = perHeir.get(type);
      prev.count += count;
      prev.rows += 1;
      // fraction/amount per baris sudah per orang bila barisnya per orang.
      prev.fractionPerPerson = frac;
      prev.amountPerPerson = amt;
    }
  }
  // `fraction`/`amount` pada satu baris per tipe bisa bermakna PER ORANG atau
  // PER KELOMPOK — interface tidak menentukannya. Disambiguasi memakai total:
  // interpretasi yang benar adalah yang membuat jumlah bagian = 1 (pecahan)
  // atau = harta (rupiah). Diputuskan per field, independen.
  const rowsArr = [...perHeir.values()];
  const sumFracPerPerson = rowsArr.reduce((s, v) => s + (Number.isFinite(v.fractionPerPerson) ? v.fractionPerPerson * v.count : 0), 0);
  const sumFracPerGroup = rowsArr.reduce((s, v) => s + (Number.isFinite(v.fractionPerPerson) ? v.fractionPerPerson : 0), 0);
  const fracIsPerGroup = Math.abs(sumFracPerGroup - 1) < Math.abs(sumFracPerPerson - 1);
  for (const v of rowsArr) {
    if (fracIsPerGroup && v.count > 1) v.fractionPerPerson /= v.count;
  }
  // Hal yang sama untuk rupiah: jumlah per kelompok harus = harta.
  if (typeof estate === 'number' && estate > 0) {
    const sumAmtPerPerson = rowsArr.reduce((s, v) => s + (Number.isFinite(v.amountPerPerson) ? v.amountPerPerson * v.count : 0), 0);
    const sumAmtPerGroup = rowsArr.reduce((s, v) => s + (Number.isFinite(v.amountPerPerson) ? v.amountPerPerson : 0), 0);
    const amtIsPerGroup = Math.abs(sumAmtPerGroup - estate) < Math.abs(sumAmtPerPerson - estate);
    for (const v of rowsArr) {
      if (amtIsPerGroup && v.count > 1) v.amountPerPerson /= v.count;
    }
  }
  return {
    perHeir,
    total: result.total ?? result.totalAmount ?? null,
    awl: result.awl ?? result.isAwl ?? null,
    radd: result.radd ?? result.isRadd ?? null,
  };
}

const fmtRp = (n) => 'Rp' + Math.round(n).toLocaleString('id-ID');
const FRACTION_TOL = 1e-9;
const AMOUNT_TOL = 1; // Rp1

function runCase(computeFaraid, tc) {
  const diffs = [];
  let result;
  try {
    result = computeFaraid({ estate: tc.estate, heirs: tc.heirs });
  } catch (err) {
    return { pass: false, diffs: [`computeFaraid melempar error: ${err.message}`] };
  }
  let norm;
  try {
    norm = normalizeResult(result, tc.estate);
  } catch (err) {
    return { pass: false, diffs: [`Hasil tidak bisa dinormalisasi: ${err.message}`] };
  }

  for (const exp of tc.expect) {
    const got = norm.perHeir.get(exp.type);
    if (!got) {
      diffs.push(`${exp.type}: TIDAK ADA di hasil engine (diharapkan ${exp.fraction} = ${fmtRp(exp.amount)} per orang)`);
      continue;
    }
    if (Number.isNaN(got.fractionPerPerson)) {
      diffs.push(`${exp.type}: fraction engine tidak bisa dibaca`);
    } else if (Math.abs(got.fractionPerPerson - exp.fraction) > FRACTION_TOL) {
      diffs.push(`${exp.type}: fraction ${got.fractionPerPerson} ≠ diharapkan ${exp.fraction} (selisih ${(got.fractionPerPerson - exp.fraction).toFixed(6)})`);
    }
    if (Number.isNaN(got.amountPerPerson)) {
      diffs.push(`${exp.type}: amount engine tidak bisa dibaca`);
    } else if (Math.abs(got.amountPerPerson - exp.amount) > AMOUNT_TOL) {
      diffs.push(`${exp.type}: amount ${fmtRp(got.amountPerPerson)} ≠ diharapkan ${fmtRp(exp.amount)} (selisih ${fmtRp(got.amountPerPerson - exp.amount)})`);
    }
    if (got.count !== exp.count) {
      diffs.push(`${exp.type}: count ${got.count} ≠ diharapkan ${exp.count}`);
    }
  }
  // Ahli waris ekstra yang tidak diharapkan (mis. engine memberi bagian ke yang terhijab).
  for (const type of norm.perHeir.keys()) {
    if (!tc.expect.some((e) => e.type === type)) {
      const g = norm.perHeir.get(type);
      if ((g.amountPerPerson ?? 0) > 0 || (g.fractionPerPerson ?? 0) > 0) {
        diffs.push(`${type}: MUNCUL di hasil engine tapi tidak diharapkan (bagian ${g.fractionPerPerson}, ${fmtRp(g.amountPerPerson ?? 0)})`);
      }
    }
  }
  // Total harus sama dengan harta.
  if (typeof norm.total === 'number' && Math.abs(norm.total - tc.estate) > AMOUNT_TOL) {
    diffs.push(`total ${fmtRp(norm.total)} ≠ harta ${fmtRp(tc.estate)}`);
  }
  // Flag awl/radd bila engine menyediakannya.
  if (typeof norm.awl === 'boolean' && norm.awl !== tc.awl) {
    diffs.push(`flag awl=${norm.awl}, diharapkan ${tc.awl}`);
  }
  if (typeof norm.radd === 'boolean' && norm.radd !== tc.radd) {
    diffs.push(`flag radd=${norm.radd}, diharapkan ${tc.radd}`);
  }
  return { pass: diffs.length === 0, diffs };
}

// ---------------------------------------------------------------------------
async function main() {
  console.log('=== Verifikasi mesin hitung faraid — LaunchPad Hacks ===');
  console.log(`Engine: ${ENGINE_PATH}`);

  if (!existsSync(ENGINE_PATH)) {
    console.log('\n*** ENGINE BELUM TERSEDIA ***');
    console.log('faraid.js belum ada — harness TIDAK bisa dijalankan.');
    console.log('Nilai yang diharapkan (dihitung manual, lihat TESTS.md):\n');
    for (const tc of EXPECTED) {
      console.log(`Kasus ${tc.id} — ${tc.name} (harta ${fmtRp(tc.estate)}, awl=${tc.awl}, radd=${tc.radd})`);
      for (const e of tc.expect) {
        console.log(`  ${e.type} x${e.count}: ${e.fraction} = ${fmtRp(e.amount)} per orang`);
      }
    }
    console.log('\nJalankan ulang `node tests/run-tests.mjs` begitu faraid.js tersedia.');
    process.exit(2);
  }

  let computeFaraid;
  try {
    const mod = await import(pathToFileURL(ENGINE_PATH).href);
    computeFaraid = mod.computeFaraid ?? mod.default?.computeFaraid ?? mod.default;
  } catch (err) {
    console.log(`\nGAGAL mengimpor faraid.js: ${err.message}`);
    process.exit(2);
  }
  if (typeof computeFaraid !== 'function') {
    console.log('\nGAGAL: faraid.js tidak mengekspor computeFaraid (fungsi).');
    process.exit(2);
  }

  let passed = 0;
  for (const tc of EXPECTED) {
    const { pass, diffs } = runCase(computeFaraid, tc);
    if (pass) {
      passed += 1;
      console.log(`PASS  Kasus ${tc.id} — ${tc.name}`);
    } else {
      console.log(`FAIL  Kasus ${tc.id} — ${tc.name}`);
      for (const d of diffs) console.log(`      - ${d}`);
    }
  }
  console.log(`\n${passed}/${EXPECTED.length} kasus PASS.`);
  process.exit(passed === EXPECTED.length ? 0 : 1);
}

main();
