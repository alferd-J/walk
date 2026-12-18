<?php
// WALK APPAREL — database connection and helpers.
// Change these if your XAMPP MySQL uses another user or password.
const DB_HOST = '127.0.0.1';
const DB_NAME = 'walk_db';
const DB_USER = 'root';
const DB_PASS = '';
const FREE_SHIP = 2000;
const SHIP_FEE = 120;

session_start();
header('Content-Type: application/json; charset=utf-8');
try {
  $pdo = new PDO('mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4', DB_USER, DB_PASS, [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
  ]);
} catch (PDOException $e) {
  http_response_code(500);
  echo json_encode(['error' => 'Cannot connect to the database. Start MySQL in XAMPP and import database/walk_db.sql.']);
  exit;
}
function body(): array { $d = json_decode(file_get_contents('php://input'), true); return is_array($d) ? $d : []; }
function out($d, int $code = 200): void { http_response_code($code); echo json_encode($d); exit; }
function fail(string $msg, ?string $field = null, int $code = 400): void { out(['error' => $msg, 'field' => $field], $code); }
function me_id(): ?int { return isset($_SESSION['uid']) ? (int)$_SESSION['uid'] : null; }
const EMAIL_RE = '/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/';
const PHONE_RE = '/^(09\d{9}|\+639\d{9})$/';
