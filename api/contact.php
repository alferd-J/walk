<?php
// Saves a contact-form message.
require __DIR__ . '/db.php';
$b = body();
$name = trim($b['name'] ?? ''); $email = strtolower(trim($b['email'] ?? ''));
$topic = substr(trim($b['subject'] ?? 'General question'), 0, 60); $msg = trim($b['message'] ?? '');
if ($name === '') fail('Please enter your name', 'm-name');
if (!preg_match(EMAIL_RE, $email)) fail('Enter a valid email', 'm-email');
if (strlen($msg) < 10) fail('Message should be at least 10 characters', 'm-msg');
$pdo->prepare('INSERT INTO messages (name, email, topic, message) VALUES (?,?,?,?)')->execute([$name, $email, $topic, $msg]);
out(['ok' => true]);
