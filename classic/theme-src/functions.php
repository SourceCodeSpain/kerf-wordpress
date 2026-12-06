<?php
add_action('after_setup_theme', function () {
    add_theme_support('title-tag');
    add_theme_support('html5', ['search-form', 'gallery', 'caption', 'style', 'script']);
    // The editor shows Kerf's styles too.
    add_editor_style('kerf.css');
    register_nav_menus(['primary' => 'Main menu']);
});

add_action('wp_enqueue_scripts', function () {
    // The file's time as the version: browsers fetch it again after each build.
    $file = get_theme_file_path('kerf.css');
    wp_enqueue_style('kerf', get_theme_file_uri('kerf.css'), [], filemtime($file));
});
