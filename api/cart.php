<?php
// Saves the logged-in customer's whole cart.
require __DIR__ . '/db.php';
$uid = me_id();
if (!$uid) fail('Please log in first', null, 401);
$items = body()['items'] ?? [];
if (!is_array($items)) fail('Bad cart');
$pdo->beginTransaction();
$pdo->prepare('DELETE FROM cart_items WHERE user_id = ?')->execute([$uid]);
$ins = $pdo->prepare('INSERT INTO cart_items (user_id, product_id, size, qty) SELECT ?, product_id, ?, ? FROM products WHERE product_id = ? AND is_active = 1
                      ON DUPLICATE KEY UPDATE qty = qty + VALUES(qty)');
foreach ($items as $i) {
  $pid = (int)($i['id'] ?? 0); $qty = (int)($i['qty'] ?? 0); $size = substr((string)($i['size'] ?? ''), 0, 10);
  if ($pid > 0 && $qty > 0 && $size !== '') $ins->execute([$uid, $size, $qty, $pid]);
}
$pdo->commit();
out(['ok' => true]);
