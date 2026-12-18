-- =============================================================
--  WALK APPAREL — Database (MySQL / MariaDB for XAMPP)
--  Run this whole file in phpMyAdmin (SQL tab) or:
--  mysql -u root < walk_db.sql
-- =============================================================
DROP DATABASE IF EXISTS walk_db;
CREATE DATABASE walk_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE walk_db;

-- 1. CUSTOMERS (accounts)
CREATE TABLE users (
  user_id        INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  full_name      VARCHAR(100) NOT NULL,
  email          VARCHAR(150) NOT NULL,
  phone          VARCHAR(20)  NOT NULL,
  password_hash  VARCHAR(255) NOT NULL,           -- PHP password_hash()
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_users_email UNIQUE (email)
) ENGINE=InnoDB;

-- 2. CATEGORIES (lookup)
CREATE TABLE categories (
  category_id  TINYINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name         VARCHAR(40) NOT NULL,
  CONSTRAINT uq_cat_name UNIQUE (name)
) ENGINE=InnoDB;

-- 3. PRODUCTS
CREATE TABLE products (
  product_id   INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  category_id  TINYINT UNSIGNED NOT NULL,
  name         VARCHAR(100) NOT NULL,
  price        DECIMAL(10,2) NOT NULL,
  old_price    DECIMAL(10,2) NULL,                -- set when on sale
  stock        INT UNSIGNED NOT NULL DEFAULT 0,
  is_new       TINYINT(1) NOT NULL DEFAULT 0,
  description  TEXT NOT NULL,
  is_active    TINYINT(1) NOT NULL DEFAULT 1,
  created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_prod_cat FOREIGN KEY (category_id) REFERENCES categories(category_id) ON UPDATE CASCADE,
  CONSTRAINT chk_price CHECK (price > 0),
  CONSTRAINT chk_old CHECK (old_price IS NULL OR old_price > price),
  INDEX idx_prod_cat (category_id)
) ENGINE=InnoDB;

-- 4. PRODUCT_IMAGES (one product, many photos)
CREATE TABLE product_images (
  image_id    INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  product_id  INT UNSIGNED NOT NULL,
  file_name   VARCHAR(150) NOT NULL,               -- file inside /img
  sort_order  TINYINT UNSIGNED NOT NULL DEFAULT 0,
  CONSTRAINT fk_img_prod FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 5. CART_ITEMS (saved cart per customer)
CREATE TABLE cart_items (
  user_id     INT UNSIGNED NOT NULL,
  product_id  INT UNSIGNED NOT NULL,
  size        VARCHAR(10)  NOT NULL,
  qty         INT UNSIGNED NOT NULL,
  PRIMARY KEY (user_id, product_id, size),
  CONSTRAINT fk_cart_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
  CONSTRAINT fk_cart_prod FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE,
  CONSTRAINT chk_cart_qty CHECK (qty > 0)
) ENGINE=InnoDB;

-- 6. ORDERS (user_id is NULL for guest checkout)
CREATE TABLE orders (
  order_id        INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_no        VARCHAR(20) NOT NULL,
  user_id         INT UNSIGNED NULL,
  customer_name   VARCHAR(100) NOT NULL,
  email           VARCHAR(150) NOT NULL,
  phone           VARCHAR(20)  NOT NULL,
  address         VARCHAR(255) NOT NULL,
  payment_method  ENUM('Cash on Delivery','GCash') NOT NULL,
  subtotal        DECIMAL(10,2) NOT NULL,
  shipping_fee    DECIMAL(10,2) NOT NULL DEFAULT 0,
  total           DECIMAL(10,2) NOT NULL,
  status          ENUM('Processing','Shipped','Delivered','Cancelled') NOT NULL DEFAULT 'Processing',
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_order_no UNIQUE (order_no),
  CONSTRAINT fk_order_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE SET NULL,
  INDEX idx_order_user (user_id)
) ENGINE=InnoDB;

-- 7. ORDER_ITEMS (price copied at checkout)
CREATE TABLE order_items (
  order_item_id  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id       INT UNSIGNED NOT NULL,
  product_id     INT UNSIGNED NOT NULL,
  product_name   VARCHAR(100) NOT NULL,
  size           VARCHAR(10)  NOT NULL,
  unit_price     DECIMAL(10,2) NOT NULL,
  qty            INT UNSIGNED NOT NULL,
  line_total     DECIMAL(10,2) AS (unit_price * qty) STORED,
  CONSTRAINT fk_oi_order FOREIGN KEY (order_id) REFERENCES orders(order_id) ON DELETE CASCADE,
  CONSTRAINT fk_oi_prod FOREIGN KEY (product_id) REFERENCES products(product_id),
  CONSTRAINT chk_oi_qty CHECK (qty > 0)
) ENGINE=InnoDB;

-- 8. MESSAGES (contact form)
CREATE TABLE messages (
  message_id  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(100) NOT NULL,
  email       VARCHAR(150) NOT NULL,
  topic       VARCHAR(60)  NOT NULL,
  message     TEXT NOT NULL,
  is_read     TINYINT(1) NOT NULL DEFAULT 0,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 9. SUBSCRIBERS (newsletter)
CREATE TABLE subscribers (
  subscriber_id  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email          VARCHAR(150) NOT NULL,
  subscribed_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_sub_email UNIQUE (email)
) ENGINE=InnoDB;

-- TRIGGER: take sold items out of stock automatically
DELIMITER $$
CREATE TRIGGER trg_stock_after_sale AFTER INSERT ON order_items
FOR EACH ROW
BEGIN
  UPDATE products SET stock = stock - NEW.qty WHERE product_id = NEW.product_id;
END$$
DELIMITER ;

-- VIEWS (reports)
CREATE VIEW v_catalog AS
SELECT p.product_id, p.name, c.name AS category, p.price, p.old_price, p.stock,
       (SELECT file_name FROM product_images i WHERE i.product_id = p.product_id ORDER BY sort_order LIMIT 1) AS main_photo
FROM products p JOIN categories c USING (category_id)
WHERE p.is_active = 1;

CREATE VIEW v_best_sellers AS
SELECT p.product_id, p.name, COALESCE(SUM(oi.qty),0) AS units_sold, COALESCE(SUM(oi.line_total),0) AS revenue
FROM products p LEFT JOIN order_items oi USING (product_id)
GROUP BY p.product_id, p.name
ORDER BY units_sold DESC;

CREATE VIEW v_low_stock AS
SELECT product_id, name, stock FROM products WHERE is_active = 1 AND stock <= 5 ORDER BY stock;

-- SAMPLE DATA
INSERT INTO categories (category_id, name) VALUES (1,'Shirts'),(2,'Outerwear'),(3,'Pants'),(4,'Accessories');

-- demo account: demo@walk.apparel / demo1234
INSERT INTO users (user_id, full_name, email, phone, password_hash) VALUES
(1,'Demo Shopper','demo@walk.apparel','09171234567','$2y$10$ZRMkcJJK72dxg.l9EQkqEul0DKZ3cyX6ELfrVKP9q7PQv1mqorHfC');

INSERT INTO products (product_id, category_id, name, price, old_price, stock, is_new, description) VALUES
(1,2,'Lowkey 911 Graphic Hoodie',1450,NULL,14,1,'Heavyweight cotton-blend hoodie with an oversized back print. Dropped shoulders and a roomy hood for everyday street wear.'),
(2,3,'Cross Print Wide-Leg Pants',890,NULL,18,1,'Relaxed wide-leg sweatpants with cross patches and a drawstring waist. Soft fleece inside, made to drape over sneakers.'),
(3,1,'Floral Hoop Oversized Tee',650,NULL,20,1,'Boxy oversized tee with a hand-drawn floral hoop graphic. 100% combed cotton, garment-washed for a soft, lived-in feel.'),
(4,1,'Band Print Oversized Tee',450,NULL,16,0,'Oversized black tee with a bold front and back print. Unisex fit, ribbed crew neck.'),
(5,1,'Tour Print Long Sleeve',550,NULL,0,0,'Black long sleeve with a tour-style front print and sleeve text. Midweight cotton jersey.'),
(6,2,'Back Print Hoodie',1100,NULL,9,0,'Classic pullover hoodie with a large back graphic and kangaroo pocket. Brushed fleece lining.'),
(7,2,'Brown Zip Hooded Jacket',450,NULL,12,0,'Cropped zip-up jacket in a warm brown with a hood, ribbed cuffs and hem. Easy to layer over tees and henleys.'),
(8,1,'Essential White Tee',390,NULL,40,0,'The everyday white tee. Regular fit, 180gsm cotton that keeps its shape wash after wash.'),
(9,1,'Black Logo Tee',450,NULL,30,0,'Black regular-fit tee with a small chest logo. Soft, breathable and easy to pair.'),
(10,1,'Chambray Woven Shirt',650,NULL,15,0,'Light chambray button-up with a fine dot pattern. Wear it buttoned or open over a tee.'),
(11,3,'Classic Dark Jeans',1800,NULL,12,0,'Straight-leg jeans in a dark rinse. Sturdy 13oz denim with a little stretch for comfort.'),
(12,3,'Raw Denim Jeans',1650,NULL,8,0,'Unwashed raw denim that fades with you. Slim straight fit, button fly.'),
(13,2,'Leather Biker Jacket',2850,NULL,5,1,'Faux-leather biker jacket with asymmetric zip, snap lapels and zip pockets. Lined for cooler nights.'),
(14,2,'Rust Bomber Jacket',1650,2200,7,0,'Lightweight nylon bomber in rust with ribbed collar, cuffs and hem. Sleeve utility pocket.'),
(15,2,'Denim Trucker Jacket',1950,NULL,6,0,'Classic trucker jacket in deep indigo with a corduroy collar and chest pockets.'),
(16,1,'White Crewneck Sweatshirt',980,1200,10,0,'Clean white crewneck in loopback cotton. Relaxed fit with ribbed trims.'),
(17,4,'White Trucker Cap',350,NULL,25,0,'Structured trucker cap with mesh back and adjustable snap strap.'),
(18,4,'Everyday Backpack',1250,NULL,11,0,'Water-resistant navy backpack with a padded laptop sleeve and front zip pocket.'),
(19,4,'Knit Beanie',390,NULL,20,0,'Chunky rib-knit beanie in rust. Soft acrylic-wool blend, one size.');

INSERT INTO product_images (product_id, file_name, sort_order) VALUES
(1,'hoodie-911.jpg',0),
(2,'cross-pants.jpg',0),
(3,'hoop-tee.jpg',0),
(4,'band-tee.jpg',0),
(5,'tour-longsleeve.jpg',0),
(6,'backprint-hoodie.jpg',0),
(7,'hoodie-avif.jpg',0),
(7,'zip-jacket.jpg',1),
(8,'tee-white.jpg',0),
(9,'tee-black-logo.jpg',0),
(10,'chambray-shirt.jpg',0),
(11,'jeans-dark.jpg',0),
(12,'jeans-raw.jpg',0),
(13,'leather-jacket.jpg',0),
(13,'lb-leather.jpg',1),
(14,'bomber-rust.jpg',0),
(15,'denim-jacket.jpg',0),
(16,'crewneck-white.jpg',0),
(17,'cap-white.jpg',0),
(18,'backpack.jpg',0),
(19,'beanie-flatlay.jpg',0);
-- SAMPLE QUERIES
-- SELECT * FROM v_catalog WHERE category = 'Outerwear' ORDER BY price;
-- SELECT * FROM v_best_sellers LIMIT 5;
-- SELECT * FROM v_low_stock;
-- SELECT * FROM messages ORDER BY created_at DESC;
