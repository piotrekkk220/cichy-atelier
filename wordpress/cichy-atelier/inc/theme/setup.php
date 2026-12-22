<?php
defined('ABSPATH') || exit();

add_action('after_setup_theme', 'cichy_atelier_setup');

function cichy_atelier_setup(): void {
    add_theme_support('post-thumbnails');
    add_theme_support('html5', ['gallery', 'caption', 'script', 'style']);
}
