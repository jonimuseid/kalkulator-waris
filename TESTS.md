# TESTS — Verifikasi Mesin Hitung Faraid

**App:** Kalkulator Waris (Faraid) Interaktif — LaunchPad Hacks (Devpost)
**Engine yang diuji:** `faraid.js` → `computeFaraid({ estate, heirs })`
**Dokumen ini dibuat:** Kamis 3 Des 2026, 00:20–01:00 WIB
**Status engine saat dokumen ditulis: BELUM TERSEDIA** — `faraid.js` belum ada di `~/workspace/launchpad-hacks/repo/` (builder app belum sampai ke mesin hitung). Semua "bagian yang diharapkan" di bawah ini dihitung **manual dari aturan faraid (KHI + fiqh klasik)**, BUKAN disalin dari output engine. Harness `tests/run-tests.mjs` sudah siap dan harus dijalankan ulang begitu `faraid.js` ada.

## Dasar hukum yang dipakai

- **KHI = Kompilasi Hukum Islam** (Inpres No. 1 Tahun 1991), Buku II Hukum Kewarisan. Nomor pasal di bawah ini **terverifikasi** lewat pencarian web ke sumber sekunder yang mengutip teks KHI (aa-lawoffice.com, tslaw.id, repository.lppm.unila.ac.id, jurnal Ar-Raniry) pada 3 Des 2026:
  - **Pasal 176** — anak perempuan: 1/2 bila tunggal; 2/3 bila dua orang atau lebih; bila bersama anak laki-laki, anak laki-laki : anak perempuan = 2:1.
  - **Pasal 177** — ayah: 1/3 bila pewaris tidak meninggalkan anak; 1/6 bila ada anak.
  - **Pasal 178** — ibu: 1/6 bila ada anak atau dua saudara atau lebih; 1/3 bila tidak ada anak dan tidak ada dua saudara; **ayat (2): ibu mendapat 1/3 dari sisa sesudah diambil janda/duda bila bersama-sama dengan ayah** (dasar Umariyatain).
  - **Pasal 179** — duda (suami): 1/2 bila pewaris tidak meninggalkan anak; 1/4 bila ada anak.
  - **Pasal 180** — janda (istri): 1/4 bila pewaris tidak meninggalkan anak; 1/8 bila ada anak.
  - **Pasal 181** — saudara seibu: masing-masing 1/6 bila pewaris tanpa anak dan ayah; 1/3 bersama bila dua orang atau lebih.
  - **Pasal 182** — saudara perempuan kandung/seayah: 1/2 bila seorang; 2/3 bila dua orang atau lebih (bila bersama saudara laki-laki sekandung/seayah berlaku 2:1).
  - **Pasal 192** — **'awl**: bila jumlah pembilang bagian dzawil furudh lebih besar dari penyebut, penyebut dinaikkan sesuai pembilang, lalu harta dibagi menurut pembilang.
  - **Pasal 193** — **radd**: bila pembilang lebih kecil dari penyebut dan tidak ada ashabah, sisa dibagi berimbang sesuai hak masing-masing.
- **QS An-Nisa: 11** — bagian anak (laki-laki 2x perempuan; anak perempuan tunggal 1/2; dua atau lebih 2/3) dan bagian orang tua (masing-masing 1/6 bila ada anak).
- **QS An-Nisa: 12** — suami 1/2 (tanpa anak) / 1/4 (dengan anak); istri 1/4 (tanpa anak) / 1/8 (dengan anak); saudara seibu 1/6 / 1/3.
- **QS An-Nisa: 176** — kalalah: saudara perempuan kandung/seayah 1/2 bila seorang, 2/3 bila dua atau lebih.

### Dua catatan ketidakpastian yang JUJUR (bukan ditebak)

1. **Radd + suami/istri.** Teks harfiah **KHI Pasal 193** ("sisanya dibagi berimbang di antara mereka") tidak mengecualikan suami/istri secara eksplisit; sebagian literatur (jurnal Ar-Raniry, *Islam Futura* Vol. 14 No. 2, 2015) mencatat KHI memberi sisa kepada semua ahli waris tanpa kecuali. **Jumhur ulama** (Hanafi, Hanbali, Syafi'iyah muta'akhkhirin) menetapkan **suami/istri TIDAK ikut radd** karena hubungan mereka sababiyyah (perkawinan), bukan nasab. **Keputusan dokumen ini: pakai pendapat jumhur** (suami/istri tidak ikut radd) sebagai nilai yang diharapkan — ini yang dipakai kebanyakan kitab faraid dan kalkulator waris. Kasus 1 dan 10 menandai titik ini secara eksplisit; bila builder memilih bacaan harfiah KHI 193, kedua kasus itu akan FAIL dan builder harus memutuskan secara sadar (bukan dianggap bug diam-diam).
2. **Ayah sebagai ashabah bila hanya ada anak perempuan.** KHI Pasal 177 harfiah hanya menyebut ayah 1/6 bila ada anak. Dalam fiqh klasik (jumhur), bila pewaris hanya meninggalkan anak perempuan, ayah mendapat **1/6 + sisa sebagai ashabah**. Dokumen ini memakai aturan klasik itu (Kasus 3 dan 9). Bila engine hanya memberi ayah 1/6, akan ada sisa tak terbagi — itu FAIL.

### Konvensi

- Harta default **Rp120.000.000** (habis dibagi 2, 3, 4, 6, 8, 12, 15, 24). Kasus 8 memakai **Rp96.000.000** supaya variasi penyebut teruji.
- "Bagian" = pecahan **per orang** dari total harta (setelah 'awl/radd bila ada).
- Toleransi harness: pecahan ±0,000000001; rupiah ±Rp1 (pembulatan ke rupiah terdekat).

---

## Kasus 1 — Suami + 2 anak perempuan (radd, suami tidak ikut)

- **Ahli waris:** suami ×1, anak perempuan ×2
- **Harta:** Rp120.000.000
- **Perhitungan:**
  - Suami 1/4 (ada anak) — QS An-Nisa:12; KHI Pasal 179 → Rp30.000.000
  - 2 anak perempuan 2/3 — QS An-Nisa:11; KHI Pasal 176 → Rp80.000.000 (masing-masing Rp40.000.000)
  - Jumlah fardh 1/4 + 2/3 = 11/12 < 1, tanpa ashabah → **radd** (KHI Pasal 193). Sisa 1/12 (Rp10.000.000) kembali ke anak perempuan (jumhur: suami tidak ikut radd).
- **Yang diharapkan:**

  | Ahli waris | Bagian (per orang) | Rupiah (per orang) |
  |---|---|---|
  | Suami | 1/4 | Rp30.000.000 |
  | Anak perempuan (×2) | 3/8 | Rp45.000.000 |
- **Total:** Rp120.000.000 ✓ | **awl:** tidak | **radd:** ya
- **Status cover mesin:** BELUM TERUJI (engine belum ada)
- **Jebakan:** engine yang memberi suami ikut radd (bacaan harfiah KHI 193) akan menghasilkan suami 3/11 (Rp32.727.273) dan tiap anak 4/11 (Rp43.636.364) — lihat Catatan 1 di atas.

## Kasus 2 — Istri + anak laki-laki + anak perempuan ('ashabah bil-ghair)

- **Ahli waris:** istri ×1, anak laki-laki ×1, anak perempuan ×1
- **Harta:** Rp120.000.000
- **Perhitungan:**
  - Istri 1/8 (ada anak) — QS An-Nisa:12; KHI Pasal 180 → Rp15.000.000
  - Sisa 7/8 (Rp105.000.000) untuk anak sebagai 'ashabah bil-ghair, laki-laki : perempuan = 2:1 — QS An-Nisa:11; KHI Pasal 176.
- **Yang diharapkan:**

  | Ahli waris | Bagian (per orang) | Rupiah (per orang) |
  |---|---|---|
  | Istri | 1/8 | Rp15.000.000 |
  | Anak laki-laki | 7/12 | Rp70.000.000 |
  | Anak perempuan | 7/24 | Rp35.000.000 |
- **Total:** Rp120.000.000 ✓ | **awl:** tidak | **radd:** tidak
- **Status cover mesin:** BELUM TERUJI (engine belum ada)

## Kasus 3 — Ayah + ibu + anak perempuan (ayah 1/6 + sisa)

- **Ahli waris:** ayah ×1, ibu ×1, anak perempuan ×1
- **Harta:** Rp120.000.000
- **Perhitungan:**
  - Anak perempuan tunggal 1/2 — QS An-Nisa:11; KHI Pasal 176 → Rp60.000.000
  - Ibu 1/6 (ada anak) — QS An-Nisa:11; KHI Pasal 178 ayat (1) → Rp20.000.000
  - Ayah 1/6 + sisa sebagai 'ashabah — fiqh klasik (jumhur); KHI Pasal 177 menyebut 1/6-nya → 1/6 + 1/6 = 1/3 → Rp40.000.000
- **Yang diharapkan:**

  | Ahli waris | Bagian (per orang) | Rupiah (per orang) |
  |---|---|---|
  | Anak perempuan | 1/2 | Rp60.000.000 |
  | Ibu | 1/6 | Rp20.000.000 |
  | Ayah | 1/3 | Rp40.000.000 |
- **Total:** Rp120.000.000 ✓ | **awl:** tidak | **radd:** tidak
- **Status cover mesin:** BELUM TERUJI (engine belum ada)
- **Jebakan:** engine yang hanya memberi ayah 1/6 (KHI 177 harfiah) menyisakan Rp20.000.000 tak terbagi — lihat Catatan 2 di atas.

## Kasus 4 — 'AWL: suami + 2 anak perempuan + ibu + ayah

- **Ahli waris:** suami ×1, anak perempuan ×2, ibu ×1, ayah ×1
- **Harta:** Rp120.000.000
- **Perhitungan:**
  - Suami 1/4 = 3/12 — KHI Pasal 179
  - 2 anak perempuan 2/3 = 8/12 — KHI Pasal 176
  - Ibu 1/6 = 2/12 — KHI Pasal 178 ayat (1)
  - Ayah 1/6 = 2/12 — KHI Pasal 177 (di sini ayah TIDAK mendapat sisa karena 'awl; tidak ada sisa)
  - Jumlah 15/12 > 1 → **'awl ke 15** — KHI Pasal 192.
- **Yang diharapkan:**

  | Ahli waris | Bagian (per orang) | Rupiah (per orang) |
  |---|---|---|
  | Suami | 3/15 = 1/5 | Rp24.000.000 |
  | Anak perempuan (×2) | 4/15 | Rp32.000.000 |
  | Ibu | 2/15 | Rp16.000.000 |
  | Ayah | 2/15 | Rp16.000.000 |
- **Total:** Rp120.000.000 ✓ | **awl:** ya (penyebut 12 → 15) | **radd:** tidak
- **Status cover mesin:** BELUM TERUJI (engine belum ada)

## Kasus 5 — RADD: ibu + anak perempuan

- **Ahli waris:** ibu ×1, anak perempuan ×1
- **Harta:** Rp120.000.000
- **Perhitungan:**
  - Anak perempuan tunggal 1/2 — KHI Pasal 176 → Rp60.000.000
  - Ibu 1/6 (ada anak) — KHI Pasal 178 ayat (1) → Rp20.000.000
  - Jumlah 2/3 < 1, tanpa ashabah → **radd** proporsional 3:1 — KHI Pasal 193.
- **Yang diharapkan:**

  | Ahli waris | Bagian (per orang) | Rupiah (per orang) |
  |---|---|---|
  | Anak perempuan | 3/4 | Rp90.000.000 |
  | Ibu | 1/4 | Rp30.000.000 |
- **Total:** Rp120.000.000 ✓ | **awl:** tidak | **radd:** ya
- **Status cover mesin:** BELUM TERUJI (engine belum ada)

## Kasus 6 — Umariyatain (gharawain): istri + ibu + ayah

- **Ahli waris:** istri ×1, ibu ×1, ayah ×1
- **Harta:** Rp120.000.000
- **Perhitungan:**
  - Istri 1/4 (tanpa anak) — QS An-Nisa:12; KHI Pasal 180 → Rp30.000.000
  - Ibu **1/3 dari sisa** (bukan 1/3 dari harta) — KHI Pasal 178 ayat (2); kasus Umariyatain → 1/3 × 3/4 = 1/4 → Rp30.000.000
  - Ayah sisa sebagai 'ashabah → 1/2 → Rp60.000.000
- **Yang diharapkan:**

  | Ahli waris | Bagian (per orang) | Rupiah (per orang) |
  |---|---|---|
  | Istri | 1/4 | Rp30.000.000 |
  | Ibu | 1/4 | Rp30.000.000 |
  | Ayah | 1/2 | Rp60.000.000 |
- **Total:** Rp120.000.000 ✓ | **awl:** tidak | **radd:** tidak
- **Status cover mesin:** BELUM TERUJI (engine belum ada)
- **Jebakan:** engine naif yang memberi ibu 1/3 penuh dari harta (Rp40.000.000) dan ayah 5/12 (Rp50.000.000) adalah SALAH untuk kasus ini — inilah inti Umariyatain.

## Kasus 7 — Suami + ibu + 2 saudara perempuan kandung ('awl ke 8)

- **Ahli waris:** suami ×1, ibu ×1, saudara perempuan kandung ×2
- **Harta:** Rp120.000.000
- **Perhitungan:**
  - Suami 1/2 (tanpa anak) — KHI Pasal 179 = 3/6
  - Ibu 1/6 (ada dua saudara atau lebih) — KHI Pasal 178 ayat (1) = 1/6
  - 2 saudara perempuan kandung 2/3 — QS An-Nisa:176; KHI Pasal 182 = 4/6
  - Jumlah 8/6 > 1 → **'awl ke 8** — KHI Pasal 192. (Contoh 'awl ini juga dipakai di literatur KHI sebagai contoh baku Pasal 192.)
- **Yang diharapkan:**

  | Ahli waris | Bagian (per orang) | Rupiah (per orang) |
  |---|---|---|
  | Suami | 3/8 | Rp45.000.000 |
  | Ibu | 1/8 | Rp15.000.000 |
  | Saudara perempuan kandung (×2) | 1/4 | Rp30.000.000 |
- **Total:** Rp120.000.000 ✓ | **awl:** ya (penyebut 6 → 8) | **radd:** tidak
- **Status cover mesin:** BELUM TERUJI (engine belum ada)

## Kasus 8 — Anak perempuan tunggal + ibu (radd, harta Rp96jt)

- **Ahli waris:** anak perempuan ×1, ibu ×1
- **Harta:** Rp96.000.000 (variasi penyebut; hasil sama dengan Kasus 5 secara proporsional)
- **Perhitungan:** sama dengan Kasus 5 — anak 1/2, ibu 1/6, jumlah 2/3 → **radd** 3:1 (KHI Pasal 193).
- **Yang diharapkan:**

  | Ahli waris | Bagian (per orang) | Rupiah (per orang) |
  |---|---|---|
  | Anak perempuan | 3/4 | Rp72.000.000 |
  | Ibu | 1/4 | Rp24.000.000 |
- **Total:** Rp96.000.000 ✓ | **awl:** tidak | **radd:** ya
- **Status cover mesin:** BELUM TERUJI (engine belum ada)

## Kasus 9 — Kakek + ibu + anak perempuan (kakek ganti posisi ayah)

- **Ahli waris:** kakek ×1, ibu ×1, anak perempuan ×1
- **Harta:** Rp120.000.000
- **Perhitungan:**
  - Anak perempuan tunggal 1/2 — KHI Pasal 176 → Rp60.000.000
  - Ibu 1/6 (ada anak) — KHI Pasal 178 ayat (1) → Rp20.000.000
  - Kakek menempati posisi ayah bila ayah tiada (KHI Pasal 174 menyebut kakek sebagai golongan ahli waris; fiqh klasik: kakek 1/6 + sisa sebagai 'ashabah bila bersama anak perempuan) → 1/6 + 1/6 = 1/3 → Rp40.000.000
- **Yang diharapkan:**

  | Ahli waris | Bagian (per orang) | Rupiah (per orang) |
  |---|---|---|
  | Anak perempuan | 1/2 | Rp60.000.000 |
  | Ibu | 1/6 | Rp20.000.000 |
  | Kakek | 1/3 | Rp40.000.000 |
- **Total:** Rp120.000.000 ✓ | **awl:** tidak | **radd:** tidak
- **Status cover mesin:** BELUM TERUJI (engine belum ada)
- **Catatan:** KHI tidak memberi pasal khusus tentang besar bagian kakek; aturan ini dari fiqh klasik. Bila engine belum mengimplementasikan kakek, kasus ini FAIL — itu kekurangan yang harus dicatat, bukan kesalahan dokumen ini.

## Kasus 10 — Istri + ibu + 2 saudara laki-laki seibu (radd, istri tidak ikut)

- **Ahli waris:** istri ×1, ibu ×1, saudara laki-laki seibu ×2
- **Harta:** Rp120.000.000
- **Perhitungan:**
  - Istri 1/4 (tanpa anak) — KHI Pasal 180 → Rp30.000.000
  - Ibu 1/6 (ada dua saudara atau lebih) — KHI Pasal 178 ayat (1) → Rp20.000.000
  - 2 saudara seibu 1/3 bersama — QS An-Nisa:12; KHI Pasal 181 → Rp40.000.000 (masing-masing Rp20.000.000)
  - Jumlah fardh 1/4 + 1/6 + 1/3 = 9/12 < 1, tanpa ashabah → **radd** (KHI Pasal 193). Sisa 3/12 dibagi proporsional kepada ahli waris nasab (ibu : saudara seibu = 2 : 4): ibu +1/12, saudara seibu +2/12. Istri tidak ikut radd (jumhur — lihat Catatan 1).
- **Yang diharapkan:**

  | Ahli waris | Bagian (per orang) | Rupiah (per orang) |
  |---|---|---|
  | Istri | 1/4 | Rp30.000.000 |
  | Ibu | 1/4 | Rp30.000.000 |
  | Saudara laki-laki seibu (×2) | 1/4 | Rp30.000.000 |
- **Total:** Rp120.000.000 ✓ | **awl:** tidak | **radd:** ya
- **Status cover mesin:** BELUM TERUJI (engine belum ada)

---

## Ringkasan 10 kasus

| # | Kasus | Harta | 'Awl | Radd | Kunci yang diuji |
|---|---|---|---|---|---|
| 1 | Suami + 2 anak perempuan | 120jt | – | Ya | Radd tanpa suami ikut |
| 2 | Istri + anak laki-laki + anak perempuan | 120jt | – | – | 'Ashabah bil-ghair 2:1 |
| 3 | Ayah + ibu + anak perempuan | 120jt | – | – | Ayah 1/6 + sisa |
| 4 | Suami + 2 anak perempuan + ibu + ayah | 120jt | Ya (→15) | – | 'Awl |
| 5 | Ibu + anak perempuan | 120jt | – | Ya | Radd dasar |
| 6 | Istri + ibu + ayah (Umariyatain) | 120jt | – | – | Ibu 1/3 dari sisa |
| 7 | Suami + ibu + 2 sdr perempuan kandung | 120jt | Ya (→8) | – | 'Awl + saudara kandung |
| 8 | Anak perempuan + ibu | 96jt | – | Ya | Radd, penyebut lain |
| 9 | Kakek + ibu + anak perempuan | 120jt | – | – | Kakek ganti ayah |
| 10 | Istri + ibu + 2 sdr laki-laki seibu | 120jt | – | Ya | Saudara seibu + radd |

## Kasus yang tidak di-cover (di luar scope engine v1)

Yang berikut ini **sengaja tidak diuji** karena di luar scope yang direncanakan di PREP.md atau memerlukan kaidah lanjutan. Bila engine mengklaim meng-cover-nya, tambahkan kasus uji tersendiri — jangan berasumsi benar tanpa uji.

1. **Kakek bersama saudara kandung/seayah** — ada khilaf masyhur (pendapat Abu Bakar: kakek menghijab saudara; pendapat Umar/Zaid: kakek berbagi dengan saudara seperti saudara laki-laki). Tidak ada satu jawaban "benar" — engine harus memilih mazhab dan mendokumentasikannya.
2. **Dzawil arham** (kerabat jauh: cucu dari anak perempuan, keponakan, bibi/paman dari pihak ibu, dsb.) — hanya mendapat warisan bila tidak ada dzawil furudh dan 'ashabah sama sekali; KHI tidak mengaturnya rinci.
3. **Wasiat > 1/3 harta atau wasiat kepada ahli waris** — butuh persetujuan seluruh ahli waris (KHI Pasal 195); engine v1 diasumsikan menghitung dari harta bersih setelah wasiat.
4. **Harta bersama (gono-gini)** — KHI Pasal 96: separuh harta bersama adalah hak pasangan yang hidup; hanya bagian pewaris yang diwaris. Engine v1 diasumsikan menerima harta bersih (tirkah) sebagai input.
5. **Ahli waris pengganti (plaatsvervulling)** — cucu menggantikan anak yang meninggal lebih dulu (KHI Pasal 185); ada batas dan syarat yang tidak diuji di sini.
6. **Saudara seibu bersama saudara kandung (musytarakah/himariyah)** — kasus Umar bin Khattab: saudara kandung berbagi 1/3 bersama saudara seibu. Khilaf antar mazhab.
7. **Istri lebih dari satu** — bagian 1/4 atau 1/8 dibagi rata di antara para istri (KHI Pasal 190 menyebut gono-gini istri-istri; pembagian rata mengikuti fiqh klasik).
8. **Pewaris tanpa ahli waris sama sekali** — harta ke Baitul Mal (KHI Pasal 191).
9. **Ahli waris terhalang (mahjub / terhalang karena hukum)** — mis. pembunuh pewaris (KHI Pasal 173), beda agama, atau perbudakan; engine v1 tidak memodelkan penghalang.
10. **Anak dalam kandungan, orang hilang (mafqud), dan khunsa** — memerlukan penangguhan/penghitungan khusus.
11. **Pembulatan rupiah** — harta yang tidak habis dibagi (mis. Rp100.000.000 dengan penyebut 3) harus punya aturan pembulatan yang terdokumentasi; semua kasus di dokumen ini sengaja memakai harta yang habis dibagi.

## Cara menjalankan

```bash
node tests/run-tests.mjs
```

- Keluar **PASS/FAIL per kasus** + selisih pecahan/rupiah bila FAIL.
- Keluar dengan kode **0** bila semua PASS, **1** bila ada FAIL, **2** bila `faraid.js` tidak ditemukan (engine belum tersedia).
- Harness TIDAK mengubah `faraid.js`; hanya mengimpor `computeFaraid`.
