<?php get_header(); ?>
<?php while (have_posts()): the_post(); ?>
  <article class="<?= esc_attr(implode(' ', get_post_class())) ?>" s="stack 24">
    <header s="stack 8">
      <h1 s="3xl bold"><?php the_title(); ?></h1>
      <?php if (get_post_type() === 'post'): ?>
        <p s="sm text-muted"><?= esc_html(get_the_date()) ?></p>
      <?php endif; ?>
    </header>
    <?php /* What people write in the editor: prose spaces and colours it without a class on each element. */ ?>
    <div s="prose"><?php the_content(); ?></div>
  </article>
<?php endwhile; ?>
<?php get_footer(); ?>
