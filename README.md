# Parameter Count

A fast static blog for AI writing. Every post is its own page with a clean URL, a sitemap, an RSS feed and structured data, so search engines can index it.

## Setup (once)

1. Install Node.js 18 or newer.
2. In this folder run `npm install`.
3. Preview: `npm run build`, then `npx serve dist`.

## Write a post

```
npm run new -- "My post title"
```

This creates `posts/my-post-title.md`. Fill in the header (title, date, tags, excerpt), write in Markdown, and change `draft: true` to `draft: false` when it is ready. Posts with `draft: true` are never published.

## Before you launch

Open `site.config.json` and check each field:

- `siteUrl`: your real address, with no trailing slash (for example `https://parameter-count.vercel.app`). The sitemap, RSS feed and canonical links all use it. You can also set it at build time with a `SITE_URL` environment variable, which takes priority.
- `basePath`: leave empty unless the site lives under a sub-path (see GitHub Pages below).
- `author`, `name`, `tagline`, `description`: already filled in, change as you like.
- `newsletterUrl`: paste a signup link from Buttondown, Substack or similar. Until then the footer points readers to the RSS feed.

Also edit `content/about.md` to add contact links and anything else about you.

## Put it on GitHub

```
git init
git add .
git commit -m "Initial blog"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/parameter-count.git
git push -u origin main
```

(Create the empty repository on github.com first.)

## Deploy on Vercel (simplest)

1. Sign up at vercel.com with GitHub and import the repository.
2. Framework Preset: Other. Build Command: `npm run build`. Output Directory: `dist`.
3. Deploy, then set `siteUrl` to the address Vercel gives you and push again.

## Deploy on GitHub Pages

A ready-made workflow is in `.github/workflows/deploy.yml`.

1. In `site.config.json` set `siteUrl` to `https://YOUR-USERNAME.github.io` and `basePath` to `/parameter-count` (your repository name). If the repository is named `YOUR-USERNAME.github.io`, leave `basePath` empty.
2. On GitHub: Settings, Pages, Source: GitHub Actions.
3. Push to `main`. The Actions tab shows the deploy.

## After the first deploy

1. Open the live site and check the home page, a post, the search box, `/rss.xml` and `/sitemap.xml`. They should show your real address, not `example.com`.
2. Create a free Google Search Console account, add the site, and submit `https://your-address/sitemap.xml`.
3. Use "URL inspection" on your first post and request indexing.

## Custom domain later

Add the domain in your host's dashboard, follow its DNS instructions, then change `siteUrl` to the new address, clear `basePath` if you set one, and push.

## Write in the browser (no terminal)

After deploying, open `/admin/` on your site (for example `https://parameter-count.vercel.app/admin/`) and sign in with a GitHub personal access token:

1. GitHub: Settings, Developer settings, Personal access tokens, Fine-grained tokens, Generate new token.
2. Repository access: only `parameter-count`. Permissions: Contents set to Read and write.
3. Paste the token on the `/admin/` sign-in screen.

Click **New Post**, fill in the title, date, tags and summary, write the body, and turn **Draft** off when it is ready. **Save** commits the post to GitHub and Vercel publishes it in about a minute. Treat the token like a password. The editor settings live in `static/admin/config.yml`; if you rename the repository, update `repo` there.

## Folders

- `posts/` your articles in Markdown
- `content/about.md` the About page
- `assets/` styles and the small script for theme and search
- `static/` copied to the site root as is: favicon, social image, the `admin/` editor, and anything else you add (for example a `CNAME` file)
- `tools/make-images.py` regenerates the social image and touch icon (needs Python with Playwright)
- `dist/` generated output; do not edit by hand
