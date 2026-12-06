<?php
add_action('after_setup_theme', function () {
    // The Site Editor shows your templates with Kerf's styles.
    add_editor_style('kerf.css');
});

add_action('wp_enqueue_scripts', function () {
    // The file's time as the version: browsers fetch it again after each build.
    $file = get_theme_file_path('kerf.css');
    wp_enqueue_style('kerf', get_theme_file_uri('kerf.css'), [], filemtime($file));

    // While `kerf build --live` runs, pages reload as you save. A block theme
    // has no </body> in its files for Kerf to add the script to, so WordPress
    // adds it, on local sites only.
    if (wp_get_environment_type() === 'local') {
        wp_enqueue_script('kerf-live', 'http://localhost:35729/__kerf/live.js', [], null, ['strategy' => 'async']);
    }
});
