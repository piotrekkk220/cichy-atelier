<?php
defined('ABSPATH') || exit();

if (isset($args['content'])) {
    // Zachowaj HTML wygenerowany przez React, aby klient mógł przejąć gotowy widok.
    echo $args['content'];
    return;
}
?>
<main><h1>Strona jest chwilowo niedostępna.</h1></main>
