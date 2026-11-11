# Blueprint Full-Stack & Audit Arsitektur — Toko Roti DimoDali (A26-CS039)

> **Versi Terbaru (Pragmatic Ultra-Simple Architecture):**
>
> - Katalog Produk & Kategori: **Static JSON (`menu_catalog.json`)** sebagai _Single Source of Truth_ lintas tim.
> - Database Web: **Hanya 2 Tabel (`orders` & `order_items`)** untuk pelacakan pesanan & analitik menu terlaris.
> - Chatbot AI: **Stateless & Ephemeral** (riwayat dikelola di React State / SessionStorage tanpa tabel DB).
> - Konfigurasi Toko: **Environment Variables (`.env`) & `storeConfig.js`**.

---

## 1. Audit Kesesuaian: API Contract vs Use Case vs Desain Figma

### 1.1 Hal yang Sudah Tepat & Sesuai (Strengths)

1. **Arsitektur Decoupled (`React ⟷ Express.js ⟷ FastAPI`):** Pemisahan logika bisnis web (Express.js) dan komputasi AI/RAG (FastAPI) sangat tepat dan sesuai dengan pembagian tim (2 Full-Stack Developer, 2 AI Engineer, 2 Data Scientist).
2. **Mekanisme _Graceful Degradation_ (Zero-Friction):** Jika layanan AI di Render mengalami _timeout_, _cold start_, atau kuota Gemini API habis (`HTTP 429`), Express.js menangkap _error_ dan tetap mengembalikan `HTTP 200` berisi pesan _fallback_ ramah beserta tombol _redirect_ ke WhatsApp admin. Ini menjaga prinsip _Zero-Friction_ di Use Case.
3. **Efisiensi Token LLM via Local Intent Routing:** Pemisahan _intent_ `info_toko` dan `alur_pemesanan` menggunakan _template_ statis di FastAPI tanpa memanggil Gemini API sangat cerdas untuk menghemat kuota gratis.
4. **Mitigasi Cold-Start Render:** Penyediaan _endpoint_ `GET /api/v1/health` untuk dipanggil oleh _cron job_ / UptimeRobot setiap 10–14 menit sudah mengantisipasi _spin-down_ Render Free Tier.

---

### 1.2 Temuan Kritis: Apa yang Kurang, Salah, atau Tidak Sinkron

> [!WARNING]
> Ditemukan **7 celah teknis dan ketidaksinkronan** antara dokumen API Contract, Use Case UMKM, dan Desain Figma yang wajib diselaraskan sebelum tim mulai melakukan _coding_.

#### Temuan 1: Belum Ada API Contract antara Frontend (React) ⟷ Backend (Express.js) _(KRITIS — KURANG)_

- **Kondisi:** Dokumen API Contract (`[A26-CS039]`) baru mendefinisikan komunikasi internal antara **Express.js ⟷ FastAPI** (4 _endpoint_ AI). Belum ada spesifikasi _endpoint_ REST API yang disediakan oleh **Express.js untuk dikonsumsi oleh Frontend React**.
- **Solusi:** Express.js menyediakan _Public Web API_ untuk katalog produk (baca JSON), kalkulasi rekomendasi snack box, pencatatan pesanan WhatsApp ke DB, dan penyajian data agregasi untuk halaman Analitik.

#### Temuan 2: Ketidaksinkronan UI Halaman `03 Snack Box` di Figma vs API `/snackbox/recommend` _(GAP DESAIN vs API)_

- **Di Use Case & API Contract (`/api/v1/snackbox/recommend`):** Pelanggan dapat memasukkan **anggaran per kotak (`budget_per_box`)**, **jumlah kotak (`box_count`)**, dan **preferensi kategori (`preferred_category`)** agar sistem merekomendasikan kombinasi roti secara otomatis, lengkap dengan estimasi **DP 50%** dan **aturan PO minimal H-1**.
- **Di Desain Figma (`03 Snack Box – Desktop & Mobile`):**
  - Hanya menampilkan tombol tambah/kurang manual (`− 1 +`) per produk dan total harga.
  - **Belum ada form input `Budget per Box`, `Jumlah Kotak`, dan tombol `"Rekomendasikan Paket Otomatis"`**.
  - **Belum ada input `Tanggal Pengambilan (Pickup Date)` dan `Nama Pemesan`** yang diwajibkan oleh indikator keberhasilan Use Case (_"berisi rincian varian roti, jumlah, total harga, serta tanggal pengambilan/pemesanan"_).
- **Solusi Full-Stack (UI React):**
  - Gabungkan kedua mode pada halaman `/snack-box`: Sediakan **Panel Kalkulator Budget Otomatis** di bagian atas (panggil `/snackbox/recommend`), dan biarkan hasil rekomendasinya mengisi daftar item di bawahnya yang tetap bisa disesuaikan manual (`− 1 +`) oleh pengguna.
  - Tambahkan _field_ singkat **Nama Pemesan** dan **Tanggal/Jam Pengambilan (minimal H+1)** tepat di atas tombol **"Pesan melalui WhatsApp"**.

#### Temuan 3: Inkonsistensi Data Produk & Kategori antara Figma, Use Case, dan API Contract _(SALAH / TIDAK SINKRON)_

- **Di Use Case (Data Asli UMKM Ibu Prasti):** Produk utama adalah _Roti Manis, Bolen Pisang, Pizza Mini, Donat, dan Paket Snack Box_ dengan rentang harga Rp1.000 – Rp45.000.
- **Di API Contract (`menu_catalog.json`):** Menggunakan ID `BOL-001` (_Bolen Pisang Premium_ Rp4.500), `PIZ-001` (_Pizza Mini Sosis Keju_ Rp6.000), `DRK-001` (_Air Mineral Cup_ Rp1.000) dengan slug kategori `["bolen", "pastry_asin"]`.
- **Di Desain Figma:** Terdapat 2 versi produk berbeda antar-frame:
  - Frame `01 Beranda 2` & `Catalog — Desktop 1440` menggunakan produk lokal (_Roti Cokelat, Roti Keju, Donat Gula, Roti Pisang, Roti Sosis, Snack Box_).
  - Frame `02 Menu`, `03 Snack Box`, & `04 Analitik` menggunakan produk _western bakery_ (_Croissant Butter, Sourdough, Cinnamon, Mini Tart, Cake Slice_).
- **Solusi:** Gunakan **Single Source of Truth** file `menu_catalog.json` yang memuat produk asli DimoDali (Bolen, Pizza, Roti Manis, Donat). Untuk UI katalog, gunakan desain kartu dari frame **`Catalog — Desktop 1440`** karena memiliki _badge_ ketersediaan (`"Tersedia hari ini"` vs `"Pre-order 1 hari"`).

#### Temuan 4: Kurangnya Atribut Visual (`image_url`, `is_preorder`) pada Respons FastAPI _(KURANG)_

- **Kondisi:** Pada _endpoint_ `/chat` (`data.sources`) dan `/snackbox/recommend` (`data.recommendation.items`), FastAPI hanya mengembalikan `item_id`, `name`, dan `unit_price`.
- **Solusi:** Saat Express.js menerima respons dari FastAPI, Express.js melakukan _Data Enrichment_ sederhana dengan mencocokkan `item_id` ke file `menu_catalog.json` lokal untuk menyisipkan `image_url` dan `badge_label` sebelum dikirim ke Frontend.

#### Temuan 5: Skema Objek `action` pada Endpoint `/chat` Belum Lengkap _(KURANG SPESIFIK)_

- **Kondisi:** Pada respons `/chat`, objek navigasi cepat belum didefinisikan secara eksplisit.
- **Solusi:** Standarisasi properti `action` dan tambahkan `suggested_actions` pada respons `/chat` untuk menampilkan tombol navigasi cepat seperti **`"Lihat Menu"`** dan **`"Info Snack Box"`** persis seperti di Figma `05 Chat AI`.

#### Temuan 6: Kontradiksi Nilai Timeout Axios di Dokumen API Contract _(SALAH TULIS)_

- **Kondisi:** Bagian 6.1 menulis `timeout: 30000`, bagian 7 menulis `15 hingga 20 detik`.
- **Solusi:** Tetapkan konsisten di **25.000 ms (25 detik)** untuk `/chat` (akomodasi _cold start_ Render + inferensi Gemini) dan **10.000 ms (10 detik)** untuk `/snackbox/recommend` (karena murni algoritma komputasi Python tanpa LLM).

#### Temuan 7: Penyelarasan Halaman `04 Analitik` (Web React vs Dashboard Streamlit)

- **Solusi Win-Win:**
  1. Bangun halaman **`/analitik` secara _native_ di React** sesuai desain Figma `04 Analitik` (menampilkan KPI Cards, Bar Chart Produk Terlaris, dan Donut Chart Komposisi Kategori dari query database `order_items`).
  2. Sediakan tombol / tautan eksternal menuju **Streamlit Dashboard** buatan Tim Data Science untuk analisis mendalam (_Advanced EDA_).

---

### 1.3 Spesifikasi Kontrak API Publik di Express.js (`React ⟷ Express.js`)

Berikut adalah daftar _endpoint_ REST API yang disediakan oleh **Express.js (`/api`)**:

| Method | Endpoint Express.js       | Sumber Data                             | Fungsi Utama                                                                          |
| :----- | :------------------------ | :-------------------------------------- | :------------------------------------------------------------------------------------ |
| `GET`  | `/api/products`           | `menu_catalog.json`                     | Mengambil seluruh katalog produk (filter: `?category=`, `?search=`, `?snackbox=true`) |
| `GET`  | `/api/products/:id`       | `menu_catalog.json`                     | Mengambil rincian 1 produk berdasarkan `item_id`                                      |
| `GET`  | `/api/categories`         | `menu_catalog.json`                     | Mengambil daftar kategori unik beserta jumlah produk                                  |
| `GET`  | `/api/snackbox/presets`   | `snackbox_presets.json`                 | Mengambil paket Snack Box bawaan (_Snack Box Hemat_, _Premium_)                       |
| `POST` | `/api/snackbox/recommend` | FastAPI + JSON lokal                    | Menghitung rekomendasi paket snack box otomatis sesuai budget & kategori              |
| `POST` | `/api/orders/whatsapp`    | **Database (`orders` & `order_items`)** | Menyimpan log pesanan untuk analitik & mengembalikan URL `wa.me` terformat rapi       |
| `POST` | `/api/chat`               | FastAPI + Fallback Handler              | Proxy obrolan AI dengan penanganan _graceful degradation_ (tanpa simpan ke DB)        |
| `GET`  | `/api/analytics/summary`  | **Database (`order_items`)**            | Mengambil metrik Total Pesanan, Top 5 Produk Terlaris, dan Komposisi Kategori         |
| `GET`  | `/api/store/info`         | `.env` / `storeConfig.js`               | Mengambil info toko (No WhatsApp aktif, alamat, Google Maps, jam operasional)         |

---

## 2. Rancangan Pengerjaan Project (Full-Stack Execution Plan)

### 2.1 Diagram Arsitektur Sistem End-to-End

```mermaid
flowchart LR
    subgraph Client["Frontend Web (Vercel)"]
        UI["React + Vite + Tailwind CSS\n(Beranda, Menu, Snack Box, Analitik, Chat AI)\n[State: in-memory / sessionStorage]"]
    end

    subgraph WebBackend["Core Backend (Express.js on Render/Railway)"]
        EXP["Express.js REST API\n(Business Logic & WA Link Generator)"]
        CATALOG[("menu_catalog.json\n(Static Single Source of Truth)")]
        DB[("Database Web\n(PostgreSQL / SQLite via Prisma)\n[HANYA 2 TABEL: orders & order_items]")]
    end

    subgraph AIService["AI Microservice (FastAPI on Render)"]
        FAST["FastAPI Service\n(Scikit-Learn Intent + Constraint Optimizer + RAG)"]
        CHROMA[("ChromaDB\n(menu_catalog.json)")]
        GEMINI["Google Gemini API"]
    end

    subgraph DSService["Data Science (Streamlit)"]
        ST["Streamlit Dashboard\n(Advanced Sales EDA)"]
    end

    WA["WhatsApp Admin Toko\n(wa.me Deep Link)"]

    UI <-->|"REST JSON (/api/*)"| EXP
    UI -->|"Redirect Pesanan Terformat"| WA
    UI -.->|"External Link"| ST
    EXP -->|"Read Only"| CATALOG
    EXP <-->|"Prisma ORM"| DB
    EXP <-->|"X-Internal-API-Key\n(/api/v1/chat & /snackbox/recommend)"| FAST
    FAST <--> CHROMA
    FAST <--> GEMINI
```

### 2.2 Pembagian Peran 2 Full-Stack Developer (Revo & Yezha)

| Area Tanggung Jawab | Full-Stack Dev 1 (Fokus UI/UX, Katalog & Interaksi React)                                                                                                                           | Full-Stack Dev 2 (Fokus Backend Express, DB, Integrasi AI & Checkout WA)                                                                                                                       |
| :------------------ | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Setup & Pondasi** | Inisialisasi React + Vite + Tailwind CSS, Design System (Warna, Font, Button, Navbar, Footer responsif Desktop 1440 & Mobile 390).                                                  | Inisialisasi Express.js, Prisma ORM (2 tabel: `orders` & `order_items`), struktur _response wrapper_, CORS, dan validasi file `menu_catalog.json`.                                             |
| **Halaman Utama**   | **01 Beranda** (Hero, Produk Unggulan, Tentang DimoDali, Bar Progress Produk Terlaris, CTA AI & Lokasi) & **02 Menu / Katalog** (Search, Filter Kategori, Kartu Produk + Badge PO). | **API Katalog & Analitik** (`GET /api/products`, `GET /api/categories`, `GET /api/analytics/summary`, `GET /api/store/info`).                                                                  |
| **Fitur Inti & AI** | **03 Snack Box Simulator UI** (Form Input Budget AI + Counter Manual `− 1 +`, Ringkasan Pesanan) & **04 Analitik UI** (Grafik Bar & Donut Chart menggunakan Recharts).              | **05 Chat AI UI & Integrasi FastAPI** (`aiClient.js`, `POST /api/chat` dengan _graceful degradation_, `POST /api/snackbox/recommend`, `POST /api/orders/whatsapp` & generator format teks WA). |
| **Deployment & QA** | Deployment Frontend ke **Vercel**, optimasi tampilan layar HP (390px) untuk demo ke Ibu Prasti.                                                                                     | Deployment Express.js + DB ke **Railway / Render**, setup UptimeRobot/Cron _keep-alive_ ke FastAPI `/health`.                                                                                  |

### 2.3 Timeline Pengerjaan 4 Minggu (Capstone Roadmap)

- **Minggu 1 — Penyelarasan Data, Setup Monorepo & Core Katalog:**
  - Pastikan file `menu_catalog.json` dan foto produk telah disepakati bersama Tim AI dan Tim Data Science.
  - Inisialisasi project (`client/` dan `server/`), setup Prisma untuk 2 tabel pesanan.
  - Selesaikan API katalog dan halaman **Beranda** serta **Menu/Katalog** di React.
- **Minggu 2 — Simulator Snack Box, WhatsApp Generator & Integrasi AI:**
  - Bangun halaman **03 Snack Box** (gabungan form budget otomatis + penyesuaian kuantitas manual).
  - Bangun endpoint `POST /api/orders/whatsapp` yang mencatat transaksi ke database dan mengembalikan tautan `wa.me`.
  - Hubungkan Express.js dengan FastAPI (`/api/v1/snackbox/recommend` & `/api/v1/chat`) dengan _graceful fallback_.
- **Minggu 3 — Halaman Chat AI, Halaman Analitik & Polishing:**
  - Bangun halaman **05 Chat AI** (kelola percakapan di React _state/sessionStorage_).
  - Bangun halaman **04 Analitik** (agregasi `order_items` untuk produk terlaris & kategori favorit + link Streamlit).
  - Pengujian menyeluruh pada layar _mobile_ (390px) dan _desktop_ (1440px).
- **Minggu 4 — Demonstrasi UMKM, Evaluasi & Dokumentasi:**
  - Arahkan nomor WA tujuan ke nomor Ibu Prasti (`6285946404733`).
  - Lakukan demonstrasi bersama pemilik toko, catat _feedback_, dan selesaikan laporan akhir.

---

## 3. Struktur Folder Project & Penjelasan Lengkap Isinya

Gunakan struktur **Monorepo (`dimodali-web`)** yang sangat bersih:

```text
dimodali-web/
├── README.md                         # Panduan setup & menjalankan project
├── .gitignore
│
├── client/                           # ================= FRONTEND (React + Vite + Tailwind CSS) =================
│   ├── public/
│   │   ├── images/products/          # Foto-foto produk roti (bolen, pizza, roti manis, donat)
│   │   ├── images/store/             # Foto toko fisik DimoDali
│   │   └── favicon.ico
│   ├── src/
│   │   ├── assets/                   # Ikon SVG, ilustrasi
│   │   ├── components/
│   │   │   ├── common/               # Komponen UI dasar (Button, Badge, SearchBar, CategoryTabs)
│   │   │   ├── layout/               # Navbar (Desktop & Mobile 390px), Footer, PageLayout
│   │   │   ├── catalog/              # ProductCard, ProductGrid
│   │   │   ├── snackbox/             # BudgetCalculator, SnackItemRow, OrderSummary
│   │   │   ├── chat/                 # ChatWindow, MessageBubble, QuickPrompts
│   │   │   └── analytics/            # KpiCard, TopProductsChart, CategoryPieChart
│   │   ├── context/
│   │   │   └── SnackBoxContext.jsx   # State racikan snack box saat ini
│   │   ├── data/
│   │   │   └── menu_catalog.json     # Copy JSON produk lokal untuk akses cepat di frontend
│   │   ├── hooks/
│   │   │   ├── useProducts.js        # Hook fetch & filter produk
│   │   │   └── useChatSession.js     # Hook kelola pesan chat di state / sessionStorage
│   │   ├── pages/
│   │   │   ├── HomePage.jsx          # 01 Beranda
│   │   │   ├── CatalogPage.jsx       # 02 Menu / Katalog
│   │   │   ├── SnackBoxPage.jsx      # 03 Snack Box (Budget AI + Manual Counter)
│   │   │   ├── AnalyticsPage.jsx     # 04 Analitik (Visualisasi performa pesanan)
│   │   │   └── ChatAiPage.jsx        # 05 Chat AI (Konsultasi asisten virtual)
│   │   ├── services/
│   │   │   └── api.js                # Axios client ke Express.js Backend
│   │   ├── utils/
│   │   │   ├── formatCurrency.js     # Formatter Rupiah (contoh: 12000 -> "Rp12.000")
│   │   │   └── whatsappHelper.js     # Fallback generator format wa.me di browser
│   │   ├── App.jsx                   # Konfigurasi Routing
│   │   ├── main.jsx
│   │   └── index.css                 # Tailwind directives & typography
│   ├── .env.example                  # VITE_API_BASE_URL, VITE_UMKM_WA_NUMBER
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.js
│
└── server/                           # ================= BACKEND (Node.js + Express.js + Prisma) =================
    ├── prisma/
    │   ├── schema.prisma             # Skema ringkas (HANYA 2 TABEL: Order & OrderItem)
    │   ├── seed.js                   # Script inject dataset simulasi transaksi dari Tim DS
    │   └── migrations/
    ├── src/
    │   ├── config/
    │   │   ├── env.js                # Validasi env (PORT, DATABASE_URL, AI_SERVICE_BASE_URL, AI_SERVICE_API_KEY)
    │   │   ├── db.js                 # Singleton PrismaClient
    │   │   └── storeConfig.js        # Konfigurasi statis info toko (Nama, No WA, Alamat, Link Maps)
    │   ├── data/
    │   │   ├── menu_catalog.json     # Master katalog produk (Single Source of Truth)
    │   │   ├── snackbox_presets.json # Paket snack box bawaan (Hemat & Premium)
    │   │   └── dummy_orders.json     # Dataset simulasi transaksi dari Tim Data Science
    │   ├── services/
    │   │   ├── aiClient.js           # Axios instance ke FastAPI dengan header X-Internal-API-Key
    │   │   ├── whatsappService.js    # Pembentuk template format teks WA terstandarisasi & URL wa.me
    │   │   └── keepAliveService.js   # Ping otomatis berkala ke FastAPI /health (tiap 12 menit)
    │   ├── controllers/
    │   │   ├── productController.js  # Baca & filter dari menu_catalog.json
    │   │   ├── snackboxController.js # Proxy ke FastAPI /snackbox/recommend + enrich data produk
    │   │   ├── orderController.js    # Simpan pesanan ke DB (Order & OrderItem) + return link WA
    │   │   ├── chatController.js     # Proxy ke FastAPI /chat + graceful degradation (tanpa simpan ke DB)
    │   │   └── analyticsController.js# Query agregasi ke tabel OrderItem (Top 5 Menu, Komposisi Kategori)
    │   ├── middlewares/
    │   │   ├── errorHandler.js       # Format respons error terstandarisasi (RFC 7807)
    │   │   ├── validateRequest.js    # Validasi input payload
    │   │   └── rateLimiter.js        # Proteksi abuse kuota AI
    │   ├── routes/
    │   │   ├── index.js
    │   │   ├── productRoutes.js
    │   │   ├── snackboxRoutes.js
    │   │   ├── orderRoutes.js
    │   │   ├── chatRoutes.js
    │   │   └── analyticsRoutes.js
    │   └── app.js                    # Express setup (CORS, Helmet, JSON parser, Routes)
    ├── server.js                     # Entry point server HTTP
    ├── .env.example
    └── package.json
```

---

## 4. Rancangan Database Web (Ultra-Simple: Hanya 2 Tabel)

Sesuai evaluasi pragmatis, database murni hanya bertugas mencatat **pesanan yang diarahkan ke WhatsApp** agar sistem dapat menghasilkan visualisasi **Menu Paling Favorit** dan **Kategori Paling Diminati** pada halaman Analitik.

### 4.1 Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    ORDERS ||--|{ ORDER_ITEMS : "memuat_rincian"

    ORDERS {
        int id PK
        string order_code UK "Contoh: DMD-20261106-001"
        string order_type "catalog_order | snackbox"
        string customer_name "Nama pemesan (opsional)"
        datetime pickup_date "Jadwal pengambilan roti"
        int box_count "Jumlah kotak (default 1 jika pesanan biasa)"
        int total_amount "Total harga pesanan dalam Rupiah"
        int estimated_dp "Estimasi DP 50% dalam Rupiah"
        text notes "Catatan tambahan pemesan"
        boolean is_simulated "true jika data dummy dari Tim DS, false jika pesanan web"
        datetime created_at
    }

    ORDER_ITEMS {
        int id PK
        int order_id FK
        string item_id "Kode produk sinkron JSON: BOL-001, PIZ-001"
        string product_name "Snapshot nama produk saat dipesan"
        string category "Kategori: bolen, roti_manis, pizza_pastry, donat"
        int unit_price "Harga satuan saat dipesan"
        int quantity "Total pcs item yang dipesan"
        int subtotal "unit_price * quantity"
    }
```

---

### 4.2 Skema Prisma Lengkap (`server/prisma/schema.prisma`)

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql" // Dapat diganti "sqlite" untuk development lokal cepat
  url      = env("DATABASE_URL")
}

// 1. Tabel Utama Pesanan (Tercatat saat user klik tombol "Pesan via WhatsApp")
model Order {
  id           Int         @id @default(autoincrement())
  orderCode    String      @unique @map("order_code") // Contoh: "DMD-20261106-001"
  orderType    String      @map("order_type")        // "catalog_order" | "snackbox"
  customerName String?     @map("customer_name")
  pickupDate   DateTime?   @map("pickup_date")       // Jadwal ambil roti
  boxCount     Int         @default(1) @map("box_count")
  totalAmount  Int         @map("total_amount")      // Total harga Rp
  estimatedDp  Int         @map("estimated_dp")      // Estimasi DP 50%
  notes        String?
  isSimulated  Boolean     @default(false) @map("is_simulated") // True untuk dataset dummy dari Tim DS
  createdAt    DateTime    @default(now()) @map("created_at")

  items        OrderItem[]

  @@map("orders")
}

// 2. Tabel Rincian Item (Snapshot untuk query grafik produk terlaris di Analitik)
model OrderItem {
  id          Int      @id @default(autoincrement())
  orderId     Int      @map("order_id")
  itemId      String   @map("item_id")      // "BOL-001", "PIZ-001" (sinkron dengan menu_catalog.json)
  productName String   @map("product_name") // "Bolen Pisang Mini"
  category    String   // "bolen", "roti_manis", "pizza_pastry", "donat"
  unitPrice   Int      @map("unit_price")   // Harga satuan saat dipesan
  quantity    Int      // Total pcs yang dipesan
  subtotal    Int      // unitPrice * quantity

  order       Order    @relation(fields: [orderId], references: [id], onDelete: Cascade)

  @@index([category])
  @@index([productName])
  @@map("order_items")
}
```

---

### 4.3 Contoh Format Master Data Produk (`server/src/data/menu_catalog.json`)

Berikut adalah struktur data JSON katalog produk yang menjadi acuan tunggal (_Single Source of Truth_) bagi Web, FastAPI (ChromaDB), dan Data Science:

```json
[
  {
    "item_id": "BOL-001",
    "name": "Bolen Pisang Premium",
    "category": "bolen",
    "category_name": "Bolen Pisang",
    "description": "Bolen pisang legit dengan pilihan isian cokelat lumer dan keju gurih.",
    "price_per_unit": 4500,
    "price_per_box": 45000,
    "units_per_box": 10,
    "image_url": "/images/products/bolen-pisang.jpg",
    "availability_type": "ready_today",
    "min_lead_time_days": 0,
    "badge_label": "Favorit",
    "shelf_life": "3 hari di suhu ruang, 7 hari di kulkas",
    "is_snackbox_eligible": true,
    "is_featured": true
  },
  {
    "item_id": "PIZ-001",
    "name": "Pizza Mini Sosis Keju",
    "category": "pizza_pastry",
    "category_name": "Pizza & Pastry",
    "description": "Roti pizza empuk dengan topping sosis sapi, saus spesial, dan keju gurih.",
    "price_per_unit": 6000,
    "price_per_box": null,
    "units_per_box": null,
    "image_url": "/images/products/pizza-mini.jpg",
    "availability_type": "preorder",
    "min_lead_time_days": 1,
    "badge_label": "Pre-order 1 hari",
    "shelf_life": "2 hari di suhu ruang",
    "is_snackbox_eligible": true,
    "is_featured": true
  },
  {
    "item_id": "RTI-001",
    "name": "Roti Cokelat",
    "category": "roti_manis",
    "category_name": "Roti Manis",
    "description": "Roti lembut klasik dengan isian pasta cokelat melimpah.",
    "price_per_unit": 12000,
    "price_per_box": null,
    "units_per_box": null,
    "image_url": "/images/products/roti-cokelat.jpg",
    "availability_type": "ready_today",
    "min_lead_time_days": 0,
    "badge_label": "Favorit",
    "shelf_life": "3 hari di suhu ruang",
    "is_snackbox_eligible": true,
    "is_featured": true
  },
  {
    "item_id": "DNT-001",
    "name": "Donat Gula",
    "category": "donat",
    "category_name": "Donat",
    "description": "Donat kentang empuk dengan taburan gula halus salju.",
    "price_per_unit": 8000,
    "price_per_box": null,
    "units_per_box": null,
    "image_url": "/images/products/donat-gula.jpg",
    "availability_type": "ready_today",
    "min_lead_time_days": 0,
    "badge_label": null,
    "shelf_life": "2 hari di suhu ruang",
    "is_snackbox_eligible": true,
    "is_featured": false
  },
  {
    "item_id": "DRK-001",
    "name": "Air Mineral Cup 220ml",
    "category": "minuman",
    "category_name": "Minuman Pendamping",
    "description": "Air mineral cup higienis pelengkap paket snack box.",
    "price_per_unit": 1000,
    "price_per_box": null,
    "units_per_box": null,
    "image_url": "/images/products/air-mineral.jpg",
    "availability_type": "ready_today",
    "min_lead_time_days": 0,
    "badge_label": null,
    "shelf_life": "Sesuai tanggal kedaluwarsa kemasan",
    "is_snackbox_eligible": true,
    "is_featured": false
  }
]
```

---

### 4.4 Contoh Query Analitik di Express.js Controller (`analyticsController.js`)

Dengan hanya tabel `order_items`, penyajian seluruh data pada halaman **04 Analitik Figma** dapat dijalankan dengan query Prisma yang sangat sederhana:

```javascript
// GET /api/analytics/summary
exports.getAnalyticsSummary = async (req, res) => {
  try {
    // 1. Total Pesanan
    const totalOrders = await prisma.order.count();

    // 2. Top 5 Produk Paling Terlaris (Berdasarkan jumlah kuantitas pcs yang dipesan)
    const topProducts = await prisma.orderItem.groupBy({
      by: ["productName"],
      _sum: { quantity: true },
      orderBy: { _sum: { quantity: "desc" } },
      take: 5,
    });

    // 3. Komposisi Kategori Favorit (Untuk Donut Chart)
    const categoryComposition = await prisma.orderItem.groupBy({
      by: ["category"],
      _sum: { quantity: true },
    });

    return res.status(200).json({
      success: true,
      data: {
        total_orders: totalOrders,
        top_products: topProducts.map((p) => ({
          name: p.productName,
          total_sold: p._sum.quantity,
        })),
        category_composition: categoryComposition.map((c) => ({
          category: c.category,
          total_items: c._sum.quantity,
        })),
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Gagal mengambil data analitik",
      error: error.message,
    });
  }
};
```

---

### 4.5 Contoh Format Pesan Otomatis WhatsApp (`whatsappService.js`)

Format pesan yang dihasilkan saat tombol pemesanan diklik (memenuhi indikator keberhasilan use case):

```text
Halo Admin Toko Roti DimoDali! 👋
Saya ingin melakukan pemesanan melalui Web Katalog DimoDali:

📋 *Kode Pesanan:* DMD-20261106-042
👤 *Nama Pemesan:* Budi Santoso
📦 *Jenis Pesanan:* Paket Snack Box (40 Kotak)
🗓️ *Jadwal Pengambilan:* Sabtu, 8 November 2026 (Ambil di Toko)

🍞 *Rincian Isi per Kotak:*
1. Bolen Pisang Mini (1 pcs × Rp4.500)
2. Pizza Mini Sosis Keju (1 pcs × Rp6.000)
3. Air Mineral Cup 220ml (1 pcs × Rp1.000)

💰 *Ringkasan Biaya:*
• Harga per Kotak: Rp11.500
• Total Kuantitas: 40 Kotak (120 pcs item)
• *Total Estimasi Harga: Rp460.000*
• *Estimasi DP (50%): Rp230.000*

📝 *Catatan:* Mohon dipacking rapi untuk acara rapat pagi jam 08.00 WIB.

Mohon konfirmasi ketersediaan pesanan ini ya Kak. Terima kasih! 🙏
```
