<?php
// Log in, create account, log out.
require __DIR__ . '/db.php';
$b = body();
$action = $b['action'] ?? '';
if ($action === 'logout') { $_SESSION = []; session_destroy(); out(['ok' => true]); }

$email = strtolower(trim($b['email'] ?? ''));
$pw = (string)($b['password'] ?? '');
if (!preg_match(EMAIL_RE, $email)) fail('Enter a valid email', 'a-email');
if (strlen($pw) < 8) fail('Password must be at least 8 characters', 'a-pass');

if ($action === 'login') {
  $s = $pdo->prepare('SELECT user_id, password_hash FROM users WHERE email = ?');
  $s->execute([$email]);
  $u = $s->fetch();
  if (!$u || !password_verify($pw, $u['password_hash'])) fail('Incorrect email or password', 'a-pass');
  session_regenerate_id(true);
  $_SESSION['uid'] = (int)$u['user_id'];
  out(['ok' => true]);
}

if ($action === 'register') {
  $name = trim($b['name'] ?? '');
  $phone = preg_replace('/[\s-]/', '', $b['phone'] ?? '');
  if ($name === '') fail('Full name is required', 'a-name');
  if (!preg_match(PHONE_RE, $phone)) fail('Use 09XXXXXXXXX', 'a-phone');
  $s = $pdo->prepare('SELECT 1 FROM users WHERE email = ?');
  $s->execute([$email]);
  if ($s->fetch()) fail('This email is already registered', 'a-email');
  $pdo->prepare('INSERT INTO users (full_name, email, phone, password_hash) VALUES (?,?,?,?)')
      ->execute([$name, $email, $phone, password_hash($pw, PASSWORD_DEFAULT)]);
  session_regenerate_id(true);
  $_SESSION['uid'] = (int)$pdo->lastInsertId();
  out(['ok' => true]);
}
fail('Unknown action');
