import fs from "node:fs";
import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import {
  normalizePostMeta,
  parseFrontmatter,
  sortPostsNewestFirst,
} from "./src/frontmatter.js";

function buildPostsFeed(blogsDir) {
  if (!fs.existsSync(blogsDir)) return JSON.stringify({ posts: [] }, null, 2);

  const items = [];
  for (const file of fs.readdirSync(blogsDir)) {
    if (!file.endsWith(".md") || file.startsWith("_")) continue;

    const slug = file.replace(/\.md$/, "");
    const raw = fs.readFileSync(path.join(blogsDir, file), "utf8");
    const { meta } = parseFrontmatter(raw);
    const post = normalizePostMeta(slug, meta);
    if (post) {
      items.push({
        slug: post.slug,
        title: post.title,
        date: post.date,
        summary: post.summary,
        tags: post.tags,
      });
    }
  }

  return JSON.stringify(
    {
      site: "Mussarrat K. · Nomad",
      generatedAt: new Date().toISOString(),
      posts: sortPostsNewestFirst(items),
    },
    null,
    2
  );
}

function postsFeedPlugin() {
  const blogsDir = path.resolve("src/blogs");

  return {
    name: "nomad-posts-feed",
    configureServer(server) {
      server.middlewares.use("/posts.json", (_req, res) => {
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.end(buildPostsFeed(blogsDir));
      });
    },
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: "posts.json",
        source: buildPostsFeed(blogsDir),
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), postsFeedPlugin()],
});
