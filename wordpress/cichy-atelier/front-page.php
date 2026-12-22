<?php
defined('ABSPATH') || exit();

$page = cichy_atelier_get_page();
if (!$page) {
    status_header(503);
    nocache_headers();
}

get_header(null, $page);
get_template_part('template-parts/home/experience', null, $page);
get_footer();
