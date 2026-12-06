// Builds both starter themes with Kerf, runs them in a real WordPress (Docker:
// MariaDB, WordPress, WP-CLI) and checks them in a browser:
//   - every page loads kerf.css, doesn't scroll sideways, and Kerf's classes
//     do what they say, at phone and desktop widths;
//   - links and buttons in a <nav> are 44px tall;
//   - the block theme's templates are valid to WordPress's own block parser,
//     and the Site Editor shows them with Kerf's styles.
//
//   npm test                 needs Docker and @kerfcss/kerf in node_modules
//   KEEP=1 npm test          leaves WordPress running on WP_PORT afterwards
//   CHROMIUM=/path npm test  a Chromium of your own instead of Playwright's
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const port = Number(process.env.WP_PORT ?? 8899);
const site = `http://localhost:${port}`;
const net = "kerf-wordpress-test";
const db = `${net}-db`;
const wp = `${net}-wp`;
const themes = [
  { dir: "classic", slug: "kerf-classic", block: false },
  { dir: "block", slug: "kerf-blocks", block: true },
];

let failures = 0;
const ok = (pass, what) => {
  console.log(`${pass ? "✓" : "✗"} ${what}`);
  if (!pass) failures++;
};
const run = (cmd, args, opts = {}) => execFileSync(cmd, args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], ...opts }).trim();
const docker = (...args) => run("docker", args);
const cli = (...args) =>
  docker(
    "run", "--rm", "--network", net, "--volumes-from", wp, "--user", "33",
    "-e", `WORDPRESS_DB_HOST=${db}`, "-e", "WORDPRESS_DB_USER=root", "-e", "WORDPRESS_DB_PASSWORD=pw", "-e", "WORDPRESS_DB_NAME=wp",
    "wordpress:cli", "wp", ...args,
  );
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// 1. Build both themes with Kerf.
const kerfPkg = join(root, "node_modules/@kerfcss/kerf/package.json");
const kerf = join(dirname(kerfPkg), JSON.parse(readFileSync(kerfPkg, "utf8")).bin.kerf);
console.log(`Kerf ${JSON.parse(readFileSync(kerfPkg, "utf8")).version}`);
for (const t of themes) {
  // From nothing, so a file deleted from theme-src can't linger in the theme.
  rmSync(join(root, t.dir, "wp-content"), { recursive: true, force: true });
  try {
    console.log(run("node", [kerf, "build"], { cwd: join(root, t.dir) }));
  } catch (e) {
    console.log(e.stdout, e.stderr);
    ok(false, `${t.dir}: kerf build`);
  }
}
if (failures) process.exit(1);

// 2. WordPress in Docker, with both themes mounted.
const down = () => {
  for (const c of [wp, db]) try { docker("rm", "-f", c); } catch {}
  try { docker("network", "rm", net); } catch {}
};
down();
docker("network", "create", net);
docker("run", "-d", "--name", db, "--network", net, "-e", "MARIADB_ROOT_PASSWORD=pw", "-e", "MARIADB_DATABASE=wp", "mariadb:11");
docker(
  "run", "-d", "--name", wp, "--network", net, "-p", `${port}:80`,
  "-e", `WORDPRESS_DB_HOST=${db}`, "-e", "WORDPRESS_DB_USER=root", "-e", "WORDPRESS_DB_PASSWORD=pw", "-e", "WORDPRESS_DB_NAME=wp",
  ...themes.flatMap((t) => ["-v", `${join(root, t.dir, "wp-content/themes", t.slug)}:/var/www/html/wp-content/themes/${t.slug}`]),
  "wordpress:php8.3-apache",
);

let browser;
try {
  for (let i = 0; ; i++) {
    try {
      cli("core", "is-installed");
      break;
    } catch (e) {
      // Not installed yet is the answer we wait for; anything else is the database still starting.
      if (/not installed|isn.t installed/i.test(`${e.stdout}${e.stderr}`) || i > 60) break;
      await sleep(2000);
    }
  }
  cli("core", "install", `--url=${site}`, "--title=Kerf WordPress", "--admin_user=admin", "--admin_password=admin", "--admin_email=admin@example.com", "--skip-email");
  const content =
    "<!-- wp:paragraph --><p>A paragraph with <a href=\"#\">a link</a>, written in the editor.</p><!-- /wp:paragraph -->" +
    "<!-- wp:heading --><h2 class=\"wp-block-heading\">A heading</h2><!-- /wp:heading -->" +
    "<!-- wp:list --><ul class=\"wp-block-list\"><!-- wp:list-item --><li>One</li><!-- /wp:list-item --><!-- wp:list-item --><li>Two</li><!-- /wp:list-item --></ul><!-- /wp:list -->" +
    "<!-- wp:quote --><blockquote class=\"wp-block-quote\"><!-- wp:paragraph --><p>A quote.</p><!-- /wp:paragraph --></blockquote><!-- /wp:quote -->";
  // Eleven posts: enough for a second page of posts, and its pagination.
  let post;
  for (let i = 1; i <= 11; i++) post = cli("post", "create", `--post_title=Post ${i}`, "--post_status=publish", `--post_content=${content}`, "--porcelain");
  const page = cli("post", "create", "--post_type=page", "--post_title=About", "--post_status=publish", `--post_content=${content}`, "--porcelain");
  const pages = { home: "/", post: `/?p=${post}`, page: `/?page_id=${page}`, missing: "/?p=999999" };

  browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});

  for (const t of themes) {
    console.log(`\n${t.slug}`);
    cli("theme", "activate", t.slug);
    if (!t.block) {
      try { cli("menu", "delete", "Main"); } catch {}
      cli("menu", "create", "Main");
      cli("menu", "item", "add-custom", "Main", "Home", `${site}/`);
      cli("menu", "item", "add-post", "Main", page);
      cli("menu", "location", "assign", "Main", "primary");
    }

    // 3. The front end, at phone and desktop widths.
    for (const width of [375, 1280]) {
      const context = await browser.newContext({ viewport: { width, height: 900 } });
      const p = await context.newPage();
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      for (const [name, path] of Object.entries(pages)) {
        await p.goto(site + path);
        const r = await p.evaluate(() => {
          const main = document.querySelector("main");
          const navs = [...document.querySelectorAll("nav a[href], nav button")].filter((e) => e.offsetParent);
          return {
            css: !!document.querySelector('link[href*="kerf.css"]'),
            overflow: document.documentElement.scrollWidth - innerWidth,
            classes: document.querySelectorAll('[class*="k-"]').length,
            mainWidth: main && getComputedStyle(main).maxWidth,
            mainPad: main && getComputedStyle(main).paddingLeft,
            small: navs.filter((e) => e.getBoundingClientRect().height < 44).map((e) => `${e.textContent.trim() || e.getAttribute("aria-label")} ${Math.round(e.getBoundingClientRect().height)}px`),
            navs: navs.length,
            prose: document.querySelector(".k-prose")?.textContent.includes("written in the editor") ?? false,
          };
        });
        const at = `${width}px ${name}`;
        ok(r.css && r.classes > 5, `${at}: kerf.css and Kerf's classes`);
        ok(r.overflow <= 0, `${at}: no sideways scrolling${r.overflow > 0 ? ` (${r.overflow}px too wide)` : ""}`);
        ok(r.mainWidth === "1024px" && r.mainPad === "24px", `${at}: main is max 1024 pad-x 24 (${r.mainWidth}, ${r.mainPad})`);
        ok(r.navs > 0 && !r.small.length, `${at}: ${r.navs} nav links and buttons, all 44px tall${r.small.length ? ` (too small: ${r.small.join(", ")})` : ""}`);
        if (name === "post" || name === "page") ok(r.prose, `${at}: the editor's content is in prose`);
      }
      ok(!errors.length, `${width}px: no script errors${errors.length ? `: ${errors.join("; ")}` : ""}`);
      await context.close();
    }

    if (!t.block) continue;

    // 4. Block themes: WordPress's own parser and the Site Editor.
    const context = await browser.newContext({ viewport: { width: 1400, height: 900 } });
    const p = await context.newPage();
    await p.goto(`${site}/wp-login.php`);
    await p.fill("#user_login", "admin");
    await p.fill("#user_pass", "admin");
    await Promise.all([p.waitForNavigation(), p.click("#wp-submit")]);
    await p.goto(`${site}/wp-admin/post-new.php`);
    await p.waitForFunction(() => window.wp?.blocks?.getBlockTypes?.().length > 50, null, { timeout: 60000 });
    const built = join(root, t.dir, "wp-content/themes", t.slug);
    for (const folder of ["templates", "parts"]) {
      for (const file of readdirSync(join(built, folder))) {
        const invalid = await p.evaluate((src) => {
          const out = [];
          const walk = (blocks) =>
            blocks.forEach((b) => {
              if (b.isValid === false) out.push(b.name);
              walk(b.innerBlocks ?? []);
            });
          walk(wp.blocks.parse(src));
          return out;
        }, readFileSync(join(built, folder, file), "utf8"));
        ok(!invalid.length, `${folder}/${file}: valid blocks${invalid.length ? ` (invalid: ${invalid.join(", ")})` : ""}`);
      }
    }
    await p.goto(`${site}/wp-admin/site-editor.php?p=%2Fwp_template%2F${t.slug}%2F%2Findex&canvas=edit`);
    const canvas = await p.waitForSelector('iframe[name="editor-canvas"]', { timeout: 60000 }).then((f) => f.contentFrame());
    await canvas.waitForSelector("main", { timeout: 60000 });
    const editor = await canvas.evaluate(() => {
      const main = document.querySelector("main");
      return { padding: getComputedStyle(main).paddingLeft, invalid: document.body.innerText.includes("unexpected or invalid content") };
    });
    ok(editor.padding === "24px" && !editor.invalid, `Site Editor: the template shows with Kerf's styles (main padding ${editor.padding})`);
    await context.close();
  }
} finally {
  await browser?.close();
  if (process.env.KEEP) console.log(`\nWordPress is still running at ${site} (admin / admin)`);
  else down();
}

console.log(failures ? `\n✗ ${failures} failed` : "\n✓ all passed");
process.exit(failures ? 1 : 0);
