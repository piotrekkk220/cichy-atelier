<?php
defined( 'ABSPATH' ) || exit;
$html = file_get_contents( __DIR__ . '/site/index.html' );
list( $head, $rest ) = explode( '</head>', $html, 2 );
list( $opening, $body ) = explode( '<body>', $rest, 2 );
list( $content ) = explode( '</body>', $body, 2 );
echo $head;
wp_head();
echo '</head>', $opening, '<body ';
body_class();
echo '>';
wp_body_open();
echo $content;
wp_footer();
echo '</body></html>';
