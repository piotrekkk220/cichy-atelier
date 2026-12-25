<?php
defined('ABSPATH') || exit();

// Leave metadata and sitemap generation to an active SEO plugin.
function cichy_atelier_external_seo(): bool {
    return defined('WPSEO_VERSION') || defined('RANK_MATH_VERSION')
        || defined('AIOSEO_VERSION') || defined('SEOPRESS_VERSION');
}

function cichy_atelier_indexable_demo(): bool {
    return (bool) apply_filters('cichy_atelier_indexable_demo', true);
}

function cichy_atelier_page_url(string $project = '', string $lang = 'pl'): string {
    $query = $lang === 'en' ? ['lang' => 'en'] : [];
    if ($project !== '') {
        $query['projekt'] = $project;
    }
    return add_query_arg($query, home_url('/'));
}

function cichy_atelier_routes(): array {
    $urls = [];
    foreach (['', 'dom', 'stol', 'cisza'] as $project) {
        foreach (['pl', 'en'] as $lang) {
            $urls[] = cichy_atelier_page_url($project, $lang);
        }
    }
    return $urls;
}

// This landing site serves its public routes from the front-page template only.
add_filter('wp_sitemaps_add_provider', static function ($provider, $name) {
    if (!cichy_atelier_external_seo() && in_array($name, ['users', 'taxonomies', 'posts'], true)) {
        return false;
    }
    return $provider;
}, 10, 2);

add_action('wp_sitemaps_init', static function ($server) {
    if (cichy_atelier_external_seo() || !$server->sitemaps_enabled() || !cichy_atelier_indexable_demo()) {
        return;
    }
    $server->registry->add_provider('showcase', new class extends WP_Sitemaps_Provider {
        public function __construct() {
            $this->name = 'showcase';
            $this->object_type = 'showcase';
        }

        public function get_url_list($page_num, $object_subtype = '') {
            if ((int) $page_num !== 1 || $object_subtype !== '') {
                return [];
            }
            return array_map(static fn($url) => ['loc' => $url], cichy_atelier_routes());
        }

        public function get_max_num_pages($object_subtype = '') {
            return $object_subtype === '' ? 1 : 0;
        }
    });
});

add_filter('wp_robots', static function (array $robots): array {
    if (!cichy_atelier_indexable_demo() || is_single('hello-world') || is_page('sample-page') || is_search() || is_404()) {
        unset($robots['index']);
        return wp_robots_no_robots($robots);
    }
    return $robots;
});

add_filter('wp_sitemaps_enabled', static function ($enabled) {
    return $enabled && cichy_atelier_indexable_demo();
});

add_action('wp', static function () {
    if (is_front_page() && !cichy_atelier_external_seo()) {
        remove_action('wp_head', 'rel_canonical');
    }
});

add_action('wp_head', static function () {
    if (!is_front_page() || is_404() || is_search() || cichy_atelier_external_seo()) {
        return;
    }
    $brand = 'Cichy Atelier';
    $page = cichy_atelier_get_page();
    if (!$page) {
        return;
    }
    $lang = ($_GET['lang'] ?? '') === 'en' ? 'en' : 'pl';
    $language = $lang === 'en' ? 'en-GB' : 'pl-PL';
    $project = $_GET['projekt'] ?? '';
    $photos = [
        '' => 'jadalnia-1920.webp',
        'dom' => 'cycles/0.webp',
        'stol' => 'cycles/10.webp',
        'cisza' => 'cycles/12.webp',
    ];
    $project = is_string($project) && isset($photos[$project]) ? $project : '';
    $image = get_theme_file_uri('site/fotografie/' . $photos[$project]);
    $url = cichy_atelier_page_url($project, $lang);
    $title = $brand;
    $description = '';
    // Read the same metadata that the pre-rendered page already exposes.
    $tags = new WP_HTML_Tag_Processor($page['head']);
    while ($tags->next_tag('META')) {
        if ($tags->get_attribute('property') === 'og:title') {
            $title = (string) $tags->get_attribute('content');
        }
        if ($tags->get_attribute('name') === 'description') {
            $description = (string) $tags->get_attribute('content');
        }
    }
    foreach (['pl' => 'pl', 'en' => 'en', 'x-default' => 'pl'] as $code => $variant) {
        printf(
            "<link rel=\"alternate\" hreflang=\"%s\" href=\"%s\">\n",
            esc_attr($code),
            esc_url(cichy_atelier_page_url($project, $variant))
        );
    }
    printf("<link rel=\"canonical\" href=\"%s\">\n", esc_url($url));
    $properties = [
        'og:url' => $url,
        'og:site_name' => $brand,
        'og:image' => $image,
        'og:image:alt' => $title,
    ];
    
    foreach ($properties as $key => $value) {
        printf("<meta property=\"%s\" content=\"%s\">\n", esc_attr($key), esc_attr($value));
    }
    foreach (['card' => 'summary_large_image', 'title' => $title, 'description' => $description, 'image' => $image] as $key => $value) {
        printf("<meta name=\"twitter:%s\" content=\"%s\">\n", esc_attr($key), esc_attr($value));
    }
    $site_id = home_url('/') . '#website';
    $schema = [
        '@context' => 'https://schema.org',
        '@graph' => [
            ['@type' => 'WebSite', '@id' => $site_id, 'url' => home_url('/'), 'name' => $brand],
            [
                '@type' => 'WebPage',
                '@id' => $url . '#webpage',
                'url' => $url,
                'name' => $title,
                'description' => $description,
                'image' => $image,
                'inLanguage' => $language,
                'isPartOf' => ['@id' => $site_id],
            ],
        ],
    ];
    printf(
        "<script type=\"application/ld+json\">%s</script>\n",
        wp_json_encode($schema, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG)
    );
}, 6);
