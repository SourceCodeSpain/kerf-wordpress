<?php get_header(); ?>
<?php if (have_posts()): ?>
  <div s="stack 48">
  <?php while (have_posts()): the_post(); ?>
    <?php /* post_class() prints its own class attribute, so write it with get_post_class() and Kerf adds its classes inside. */ ?>
    <article class="<?= esc_attr(implode(' ', get_post_class())) ?>" s="stack 8">
      <h2 s="2xl bold"><a href="<?php the_permalink(); ?>"><?php the_title(); ?></a></h2>
      <p s="sm text-muted"><?= esc_html(get_the_date()) ?></p>
      <div s="prose"><?php the_excerpt(); ?></div>
    </article>
  <?php endwhile; ?>
  </div>
  <?php the_posts_pagination(); ?>
<?php else: ?>
  <p>Nothing here yet.</p>
<?php endif; ?>
<?php get_footer(); ?>
