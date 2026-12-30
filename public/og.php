<?php
// Link previews (WhatsApp, Facebook...) for a clinic's own address, e.g. care.ebizo.in/kidsfamilydental.
// Serves the normal app page with that clinic's name, text and photo in the <head>.
// Clinics not listed here just get the normal page.
$SHARE = [
  'kidsfamilydental' => [
    'title' => 'Kids & Family Dental Care, Bilaspur',
    'text'  => 'Dr. Prakash Patel, MDS Paediatric Dentist. Gentle dental care for kids and the whole family at Ring Road 2, Bilaspur. Book your visit online.',
    'image' => 'sites/kidsfamilydental/share.jpg',
  ],
];
$ALIAS = ['kidsdental' => 'kidsfamilydental'];

$c = strtolower(preg_replace('/[^a-z0-9-]/i', '', $_GET['c'] ?? ''));
$c = $ALIAS[$c] ?? $c;
$html = @file_get_contents(__DIR__ . '/index.html');
if ($html === false) { http_response_code(500); exit; }
header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: no-cache');
if (!isset($SHARE[$c])) { echo $html; exit; }

$s = $SHARE[$c];
$e = fn($v) => htmlspecialchars($v, ENT_QUOTES, 'UTF-8');
$base = "https://care.ebizo.in/";
$img = $base . $s['image'];
$url = $base . $c;
$meta = "<title>{$e($s['title'])}</title>\n"
  . "    <meta name=\"description\" content=\"{$e($s['text'])}\" />\n"
  . "    <meta property=\"og:type\" content=\"website\" />\n"
  . "    <meta property=\"og:site_name\" content=\"{$e($s['title'])}\" />\n"
  . "    <meta property=\"og:title\" content=\"{$e($s['title'])}\" />\n"
  . "    <meta property=\"og:description\" content=\"{$e($s['text'])}\" />\n"
  . "    <meta property=\"og:url\" content=\"{$e($url)}\" />\n"
  . "    <meta property=\"og:image\" content=\"{$e($img)}\" />\n"
  . "    <meta property=\"og:image:secure_url\" content=\"{$e($img)}\" />\n"
  . "    <meta property=\"og:image:type\" content=\"image/jpeg\" />\n"
  . "    <meta property=\"og:image:width\" content=\"1200\" />\n"
  . "    <meta property=\"og:image:height\" content=\"630\" />\n"
  . "    <meta name=\"twitter:card\" content=\"summary_large_image\" />";
// Replace the default title and drop any default description/og tags, then add the clinic's.
$html = preg_replace('#<meta\s+(name="description"|property="og:[^"]*"|name="twitter:[^"]*")[^>]*>\s*#i', '', $html);
$html = preg_replace('#<title>.*?</title>#s', $meta, $html, 1);
echo $html;
