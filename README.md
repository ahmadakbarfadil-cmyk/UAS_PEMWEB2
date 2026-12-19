# NusaPay — Aplikasi Simulasi Pembayaran Tagihan & Pulsa

Aplikasi web **Single Page Application (SPA)** simulasi pembayaran tagihan multi-layanan, biaya kuliah/SPP, serta pengisian pulsa & paket data berbasis **HTML5, CSS3, dan Vanilla JavaScript (ES6+)** tanpa backend/database nyata.

> **Catatan Simulasi:** Seluruh saldo, data tagihan, nomor Virtual Account, QRIS, kode pembayaran teller, status lunas, tema, profil, dan riwayat transaksi disimpan secara lokal di browser menggunakan **`localStorage`**.

---

## Identitas Mahasiswa

| Keterangan | Detail |
| :--- | :--- |
| **Nama** | Akhmad Akbar |
| **NIM** | `231011402740` (NIM Genap) |
| **Mata Kuliah** | Pemrograman Web II (UAS) |
| **Fokus Responsivitas** | **Mobile-First App Shell** (Top Navbar + Bottom Dock) — tetap optimal di Desktop |

---

## Link Demo & Repositori

- **Live Demo (GitHub Pages):** `[Tambahkan link GitHub Pages di sini]`
- **Repositori GitHub:** [https://github.com/ahmadakbarfadil-cmyk/UAS_PEMWEB2](https://github.com/ahmadakbarfadil-cmyk/UAS_PEMWEB2)
- **Video Demo YouTube (maks. 5 menit):** `[Tambahkan link video YouTube di sini]`

---

## Perbedaan Desain & Tata Letak

- **Top Horizontal Navbar** (tanpa sidebar kiri) di desktop + **Bottom App Dock** di mobile/tablet.
- Tema **Electric Cobalt Blue (`#1D4ED8`) × Sunset Orange (`#F97316`)** dengan Dark Mode **Midnight Navy**.
- Tipografi **Sora + DM Sans** dengan `tabular-nums` pada angka keuangan.
- Grafik riwayat pengeluaran menggunakan **Doughnut Chart** (`Chart.js`).

---

## Data Uji (Dummy)

| Layanan | Kode / Nomor Uji | Keterangan | Status Awal |
| :--- | :--- | :--- | :--- |
| **PLN** | `541100220101` | Hendri Kurniawan (900 VA) | Belum Lunas |
| **PLN** | `541100220102` | Nurul Hidayah (1300 VA, + denda) | Belum Lunas |
| **PLN** | `541100220103` | Taufik Ismail (2200 VA, + denda) | Belum Lunas |
| **PLN** | `541100220104` | Sri Wahyuni (900 VA) | **Lunas** |
| **PLN** | `541100220105` | Eko Prasetyo (3500 VA, + denda) | Belum Lunas |
| **PDAM** | `4020015011` | Yusuf Maulana (Tirta Pakuan) | Belum Lunas |
| **PDAM** | `4020015012` | Fitri Handayani (+ denda) | Belum Lunas |
| **PDAM** | `4020015013` | Wahyu Saputra | **Lunas** |
| **Internet** | `1522008801` | Ilham Ramadhan (IndiHome 50 Mbps) | Belum Lunas |
| **Internet** | `1522008802` | Larasati Dewi (MyRepublic, + denda) | Belum Lunas |
| **Internet** | `1522008803` | Arif Budiman (Biznet 50 Mbps) | **Lunas** |
| **Seminar** | `TECH2026NUSA` | Akhmad Akbar — Tech Summit 2026 | Belum Lunas |
| **Seminar** | `DEVFEST2026B` | Putri Maharani — Workshop Frontend | Belum Lunas |
| **Seminar** | `AIEXP2026REG` | Bima Sakti — AI & Cloud Expo | **Lunas** |
| **SPP (NIM Utama)** | `231011402740` | Akhmad Akbar — Teknik Informatika (7 cicilan) | Campuran |
| **SPP (NIM)** | `231011401824` | Salsa Rahma — Sistem Informasi (6 cicilan) | Campuran |
| **SPP (NIM)** | `231011404510` | Farel Aditya — Teknik Industri (6 cicilan) | Campuran |
| **Kode Tagihan** | `986248962486438` | `Tagihan UTS \| Semester 20252` | Belum Lunas |
| **Kode Tagihan** | `986248962486910` | `Tagihan UAS \| Semester 20252` (+ denda) | Belum Lunas |
| **Kode Tagihan** | `986248962486999` | `Tagihan Registrasi Ulang` | **Lunas** |
| **Pulsa Telkomsel** | `081388002740` | Auto-detect Telkomsel | — |
| **Pulsa XL Axiata** | `081888002740` | Auto-detect XL Axiata | — |

---

## Cara Menjalankan

1. Buka file **`index.html`** langsung di browser modern (Chrome, Edge, Firefox, atau Safari).
2. Atau jalankan melalui **Live Server** di VS Code.
3. Pastikan perangkat terhubung internet agar CDN (Tailwind CSS, Font Awesome 6, Google Fonts, `qrcode.js`, `jsPDF`, `Chart.js`) dapat dimuat.

---

## Screenshot Tampilan

### Desktop — Beranda
![Desktop Beranda](screenshots/desktop-dashboard.png)

### Desktop — Biaya Kuliah / SPP
![Desktop SPP](screenshots/desktop-spp.png)

### Tampilan Mobile
![Mobile View](screenshots/mobile-view.png)

---

## Struktur Folder

```text
.
├── .gitignore
├── .nojekyll
├── index.html          # Layout SPA mobile-first, top navbar & modal
├── css/
│   └── style.css       # Tema Cobalt Blue × Sunset Orange, dark mode & @media print
├── js/
│   ├── data.js         # Data dummy NusaPay & prefix 6 operator
│   ├── utils.js        # Formatter, validator regex, toast, localStorage & jsPDF
│   └── app.js          # Routing SPA, alur transaksi, timer QRIS & Doughnut Chart
├── screenshots/        # Tangkapan layar desktop & mobile
│   ├── desktop-dashboard.png
│   ├── desktop-spp.png
│   └── mobile-view.png
└── README.md           # Dokumentasi proyek
```
