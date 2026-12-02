# Kalkulator Waris (Faraid) Interaktif

Web app satu halaman untuk menghitung pembagian harta peninggalan menurut
faraid (KHI dan fikih klasik). Dibuat untuk **LaunchPad Hacks** (Devpost,
Hack4TodayOrg) — hacking 16 Okt–4 Des 2026, submit tutup 4 Des 2026 17:00 ET
(5 Des 2026 05:00 WIB).

## Cara menjalankan

Tidak perlu build, server, atau internet. Buka `index.html` langsung di
browser, atau jalankan server statis apa pun, mis.:

```sh
python3 -m http.server 8000
# lalu buka http://localhost:8000/
```

## File

| File | Isi |
| --- | --- |
| `index.html` | Struktur halaman (Bahasa Indonesia). |
| `style.css` | Gaya khas materi: motif geometris bintang delapan, hijau zamrud tua + emas + kertas hangat; system font stack (Georgia/Times untuk judul). Tanpa font atau CDN eksternal. |
| `faraid.js` | Mesin hitung, ES module. Export `computeFaraid({ estate, heirs })` dan `HEIR_TYPES`. |
| `app.js` | Antarmuka: form dinamis, contoh baku, localStorage, salin & unduh ringkasan. |
| `tests/faraid.test.mjs` | 15 kasus uji mesin — jalankan dengan `node tests/faraid.test.mjs`. |

## Mesin faraid (`faraid.js`)

`computeFaraid({ estate, heirs })` — `heirs` array `{ type, count }`, type:
`suami`, `istri`, `anak_laki`, `anak_perempuan`, `ayah`, `ibu`, `kakek`,
`nenek`, `cucu_laki`, `cucu_perempuan`, `sdr_kandung_laki`,
`sdr_kandung_perempuan`, `sdr_seayah_laki`, `sdr_seayah_perempuan`,
`sdr_seibu_laki`, `sdr_seibu_perempuan`.

Aturan yang diimplementasikan:

- Suami 1/2 tanpa anak/cucu, 1/4 bila ada anak/cucu; istri 1/4 tanpa anak,
  1/8 bila ada anak (dibagi rata bila istri lebih dari satu).
- Anak perempuan 1/2 (tunggal) / 2/3 (2+); bersama anak laki-laki menjadi
  'ashabah bil-ghair 2:1. Anak laki-laki 'ashabah.
- Ayah 1/6 bila ada anak/cucu laki-laki; 1/6 + sisa bila hanya ada
  anak/cucu perempuan; 'ashabah penuh bila tanpa anak/cucu. Ibu 1/6 bila
  ada anak/cucu atau 2+ saudara, 1/3 bila tidak; kasus **Umariyatain**
  (suami/istri + ibu + ayah) — ibu mendapat 1/3 dari sisa setelah bagian
  pasangan.
- Kakek menggantikan ayah bila ayah tiada; nenek 1/6 bila ibu tiada.
  Cucu dari anak laki-laki menggantikan anak bila anak laki-laki tiada
  (cucu perempuan 1/2 / 2/3 / 1/6 pelengkap; cucu laki-laki 'ashabah);
  cucu terhijab bila anak laki-laki ada.
- Saudara seibu 1/6 tiap orang (maks 1/3) bila tanpa anak/cucu dan tanpa
  ayah/kakek. Saudara kandung/seayah hanya bila tanpa anak/cucu laki-laki,
  ayah, dan kakek; saudara perempuan menjadi 'ashabah ma'al-ghair bersama
  anak perempuan.
- **'Awl**: bagian tetap melebihi 1 → dikecilkan proporsional.
  **Radd**: bagian tetap kurang dari 1 dan tanpa 'ashabah → sisa kembali
  ke dzawil furudh selain pasangan (jumhur).
- Hijab: ayah menghijab kakek; ibu menghijab nenek; anak laki-laki
  menghijab cucu dan saudara; anak perempuan tidak menghijab saudara
  kandung.

### Yang sengaja TIDAK dihitung asal (status `needs-ruling`)

- **Kakek bersama saudara kandung/seayah** — diperselisihkan ulama;
  aplikasi menampilkan pemberitahuan dan tidak menghitung.
- **Hanya suami/istri yang tersisa** — sisa harta diserahkan ke Baitul Mal
  menurut KHI; aplikasi hanya menghitung bagian pasangan dan menampilkan
  pemberitahuan “butuh penetapan”.

Setiap hasil per ahli waris menyertakan pecahan, nominal rupiah, dan
penjelasan dalil singkat. Dalil dikutip hanya yang diyakini benar
(QS An-Nisa: 11, 12, 176; KHI Pasal 176–182, 185, 192–193); selebihnya ditulis
aturan umumnya tanpa nomor ayat. Total rupiah hasil selalu tepat sama
dengan harta (metode sisa terbesar), kecuali pada kasus butuh penetapan
di mana sisa memang tidak dibagikan.

## Fitur UI

- Form dinamis tambah/hapus baris ahli waris; input harta dengan format
  ribuan otomatis; tombol Hitung.
- 6 contoh baku (suami+anak, istri+anak, ayah+ibu+anak perempuan, 'awl,
  radd, Umariyatain).
- Hasil: tabel (ahli waris, bagian per orang, pecahan, rupiah, dalil),
  batang proporsi, lencana 'awl/radd/Umariyatain, ringkasan teks, tombol
  Salin & Unduh .txt, daftar ahli waris terhijab, catatan Keterbatasan
  yang jujur.
- Input terakhir tersimpan di `localStorage`. Responsif (mobile +
  desktop), fokus keyboard terlihat, menghormati
  `prefers-reduced-motion`. 100% luring — tanpa CDN, font eksternal,
  login, atau backend.

## Uji

```sh
node tests/faraid.test.mjs   # 15 kasus, semua harus LULUS
```

Kasus uji mencakup 6 contoh baku (harta Rp120.000.000) plus hijab,
cucu pengganti, 'ashabah ma'al-ghair, saudara seibu, dua istri,
Umariyatain versi suami, dan kedua kasus butuh penetapan.

## Keterbatasan

Lihat bagian “Keterbatasan” di bawah hasil pada halaman: harta yang
dihitung adalah harta bersih setelah hutang dan wasiat; wasiat wajibah,
hibah, dan harta bersama tidak dicakup. Hasil adalah alat bantu belajar
dan musyawarah keluarga, bukan fatwa atau putusan pengadilan.
