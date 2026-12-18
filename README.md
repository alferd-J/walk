# WALK Apparel — website + database

## Pages
- `index.html` — Home (hero, categories, new arrivals, story, lookbook, newsletter)
- `shop.html` — Shop with category filter, search and sort
- `product.html?id=1` — Product page (sizes, quantity, add to cart)
- `cart.html` — Cart and checkout
- `lookbook.html` — Photo gallery with full-screen viewer
- `about.html`, `contact.html` (contact form saves to the database)
- `account.html` — Log in / create account / order history

Demo account: `demo@walk.apparel` / `demo1234`

## Run with the database (XAMPP)
1. Copy this folder to `C:\xampp\htdocs\walk`
2. Start **Apache** and **MySQL** in XAMPP
3. Open http://localhost/phpmyadmin → **SQL** tab → run `database/walk_db.sql`
4. Open **http://localhost/walk/**

If your MySQL root user has a password, put it in `api/db.php`.
Opened any other way (double-click, GitHub Pages), the site still works and saves to the browser instead.

## Database: `walk_db`
| Table | Stores |
|---|---|
| users | Customer accounts (bcrypt password hash) |
| categories | Shirts, Outerwear, Pants, Accessories |
| products | Name, price, sale price, stock |
| product_images | Photos for each product |
| cart_items | Saved cart per customer |
| orders | Checkout details, totals, status |
| order_items | Products in each order (price copied at checkout) |
| messages | Contact form messages |
| subscribers | Newsletter emails |

Trigger `trg_stock_after_sale` lowers stock when an order is placed.
Views: `v_catalog`, `v_best_sellers`, `v_low_stock`.
