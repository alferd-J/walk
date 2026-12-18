<?php
// Newsletter sign-up.
require __DIR__ . '/db.php';
$email = strtolower(trim(body()['email'] ?? ''));
if (!preg_match(EMAIL_RE, $email)) fail('Please enter a valid email.');
$pdo->prepare('INSERT IGNORE INTO subscribers (email) VALUES (?)')->execute([$email]);
out(['ok' => true]);
