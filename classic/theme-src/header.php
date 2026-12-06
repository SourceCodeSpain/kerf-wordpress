<!doctype html>
<html <?php language_attributes(); ?>>
<head>
  <meta charset="<?php bloginfo('charset'); ?>">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <?php wp_head(); ?>
</head>
<body <?php body_class(); ?>>
<?php wp_body_open(); ?>
<a href="#main" s="visually-hidden pad 12 bg-accent on-accent bold">Skip to content</a>
<header s="border-b-border">
  <div s="max 1024 pad-x 24 pad-y 16 row 24 justify between">
    <a href="<?= esc_url(home_url('/')) ?>" s="xl bold no-underline"><?php bloginfo('name'); ?></a>
    <?php wp_nav_menu([
      'theme_location' => 'primary',
      'container' => 'nav',
      'container_aria_label' => 'Main',
      // WordPress writes the menu's markup: k- classes go in here.
      'menu_class' => 'k-row-16 k-pad-0',
      'fallback_cb' => false,
    ]); ?>
  </div>
</header>
<main id="main" s="max 1024 pad-x 24 pad-y 48 stack 48">
