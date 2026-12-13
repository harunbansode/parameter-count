import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Marked } from "marked";
import { markedHighlight } from "marked-highlight";
import hljs from "highlight.js";
import YAML from "yaml";

const root = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(root, "dist");
const cfg = JSON.parse(fs.readFileSync(path.join(root, "site.config.json"), "utf8"));
const base = (cfg.basePath || "").replace(/\/$/, "");
const siteUrl = (process.env.SITE_URL || cfg.siteUrl).replace(/\/$/, "");
const u = (p) => base + p; // site-relative URL
const abs = (p) => siteUrl + base + p; // absolute URL

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const slugify = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const fmtDate = (iso) => new Date(iso + "T12:00:00Z").toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" });
const jsonLd = (o) => JSON.stringify(o).replace(/</g, "\\u003c");

/* ---------- markdown ---------- */
const marked = new Marked(
  markedHighlight({
    langPrefix: "hljs language-",
    highlight(code, lang) {
      const language = hljs.getLanguage(lang) ? lang : "plaintext";
      return hljs.highlight(code, { language }).value;
    },
  })
);
marked.use({
  renderer: {
    heading(text, level, raw) {
      const id = slugify(raw);
      return `<h${level} id="${id}">${text}</h${level}>\n`;
    },
  },
});

// Simple "key: value" reader, used when the header is not strict YAML
// (for example a title that contains a colon and is not in quotes).
function simpleMeta(text) {
  const meta = {};
  for (const line of text.split("\n")) {
    if (!line.trim()) continue;
    const i = line.indexOf(":");
    if (i < 0) continue;
    const key = line.slice(0, i).trim();
    const val = line.slice(i + 1).trim();
    if (val.startsWith("[") && val.endsWith("]")) meta[key] = val.slice(1, -1).split(",").map((s) => s.trim()).filter(Boolean);
    else meta[key] = val.replace(/^["']|["']$/g, "");
  }
  return meta;
}

function parseFile(src, file) {
  src = src.replace(/\r\n/g, "\n");
  const m = src.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) throw new Error(`${file}: missing front matter (--- block at the top)`);
  let raw;
  try {
    raw = YAML.parse(m[1]);
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("not a mapping");
  } catch (e) {
    raw = simpleMeta(m[1]);
  }
  const meta = {};
  for (const [k, v] of Object.entries(raw)) {
    if (k === "tags") {
      const list = Array.isArray(v) ? v : String(v ?? "").split(",");
      meta.tags = list.map((s) => String(s).trim().toLowerCase()).filter(Boolean);
    } else if (k === "draft") {
      meta.draft = v === true || String(v).trim().toLowerCase() === "true" ? "true" : "false";
    } else if (v instanceof Date) {
      meta[k] = v.toISOString().slice(0, 10);
    } else {
      meta[k] = v == null ? "" : String(v);
    }
  }
  if (meta.date) meta.date = meta.date.slice(0, 10);
  if (meta.updated) meta.updated = meta.updated.slice(0, 10);
  return { meta, body: m[2] };
}

/* ---------- load posts ---------- */
const postsDir = path.join(root, "posts");
const posts = [];
for (const f of fs.readdirSync(postsDir).filter((x) => x.endsWith(".md"))) {
  const { meta, body } = parseFile(fs.readFileSync(path.join(postsDir, f), "utf8"), f);
  if (meta.draft === "true") continue;
  if (!meta.title || !meta.date) throw new Error(`${f}: needs title and date in the front matter`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(meta.date)) throw new Error(`${f}: date must look like 2026-12-31`);
  const slug = f.replace(/\.md$/, "");
  const words = body.trim().split(/\s+/).length;
  posts.push({ slug, title: meta.title, date: meta.date, updated: meta.updated || meta.date, excerpt: meta.excerpt || "", tags: meta.tags || [], body, html: marked.parse(body), mins: Math.max(1, Math.ceil(words / 220)) });
}
posts.sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));

/* ---------- layout ---------- */
const themeInit = `try{var t=localStorage.getItem("pc-theme");if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t)}catch(e){}`;

function layout({ title, desc, path: p, type = "website", ld, main, search = false, robots }) {
  const fullTitle = title === cfg.name ? title : `${title} | ${cfg.name}`;
  return `<!doctype html>
<html lang="${esc(cfg.language)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(abs(p))}">
${robots ? `<meta name="robots" content="${robots}">\n` : ""}<meta property="og:site_name" content="${esc(cfg.name)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="${type}">
<meta property="og:url" content="${esc(abs(p))}">
<meta property="og:image" content="${esc(abs("/og.png"))}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${esc(abs("/og.png"))}">
<meta name="theme-color" content="#0A0E19">
<meta name="google-site-verification" content="hf2TcV96O7rGlqJBdnheFS1ohaK6Cfr5xp9TSbVKEU8">
<link rel="icon" href="${u("/favicon.svg")}" type="image/svg+xml">
<link rel="apple-touch-icon" href="${u("/apple-touch-icon.png")}">
<link rel="alternate" type="application/rss+xml" title="${esc(cfg.name)}" href="${u("/rss.xml")}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&family=Sora:wght@500;700;800&display=swap">
<link rel="stylesheet" href="${u("/assets/style.css")}">
<script>${themeInit}</script>
${ld ? `<script type="application/ld+json">${jsonLd(ld)}</script>\n` : ""}</head>
<body>
<header class="site-head">
  <div class="head-in">
    <a class="brand" href="${u("/")}" aria-label="${esc(cfg.name)}, home">
      <svg viewBox="0 0 22 22" aria-hidden="true"><g fill="var(--accent)"><rect x="1" y="1" width="6" height="6"/><rect x="8" y="1" width="6" height="6" opacity=".45"/><rect x="15" y="1" width="6" height="6" opacity=".2"/><rect x="1" y="8" width="6" height="6" opacity=".45"/><rect x="8" y="8" width="6" height="6"/><rect x="15" y="8" width="6" height="6" opacity=".45"/><rect x="1" y="15" width="6" height="6" opacity=".2"/><rect x="8" y="15" width="6" height="6" opacity=".45"/><rect x="15" y="15" width="6" height="6"/></g></svg>
      ${esc(cfg.name)}
    </a>
    <nav class="nav" aria-label="Main"><a href="${u("/")}">Posts</a><a href="${u("/about/")}">About</a><a href="${u("/rss.xml")}">RSS</a></nav>
    ${search ? `<div class="search"><input id="q" type="search" placeholder="Search posts" aria-label="Search posts" autocomplete="off"></div>` : ""}
    <button type="button" id="theme-btn" class="btn icon-btn" aria-label="Switch between dark and light theme">Theme</button>
  </div>
</header>
<main class="wrap">
${main}
</main>
<footer class="wrap">
  <section class="news" aria-labelledby="news-h">
    <div><h2 id="news-h">Get new posts by email</h2><p>One email when a post goes up. No digests, no tracking.</p></div>
    <div>${cfg.newsletterUrl ? `<a class="btn btn-primary" href="${esc(cfg.newsletterUrl)}" rel="noopener">Subscribe</a>` : `<p class="msg">Or follow along with the <a href="${u("/rss.xml")}">RSS feed</a>.</p>`}</div>
  </section>
  <div class="foot"><span>${esc(cfg.name)}</span><span>© ${new Date().getFullYear()} ${esc(cfg.author)}</span></div>
</footer>
<script src="${u("/assets/site.js")}" defer></script>
</body>
</html>
`;
}

const tagPills = (tags) => tags.map((t) => `<a class="pill" href="${u("/tags/" + slugify(t) + "/")}">${esc(t)}</a>`).join("");
const metaLine = (p) => `<p class="meta"><time datetime="${p.date}">${fmtDate(p.date)}</time><span>${p.mins} min read</span></p>`;
const card = (p) => `<article class="card" data-search="${esc((p.title + " " + p.excerpt + " " + p.tags.join(" ")).toLowerCase())}">
  ${metaLine(p)}
  <h3><a class="card-link" href="${u("/posts/" + p.slug + "/")}">${esc(p.title)}</a></h3>
  ${p.excerpt ? `<p>${esc(p.excerpt)}</p>` : ""}
  <div class="tags">${tagPills(p.tags)}</div>
</article>`;

/* ---------- output helpers ---------- */
function write(rel, content) {
  const file = path.join(dist, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}
fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });
fs.cpSync(path.join(root, "assets"), path.join(dist, "assets"), { recursive: true });
if (fs.existsSync(path.join(root, "static"))) fs.cpSync(path.join(root, "static"), dist, { recursive: true });

/* ---------- tags ---------- */
const tagMap = new Map();
for (const p of posts) for (const t of p.tags) {
  const k = slugify(t);
  if (!tagMap.has(k)) tagMap.set(k, { name: t, posts: [] });
  tagMap.get(k).posts.push(p);
}
const tagList = [...tagMap.entries()].sort((a, b) => b[1].posts.length - a[1].posts.length || a[0].localeCompare(b[0]));

/* ---------- home ---------- */
const featured = posts[0];
const homeMain = `<section class="hero">
  <p class="eyebrow"><b>$</b> parameter-count --latest<span class="cursor" aria-hidden="true"></span></p>
  <h1 class="hero-title">${esc(cfg.tagline)}</h1>
  <p class="hero-sub">${esc(cfg.description)} Each post picks one idea and works it through with code and numbers.</p>
  ${featured ? `<a class="featured" href="${u("/posts/" + featured.slug + "/")}"><p class="meta"><span class="pill live">Latest</span><time datetime="${featured.date}">${fmtDate(featured.date)}</time><span>${featured.mins} min read</span></p><h2>${esc(featured.title)}</h2>${featured.excerpt ? `<p class="ex">${esc(featured.excerpt)}</p>` : ""}</a>` : ""}
</section>
<section aria-label="All posts">
  ${tagList.length ? `<div class="toolbar" aria-label="Topics"><span class="section-label inline">Topics</span>${tagList.map(([k, t]) => `<a class="chip" href="${u("/tags/" + k + "/")}">${esc(t.name)}</a>`).join("")}</div>` : ""}
  <h2 class="section-label" id="count-label">All posts</h2>
  <div class="grid" id="grid">${posts.map(card).join("\n")}</div>
  <div class="empty" id="no-match" hidden><h3>Nothing matches</h3><p>Try a different search term.</p></div>
  ${posts.length ? "" : `<div class="empty"><h3>No posts yet</h3><p>Add a Markdown file to the posts folder and run the build.</p></div>`}
</section>`;
write("index.html", layout({ title: cfg.name, desc: cfg.description, path: "/", main: homeMain, search: true, ld: { "@context": "https://schema.org", "@type": "Blog", name: cfg.name, description: cfg.description, url: abs("/"), inLanguage: cfg.language } }));

/* ---------- posts ---------- */
posts.forEach((p, i) => {
  const newer = posts[i - 1], older = posts[i + 1];
  const main = `<article class="post">
  <a class="back" href="${u("/")}">← All posts</a>
  <header class="post-head">
    ${metaLine(p)}
    <h1>${esc(p.title)}</h1>
    ${p.excerpt ? `<p class="lede">${esc(p.excerpt)}</p>` : ""}
    <div class="tags">${tagPills(p.tags)}</div>
  </header>
  <div class="prose">${p.html}</div>
  <nav class="pager" aria-label="More posts">
    ${older ? `<a href="${u("/posts/" + older.slug + "/")}"><span class="meta">Older</span><b>${esc(older.title)}</b></a>` : "<span></span>"}
    ${newer ? `<a href="${u("/posts/" + newer.slug + "/")}" class="right"><span class="meta">Newer</span><b>${esc(newer.title)}</b></a>` : "<span></span>"}
  </nav>
</article>`;
  write(`posts/${p.slug}/index.html`, layout({
    title: p.title, desc: p.excerpt || cfg.description, path: `/posts/${p.slug}/`, type: "article", main,
    ld: { "@context": "https://schema.org", "@type": "BlogPosting", headline: p.title, description: p.excerpt, datePublished: p.date, dateModified: p.updated, keywords: p.tags.join(", "), mainEntityOfPage: abs(`/posts/${p.slug}/`), author: { "@type": "Person", name: cfg.author }, publisher: { "@type": "Organization", name: cfg.name } },
  }));
});

/* ---------- tag pages ---------- */
for (const [k, t] of tagList) {
  const main = `<section class="dash"><a class="back" href="${u("/")}">← All posts</a><h1 class="page-title">${esc(t.name)}</h1><p class="lede">${t.posts.length} ${t.posts.length === 1 ? "post" : "posts"} tagged ${esc(t.name)}.</p><div class="grid">${t.posts.map(card).join("\n")}</div></section>`;
  write(`tags/${k}/index.html`, layout({ title: `Posts tagged ${t.name}`, desc: `All ${cfg.name} posts about ${t.name}.`, path: `/tags/${k}/`, main }));
}

/* ---------- about ---------- */
const aboutSrc = fs.readFileSync(path.join(root, "content", "about.md"), "utf8");
const about = parseFile(aboutSrc, "content/about.md");
write("about/index.html", layout({
  title: cfg.aboutTitle, desc: about.meta.excerpt || cfg.description, path: "/about/",
  main: `<article class="post"><a class="back" href="${u("/")}">← All posts</a><header class="post-head"><h1>${esc(about.meta.title || cfg.aboutTitle)}</h1></header><div class="prose">${marked.parse(about.body)}</div></article>`,
}));

/* ---------- 404 ---------- */
write("404.html", layout({ title: "Page not found", desc: "This page does not exist.", path: "/404.html", robots: "noindex", main: `<section class="dash"><div class="empty"><h3>Page not found</h3><p>The link may be old or mistyped.</p><a class="btn btn-primary" href="${u("/")}">Back to all posts</a></div></section>` }));

/* ---------- rss, sitemap, robots ---------- */
const rssItems = posts.slice(0, 30).map((p) => `    <item>
      <title>${esc(p.title)}</title>
      <link>${esc(abs("/posts/" + p.slug + "/"))}</link>
      <guid isPermaLink="true">${esc(abs("/posts/" + p.slug + "/"))}</guid>
      <pubDate>${new Date(p.date + "T12:00:00Z").toUTCString()}</pubDate>
      <description>${esc(p.excerpt)}</description>
${p.tags.map((t) => `      <category>${esc(t)}</category>`).join("\n")}
    </item>`).join("\n");
write("rss.xml", `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${esc(cfg.name)}</title>
    <link>${esc(abs("/"))}</link>
    <description>${esc(cfg.description)}</description>
    <language>${esc(cfg.language)}</language>
    <atom:link href="${esc(abs("/rss.xml"))}" rel="self" type="application/rss+xml"/>
${rssItems}
  </channel>
</rss>
`);

const urls = [
  { loc: abs("/"), lastmod: posts[0]?.updated },
  { loc: abs("/about/") },
  ...posts.map((p) => ({ loc: abs(`/posts/${p.slug}/`), lastmod: p.updated })),
  ...tagList.map(([k, t]) => ({ loc: abs(`/tags/${k}/`), lastmod: t.posts[0].updated })),
];
write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((x) => `  <url><loc>${esc(x.loc)}</loc>${x.lastmod ? `<lastmod>${x.lastmod}</lastmod>` : ""}</url>`).join("\n")}
</urlset>
`);
write("robots.txt", `User-agent: *\nAllow: /\nDisallow: /admin/\n\nSitemap: ${abs("/sitemap.xml")}\n`);

console.log(`Built ${posts.length} posts, ${tagList.length} tag pages into dist/`);
if (siteUrl === "https://example.com") console.log("Reminder: set siteUrl in site.config.json to your real address before deploying.");
