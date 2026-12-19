export const unquote = (s) => s.trim().replace(/^(['"])(.*)\1$/, "$2");

/** Parse YAML-like frontmatter block and return { meta, content }. */
export function parseFrontmatter(raw) {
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

/** Normalize frontmatter metadata for a blog post; returns null for drafts. */
export function normalizePostMeta(slug, meta) {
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
  };

  if (meta.popular !== undefined && meta.popular !== "") {
    post.popular = Number(meta.popular);
  }

  return post;
}

export function sortPostsNewestFirst(list) {
  return [...list].sort(
    (a, b) =>
      (b.date || "").localeCompare(a.date || "") ||
      a.slug.localeCompare(b.slug)
  );
}
