# Entity Relationship Diagram (ERD) — MATCHÉ Database

Dokumen ini menjelaskan rancangan Entity Relationship Diagram (ERD) untuk basis data `db_matche` pada aplikasi UMKM MATCHÉ (Matcha & Coffee).

---

## 1. Diagram ERD (Mermaid)

```mermaid
erDiagram
    users ||--o{ orders : "places (1:N)"
    categories ||--o{ products : "contains (1:N)"
    orders ||--|{ order_details : "includes (1:N)"
    products ||--o{ order_details : "referenced_in (1:N)"

    users {
        int id PK "AUTO_INCREMENT"
        varchar(100) name "Nama lengkap pengguna"
        varchar(150) email UK "Email unik"
        varchar(255) password "Bcrypt hash"
        enum role "admin, customer"
        varchar(255) photo_url "URL Cloudinary"
        varchar(255) photo_public_id "Public ID Cloudinary"
        timestamp created_at
        timestamp updated_at
    }

    categories {
        int id PK "AUTO_INCREMENT"
        varchar(100) name "Nama kategori"
        text description "Deskripsi kategori"
        timestamp created_at
        timestamp updated_at
    }

    products {
        int id PK "AUTO_INCREMENT"
        int category_id FK "Referensi categories.id"
        varchar(150) name "Nama produk"
        text description "Deskripsi produk"
        decimal(12_2) price "Harga satuan produk"
        varchar(255) image_url "URL gambar Cloudinary"
        varchar(255) image_public_id "Public ID Cloudinary"
        timestamp created_at
        timestamp updated_at
    }

    orders {
        int id PK "AUTO_INCREMENT"
        int user_id FK "Referensi users.id"
        varchar(50) order_number UK "Nomor pesanan unik (MTC-...)"
        decimal(12_2) total_price "Total bayar kalkulasi server"
        enum payment_method "bank_transfer, e_wallet, qris"
        enum payment_status "unpaid, paid"
        enum order_status "pending, processing, ready, completed, cancelled"
        text shipping_address "Alamat pengiriman / catatan"
        timestamp created_at
        timestamp updated_at
    }

    order_details {
        int id PK "AUTO_INCREMENT"
        int order_id FK "Referensi orders.id"
        int product_id FK "Referensi products.id (nullable)"
        varchar(150) product_name "Snapshot nama produk"
        decimal(12_2) price "Snapshot harga saat dibeli"
        int quantity "Jumlah barang dibeli"
        decimal(12_2) subtotal "Snapshot subtotal (price * qty)"
    }
```

---

## 2. Penjelasan Relasi & Foreign Key

### A. `users` ke `orders` (1 : N)
* Satu pengguna (`users`) dapat memiliki banyak pesanan (`orders`).
* **Foreign Key**: `orders.user_id` mereferensikan `users.id`.
* **Constraint**: `ON UPDATE CASCADE`, `ON DELETE RESTRICT`. Mencegah penghapusan akun pengguna jika masih memiliki riwayat transaksi aktif.

### B. `categories` ke `products` (1 : N)
* Satu kategori menu (`categories`) dapat menaungi banyak produk (`products`).
* **Foreign Key**: `products.category_id` mereferensikan `categories.id`.
* **Constraint**: `ON UPDATE CASCADE`, `ON DELETE RESTRICT`. Kategori tidak boleh dihapus jika masih ada produk yang bernaung di bawahnya.

### C. `orders` ke `order_details` (1 : N)
* Satu pesanan (`orders`) terdiri dari satu atau banyak item detail pesanan (`order_details`).
* **Foreign Key**: `order_details.order_id` mereferensikan `orders.id`.
* **Constraint**: `ON UPDATE CASCADE`, `ON DELETE CASCADE`. Jika satu transaksi pesanan dihapus, rincian item di dalamnya ikut terhapus otomatis.

### D. `products` ke `order_details` (1 : N)
* Suatu produk (`products`) dapat dipesan dalam banyak detail pesanan (`order_details`).
* **Foreign Key**: `order_details.product_id` mereferensikan `products.id`.
* **Constraint**: `ON UPDATE CASCADE`, `ON DELETE SET NULL`.
* **Desain Snapshot**: Kolom `product_name`, `price`, dan `subtotal` disimpan langsung sebagai snapshot pada `order_details`. Tujuannya agar riwayat transaksi masa lalu tetap akurat meskipun produk di masa depan mengalami perubahan harga atau dihapus.

---

## 3. Tipe Data Kunci
* **Uang & Harga**: Menggunakan `DECIMAL(12, 2)` untuk menghindari kehilangan presisi floating point.
* **Keamanan Sandi**: Menggunakan `VARCHAR(255)` untuk menyimpan hash Bcrypt.
* **Identitas Gambar**: Menyimpan `photo_url` / `image_url` beserta `photo_public_id` / `image_public_id` untuk integrasi Cloudinary yang rapi (memungkinkan penghapusan aset lama dari Cloudinary).
