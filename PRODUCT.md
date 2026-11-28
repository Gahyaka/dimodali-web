# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Pelanggan & calon pembeli Toko Roti DimoDali (Minggir, Sleman, & wilayah Yogyakarta):** Mengakses lewat peramban ponsel atau desktop untuk melihat menu, mengecek harga/masa simpan/aturan PO, meracik Custom Snack Box sesuai anggaran acara, dan mengirim pesanan ke WhatsApp admin.
- **Pemilik & admin UMKM (Ibu Prasti):** Menerima rekap format pesanan terstruktur di WhatsApp Business dan meninjau analitik penjualan pada dasbor Streamlit terpisah.

## Product Purpose

**Web Pelanggan Toko Roti DimoDali** (mencakup halaman Katalog Produk, Custom Snack Box, Rincian Pesanan / Checkout, serta Chat AI) menyederhanakan proses pemesanan roti dan paket snack box agar pelanggan bisa bereksplorasi dan menyusun pesanan secara mandiri, lalu meneruskannya langsung ke WhatsApp admin toko (*Zero-Friction Order-to-WhatsApp*). Keberhasilan produk diukur dari kemudahan pelanggan menavigasi menu, validasi harga/budget/PO yang akurat, serta kerapian format pesan pesanan yang diterima admin toko tanpa mengubah kebiasaan UMKM bertransaksi lewat WhatsApp.

## Positioning

Pendekatan *Zero-Friction Order-to-WhatsApp*: tanpa registrasi akun pembeli, tanpa payment gateway, dan tanpa memaksa toko berpindah dari WhatsApp Business, namun tetap memberi kalkulator Custom Snack Box berbasis budget (dengan validasi aturan toko otomatis) serta asisten konsultasi menu berbasis data katalog terverifikasi (`menu_catalog.json`).

## Operating Context

- **Lokasi & jam operasional toko:** Sidomulyo, Sendangrejo, Kec. Minggir, Kab. Sleman, DIY; buka setiap hari pukul 07.00–19.00 WIB (puncak aktivitas hari efektif sekolah pukul 07.00–07.30 WIB dan sore pukul 16.00 WIB).
- **Metode transaksi & pengambilan:** Self Pick-Up di toko atau kurir instan yang dipesan mandiri oleh pembeli; pembayaran tunai/QRIS di toko atau transfer bank untuk DP Pre-Order.
- **Alur data tim:** Checkout web mencatat rekap pesanan anonim ke PostgreSQL Supabase (`orders` dan `order_items`) sebagai bahan analitik tim Data Science di Streamlit; Chatbot AI terhubung lewat backend Express.js ke microservice FastAPI (Scikit-Learn 5 intent + RAG ChromaDB & Gemini 3.5 Flash-Lite).

## Capabilities and Constraints

- **Cakupan aplikasi Web Pelanggan:** Katalog Produk (`/menu` dengan 43 produk resmi, pencarian, filter kategori & favorit), Simulator Custom Snack Box (`/snack-box` dengan preset rekomendasi analisis data, input target budget/box, jumlah box, tanggal pengambilan, & kalkulasi otomatis), Rincian Pesanan / Checkout (`/rincian-pesanan` untuk keranjang campuran satuan + snack box, preview & generator tautan `wa.me`), serta Beranda (`/`) dan Chat AI (`/chat-ai`, masih dalam integrasi bersama rekan tim).
- **Aturan bisnis resmi (`menu_catalog.json` v1.2):**
  - Roti besar, hantaran, dan roti harian: minimal PO **H-1**, tanpa minimal order (`min_order: 1`, kecuali item kue basah/pelengkap).
  - Custom Snack Box & Paket Snack Box (`SBX-*`): minimal **20 box**, minimal PO **H-3**, ditambah biaya dus kemasan **Rp1.000/box**.
  - Total transaksi **≥ Rp1.000.000** wajib uang muka (**DP 50%**).
- **Batasan & yang tidak dikerjakan:** Tanpa payment gateway, tanpa pelacakan status pesanan/kurir mandiri, tanpa integrasi langsung kasir Goe POS, tanpa WhatsApp Cloud API berbayar, tanpa aplikasi mobile native, tanpa login/registrasi pelanggan, tanpa penyimpanan data pribadi pelanggan (PII) di database, dan tanpa publikasi data omzet asli toko.

## Brand Commitments

- **Nama brand:** Toko Roti DimoDali (`DimoDali`).
- **Bahasa & nada suara (voice):** 100% **Bahasa Indonesia** dengan gaya **hangat, ramah, dan kasual ala rumahan** — jelas, membantu, tidak kaku, dan jujur.

## Evidence on Hand

- **Katalog resmi terverifikasi:** `backend/menu_catalog.json` (versi 1.2, 43 produk, `store_info`, `order_rules`).
- **Rekomendasi paket awal:** `backend/data/snackbox_recommendations.json` (4 paket berbasis katalog resmi; bersifat sementara hingga hasil analisis final tim Data Science disatukan).
- **Aset foto produk:** Sebagian produk (`KUE-001`–`CAK-032`) memiliki tautan foto Google Drive (`photo_drive_url`) dan seluruh item memiliki jalur terencana `image_local_path` (`/images/menu/*.webp`), sementara produk lainnya bertahap dilengkapi; UI menggunakan placeholder fallback yang jelas bila foto belum tersedia tanpa memalsukan foto produk lain.
- **Implementasi aktif:** Frontend `frontend/` (`React + Vite + Tailwind CSS v4`) dan backend `backend/` (`Express.js + Prisma + Supabase`).

## Product Principles

1. **Zero-Friction Order-to-WhatsApp:** Jangan menambah formulir pendaftaran, login pembeli, atau pengumpulan nomor HP pelanggan; seluruh alur berujung ke tautan pesan WhatsApp yang ringkas dan siap kirim.
2. **Transparansi Harga & Aturan PO Sejak Awal:** Rincian harga per item, biaya dus Rp1.000/box, minimal 20 box, batas H-1/H-3, dan syarat DP 50% (≥ Rp1 juta) harus terlihat jelas sebelum pengguna checkout.
3. **Kejujuran Aset & Privasi UMKM:** Jangan mengarang testimoni, angka penjualan/omzet riil, atau menampilkan foto produk yang tidak sesuai.
4. **Ramah Ponsel untuk Lintas Usia:** Dirancang *mobile-first* agar mudah dibaca dan dioperasikan oleh pembeli maupun pemilik toko dari layar ponsel.

## Accessibility & Inclusion

- Target antarmuka *mobile-first* (360px–1440px+) dengan keterbacaan teks yang nyaman, kontras tinggi, serta label aksi dan pesan kesalahan validasi yang gamblang bagi pemilik UMKM maupun pelanggan lintas usia.
