-- ===============================================================
-- DATABASE & DDL SCRIPT: db_matche
-- Proyek: MATCHÉ — Matcha & Coffee (UMKM Mobile App & REST API)
-- Uji Level Kompetensi Keahlian RPL SMK Taruna Bhakti 2026/2027
-- ===============================================================

CREATE DATABASE IF NOT EXISTS `db_matche`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `db_matche`;

-- Nonaktifkan foreign key checks sementara untuk reset tabel yang aman
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS `order_details`;
DROP TABLE IF EXISTS `orders`;
DROP TABLE IF EXISTS `products`;
DROP TABLE IF EXISTS `categories`;
DROP TABLE IF EXISTS `users`;

SET FOREIGN_KEY_CHECKS = 1;

-- ---------------------------------------------------------------
-- 1. TABEL: users
-- ---------------------------------------------------------------
CREATE TABLE `users` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(100) NOT NULL,
  `email` VARCHAR(150) NOT NULL UNIQUE,
  `password` VARCHAR(255) NOT NULL,
  `role` ENUM('admin', 'customer') NOT NULL DEFAULT 'customer',
  `photo_url` VARCHAR(255) DEFAULT NULL,
  `photo_public_id` VARCHAR(255) DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_users_email` (`email`),
  INDEX `idx_users_role` (`role`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------
-- 2. TABEL: categories
-- ---------------------------------------------------------------
CREATE TABLE `categories` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(100) NOT NULL,
  `description` TEXT DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_categories_name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------
-- 3. TABEL: products
-- ---------------------------------------------------------------
CREATE TABLE `products` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `category_id` INT NOT NULL,
  `name` VARCHAR(150) NOT NULL,
  `description` TEXT DEFAULT NULL,
  `price` DECIMAL(12, 2) NOT NULL,
  `image_url` VARCHAR(255) DEFAULT NULL,
  `image_public_id` VARCHAR(255) DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_products_category` (`category_id`),
  INDEX `idx_products_name` (`name`),
  CONSTRAINT `fk_products_category`
    FOREIGN KEY (`category_id`)
    REFERENCES `categories` (`id`)
    ON UPDATE CASCADE
    ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------
-- 4. TABEL: orders
-- ---------------------------------------------------------------
CREATE TABLE `orders` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NOT NULL,
  `order_number` VARCHAR(50) NOT NULL UNIQUE,
  `total_price` DECIMAL(12, 2) NOT NULL,
  `payment_method` ENUM('cash', 'bank_transfer', 'e_wallet', 'qris') NOT NULL DEFAULT 'cash',
  `payment_status` ENUM('unpaid', 'paid') NOT NULL DEFAULT 'unpaid',
  `order_status` ENUM('pending', 'processing', 'ready', 'completed', 'cancelled') NOT NULL DEFAULT 'pending',
  `shipping_address` TEXT NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_orders_user` (`user_id`),
  INDEX `idx_orders_number` (`order_number`),
  INDEX `idx_orders_status` (`order_status`),
  CONSTRAINT `fk_orders_user`
    FOREIGN KEY (`user_id`)
    REFERENCES `users` (`id`)
    ON UPDATE CASCADE
    ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------
-- 5. TABEL: order_details
-- ---------------------------------------------------------------
CREATE TABLE `order_details` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `order_id` INT NOT NULL,
  `product_id` INT DEFAULT NULL,
  `product_name` VARCHAR(150) NOT NULL,
  `price` DECIMAL(12, 2) NOT NULL,
  `quantity` INT NOT NULL,
  `subtotal` DECIMAL(12, 2) NOT NULL,
  INDEX `idx_order_details_order` (`order_id`),
  INDEX `idx_order_details_product` (`product_id`),
  CONSTRAINT `fk_order_details_order`
    FOREIGN KEY (`order_id`)
    REFERENCES `orders` (`id`)
    ON UPDATE CASCADE
    ON DELETE CASCADE,
  CONSTRAINT `fk_order_details_product`
    FOREIGN KEY (`product_id`)
    REFERENCES `products` (`id`)
    ON UPDATE CASCADE
    ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ===============================================================
-- SEED DATA (DATA AWAL LENGKAP)
-- ===============================================================

-- 1. Data Pengguna (Users)
-- Akun Admin:    admin@matche.com    | Password: admin123 (atau Admin@Matche2026)
-- Akun Customer: customer@matche.com | Password: customer123 (atau Customer@Matche2026)
INSERT INTO `users` (`id`, `name`, `email`, `password`, `role`, `photo_url`, `photo_public_id`) VALUES
(1, 'Admin Matche', 'admin@matche.com', '$2b$10$CqURKooWkjrbIonfC/wD0uYXQpwqpCgym4oxhxo0j7WKweOAEBoCC', 'admin', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80', 'matche/profiles/admin-avatar'),
(2, 'Customer Matche', 'customer@matche.com', '$2b$10$ZiGriuid4xCWD8myxAkLaOT6.DkBX1MghCoewZIzrw8CY06aB4Vk.', 'customer', 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=400&q=80', 'matche/profiles/customer-avatar');

-- 2. Data Kategori (Categories)
INSERT INTO `categories` (`id`, `name`, `description`) VALUES
(1, 'Matcha Series', 'Aneka minuman matcha otentik menggunakan bubuk Uji matcha premium dari Kyoto, Jepang.'),
(2, 'Coffee Series', 'Pilihan kopi istimewa dari biji arabika pilihan lokal dan racikan barista profesional.'),
(3, 'Pastry & Dessert', 'Kudapan manis renyah dan pastry fresh baked setiap hari pendamping minuman matcha.'),
(4, 'Tea & Refreshment', 'Minuman teh segar non-kopi pilihan seperti Houjicha, Genmaicha, dan Earl Grey.');

-- 3. Data Produk (Products)
INSERT INTO `products` (`id`, `category_id`, `name`, `description`, `price`, `image_url`, `image_public_id`) VALUES
(1, 1, 'Signature Matcha Latte', 'Kombinasi klasik matcha murni Kyoto dengan susu segar creamy yang seimbang.', 28000.00, 'https://images.unsplash.com/photo-1536256263959-770b48d82b0a?auto=format&fit=crop&w=600&q=80', 'matche/products/signature-matcha'),
(2, 1, 'Dirty Matcha Espresso', 'Perpaduan lapis matcha kental, susu dingin segar, dan double espresso shot.', 32000.00, 'https://images.unsplash.com/photo-1541167760496-1628856ab772?auto=format&fit=crop&w=600&q=80', 'matche/products/dirty-matcha'),
(3, 1, 'Uji Matcha Frappe', 'Blended matcha premium disajikan dengan whipped cream lembut dan taburan bubuk matcha.', 35000.00, 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=600&q=80', 'matche/products/uji-frappe'),
(4, 2, 'Caffe Americano', 'Double shot espresso arabika dengan roasted profile nutty dipadu air segar dingin/hangat.', 20000.00, 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=600&q=80', 'matche/products/caffe-americano'),
(5, 2, 'Caramel Macchiato', 'Espresso kaya rasa dipadu vanilla syrup, steamed fresh milk, dan drizzle saus karamel.', 30000.00, 'https://images.unsplash.com/photo-1485808191679-5f86510681a2?auto=format&fit=crop&w=600&q=80', 'matche/products/caramel-macchiato'),
(6, 3, 'Matcha Croissant', 'Croissant mentega renyah keemasan dengan isian krim matcha meleleh berkualitas tinggi.', 25000.00, 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=600&q=80', 'matche/products/matcha-croissant'),
(7, 3, 'Matcha Soft Baked Cookie', 'Kue kering empuk lembut beraroma matcha dengan potongan Belgian white chocolate chips.', 18000.00, 'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?auto=format&fit=crop&w=600&q=80', 'matche/products/matcha-cookie'),
(8, 4, 'Roasted Houjicha Latte', 'Teh hijau panggang Jepang dengan aroma smoky caramel yang menenangkan berpadu susu.', 29000.00, 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=600&q=80', 'matche/products/houjicha-latte');

-- 4. Data Pesanan Contoh (Orders)
INSERT INTO `orders` (`id`, `user_id`, `order_number`, `total_price`, `payment_method`, `payment_status`, `order_status`, `shipping_address`) VALUES
(1, 2, 'MTC-20261111-0001', 56000.00, 'qris', 'paid', 'completed', 'Jl. Radar Auri No. 1, Cimanggis, Depok'),
(2, 2, 'MTC-20261111-7828', 60000.00, 'cash', 'paid', 'processing', 'Meja 07, MATCHÉ Cafe & Dine');

-- 5. Data Rincian Pesanan (Order Details)
INSERT INTO `order_details` (`id`, `order_id`, `product_id`, `product_name`, `price`, `quantity`, `subtotal`) VALUES
(1, 1, 1, 'Signature Matcha Latte', 28000.00, 2, 56000.00),
(2, 2, 2, 'Dirty Matcha Espresso', 32000.00, 1, 32000.00),
(3, 2, 1, 'Signature Matcha Latte', 28000.00, 1, 28000.00);

-- Reset AUTO_INCREMENT ke nilai berikutnya yang aman
ALTER TABLE `users` AUTO_INCREMENT = 10;
ALTER TABLE `categories` AUTO_INCREMENT = 10;
ALTER TABLE `products` AUTO_INCREMENT = 20;
ALTER TABLE `orders` AUTO_INCREMENT = 10;
ALTER TABLE `order_details` AUTO_INCREMENT = 20;
