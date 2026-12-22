<?php
defined('ABSPATH') || exit();

add_action('rest_api_init', 'cichy_atelier_register_contact');

function cichy_atelier_register_contact(): void {
    register_rest_route('atelier/v1', '/contact', [
        'methods' => 'POST',
        'permission_callback' => '__return_true',
        'callback' => 'cichy_atelier_contact',
    ]);
}

function cichy_atelier_contact(WP_REST_Request $request) {
    $data = $request->get_body_params();
    $invalid = new WP_REST_Response(['sent' => false], 400);
    if (!empty($data['website'])) {
        return $invalid;
    }
    foreach (['name' => 100, 'email' => 254, 'service' => 100, 'message' => 3000] as $key => $limit) {
        if (!is_string($data[$key] ?? null) || mb_strlen($data[$key]) > $limit) {
            return $invalid;
        }
    }
    $name = sanitize_text_field($data['name']);
    $email = is_email($data['email']);
    $service = sanitize_text_field($data['service']);
    $message = sanitize_textarea_field($data['message']);
    if (!$name || !$email || mb_strlen($message) < 5) {
        return $invalid;
    }
    $key = 'atelier_' . wp_hash($_SERVER['REMOTE_ADDR'] ?? '');
    if (get_transient($key)) {
        return new WP_REST_Response(['sent' => false], 429);
    }
    set_transient($key, 1, MINUTE_IN_SECONDS);
    $body = implode(PHP_EOL, [$name, $email, $service, '', $message]);
    $sent = wp_mail('studio@example.test', 'Cichy Atelier - kontakt', $body, ['Reply-To: ' . $email]);
    return new WP_REST_Response(['sent' => $sent], $sent ? 200 : 503);
}
