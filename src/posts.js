import {
  normalizePostMeta,
  parseFrontmatter,
  sortPostsNewestFirst,
} from "./frontmatter.js";

export const SITE = {
  name: "Mussarrat K",
  initial: "MK",
  author: "Mussarrat K",
};

// Add new blog posts as .md (or .js) files inside src/blogs/.
// Files starting with "_" or with draft: true are ignored.

function parseBody(content) {
  const blocks = [];
  let para = [];

  const flush = () => {
    if (para.length) {
      blocks.push(para.join(" "));
      para = [];
    }
  };

  for (const line of content.split("\n")) {
    const trimmed = line.trim();

    if (!trimmed) {
      flush();
      continue;
    }

    // Headings
    const heading = trimmed.match(/^#{1,6}\s+(.+)$/);

    if (heading) {
      flush();
      blocks.push({ h: heading[1].trim() });
      continue;
    }

    // Standalone images
    const image = trimmed.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);

    if (image) {
      flush();
      blocks.push({
        type: "image",
        alt: image[1],
        src: image[2],
      });
      continue;
    }

    // Bullet or numbered lists
    const ul = trimmed.match(/^[-*]\s+(.+)$/);
    const ol = trimmed.match(/^\d+\.\s+(.+)$/);

    if (ul || ol) {
      flush();
      const ordered = Boolean(ol);
      const item = (ol ? ol[1] : ul[1]).trim();
      const prev = blocks[blocks.length - 1];

      if (prev?.type === "list" && prev.ordered === ordered) {
        prev.items.push(item);
      } else {
        blocks.push({ type: "list", ordered, items: [item] });
      }
      continue;
    }

    para.push(trimmed);
  }

  flush();
  return blocks;
}

function parseMarkdownPost(slug, raw) {
  const { meta, content } = parseFrontmatter(raw);
  const normalized = normalizePostMeta(slug, meta);
  if (!normalized) return null;

  return {
    ...normalized,
    body: parseBody(content),
  };
}

const mdFiles = import.meta.glob("./blogs/*.md", {
  eager: true,
  query: "?raw",
  import: "default",
});

const jsFiles = import.meta.glob("./blogs/*.js", {
  eager: true,
  import: "default",
});

const loaded = [];

for (const [path, raw] of Object.entries(mdFiles)) {
  const name = path.split("/").pop().replace(/\.md$/, "");

  if (name.startsWith("_")) continue;

  const post = parseMarkdownPost(name, raw);

  if (post) loaded.push(post);
}

for (const [path, mod] of Object.entries(jsFiles)) {
  const name = path.split("/").pop().replace(/\.js$/, "");

  if (name.startsWith("_") || !mod || mod.draft) continue;

  loaded.push({
    slug: name,
    cover: "",
    tags: ["tech"],
    ...mod,
  });
}

export const posts = sortPostsNewestFirst(loaded);
