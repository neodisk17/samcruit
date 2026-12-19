<?php
// Samcruit contact form handler (GoDaddy cPanel / Linux hosting, PHP mail()).
// Receives POST from contact.html and emails it to info@samcruit.com.

header('Content-Type: application/json; charset=utf-8');

const TO_EMAIL   = 'info@samcruit.com';
// Must be an address on your own domain, otherwise GoDaddy may drop the mail.
const FROM_EMAIL = 'no-reply@samcruit.com';

function respond($ok, $msg, $code = 200) {
    http_response_code($code);
    echo json_encode(['ok' => $ok, 'message' => $msg]);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond(false, 'Method not allowed.', 405);
}

// Honeypot: real users leave this empty, bots fill it.
if (!empty($_POST['website'])) {
    respond(true, 'Thanks!');
}

// Strip newlines from single-line fields (prevents header injection).
function clean_line($v) {
    return trim(preg_replace('/[\r\n]+/', ' ', strip_tags((string)($v ?? ''))));
}

$first   = clean_line($_POST['first_name'] ?? '');
$last    = clean_line($_POST['last_name'] ?? '');
$email   = trim((string)($_POST['email'] ?? ''));
$subject = clean_line($_POST['subject'] ?? '');
$message = trim(strip_tags((string)($_POST['message'] ?? '')));

if ($first === '' || $last === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    respond(false, 'Please fill in your name and a valid email address.', 422);
}
if (strlen($message) > 5000 || strlen($subject) > 200) {
    respond(false, 'Your message is too long.', 422);
}

$mailSubject = 'Samcruit website: ' . ($subject !== '' ? $subject : 'New contact message');
$body  = "New message from the Samcruit contact form\n\n";
$body .= "Name:    $first $last\n";
$body .= "Email:   $email\n";
$body .= "Subject: " . ($subject !== '' ? $subject : '-') . "\n\n";
$body .= "Message:\n" . ($message !== '' ? $message : '-') . "\n";

$headers  = 'From: Samcruit Website <' . FROM_EMAIL . ">\r\n";
$headers .= 'Reply-To: ' . $first . ' ' . $last . ' <' . $email . ">\r\n";
$headers .= "MIME-Version: 1.0\r\n";
$headers .= "Content-Type: text/plain; charset=utf-8\r\n";

$sent = mail(TO_EMAIL, '=?UTF-8?B?' . base64_encode($mailSubject) . '?=', $body, $headers, '-f' . FROM_EMAIL);

if ($sent) {
    respond(true, "Thanks! We'll reply within one business day.");
}
respond(false, 'Sorry, we could not send your message. Please email info@samcruit.com directly.', 500);
