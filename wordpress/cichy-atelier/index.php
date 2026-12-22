<?php
defined('ABSPATH') || exit();

get_header();
?>
<header><a href="<?php echo esc_url(home_url('/')); ?>">Cichy Atelier</a></header>
<main>
    <?php if (is_404()): ?>
        <h1>Nie znaleziono strony</h1>
    <?php else: ?>
        <?php while (have_posts()): the_post(); ?>
            <article>
                <h1><?php the_title(); ?></h1>
                <?php the_content(); ?>
            </article>
        <?php endwhile; ?>
        <?php the_posts_pagination(); ?>
    <?php endif; ?>
</main>
<?php get_footer(); ?>
