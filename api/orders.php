<?php
// Checkout: checks stock, saves the order and its items in one transaction.
require __DIR__ . '/db.php';
$b = body();
$name = trim($b['name'] ?? '');
$email = strtolower(trim($b['email'] ?? ''));
$phone = preg_replace('/[\s-]/', '', $b['phone'] ?? '');
$addr = trim($b['address'] ?? '');
$pay = $b['pay'] ?? '';
$items = $b['items'] ?? [];
if ($name === '') fail('Full name is required', 'c-name');
if (!preg_match(EMAIL_RE, $email)) fail('Enter a valid email', 'c-email');
if (!preg_match(PHONE_RE, $phone)) fail('Use 09XXXXXXXXX', 'c-phone');
if ($addr === '') fail('Address is required', 'c-addr');
if (!in_array($pay, ['Cash on Delivery', 'GCash'], true)) fail('Choose a payment method', 'c-stock');
if (!is_array($items) || !$items) fail('Your cart is empty', 'c-stock');

$pdo->beginTransaction();
try {
  $get = $pdo->prepare('SELECT product_id, name, price, stock FROM products WHERE product_id = ? AND is_active = 1 FOR UPDATE');
  $lines = []; $want = []; $sub = 0;
  foreach ($items as $i) {
    $pid = (int)($i['id'] ?? 0); $qty = (int)($i['qty'] ?? 0); $size = substr((string)($i['size'] ?? ''), 0, 10);
    if ($pid <= 0 || $qty <= 0 || $size === '') continue;
    $get->execute([$pid]);
    $p = $get->fetch();
    if (!$p) { $pdo->rollBack(); fail('A product in your cart is no longer available', 'c-stock'); }
    $want[$pid] = ($want[$pid] ?? 0) + $qty;
    if ($want[$pid] > $p['stock']) { $pdo->rollBack(); fail($p['stock'] > 0 ? "Only {$p['stock']} left of {$p['name']}" : "{$p['name']} is sold out — please remove it", 'c-stock'); }
    $lines[] = [$p, $size, $qty];
    $sub += $p['price'] * $qty;
  }
  if (!$lines) { $pdo->rollBack(); fail('Your cart is empty', 'c-stock'); }
  $ship = $sub >= FREE_SHIP ? 0 : SHIP_FEE;
  $next = (int)$pdo->query('SELECT COALESCE(MAX(order_id), 0) + 1001 FROM orders')->fetchColumn();
  $no = 'FC-' . $next;
  $pdo->prepare('INSERT INTO orders (order_no, user_id, customer_name, email, phone, address, payment_method, subtotal, shipping_fee, total) VALUES (?,?,?,?,?,?,?,?,?,?)')
      ->execute([$no, me_id(), $name, $email, $phone, $addr, $pay, $sub, $ship, $sub + $ship]);
  $oid = (int)$pdo->lastInsertId();
  $ins = $pdo->prepare('INSERT INTO order_items (order_id, product_id, product_name, size, unit_price, qty) VALUES (?,?,?,?,?,?)');
  foreach ($lines as [$p, $size, $qty]) $ins->execute([$oid, $p['product_id'], $p['name'], $size, $p['price'], $qty]); // trigger lowers stock
  if ($uid = me_id()) $pdo->prepare('DELETE FROM cart_items WHERE user_id = ?')->execute([$uid]);
  $pdo->commit();
  out(['ok' => true, 'order_no' => $no]);
} catch (Throwable $e) {
  if ($pdo->inTransaction()) $pdo->rollBack();
  fail('Could not place the order. Please try again.', 'c-stock', 500);
}
