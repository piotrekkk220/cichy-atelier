<?php
defined('ABSPATH') || exit();

function cichy_atelier_get_page(): array {
    static $page;
    if (isset($page)) {
        return $page;
    }
    $project = $_GET['projekt'] ?? '';
    $suffix = in_array($project, ['dom', 'stol', 'cisza'], true) ? '-' . $project : '';
    if (($_GET['lang'] ?? '') === 'en') {
        $suffix .= '-en';
    }

    $path = get_template_directory() . '/site/index' . $suffix . '.html';
    if (!is_readable($path)) {
        return [];
    }

    // Vite zapisuje metadane i odnośniki do wersjonowanych zasobów w nagłówku każdej strony.
    $html = file_get_contents($path);
    if (!$html || !preg_match('~^(.*?)</head>\s*<body>(.*?)</body>~s', $html, $parts)) {
        return [];
    }

    return $page = ['head' => $parts[1], 'content' => $parts[2]];
}
