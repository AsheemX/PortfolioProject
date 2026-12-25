<?php
// جلسة آمنة مشتركة بين لوحة الإدارة وواجهات API.
// الاحتفاظ بسجلات الجلسات حتى 30 يوماً لدعم خيار (تذكرني).
ini_set('session.gc_maxlifetime', (string)(30 * 24 * 60 * 60));
if (session_status() !== PHP_SESSION_ACTIVE) {
    $isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off');
    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'secure' => $isHttps,
        'httponly' => true,
        'samesite' => 'Strict'
    ]);
    session_start();
}

function json_response(array $data, int $status = 200): void {
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function is_admin_authenticated(): bool {
    return !empty($_SESSION['admin_id']) && !empty($_SESSION['admin_username']);
}

function require_admin(): void {
    if (!is_admin_authenticated()) {
        json_response(['success' => false, 'authenticated' => false, 'message' => 'يجب تسجيل الدخول أولاً'], 401);
    }
}

function require_csrf(): void {
    $token = $_POST['csrf_token'] ?? '';
    if (empty($_SESSION['csrf_token']) || !is_string($token) || !hash_equals($_SESSION['csrf_token'], $token)) {
        json_response(['success' => false, 'message' => 'انتهت صلاحية الطلب. حدّث الصفحة وحاول مجدداً.'], 403);
    }
}
