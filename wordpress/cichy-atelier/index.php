<?php defined( 'ABSPATH' ) || exit; ?>
<!doctype html>
<html <?php language_attributes(); ?>>
<head><meta charset="<?php bloginfo( 'charset' ); ?>"><meta name="viewport" content="width=device-width,initial-scale=1"><title><?php echo esc_html( wp_get_document_title() ); ?></title><?php wp_head(); ?></head>
<body <?php body_class(); ?>><?php wp_body_open(); ?>
<header><a href="<?php echo esc_url( home_url( '/' ) ); ?>">Cichy Atelier</a></header>
<main><?php if ( is_404() ) : ?><h1>Nie znaleziono strony</h1><?php else : while ( have_posts() ) : the_post(); ?><article><h1><?php the_title(); ?></h1><?php the_content(); ?></article><?php endwhile; the_posts_pagination(); endif; ?></main>
<?php wp_footer(); ?></body></html>
