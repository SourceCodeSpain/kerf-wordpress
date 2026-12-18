# Kerf for WordPress

Starter themes for WordPress, styled with [Kerf](https://kerfcss.dev): the CSS framework that checks your design system and accessibility as you build. One classic theme, one block theme, and a test that runs both in a real WordPress.

You write `s="…"` with words from your design system in the theme's templates. Kerf rewrites them to classes, writes `kerf.css` with exactly what the theme uses, and stops with the line and the fix when something is off: a spacing value that isn't on the scale, text that can't be read on its background, a link too small to tap.

```php
<article class="<?= esc_attr(implode(' ', get_post_class())) ?>" s="stack 8">
  <h2 s="2xl bold"><a href="<?php the_permalink(); ?>"><?php the_title(); ?></a></h2>
  <p s="sm text-muted"><?= esc_html(get_the_date()) ?></p>
  <div s="prose"><?php the_excerpt(); ?></div>
</article>
```

Needs Kerf 0.11 or later.

## Start

1. Copy `classic/` (PHP templates) or `block/` (block templates, edited in the Site Editor too) into your WordPress folder, next to `wp-content`.
2. Install Kerf. WordPress doesn't need Node, and neither does Kerf:

   ```sh
   curl -fsSL https://kerfcss.dev/install.sh | sh     # Linux, macOS
   irm https://kerfcss.dev/install.ps1 | iex          # Windows (PowerShell)
   ```

   If your project uses npm: `npm install --save-dev @kerfcss/kerf`, and `npx kerf` below.
3. In that folder, build the theme and keep it building as you save:

   ```sh
   kerf build --live
   ```

4. Activate **Kerf Classic** or **Kerf Blocks** in Appearance → Themes.

You edit `theme-src/`. Kerf writes the theme WordPress loads, `wp-content/themes/kerf-classic` or `kerf-blocks`, with `kerf.css`. To deploy, run `kerf build` and upload that folder. The brand colour, spacing and type scales are in `kerf.config.mjs`; see [Config](https://kerfcss.dev/docs/config/).

## What's in them

Both themes load `kerf.css` from `functions.php`, on the site and in the editor (`add_editor_style`), with a header, a footer, a list of posts with pagination, and single posts and pages. They're 1024px wide with 24px either side, links in menus are 44px tall, and content written in the editor is styled with `prose`.

### Classic

| File | |
|---|---|
| `functions.php` | loads `kerf.css`, registers the main menu |
| `header.php`, `footer.php` | skip link, site name, menu |
| `index.php` | the list of posts |
| `singular.php` | a post or a page |

### Block

| File | |
|---|---|
| `functions.php` | loads `kerf.css`, and Kerf's live reload on local sites |
| `theme.json` | layout sizes and the template parts |
| `parts/header.html`, `parts/footer.html` | site title, navigation |
| `templates/index.html` | the list of posts |
| `templates/singular.html` | a post or a page |

## The WordPress parts

Things WordPress does its own way, and what the themes do about them.

**`post_class()` and `body_class()`** print a whole `class` attribute. Kerf's classes would go in a second one, which browsers ignore, so Kerf stops with an error beside `s=`. Write the attribute with `get_post_class()`, and Kerf adds its classes inside it, as `index.php` does. On `<body>`, leave `body_class()` alone and put `s=` on an element inside.

**Menus** (classic): WordPress writes the menu's markup, so there's nothing to put `s=` on. Give it `k-` classes through `menu_class`, as `header.php` does: Kerf finds them in the PHP, checks them and includes them in `kerf.css`.

**Blocks without an element of their own** (block): the site title, post title, date and navigation are drawn by WordPress, so their classes go in the block's `className`. Kerf reads those, checks them (`k-pad-13` is an error) and includes them in `kerf.css`:

```html
<!-- wp:post-title {"isLink":true,"className":"k-text-2xl k-weight-bold"} /-->
```

Where a block has an element in the file, like a Group, write `s=` on it. WordPress reads the classes Kerf adds as the block's custom classes, so the editor accepts them, and keeps them if someone edits and saves the template.

**The Site Editor** saves a template you change there to the database, and WordPress uses that copy instead of your file from then on. Changes you build afterwards show only after **Reset** on that template.

**The Navigation block's menu button** is WordPress's own, 24px and out of Kerf's reach. The theme sets `"overlayMenu":"never"`, which shows the links instead, 44px tall like any link in a `<nav>`.

**Live reload**: in the classic theme, `kerf build --live` puts its script in `footer.php` while it runs and takes it out when you stop. A block theme has no `</body>` in its files, so `functions.php` loads the script, only when `wp_get_environment_type()` is `local`. If your local WordPress isn't set to that, add `define('WP_ENVIRONMENT_TYPE', 'local');` to `wp-config.php` on your own machine.

**What Kerf can't see**: posts and pages written in the editor (their colours are checked through `prose`, the content isn't), and markup from plugins, which brings its own CSS. Colours in a block's `className` are checked against the scale but not for contrast, since Kerf can't see what the block will sit on.

## Testing

`npm test` builds both themes with Kerf, starts WordPress in Docker (MariaDB, WordPress, WP-CLI), adds posts, a page and a menu, and checks each theme in Chromium at phone and desktop widths: `kerf.css` loads, nothing scrolls sideways, Kerf's classes do what they say, menu and pagination links are 44px tall, and the editor's content is in `prose`. For the block theme it also runs every template through WordPress's own block parser and opens the Site Editor to check the template shows with Kerf's styles.

```sh
npm ci
npm install --no-save @kerfcss/kerf   # or a local Kerf: npm install --no-save ../kerf
npx playwright install chromium
npm test                              # KEEP=1 npm test leaves WordPress running on port 8899
```

CI runs it against Kerf's main branch on every push and every week, so changes to Kerf or a new WordPress that break a theme show up here.

## Follow

Kerf is on [Facebook](https://www.facebook.com/kerfcss) and [LinkedIn](https://www.linkedin.com/showcase/kerfcss). Every release, and what changed in it, is in the [changelog](https://kerfcss.dev/docs/changelog/).

## License

MIT
