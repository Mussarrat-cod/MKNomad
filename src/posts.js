
export const SITE = {
  name: "Mussarrat K",
  initial: "MK",
  author: "Mussarrat K",
};

// Add new blog posts as .md (or .js) files inside src/blogs/.
// Files starting with "_" or with draft: true are ignored.

const unquote = (s) => s.trim().replace(/^(['"])(.*)\1$/, "$2");

function parseFrontmatter(raw) {
  const text = raw.replace(/\r\n/g, "\n");
  const match = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);

  if (!match) return { meta: {}, content: text };

  const meta = {};
  let listKey = null;

  for (const line of match[1].split("\n")) {
    const item = line.match(/^\s*-\s+(.+)$/);

    if (item && listKey) {
      meta[listKey].push(unquote(item[1]));
      continue;
    }

    const kv = line.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
    if (!kv) continue;

    const [, key, rawVal] = kv;
    const val = rawVal.trim();

    if (!val) {
      meta[key] = [];
      listKey = key;
    } else if (val.startsWith("[") && val.endsWith("]")) {
      meta[key] = val
        .slice(1, -1)
        .split(",")
        .map(unquote)
        .filter(Boolean);
      listKey = null;
    } else {
      meta[key] = unquote(val);
      listKey = null;
    }
  }

  return { meta, content: match[2] };
}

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

    para.push(trimmed);
  }

  flush();
  return blocks;
}

function parseMarkdownPost(slug, raw) {
  const { meta, content } = parseFrontmatter(raw);

  if (meta.draft === "true" || meta.draft === true) {
    return null;
  }

  const tags = Array.isArray(meta.tags)
    ? meta.tags
    : typeof meta.tags === "string" && meta.tags
      ? meta.tags.split(",").map(unquote).filter(Boolean)
      : ["tech"];

  const post = {
    slug: meta.slug || slug,
    date: meta.date || "2026-01-01",
    tags,
    cover: meta.cover || "",
    title: meta.title || slug,
    summary: meta.summary || "",
    body: parseBody(content),
  };

  if (meta.popular !== undefined && meta.popular !== "") {
    post.popular = Number(meta.popular);
  }

  return post;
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

export const posts = loaded.sort(
  (a, b) =>
    (b.date || "").localeCompare(a.date || "") ||
    a.slug.localeCompare(b.slug)
);
