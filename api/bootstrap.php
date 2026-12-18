<?php
// Everything the pages need: products, the logged-in customer, their cart and orders.
require __DIR__ . '/db.php';

$rows = $pdo->query("SELECT p.*, c.name AS category FROM products p JOIN categories c USING(category_id) WHERE p.is_active = 1 ORDER BY p.product_id")->fetchAll();
$imgs = $pdo->query('SELECT product_id, file_name FROM product_images ORDER BY product_id, sort_order')->fetchAll();
$products = array_map(fn($p) => [
  'id' => (int)$p['product_id'], 'name' => $p['name'], 'category' => $p['category'],
  'price' => (float)$p['price'], 'old' => $p['old_price'] !== null ? (float)$p['old_price'] : null,
  'stock' => (int)$p['stock'], 'isNew' => (int)$p['is_new'], 'desc' => $p['description'],
  'img' => array_values(array_map(fn($i) => $i['file_name'], array_filter($imgs, fn($i) => $i['product_id'] == $p['product_id']))),
], $rows);

$me = null; $cart = []; $orders = [];
if ($id = me_id()) {
  $s = $pdo->prepare('SELECT user_id, full_name, email, phone FROM users WHERE user_id = ?');
  $s->execute([$id]);
  if ($u = $s->fetch()) {
    $me = ['id' => (string)$u['user_id'], 'name' => $u['full_name'], 'email' => $u['email'], 'phone' => $u['phone']];
    $s = $pdo->prepare('SELECT product_id, size, qty FROM cart_items WHERE user_id = ?');
    $s->execute([$id]);
    $cart = array_map(fn($c) => ['id' => (int)$c['product_id'], 'size' => $c['size'], 'qty' => (int)$c['qty']], $s->fetchAll());
    $s = $pdo->prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY order_id');
    $s->execute([$id]);
    $it = $pdo->prepare('SELECT oi.*, (SELECT file_name FROM product_images i WHERE i.product_id = oi.product_id ORDER BY sort_order LIMIT 1) AS img FROM order_items oi WHERE order_id = ?');
    foreach ($s->fetchAll() as $o) {
      $it->execute([$o['order_id']]);
      $orders[] = ['no' => $o['order_no'], 'date' => date('M j, Y', strtotime($o['created_at'])), 'pay' => $o['payment_method'],
        'status' => $o['status'], 'total' => (float)$o['total'],
        'items' => array_map(fn($i) => ['name' => $i['product_name'], 'size' => $i['size'], 'qty' => (int)$i['qty'], 'img' => $i['img']], $it->fetchAll())];
    }
  } else unset($_SESSION['uid']);
}
out(['server' => true, 'products' => $products, 'me' => $me, 'cart' => $cart, 'orders' => $orders]);
