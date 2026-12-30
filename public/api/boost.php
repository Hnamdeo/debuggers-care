<?php
// One login for the clinic's marketing tool (eBizo Boost).
//
//   POST api/boost.php?t=<slug>   ->  { url }  a one-time sign-in link to the clinic's Boost shop (valid 120 s)
//
// Boost (debuggers-demos shopboost-app, on the same hosting account in demo/) keeps a secret key per shop in
// storage/link/<shop>.key and never sends it anywhere; this file only reads it to sign the link
// (hmac_sha256("<shop>|<ts>", key), checked by Boost's link.php). Without the key the answer is the plain
// Boost sign-in page.
//
// Live clinics (in config.php) need a staff sign-in. Trial clinics (sample data only) need none.

declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

// Clinic slug => its Boost shop ID. Only clinics listed here can get a link.
const BOOST_SHOPS = ['kidsfamilydental' => 'kidsdental'];
const BOOST_BASE = 'https://boost.ebizo.in/';

function out(array $b, int $code = 200) { http_response_code($code); echo json_encode($b, JSON_UNESCAPED_SLASHES); exit; }
function fail(string $m, int $code = 400) { out(['error' => $m], $code); }

if ($_SERVER['REQUEST_METHOD'] !== 'POST') fail('Use POST.', 405);
$config = require __DIR__ . '/config.php';
$slug = strtolower((string)($_GET['t'] ?? ''));
$shop = BOOST_SHOPS[$slug] ?? '';
if ($shop === '') fail('No marketing tool for this clinic.', 404);

// Live clinics: only signed-in staff (not patients) of that clinic.
if (isset($config['clinics'][$slug])) {
  $h = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
  if (!preg_match('/^Bearer\s+([A-Za-z0-9_-]{20,})$/', $h, $t)) fail('Please sign in.', 401);
  $db = new PDO('sqlite:' . __DIR__ . "/data/$slug.sqlite", null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
  $s = $db->prepare('SELECT user_id, expires FROM sessions WHERE token_hash = ?');
  $s->execute([hash('sha256', $t[1])]);
  $row = $s->fetch();
  if (!$row || $row['expires'] < time()) fail('Please sign in again.', 401);
  if (str_starts_with((string)$row['user_id'], 'PT:')) fail('Only clinic staff can do that.', 403);
}

$plain = BOOST_BASE . $shop . '/app.php';
$keyFile = dirname(__DIR__, 2) . '/demo/shopboost-app/storage/link/' . $shop . '.key';
$key = @is_readable($keyFile) ? trim((string)@file_get_contents($keyFile)) : '';
if (strlen($key) < 32) out(['url' => $plain, 'signed' => false]);

$ts = time();
$tour = ($_GET['tour'] ?? '') === '1' ? '&tour=1' : '';
out(['url' => BOOST_BASE . $shop . '/link.php?ts=' . $ts . '&sig=' . hash_hmac('sha256', $shop . '|' . $ts, $key) . $tour, 'signed' => true]);
