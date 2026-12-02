// Uji mesin faraid — dijalankan dengan: node tests/faraid.test.mjs
// Harta uji: Rp120.000.000 untuk semua kasus.
import { computeFaraid } from '../faraid.js';

const ESTATE = 120_000_000;
let passed = 0;
let failed = 0;

function check(name, input, expected) {
  // expected: { status?, shares: { type: [n, d, amount] }, flags?: { awl?, radd?, umariyatain? } }
  const res = computeFaraid({ estate: ESTATE, heirs: input });
  const problems = [];
  if (expected.status && res.status !== expected.status) {
    problems.push(`status: dapat ${res.status}, harap ${expected.status}`);
  }
  const got = Object.fromEntries((res.results || []).map((r) => [r.type, r]));
  for (const [type, [en, ed, amount]] of Object.entries(expected.shares || {})) {
    const g = got[type];
    if (!g) { problems.push(`${type}: tidak ada di hasil`); continue; }
    if (g.share.n !== en || g.share.d !== ed) {
      problems.push(`${type}: pecahan dapat ${g.share.n}/${g.share.d}, harap ${en}/${ed}`);
    }
    if (g.amount !== amount) {
      problems.push(`${type}: rupiah dapat ${g.amount}, harap ${amount}`);
    }
  }
  const total = (res.results || []).reduce((a, r) => a + r.amount, 0);
  if (res.status === 'ok' && total !== ESTATE) {
    problems.push(`total rupiah ${total} != ${ESTATE}`);
  }
  for (const [flag, want] of Object.entries(expected.flags || {})) {
    if (!!res[flag] !== want) problems.push(`flag ${flag}: dapat ${!!res[flag]}, harap ${want}`);
  }
  if (problems.length === 0) {
    passed += 1;
    console.log(`LULUS  ${name}`);
    for (const r of res.results || []) {
      console.log(`       ${r.label} x${r.count}: ${r.shareText} = Rp${r.amount.toLocaleString('id-ID')}`);
    }
    if (res.notices?.length) for (const nt of res.notices) console.log(`       [info] ${nt.text}`);
  } else {
    failed += 1;
    console.log(`GAGAL  ${name}`);
    for (const p of problems) console.log(`       - ${p}`);
    console.log('       hasil mentah:', JSON.stringify(res, null, 2));
  }
}

const S = (t, c = 1) => ({ type: t, count: c });

// 1. Suami + 2 anak perempuan → radd: suami 1/4 = 30jt; anak perempuan 3/4 = 90jt
check('1. Suami + 2 anak perempuan (radd)', [S('suami'), S('anak_perempuan', 2)], {
  status: 'ok',
  shares: { suami: [1, 4, 30_000_000], anak_perempuan: [3, 4, 90_000_000] },
  flags: { radd: true },
});

// 2. Istri + anak laki-laki + anak perempuan → istri 1/8 = 15jt; anak laki 70jt; anak perempuan 35jt
check('2. Istri + anak laki-laki + anak perempuan (ashabah 2:1)', [S('istri'), S('anak_laki'), S('anak_perempuan')], {
  status: 'ok',
  shares: { istri: [1, 8, 15_000_000], anak_laki: [7, 12, 70_000_000], anak_perempuan: [7, 24, 35_000_000] },
});

// 3. Ayah + ibu + anak perempuan → anak 1/2 = 60jt; ibu 1/6 = 20jt; ayah 1/6 + sisa = 40jt
check('3. Ayah + ibu + anak perempuan', [S('ayah'), S('ibu'), S('anak_perempuan')], {
  status: 'ok',
  shares: { anak_perempuan: [1, 2, 60_000_000], ibu: [1, 6, 20_000_000], ayah: [1, 3, 40_000_000] },
});

// 4. 'Awl: suami + 2 anak perempuan + ibu + ayah
//    1/4 + 2/3 + 1/6 + 1/6 = 15/12 → suami 3/15, anak 8/15, ibu 2/15, ayah 2/15
check("4. 'Awl: suami + 2 anak perempuan + ibu + ayah", [S('suami'), S('anak_perempuan', 2), S('ibu'), S('ayah')], {
  status: 'ok',
  shares: { suami: [1, 5, 24_000_000], anak_perempuan: [8, 15, 64_000_000], ibu: [2, 15, 16_000_000], ayah: [2, 15, 16_000_000] },
  flags: { awl: true },
});

// 5. Radd: ibu + anak perempuan → ibu 1/4 = 30jt; anak 3/4 = 90jt
check('5. Radd: ibu + anak perempuan', [S('ibu'), S('anak_perempuan')], {
  status: 'ok',
  shares: { ibu: [1, 4, 30_000_000], anak_perempuan: [3, 4, 90_000_000] },
  flags: { radd: true },
});

// 6. Umariyatain: istri + ibu + ayah → istri 1/4 = 30jt; ibu 1/3 sisa = 30jt; ayah sisa = 60jt
check('6. Umariyatain: istri + ibu + ayah', [S('istri'), S('ibu'), S('ayah')], {
  status: 'ok',
  shares: { istri: [1, 4, 30_000_000], ibu: [1, 4, 30_000_000], ayah: [1, 2, 60_000_000] },
  flags: { umariyatain: true },
});

// ---- Kasus tambahan ---------------------------------------------------------
// 7. Kakek + saudara kandung → butuh penetapan
check('7. Kakek + saudara kandung (butuh penetapan)', [S('kakek'), S('sdr_kandung_laki')], {
  status: 'needs-ruling', shares: {},
});

// 8. Hanya suami → sisa ke Baitul Mal, butuh penetapan
check('8. Hanya suami (Baitul Mal)', [S('suami')], {
  status: 'needs-ruling',
  shares: { suami: [1, 2, 60_000_000] },
});

// 9. Cucu perempuan menggantikan anak perempuan: istri + cucu perempuan
//    istri 1/8 = 15jt; cucu 1/2 → radd → cucu 7/8 = 105jt
check('9. Istri + cucu perempuan (pengganti)', [S('istri'), S('cucu_perempuan')], {
  status: 'ok',
  shares: { istri: [1, 8, 15_000_000], cucu_perempuan: [7, 8, 105_000_000] },
  flags: { radd: true },
});

// 10. Ashabah ma'al-ghair: anak perempuan + saudara kandung perempuan
//     anak 1/2 = 60jt; saudara sisa 60jt
check("10. Anak perempuan + saudara kandung perempuan (ma'al-ghair)", [S('anak_perempuan'), S('sdr_kandung_perempuan')], {
  status: 'ok',
  shares: { anak_perempuan: [1, 2, 60_000_000], sdr_kandung_perempuan: [1, 2, 60_000_000] },
});

// 11. Saudara seibu: istri + 2 saudara seibu → istri 1/4 = 30jt; seibu 1/3 → radd → 3/4 = 90jt
check('11. Istri + 2 saudara seibu (radd)', [S('istri'), S('sdr_seibu_laki'), S('sdr_seibu_perempuan')], {
  status: 'ok',
  shares: { istri: [1, 4, 30_000_000], sdr_seibu_laki: [3, 8, 45_000_000], sdr_seibu_perempuan: [3, 8, 45_000_000] },
  flags: { radd: true },
});

// 12. Ayah + ibu saja → ibu 1/3 = 40jt; ayah sisa 80jt
check('12. Ayah + ibu', [S('ayah'), S('ibu')], {
  status: 'ok',
  shares: { ibu: [1, 3, 40_000_000], ayah: [2, 3, 80_000_000] },
});

// 13. Umariyatain versi suami: suami + ibu + ayah → suami 1/2 = 60jt; ibu 1/3 sisa = 20jt; ayah 40jt
check('13. Umariyatain: suami + ibu + ayah', [S('suami'), S('ibu'), S('ayah')], {
  status: 'ok',
  shares: { suami: [1, 2, 60_000_000], ibu: [1, 6, 20_000_000], ayah: [1, 3, 40_000_000] },
  flags: { umariyatain: true },
});

// 14. Hijab: anak laki-laki menghijab cucu + saudara → istri 1/8, anak laki sisa
check('14. Anak laki-laki menghijab cucu dan saudara', [S('istri'), S('anak_laki'), S('cucu_laki'), S('sdr_kandung_laki')], {
  status: 'ok',
  shares: { istri: [1, 8, 15_000_000], anak_laki: [7, 8, 105_000_000] },
});

// 15. Dua istri + anak laki-laki → istri 1/8 dibagi 2 = 7,5jt tiap orang
check('15. Dua istri + anak laki-laki', [S('istri', 2), S('anak_laki')], {
  status: 'ok',
  shares: { istri: [1, 8, 15_000_000], anak_laki: [7, 8, 105_000_000] },
});

console.log(`\n${passed} lulus, ${failed} gagal dari ${passed + failed} kasus.`);
process.exit(failed ? 1 : 0);
