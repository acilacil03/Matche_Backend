# 🍵 MATCHÉ — Backend REST API (Node.js + Express + MySQL + Cloudinary)

Backend REST API untuk aplikasi UMKM **MATCHÉ — Matcha & Coffee** sebagai proyek Uji Level Kompetensi Keahlian Rekayasa Perangkat Lunak (RPL) SMK Taruna Bhakti Tahun Pelajaran 2026/2027.

Dibangun dengan arsitektur bersih (*Clean Architecture / MVC-like*), aman dari SQL Injection (parameterized queries), otentikasi JWT Bearer, otorisasi berbasis Role (Admin & Customer), transaksi database ACID untuk transaksi pesanan, dan integrasi Cloudinary untuk penyimpanan foto/gambar di *cloud*.

---

## 📌 Daftar Isi
1. [Teknologi yang Digunakan](#-teknologi-yang-digunakan)
2. [Struktur Folder](#-struktur-folder)
3. [Skema Database & ERD](#-skema-database--erd)
4. [Konfigurasi & Instalasi](#-konfigurasi--instalasi)
5. [Akun Pengujian (Testing Accounts)](#-akun-pengujian-testing-accounts)
6. [Daftar Endpoint API & Hak Akses](#-daftar-endpoint-api--hak-akses)
7. [Contoh Request & Response](#-contoh-request--response)
8. [Panduan Integrasi Frontend Flutter](#-panduan-integrasi-frontend-flutter)
9. [Pengujian Otomatis](#-pengujian-otomatis)

---

## 🚀 Teknologi yang Digunakan

* **Runtime**: [Node.js](https://nodejs.org/) (ES Modules `import/export`)
* **Framework**: [Express.js](https://expressjs.com/) v5
* **Database**: [MySQL](https://www.mysql.com/) dengan driver `mysql2/promise` (Connection Pooling)
* **Cloud Storage**: [Cloudinary](https://cloudinary.com/) (Multer Memory Storage + Upload Stream)
* **Keamanan**: `bcryptjs` (Password Hashing Salt Cost 10), `jsonwebtoken` (JWT Bearer Token)
* **Validasi Input**: `express-validator`
* **Lainnya**: `dotenv` (Environment Variables), `cors` (Cross-Origin Resource Sharing)

---

## 📁 Struktur Folder

```text
matche-umkm-backend/
├── config/
│   ├── db.js                 # Koneksi MySQL pool & healthcheck
│   └── cloudinary.js         # Konfigurasi Cloudinary v2 SDK
│
├── controllers/
│   ├── auth.controller.js     # Logika Register, Login, Me
│   ├── product.controller.js  # Logika CRUD Produk & Upload Cloudinary
│   ├── category.controller.js # Logika CRUD Kategori & Guard Relasi
│   ├── order.controller.js    # Logika Checkout Transaksi & Status
│   ├── user.controller.js     # Logika List Pengguna (Admin)
│   └── profile.controller.js  # Logika Manajemen Profil Sendiri
│
├── middleware/
│   ├── auth.middleware.js       # Verifikasi JWT Bearer Token
│   ├── role.middleware.js       # Otorisasi role (admin / customer)
│   ├── upload.middleware.js     # Multer memory storage & filter 5MB
│   ├── validation.middleware.js # Formatter error express-validator
│   └── error.middleware.js      # Centralized error handler & 404
│
├── models/
│   ├── user.model.js          # Parameterized query tabel users
│   ├── product.model.js       # Parameterized query tabel products
│   ├── category.model.js      # Parameterized query tabel categories
│   ├── order.model.js         # Parameterized query tabel orders
│   └── orderDetail.model.js   # Parameterized query tabel order_details
│
├── routes/
│   ├── auth.routes.js         # Rute /api/auth
│   ├── product.routes.js      # Rute /api/products
│   ├── category.routes.js     # Rute /api/categories
│   ├── order.routes.js        # Rute /api/orders
│   ├── user.routes.js         # Rute /api/users
│   └── profile.routes.js      # Rute /api/profile
│
├── utils/
│   ├── response.js            # Standardized JSON Response Helper
│   ├── generateToken.js       # JWT Token Generator
│   └── uploadToCloudinary.js  # Helper upload stream & delete Cloudinary
│
├── database/
│   ├── db_matche.sql          # DDL Schema MySQL lengkap
│   ├── seed.sql               # Data awal / dummy realistis
│   ├── seed.js                # Runner script migrasi otomatis
│   └── erd.md                 # Dokumentasi ERD Mermaid & Relasi
│
├── test/
│   └── api.test.js            # Suite pengujian otomatis menyeluruh
│
├── .env                       # Konfigurasi lokal (rahasia, gitignored)
├── .env.example               # Template environment variable
├── .gitignore
├── package.json
└── server.js                  # Entry point aplikasi
```

---

## 🗄 Skema Database & ERD

Database bernama **`db_matche`** terdiri atas 5 tabel berelasi:
1. **`users`**: Menyimpan identitas akun (`id`, `name`, `email`, `password`, `role`, `photo_url`, `photo_public_id`, timestamps).
2. **`categories`**: Kategori menu (`id`, `name`, `description`, timestamps).
3. **`products`**: Daftar produk matcha & kopi (`id`, `category_id`, `name`, `description`, `price`, `image_url`, `image_public_id`, timestamps).
4. **`orders`**: Transaksi pemesanan (`id`, `user_id`, `order_number`, `total_price`, `payment_method`, `payment_status`, `order_status`, `shipping_address`, timestamps).
5. **`order_details`**: Rincian item pesanan berupa *snapshot* harga dan nama saat dipesan (`id`, `order_id`, `product_id`, `product_name`, `price`, `quantity`, `subtotal`).

> Detail ERD lengkap dengan diagram Mermaid dapat dilihat di [database/erd.md](file:///c:/KOKE%202/matche-umkm-backend/database/erd.md).

---

## ⚙ Konfigurasi & Instalasi

### 1. Prasyarat
* Node.js v18+ atau v20+
* MySQL Server (XAMPP / MySQL Community Server 8.0)

### 2. Kloning & Install Dependensi
```bash
cd "c:\KOKE 2\matche-umkm-backend"
npm install
```

### 3. Konfigurasi File `.env`
Salin template dari `.env.example` ke `.env`:
```env
PORT=3000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=masacil
DB_NAME=db_matche
JWT_SECRET=matche_jwt_super_secret_key_smk_taruna_bhakti_2026
JWT_EXPIRES_IN=1d
CLOUDINARY_CLOUD_NAME=ooenhxbb
CLOUDINARY_API_KEY=428567476371781
CLOUDINARY_API_SECRET=U1eifBgCFtBa5DxUwZRtf9w3BuE
```

### 4. Import / Seed Database
Jalankan perintah berikut untuk membuat database, tabel, serta data awal secara otomatis:
```bash
npm run seed
```
Atau jika ingin mengimpor manual melalui phpMyAdmin / MySQL Workbench:
1. Buka phpMyAdmin / MySQL Workbench.
2. Buat database `db_matche`.
3. Import file `database/db_matche.sql`.
4. Import file `database/seed.sql`.

### 5. Menjalankan Server
* Mode Pengembangan (Watch/Nodemon):
  ```bash
  npm run dev
  ```
* Mode Produksi:
  ```bash
  npm start
  ```
Server akan aktif di `http://localhost:3000` dan siap menerima koneksi dari jaringan lokal (`http://0.0.0.0:3000`).

---

## 👥 Akun Pengujian (Testing Accounts)

Database telah dilengkapi akun bawaan yang di-hash dengan Bcrypt:

| Role | Email | Password | Keterangan |
|---|---|---|---|
| **Admin** | `admin@matche.com` | `Admin@Matche2026` | Akses penuh: kelola produk, kategori, semua order, kelola user |
| **Customer** | `customer@matche.com` | `Customer@Matche2026` | Akses pelanggan: belanja, checkout order, riwayat order milik sendiri |

> *Catatan*: Ganti sandi akun admin sebelum digunakan pada lingkungan produksi sesungguhnya.

---

## 🛣 Daftar Endpoint API & Hak Akses

Format standard JSON Response:
* **Berhasil**: `{ "success": true, "message": "...", "data": ... }`
* **Gagal**: `{ "success": false, "message": "...", "errors": [...] }`

### 1. Autentikasi (`/api/auth`)
| Method | Endpoint | Hak Akses | Deskripsi |
|---|---|---|---|
| `POST` | `/api/auth/register` | Publik | Mendaftar akun customer baru (opsional unggah foto profil) |
| `POST` | `/api/auth/login` | Publik | Login & mendapatkan JWT Bearer Token |
| `GET` | `/api/auth/me` | Authenticated | Mengambil profil user yang sedang login |

### 2. Kategori Menu (`/api/categories`)
| Method | Endpoint | Hak Akses | Deskripsi |
|---|---|---|---|
| `GET` | `/api/categories` | Publik / Semua | Melihat seluruh kategori menu |
| `GET` | `/api/categories/:id` | Publik / Semua | Melihat detail satu kategori |
| `POST` | `/api/categories` | **Admin** | Menambah kategori baru |
| `PUT` | `/api/categories/:id` | **Admin** | Mengubah nama/deskripsi kategori |
| `DELETE`| `/api/categories/:id` | **Admin** | Menghapus kategori (dilindungi guard relasi produk) |

### 3. Produk (`/api/products`)
| Method | Endpoint | Hak Akses | Deskripsi |
|---|---|---|---|
| `GET` | `/api/products` | Publik / Semua | Mengambil daftar produk (dukung filter `?category_id=1&search=latte`) |
| `GET` | `/api/products/:id` | Publik / Semua | Melihat detail produk lengkap |
| `POST` | `/api/products` | **Admin** | Menambah produk baru + upload gambar ke Cloudinary |
| `PUT` | `/api/products/:id` | **Admin** | Mengedit produk + update gambar (gambar lama dihapus otomatis) |
| `DELETE`| `/api/products/:id` | **Admin** | Menghapus produk + hapus gambar di Cloudinary |

### 4. Pemesanan / Order (`/api/orders`)
| Method | Endpoint | Hak Akses | Deskripsi |
|---|---|---|---|
| `POST` | `/api/orders` | **Customer** | Checkout pesanan baru (total dihitung di backend, database transaction) |
| `GET` | `/api/orders/my` | **Customer** | Melihat riwayat pesanan milik pelanggan yang sedang login |
| `GET` | `/api/orders/:id` | Customer / Admin | Melihat detail satu pesanan (Customer dibatasi hanya miliknya) |
| `GET` | `/api/orders` | **Admin** | Melihat seluruh pesanan semua pelanggan |
| `PATCH`| `/api/orders/:id/status`| **Admin** | Mengubah `order_status` & `payment_status` |

### 5. Profil Pengguna (`/api/profile`)
| Method | Endpoint | Hak Akses | Deskripsi |
|---|---|---|---|
| `GET` | `/api/profile` | Authenticated | Melihat profil sendiri |
| `PUT` | `/api/profile` | Authenticated | Memperbarui nama dan email profil sendiri |
| `PUT` | `/api/profile/photo` | Authenticated | Mengganti foto profil ke Cloudinary (foto lama dihapus) |

### 6. Kelola Pengguna (`/api/users`)
| Method | Endpoint | Hak Akses | Deskripsi |
|---|---|---|---|
| `GET` | `/api/users` | **Admin** | Mengambil seluruh daftar pengguna (password tidak ditampilkan) |

---

## 📦 Contoh Request & Response

### A. Login (`POST /api/auth/login`)
**Request Header**: `Content-Type: application/json`  
**Request Body**:
```json
{
  "email": "customer@matche.com",
  "password": "Customer@Matche2026"
}
```
**Response (200 OK)**:
```json
{
  "success": true,
  "message": "Login berhasil.",
  "data": {
    "user": {
      "id": 2,
      "name": "Customer Matche",
      "email": "customer@matche.com",
      "role": "customer",
      "photo_url": "https://res.cloudinary.com/..."
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

### B. Membuat Pesanan / Checkout (`POST /api/orders`)
**Request Header**:
* `Authorization: Bearer <TOKEN_CUSTOMER>`
* `Content-Type: application/json`

**Request Body**:
```json
{
  "items": [
    { "product_id": 1, "quantity": 2 },
    { "product_id": 4, "quantity": 1 }
  ],
  "payment_method": "qris",
  "shipping_address": "Meja No. 05, Lantai 1 (Dine In)"
}
```
**Response (201 Created)**:
```json
{
  "success": true,
  "message": "Pesanan berhasil dibuat.",
  "data": {
    "id": 2,
    "user_id": 2,
    "user_name": "Customer Matche",
    "user_email": "customer@matche.com",
    "order_number": "MTC-20261111-4829",
    "total_price": "76000.00",
    "payment_method": "qris",
    "payment_status": "unpaid",
    "order_status": "pending",
    "shipping_address": "Meja No. 05, Lantai 1 (Dine In)",
    "created_at": "2026-11-11T01:30:00.000Z",
    "items": [
      {
        "id": 2,
        "order_id": 2,
        "product_id": 1,
        "product_name": "Signature Matcha Latte",
        "price": "28000.00",
        "quantity": 2,
        "subtotal": "56000.00"
      },
      {
        "id": 3,
        "order_id": 2,
        "product_id": 4,
        "product_name": "Caffe Americano",
        "price": "20000.00",
        "quantity": 1,
        "subtotal": "20000.00"
      }
    ]
  }
}
```

---

## 📱 Panduan Integrasi Frontend Flutter

Aplikasi frontend Flutter di `c:\KOKE 2\matche_umkm` dapat dihubungkan ke backend ini dengan panduan berikut:

### 1. Alamat Base URL Server
> ⚠️ **PENTING**: Jangan gunakan `http://localhost:3000` pada perangkat Android fisik!

| Platform Target Flutter | Konfigurasi Base URL |
|---|---|
| **Android Emulator** | `http://10.0.2.2:3000/api` |
| **iOS Simulator** | `http://127.0.0.1:3000/api` |
| **Android / iOS Device Fisik** | `http://<IP_KOMPUTER_ANDA>:3000/api` (contoh: `http://192.168.1.15:3000/api`) |
| **Flutter Web** | `http://localhost:3000/api` |

*(Cari tahu IP komputer Anda di Windows via Terminal: `ipconfig` -> IPv4 Address).*

### 2. Format Header Otentikasi
Untuk endpoint yang membutuhkan login, sertakan header:
```dart
headers: {
  'Content-Type': 'application/json',
  'Authorization': 'Bearer $token',
}
```

### 3. Contoh Service Flutter (http / dio)
```dart
import 'dart:convert';
import 'package:http/http.dart' as http;

class ApiConfig {
  // Ganti sesuai environment Anda
  static const String baseUrl = 'http://10.0.2.2:3000/api';
}

class ProductService {
  Future<List<dynamic>> fetchProducts() async {
    final response = await http.get(Uri.parse('${ApiConfig.baseUrl}/products'));
    if (response.statusCode == 200) {
      final json = jsonDecode(response.body);
      return json['data'];
    } else {
      throw Exception('Gagal memuat produk');
    }
  }
}
```

---

## 🧪 Pengujian Otomatis

Proyek ini telah dilengkapi *automated integration test suite*. Pastikan server menyala, lalu jalankan:
```bash
npm test
```
Hasil uji mencakup 38 *assertion tests* yang memvalidasi otentikasi, otorisasi role, CRUD, integritas kalkulasi pesanan, dan penanganan error.
