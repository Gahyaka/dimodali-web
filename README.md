# Toko Roti DimoDali — Web Katalog Interaktif, Simulator Snack Box & Asisten AI (`dimodali-web`)

Aplikasi web **Full-Stack (React + Express.js + PostgreSQL)** untuk UMKM **Toko Roti DimoDali** (Sidomulyo, Sendangrejo, Kec. Minggir, Kab. Sleman, DIY), dikembangkan oleh **Tim Capstone A26-CS039** (*Asah 2026 led by Dicoding supported by GoTo*).

- **Production Web (Vercel):** `https://dimodali.vercel.app`
- **Production Backend API (Railway):** `https://dimodali-production.up.railway.app/api/v1`
- **AI Microservice Integration (Render / FastAPI AE):** `https://dimodali-ai-services.onrender.com/api/v1`

---

## 1. Latar Belakang & Tujuan Proyek

Toko Roti DimoDali melayani penjualan roti harian (roti manis, bolen pisang, pizza mini, marmer cake, kue basah) dan pesanan paket *snack box* untuk acara. Sebelum adanya aplikasi web, promosi dan pemesanan masih bergantung pada katalog WhatsApp Business yang kaku, sehingga calon pembeli kesulitan meracik paket sesuai budget secara mandiri dan admin toko sering melayani chat tanya-jawab menu yang berulang.

**Solusi yang dibangun dari sisi Full-Stack (`dimodali-web`):**
1. **Zero-Friction Order-to-WhatsApp:** Pelanggan dapat menjelajahi katalog, meracik paket, memvalidasi aturan Pre-Order (PO), dan langsung mendapatkan tautan `wa.me` berisi rekap pesanan terformat tanpa wajib membuat akun.
2. **Pencatatan Transaksi Terstruktur (Zero PII):** Setiap checkout WhatsApp mencatat item pesanan ke database PostgreSQL (Supabase) tanpa menyimpan data pribadi pelanggan, agar dapat dianalisis oleh tim Data Science.
3. **Arsitektur Decoupled & Tahan Gangguan (*Graceful Degradation*):** Seluruh komunikasi ke layanan AI (FastAPI) melewati backend Express.js terlebih dahulu sehingga kredensial internal aman dan web tetap berjalan normal jika layanan AI sedang mengalami *cold start* atau gangguan.

---

## 2. Anggota Tim Capstone (A26-CS039)

| Peran | Anggota | Fokus Utama |
|---|---|---|
| **AI Full-Stack Developer (FS)** | Yezha Amanando Rifky Zafian, Giganius Revo | Web Katalog (React/Vite), Simulator Snack Box & Box Hantaran, API Express.js, Integrasi WhatsApp, DB Supabase, Testimoni Sentimen, Portal Owner |
| **Next-Gen AI Engineer (AE)** | Gahyaka Ararya Fairuz, Muhammad Faqih Fiddin | Microservice FastAPI (`dimodali-ai-services`), Klasifikasi 5 Intent, RAG ChromaDB + Gemini, Model Analisis Sentimen |
| **Data Science Specialist (DS)** | Elvina, Paulus Pebrianto | Kamus Data Katalog (`menu_catalog.json`), Dataset Latih, Analisis Asosiasi (*Market Basket*), Dasbor Analitik Streamlit |

---

## 3. Fitur Utama (Sisi Full-Stack)

- **Beranda & Profil Toko (`/`)**: Ringkasan produk unggulan (*Best Seller*), alur pembayaran/pengambilan, lokasi toko, jam operasional WIB, serta bagian **Testimoni Pelanggan**.
- **Katalog Produk Interaktif (`/menu`)**: Menampilkan 43 produk resmi dari `menu_catalog.json` dengan pencarian kata kunci, filter kategori & favorit, informasi masa simpan, minimal PO, serta *dual-source image loader* (prioritas file lokal `.webp`, otomatis fallback ke thumbnail Google Drive, lalu ikon fallback jika belum tersedia).
- **Paket Snack Box & Box Hantaran (`/snack-box`)**:
  - **Custom Snack Box**: Pilih isi dari snack ukuran kecil yang memenuhi syarat, atur target budget per box (Rp5.000–Rp100.000), validasi minimal **20 box**, biaya dus kemasan **Rp1.000/box**, dan minimal **PO H-3**.
  - **Paket Standar Rp10.000 (Pilihan A, B, C)**: Pemilihan langsung paket resmi `SBX-042`, `SBX-043`, dan `SBX-044` (minimal **20 box**, **PO H-3**).
  - **Box Hantaran Roti Manis**: Racik box hantaran roti manis aneka rasa **maksimal 10 pcs/box**, **tanpa minimal order (mulai 1 box)**, tanpa biaya dus tambahan, **PO H-1**.
- **Rincian Pesanan & Generator WhatsApp (`/rincian-pesanan`)**: Menggabungkan menu satuan, Box Hantaran, dan Custom Snack Box; validasi tanggal pengambilan berbasis zona waktu **WIB (`Asia/Jakarta`)**; perhitungan otomatis **DP 50%** jika total ≥ Rp1.000.000; pencatatan transaksi ke PostgreSQL; serta pembuatan teks & tautan `wa.me`.
- **Testimoni & Analisis Sentimen Ulasan (`/#testimoni`)**: Menampilkan statistik ringkasan positif/negatif, filter ulasan, dan form pengiriman ulasan pelanggan yang otomatis diklasifikasikan (`positif` / `negatif`) melalui FastAPI AE (`POST /sentiment/classify`), dengan fallback aman (`null` / *"Menunggu Klasifikasi AI"*) jika layanan AI belum siap.
- **Asisten Virtual DimoDali AI (`/chat-ai` & Floating Bubble)**: Antarmuka percakapan AI dengan *quick prompts*, kartu produk terkait dari katalog resmi, pintasan ke Simulator Snack Box, dan tombol alih ke WhatsApp Admin.
- **Portal Analitik Owner (`/dashboardanalitik`)**: Rute terpisah tanpa navigasi publik yang dilindungi autentikasi token HMAC (`AUTH_SECRET`) untuk menyematkan dasbor analitik **Streamlit** tim Data Science.

---

## 4. Arsitektur & Tech Stack

```mermaid
flowchart LR
    U[Browser Pelanggan / Owner] --> FE[Frontend React + Vite + Tailwind\nVercel]
    FE -->|Axios REST /api/v1| BE[Backend Express.js 5 + Zod + Prisma\nRailway]
    BE -->|Prisma Client| DB[(PostgreSQL\nSupabase)]
    BE -->|Axios + X-Internal-API-Key| AE[AI Microservice FastAPI\nRender]
    DS[Dasbor Streamlit\nTim DS] -->|Read-Only User ds_reader| DB
    FE -->|iframe Embed| DS
```

### Stack Teknologi
- **Frontend (`frontend/`)**: React 19, Vite 8, Tailwind CSS v4, React Router v7, Axios, Lucide React.
- **Backend (`backend/`)**: Node.js, Express 5, Prisma ORM 6 (`@prisma/client`), Zod 4, Axios, Helmet, CORS, `express-rate-limit`, `dotenv`.
- **Database**: PostgreSQL (Supabase) dengan dukungan *Connection Pooler* (`?pgbouncer=true`) dan *Direct Connection* (`DIRECT_URL`).

---

## 5. Struktur Direktori Repositori

```text
DimoDali/
├── backend/
│   ├── data/
│   │   └── snackbox_recommendations.json  # Preset kombinasi paket untuk Simulator Snack Box
│   ├── prisma/
│   │   ├── schema.prisma                  # Model Order, OrderItem, ChatLog, StoreReview
│   │   ├── seedReviews.js                 # Seeder contoh ulasan awal (opsional)
│   │   └── backfillSentiment.js           # Skrip klasifikasi ulang ulasan berstatus null
│   ├── src/
│   │   ├── lib/prisma.js                  # Singleton Prisma Client
│   │   ├── middleware/ownerAuth.js        # Autentikasi HMAC Bearer token untuk portal owner
│   │   ├── routes/
│   │   │   ├── auth.js                    # POST /auth/login & GET /auth/me
│   │   │   ├── chat.js                    # GET /chat/health & POST /chat (proxy + fallback)
│   │   │   ├── orders.js                  # POST /orders (validasi PO, DP, DB, & link WA)
│   │   │   ├── products.js                # GET /products, /recommendations, /:id
│   │   │   └── reviews.js                 # GET & POST /reviews + sentimen AI
│   │   ├── services/
│   │   │   ├── aiClient.js                # Axios client ke FastAPI AE + keep-alive & sentimen
│   │   │   └── catalogService.js          # Loader menu_catalog.json + dual-source image URL
│   │   ├── utils/response.js              # Standard JSON wrapper sukses & error
│   │   └── server.js                      # Entry point Express 5, CORS, Helmet, Rate Limiter
│   ├── .env.example
│   ├── .railwayignore
│   ├── menu_catalog.json                  # Sumber data resmi 43 produk, info toko, & aturan PO
│   ├── package.json
│   └── prisma.config.ts
└── frontend/
    ├── public/images/
    │   ├── brand/                         # Logo & foto toko (.webp)
    │   └── menu/                          # Foto produk lokal (.webp)
    ├── src/
    │   ├── components/
    │   │   ├── ai/AiBubble.jsx
    │   │   ├── chat/                      # ChatWindow.jsx, MessageBubble.jsx
    │   │   ├── Footer.jsx, Navbar.jsx, ProductImage.jsx, TestimonialSection.jsx, Toast.jsx
    │   ├── config/store.js                # Profil toko, format WA, status jam buka WIB
    │   ├── context/                       # CartContext.jsx, useCart.js
    │   ├── hooks/useChatSession.js
    │   ├── pages/
    │   │   ├── HomePage.jsx
    │   │   ├── MenuPage.jsx
    │   │   ├── SnackBoxPage.jsx
    │   │   ├── RincianPesananPage.jsx
    │   │   ├── ChatAiPage.jsx
    │   │   ├── LoginPage.jsx
    │   │   └── OwnerDashboardPage.jsx
    │   ├── services/                      # api.js, chatService.js
    │   ├── utils/                         # orderUtils.js, ownerAuth.js
    │   ├── App.jsx
    │   └── main.jsx
    ├── .env.example
    ├── package.json
    └── vercel.json
```

---

## 6. Aturan Bisnis & Pre-Order (PO)

Aturan berikut divalidasi langsung di UI frontend maupun di backend `POST /api/v1/orders`:

| Aspek | Snack Box (Ukuran Kecil) | Roti Besar / Box Hantaran |
|---|---|---|
| **Peruntukan** | Arisan, pengajian, rapat, acara formal/non-formal | Syukuran, oleh-oleh, hantaran |
| **Isi & Kemasan** | Aneka snack ukuran kecil + Dus Snack (Rp1.000/box) | Roti/kue besar atau box berisi aneka roti manis (**maks. 10 pcs/box**) |
| **Minimal Order** | **20 box** | **Tidak ada minimal order** (bisa 1 item/box) |
| **Batas Waktu PO** | Minimal **H-3** sebelum acara | Minimal **H-1** sebelum pengambilan/pengiriman |
| **Skema Harga** | Paket Standar **Rp10.000/box** (Pilihan A, B, C) atau Sistem Custom sesuai budget | Mengikuti harga katalog produk atau kesepakatan isi per box |
| **Ketentuan DP** | Wajib **DP 50%** jika total transaksi **≥ Rp1.000.000** | Wajib **DP 50%** jika total transaksi **≥ Rp1.000.000** |

---

## 7. Skema Database (`backend/prisma/schema.prisma`)

Database PostgreSQL (Supabase) memiliki 4 tabel utama:
1. **`orders`**: Header pesanan checkout WhatsApp (`id`, `order_code`, `order_type` [`SINGLE` \| `SNACKBOX` \| `MIXED`], `total_amount`, `dp_amount`, `pickup_date`, `notes`, `created_at`).
2. **`order_items`**: Detail item per pesanan (`order_id`, `item_group_id` seperti `SB-1` / `HB-1` untuk analisis kombinasi tim DS, `product_id`, `product_name`, `category`, `is_snackbox_item`, `box_count`, `quantity`, `unit_price`, `subtotal`). *Catatan analitik: paket Custom Snack Box otomatis mencatat item kemasan `DUS-BOX` (Rp1.000/box).*
3. **`chat_logs`**: Riwayat percakapan chatbot AI (`session_id`, `user_message`, `bot_reply`, `detected_intent`, `confidence`, `is_fallback`, `created_at`).
4. **`store_reviews`**: Ulasan pelanggan dan skor sentimen AI (`customer_name`, `review_text`, `sentiment_label` [`positif` \| `negatif` \| `null`], `sentiment_confidence`, `sentiment_probabilities`, `source`, `is_visible`, `created_at`).

---

## 8. Menjalankan Proyek Secara Lokal

### Prasyarat
- **Node.js** (v18+ / LTS disarankan) dan `npm`
- Database PostgreSQL / akun **Supabase**

### A. Setup Backend (`backend/`)
```powershell
cd backend
npm install
copy .env.example .env
```
Sesuaikan nilai di `backend/.env` (lihat bagian Environment Variables di bawah), lalu sinkronkan Prisma:
```powershell
npx prisma generate
npx prisma db push
```
*(Opsional)* Jika ingin mengisi contoh ulasan awal atau mengklasifikasikan ulang ulasan `null` ketika AI Service aktif:
```powershell
node prisma/seedReviews.js
node prisma/backfillSentiment.js
```
Jalankan server pengembangan:
```powershell
npm run dev
```
Server berjalan di `http://localhost:5000/api/v1` (atau sesuai `PORT`).

### B. Setup Frontend (`frontend/`)
```powershell
cd frontend
npm install
copy .env.example .env
npm run dev
```
Aplikasi web berjalan di `http://localhost:5173`.

Untuk verifikasi kualitas kode dan build produksi:
```powershell
npm run lint
npm run build
```

---

## 9. Daftar Environment Variables

### Backend (`backend/.env`)
| Variabel | Keterangan | Contoh |
|---|---|---|
| `PORT` | Port server Express (otomatis disediakan Railway di produksi, mis. `8080`) | `5000` |
| `FRONTEND_URL` | Origin frontend yang diizinkan CORS (mendukung multi-origin dipisah koma) | `https://dimodali.vercel.app,http://localhost:5173` |
| `DATABASE_URL` | Connection string PostgreSQL untuk runtime Prisma (jika memakai Transaction Pooler Supabase port `6543`, wajib sertakan `?pgbouncer=true`) | `postgresql://postgres.<ref>:<pass>@...pooler.supabase.com:6543/postgres?pgbouncer=true` |
| `DIRECT_URL` | Connection string langsung port `5432` untuk perintah CLI Prisma (`db push`) | `postgresql://postgres.<ref>:<pass>@...pooler.supabase.com:5432/postgres` |
| `ADMIN_WHATSAPP_NUMBER` | Nomor WhatsApp tujuan checkout & redirect keluhan (format `628...`) | `6285946404733` |
| `AI_SERVICE_BASE_URL` | Base URL FastAPI AE (hanya 1 URL aktif) | `https://dimodali-ai-services.onrender.com/api/v1` |
| `AI_SERVICE_API_KEY` | Shared secret key untuk header `X-Internal-API-Key` (harus sama dengan `INTERNAL_API_KEY` AE) | `dmd_secret_ai_key_2026_xyz123` |
| `AI_SERVICE_TIMEOUT_MS` | Timeout request Axios umum & chatbot (ms) | `30000` |
| `AI_SENTIMENT_TIMEOUT_MS` | Timeout request Axios analisis sentimen (ms, disarankan `30000` untuk cold start Render) | `30000` |
| `ENABLE_AI_SENTIMENT` | Set `false` untuk menonaktifkan pemanggilan `/sentiment/classify` | `true` |
| `ENABLE_AI_KEEPALIVE` | Set `true` di produksi agar Express ping `/health` AE secara berkala | `true` |
| `AI_KEEPALIVE_MINUTES` | Interval ping keep-alive dalam menit (minimal 5) | `12` |
| `OWNER_EMAIL` / `OWNER_USERNAME` / `OWNER_PASSWORD` / `OWNER_NAME` | Kredensial login portal pemilik `/dashboardanalitik` | `owner@dimodalibakery.id` |
| `AUTH_SECRET` | Secret key penandatangan HMAC token sesi owner | *(random string ≥ 32 karakter)* |

### Frontend (`frontend/.env`)
| Variabel | Keterangan | Contoh |
|---|---|---|
| `VITE_API_BASE_URL` | Base URL REST API Backend Express | `http://localhost:5000/api/v1` |
| `VITE_UMKM_WA_NUMBER` | Nomor WhatsApp toko untuk tautan langsung di UI | `6285946404733` |
| `VITE_STREAMLIT_URL` | URL aplikasi Streamlit tim Data Science untuk di-embed di `/dashboardanalitik` | *(diisi URL Streamlit Cloud)* |

---

## 10. Dokumentasi REST API Backend (`/api/v1`)

### Format Standar Respons
- **Sukses:**
  ```json
  {
    "success": true,
    "status_code": 200,
    "message": "Pesan ringkas",
    "data": {}
  }
  ```
- **Error:**
  ```json
  {
    "success": false,
    "status_code": 400,
    "error": {
      "code": "ERROR_CODE",
      "message": "Penjelasan error",
      "details": null
    }
  }
  ```

### Daftar Endpoint

#### 1. Health Check
- **`GET /api/v1/health`** — Memeriksa status server Express dan koneksi PostgreSQL (`SELECT 1`). Mengembalikan `200` (`database: "CONNECTED"`) atau `503` (`DATABASE_UNAVAILABLE`).

#### 2. Katalog Produk & Rekomendasi (`products.js`)
- **`GET /api/v1/products`** — Mengambil daftar produk, kategori, `store_info`, dan `order_rules`.
  - Query opsional: `category`, `search`, `tag`, `snackbox_eligible=true`, `snackbox_custom=true`, `best_seller=true`, `available_only=true`, `preorder_only=true`.
- **`GET /api/v1/products/recommendations`** — Mengambil daftar paket rekomendasi Snack Box dari `backend/data/snackbox_recommendations.json` (mengembalikan `degraded: true` sebagai fallback aman jika gagal dibaca).
- **`GET /api/v1/products/:id`** — Mengambil detail 1 produk berdasarkan `item_id` (mis. `KUE-034`), atau `404 PRODUCT_NOT_FOUND`.

#### 3. Pemesanan & WhatsApp Link (`orders.js`)
- **`POST /api/v1/orders`** — Memvalidasi aturan PO (H-1 reguler/hantaran, H-3 snack box), menghitung ulang seluruh harga dari `menu_catalog.json` (anti-manipulasi sisi klien), menghitung DP 50% (jika total ≥ Rp1.000.000), menyimpan ke `orders` & `order_items`, lalu menghasilkan `whatsapp_message` & `whatsapp_url`.
  - **Contoh Body Request:**
    ```json
    {
      "pickup_date": "2026-12-12",
      "notes": "Diambil pukul 09.00 WIB",
      "single_items": [
        { "item_id": "KUE-034", "quantity": 1, "order_unit": "box" }
      ],
      "snack_boxes": [
        {
          "box_count": 20,
          "budget_per_box": 12000,
          "items": [
            { "item_id": "ROT-011", "qty_per_box": 1 },
            { "item_id": "SNK-039", "qty_per_box": 1 },
            { "item_id": "SNK-038", "qty_per_box": 1 }
          ]
        }
      ],
      "hantaran_boxes": [
        {
          "box_count": 2,
          "items": [
            { "item_id": "ROT-010", "qty_per_box": 5 },
            { "item_id": "ROT-019", "qty_per_box": 5 }
          ]
        }
      ]
    }
    ```
  - **Kode Error Validasi (`400`):** `VALIDATION_ERROR`, `PRODUCT_NOT_FOUND`, `ITEM_UNAVAILABLE`, `ITEM_NOT_ELIGIBLE`, `MIN_ORDER_NOT_MET`, `OVER_BUDGET`, `HANTARAN_MAX_ITEMS_EXCEEDED`, `INVALID_PICKUP_DATE`.

#### 4. Testimoni & Analisis Sentimen Ulasan (`reviews.js`)
- **`GET /api/v1/reviews`** — Mengambil daftar ulasan yang tampil beserta ringkasan jumlah positif/negatif & persentase.
  - Query opsional: `sentiment` (`all` \| `positif` \| `negatif` \| `unclassified`), `page` (default `1`), `limit` (1–24, default `6`).
- **`POST /api/v1/reviews`** *(rate limit: maks. 5 request / 15 menit / IP)* — Mengirim ulasan baru (`customer_name` opsional maks. 60 karakter, `review_text` wajib 10–1.000 karakter). Backend memanggil `POST /sentiment/classify` ke FastAPI AE; jika AE belum siap atau timeout, ulasan tetap disimpan (`201`) dengan `sentiment_label: null`.

#### 5. Proxy Chatbot AI (`chat.js`)
- **`GET /api/v1/chat/health`** — Mengecek kesiapan microservice FastAPI AE (mengembalikan status `UP` atau `DEGRADED` tanpa error `500`).
- **`POST /api/v1/chat`** — Menerima `{ session_id, message, history }`, meneruskan ke FastAPI AE dengan header `X-Internal-API-Key`, memperkaya data `sources` dari katalog lokal, mencatat ke `chat_logs`, dan mengembalikan respons fallback ramah dengan `action` `wa_redirect` (tetap HTTP `200`, `detected_intent: "fallback_error"`) apabila layanan AI mengalami gangguan atau rate limit.

#### 6. Autentikasi Portal Owner (`auth.js`)
- **`POST /api/v1/auth/login`** — Menerima `{ identifier, password, remember }` dan mengembalikan Bearer token sesi owner (`expires_at` 12 jam atau 7 hari jika `remember: true`).
- **`GET /api/v1/auth/me`** — Memverifikasi header `Authorization: Bearer <token>` dan mengembalikan profil owner aktif (`401` jika token kedaluwarsa/tidak valid).

---

## 11. Panduan Deployment (Vercel & Railway)

1. **Frontend (Vercel):**
   - Pastikan Environment Variables di Vercel Dashboard (`VITE_API_BASE_URL` mengarah ke URL backend Railway + `/api/v1`, `VITE_UMKM_WA_NUMBER`, dan `VITE_STREAMLIT_URL`) sudah diset tanpa tanda kutip.
   - Deploy ulang ke produksi via Vercel CLI dari folder `frontend/`:
     ```powershell
     cd frontend
     npx vercel --prod
     ```
2. **Backend (Railway):**
   - Pastikan Environment Variables di Railway sudah lengkap (`DATABASE_URL` dengan `?pgbouncer=true`, `DIRECT_URL`, `FRONTEND_URL=https://dimodali.vercel.app`, `AI_SERVICE_BASE_URL`, `AI_SERVICE_API_KEY`, `AI_SENTIMENT_TIMEOUT_MS=30000`, `ENABLE_AI_SENTIMENT=true`, `ENABLE_AI_KEEPALIVE=true`, `AUTH_SECRET`, dan kredensial `OWNER_*`).
   - Deploy ulang via Railway CLI dari `backend/` (sudah dilindungi [backend/.railwayignore](backend/.railwayignore)):
     ```powershell
     cd backend
     railway link -p <PROJECT_ID>
     railway up
     ```
   - Verifikasi hasil deployment melalui `GET /api/v1/health` dan `GET /api/v1/chat/health`.
