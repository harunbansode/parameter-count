// Usage: npm run new -- "My post title"
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const title = process.argv.slice(2).join(" ").trim();
if (!title) {
  console.error('Give the post a title: npm run new -- "My post title"');
  process.exit(1);
}
const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 70);
const file = path.join(root, "posts", slug + ".md");
if (fs.existsSync(file)) {
  console.error("That post already exists: " + file);
  process.exit(1);
}
const today = new Date().toISOString().slice(0, 10);
fs.writeFileSync(file, `---
title: ${title}
date: ${today}
tags: [llm]
excerpt: One or two sentences that appear on the home page and in search results.
draft: true
---

Write your post here in Markdown. Set draft: false when it is ready to publish.
`);
console.log("Created " + file);
