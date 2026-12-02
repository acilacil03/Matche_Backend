-- ===============================================================
-- SEED DATA: db_matche
-- MATCHÉ — Matcha & Coffee (UMKM)
-- Akun Default Pengujian:
-- Admin:    admin@gmail.com    / Admin@Matche2026 (atau admin@matche.com)
-- Customer: customer@gmail.com / Customer@Matche2026 (atau customer@matche.com)
-- ===============================================================

USE `db_matche`;

-- 1. Seed Users (Hashed with bcryptjs cost 10)
INSERT INTO `users` (`id`, `name`, `email`, `password`, `role`, `photo_url`, `photo_public_id`) VALUES
(1, 'Admin MATCHÉ', 'admin@gmail.com', '$2b$10$m7FTpScaXXbcerIDJQ1HVe/fVn5Pmzat6MYuy9LBk325SA9UUrN9G', 'admin', 'https://res.cloudinary.com/ooenhxbb/image/upload/v1731300000/matche/profiles/admin-avatar.png', 'matche/profiles/admin-avatar'),
(2, 'Customer MATCHÉ', 'customer@gmail.com', '$2b$10$N2uZut1jsXwRElCtDXkG/OTHrlSnfO1AoesK3y12.U0QD8XqIiC2W', 'customer', 'https://res.cloudinary.com/ooenhxbb/image/upload/v1731300000/matche/profiles/customer-avatar.png', 'matche/profiles/customer-avatar')
ON DUPLICATE KEY UPDATE `name` = VALUES(`name`), `email` = VALUES(`email`), `password` = VALUES(`password`), `role` = VALUES(`role`);

-- 2. Seed Categories
INSERT INTO `categories` (`id`, `name`, `description`) VALUES
(1, 'Matcha Series', 'Aneka minuman matcha otentik menggunakan bubuk Uji matcha premium dari Jepang.'),
(2, 'Coffee Series', 'Pilihan kopi istimewa dari biji arabika pilihan lokal dan internasional.'),
(3, 'Pastry & Dessert', 'Kudapan manis dan pastry renyah pendamping matcha dan kopi favoritmu.'),
(4, 'Tea & Refreshment', 'Minuman teh segar non-kopi pilihan seperti Houjicha dan Earl Grey.')
ON DUPLICATE KEY UPDATE `name` = VALUES(`name`);

-- 3. Seed Products
INSERT INTO `products` (`id`, `category_id`, `name`, `description`, `price`, `image_url`, `image_public_id`) VALUES
(1, 1, 'Signature Matcha Latte', 'Kombinasi klasik matcha murni dengan susu segar creamy yang seimbang.', 28000.00, 'https://images.unsplash.com/photo-1536256263959-770b48d82b0a?auto=format&fit=crop&w=600&q=80', 'matche/products/signature-matcha'),
(2, 1, 'Dirty Matcha Espresso', 'Perpaduan lapis matcha kental, susu dingin, dan espresso shot yang memikat.', 32000.00, 'https://images.unsplash.com/photo-1541167760496-1628856ab772?auto=format&fit=crop&w=600&q=80', 'matche/products/dirty-matcha'),
(3, 1, 'Uji Matcha Frappe', 'Blended matcha premium dengan whipped cream dan taburan bubuk matcha.', 35000.00, 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=600&q=80', 'matche/products/uji-frappe'),
(4, 2, 'Caffe Americano', 'Double shot espresso arabika dengan air panas atau dingin yang menyegarkan.', 20000.00, 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=600&q=80', 'matche/products/caffe-americano'),
(5, 2, 'Caramel Macchiato', 'Espresso kaya rasa dipadu sirup vanila, susu berbuih, dan saus karamel.', 30000.00, 'https://images.unsplash.com/photo-1485808191679-5f86510681a2?auto=format&fit=crop&w=600&q=80', 'matche/products/caramel-macchiato'),
(6, 3, 'Matcha Croissant', 'Croissant mentega renyah dengan isian krim matcha meleleh di dalamnya.', 25000.00, 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=600&q=80', 'matche/products/matcha-croissant'),
(7, 3, 'Matcha Soft Baked Cookie', 'Kue kering empuk lembut beraroma matcha dengan potongan white chocolate chips.', 18000.00, 'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?auto=format&fit=crop&w=600&q=80', 'matche/products/matcha-cookie'),
(8, 4, 'Roasted Houjicha Latte', 'Teh hijau panggang dengan aroma smoky karamel yang menenangkan dipadu susu.', 29000.00, 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=600&q=80', 'matche/products/houjicha-latte')
ON DUPLICATE KEY UPDATE `name` = VALUES(`name`);

-- 4. Seed Orders
INSERT INTO `orders` (`id`, `user_id`, `order_number`, `total_price`, `payment_method`, `payment_status`, `order_status`, `shipping_address`) VALUES
(1, 2, 'MTC-20261111-0001', 56000.00, 'qris', 'paid', 'completed', 'Jl. Radar Auri No. 1, Cimanggis, Depok')
ON DUPLICATE KEY UPDATE `order_number` = VALUES(`order_number`);

-- 5. Seed Order Details
INSERT INTO `order_details` (`id`, `order_id`, `product_id`, `product_name`, `price`, `quantity`, `subtotal`) VALUES
(1, 1, 1, 'Signature Matcha Latte', 28000.00, 2, 56000.00)
ON DUPLICATE KEY UPDATE `subtotal` = VALUES(`subtotal`);
