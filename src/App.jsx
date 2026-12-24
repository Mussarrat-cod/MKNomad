import { useEffect, useMemo, useState } from "react";
import { posts, SITE } from "./posts.js";

const TOPICS = ["all", "tech", "philosophy", "building", "life", "design"];

const fmt = (d) =>
  new Date(d + "T00:00:00").toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

const words = (p) =>
  p.body
    .map((b) =>
      typeof b === "string"
        ? b
        : b.h || b.alt || b.items?.join(" ") || ""
    )
    .join(" ")
    .split(/\s+/).length;

const readMin = (p) => Math.max(1, Math.round(words(p) / 200));

const toSubscribe = () =>
  document
    .getElementById("sub")
    ?.scrollIntoView({ behavior: "smooth", block: "center" });

function useHashRoute() {
  const get = () => window.location.hash.replace(/^#\/?/, "");
  const [route, setRoute] = useState(get);

  useEffect(() => {
    const on = () => {
      setRoute(get());
      window.scrollTo(0, 0);
    };

    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);

  return route;
}

const hash = (s) =>
  [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

// Cover image or theme-reactive geometric art
function Cover({ post, className = "" }) {
  if (post.cover) {
    return (
      <img
        className={"cover " + className}
        src={post.cover}
        alt={post.title || ""}
      />
    );
  }

  const h = hash(post.slug);
  const r = (n, m) => (h >> n) % m;

  return (
    <svg
      className={"cover " + className}
      viewBox="0 0 320 200"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <circle className="s1" cx={60 + r(1, 200)} cy={50 + r(3, 90)} r={52 + r(5, 30)} opacity=".92" />
      <circle className="s2" cx={80 + r(7, 170)} cy={80 + r(9, 80)} r={42 + r(11, 24)} opacity=".9" />
      <rect className="s3" y={136 + r(13, 28)} width="320" height="70" opacity=".9" />
      <rect
        x={32 + r(2, 140)}
        y={112 + r(4, 34)}
        width={120 + r(6, 80)}
        height="20"
        rx="10"
        fill="currentColor"
        opacity=".85"
      />
    </svg>
  );
}

const topicOf = (p) => p.tags[0];

function Meta({ p }) {
  return (
    <span className="meta">
      {SITE.author} in <b>{topicOf(p)}</b> · {fmt(p.date)} · {readMin(p)} min read
    </span>
  );
}

// Render inline Markdown: links, bold, italic, code and images
function renderInline(text) {
  const pattern =
    /(!?\[[^\]]*\]\([^)]+\)|\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`]+`)/g;

  return text.split(pattern).map((part, index) => {
    const image = part.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (image) {
      return (
        <img
          key={index}
          src={image[2]}
          alt={image[1]}
          className="inline-blog-image"
          loading="lazy"
        />
      );
    }

    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (link) {
      const external = /^https?:\/\//i.test(link[2]);
      return (
        <a
          key={index}
          href={link[2]}
          target={external ? "_blank" : undefined}
          rel={external ? "noopener noreferrer" : undefined}
        >
          {link[1]}
        </a>
      );
    }

    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }

    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return <em key={index}>{part.slice(1, -1)}</em>;
    }

    if (part.startsWith("`") && part.endsWith("`")) {
      return <code key={index}>{part.slice(1, -1)}</code>;
    }

    return part;
  });
}

const SUBSCRIBE_URL = (import.meta.env.VITE_SUBSCRIBE_URL || "").trim();

function Newsletter({ compact = false }) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("idle");
  const [message, setMessage] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    const cleaned = email.trim();
    if (!cleaned) return;

    if (!SUBSCRIBE_URL) {
      setStatus("error");
      setMessage("Newsletter endpoint is not configured yet.");
      return;
    }

    setStatus("submitting");
    setMessage("");

    try {
      const res = await fetch(SUBSCRIBE_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          email: cleaned,
          source: window.location.href,
        }),
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const data = await res.json();
      if (!data.ok) {
        throw new Error(data.message || "Subscription failed.");
      }

      setStatus("done");
      setMessage(
        data.status === "already_subscribed"
          ? "You're already on the list."
          : "Thanks. You're on the list — check your inbox."
      );
      setEmail("");
    } catch (err) {
      setStatus("error");
      setMessage(
        err?.message && !err.message.startsWith("HTTP")
          ? err.message
          : "Could not subscribe right now. Please try again."
      );
    }
  };

  return (
    <section className={"sign" + (compact ? " compact" : "")} id="sub">
      <h2>One note a week, no noise.</h2>
      <p>
        Technology, philosophy and the making of things, straight to your inbox.
      </p>

      {status === "done" ? (
        <p className="ok" role="status">
          {message}
        </p>
      ) : (
        <form className="sign-form" onSubmit={submit}>
          <input
            type="email"
            required
            placeholder="you@example.com"
            aria-label="Email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (status === "error") setStatus("idle");
            }}
            disabled={status === "submitting"}
          />
          <button
            className="btn"
            type="submit"
            disabled={status === "submitting"}
          >
            {status === "submitting" ? "Subscribing..." : "Subscribe"}
          </button>
          {status === "error" && message && (
            <p className="sign-error" role="alert">
              {message}
            </p>
          )}
        </form>
      )}
    </section>
  );
}

function Card({ p }) {
  return (
    <a className="card" href={"#/" + p.slug}>
      <Cover post={p} />
      <div className="card-body">
        <h3>{p.title}</h3>
        <p>{p.summary}</p>
        <Meta p={p} />
      </div>
    </a>
  );
}

function RowItem({ p }) {
  return (
    <a className="row" href={"#/" + p.slug}>
      {p.cover ? (
        <img className="row-thumb" src={p.cover} alt={p.title || ""} />
      ) : (
        <i aria-hidden="true" />
      )}
      <div>
        <h3>{p.title}</h3>
        <Meta p={p} />
      </div>
    </a>
  );
}

function Index({ topic, q }) {
  const filtering = topic !== "all" || q.trim();

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();

    return posts.filter(
      (p) =>
        (topic === "all" || p.tags.includes(topic)) &&
        (!s ||
          (p.title + " " + p.summary).toLowerCase().includes(s))
    );
  }, [topic, q]);

  const popular = posts
    .filter((p) => p.popular)
    .sort((a, b) => a.popular - b.popular);

  if (filtering) {
    return (
      <>
        <h2 className="filter-head">
          {q.trim() ? `Results for "${q.trim()}"` : topic}
        </h2>

        {shown.length === 0 ? (
          <p className="empty">
            No logs match. Try another topic or search.
          </p>
        ) : (
          <div className="grid">
            {shown.map((p) => (
              <Card key={p.slug} p={p} />
            ))}
          </div>
        )}

        <Newsletter />
      </>
    );
  }

  return (
    <>
      <section className="hero">
        <div className="hero-content">
          <h1>Notes on building things, and why.</h1>
          <p>
            Short, honest logs across technology, philosophy, design, and the
            making of things. New entries every week.
          </p>
          <div className="hero-actions">
            <a className="btn" href={"#/" + (posts[0]?.slug || "")}>
              Read the latest
            </a>
            <button
              type="button"
              className="btn ghost"
              onClick={toSubscribe}
            >
              Subscribe
            </button>
          </div>
        </div>
      </section>

      <h2 id="latest">Featured</h2>
      <div className="grid">
        {posts.slice(0, 3).map((p) => (
          <Card key={p.slug} p={p} />
        ))}
      </div>

      {posts.slice(3).map((p) => (
        <RowItem key={p.slug} p={p} />
      ))}

      {popular.length > 0 && (
        <>
          <h2>Popular</h2>
          <ol className="pop">
            {popular.map((p, i) => (
              <li key={p.slug}>
                <span className="num" aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <a href={"#/" + p.slug}>
                  <h3>{p.title}</h3>
                  <Meta p={p} />
                </a>
              </li>
            ))}
          </ol>
        </>
      )}

      <Newsletter />
    </>
  );
}

function Share({ title }) {
  const url = encodeURIComponent(window.location.href);
  const t = encodeURIComponent(title);

  const [copied, setCopied] = useState(false);

  const copy = () =>
    navigator.clipboard
      ?.writeText(window.location.href)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      });

  return (
    <div className="share">
      <p>Share this log</p>

      <div>
        <a
          href={`https://twitter.com/intent/tweet?text=${t}&url=${url}`}
          target="_blank"
          rel="noreferrer"
          aria-label="Share on X"
        >
          X
        </a>

        <a
          href={`https://www.linkedin.com/sharing/share-offsite/?url=${url}`}
          target="_blank"
          rel="noreferrer"
          aria-label="Share on LinkedIn"
        >
          in
        </a>

        <button type="button" onClick={copy} aria-label="Copy link">
          {copied ? "✓" : "↗"}
        </button>
      </div>
    </div>
  );
}

function Entry({ slug }) {
  const p = posts.find((x) => x.slug === slug);

  useEffect(() => {
    document.title = p ? `${p.title} · Nomad` : "Mussarrat K. · Nomad";
  }, [p]);

  if (!p) {
    return (
      <p className="empty">
        That log doesn&apos;t exist. <a href="#/">Back to all logs</a>
      </p>
    );
  }

  return (
    <>
      <Cover post={p} className="hero-cover" />

      <div className="entry-layout">
        <article className="entry">
          <span className="pill">{p.tags[0]}</span>

          <h1>{p.title}</h1>

          <div className="byline">
            <span className="avatar">{SITE.initial}</span>
            <span>By {SITE.author}</span>
            <span className="date">
              {fmt(p.date)} · {readMin(p)} min read
            </span>
          </div>

          <p className="lede">{p.summary}</p>
          <hr />

          {p.body.map((b, i) => {
            if (typeof b === "string") {
              return <p key={i}>{renderInline(b)}</p>;
            }

            if (b.type === "image") {
              return (
                <figure className="entry-image" key={i}>
                  <img src={b.src} alt={b.alt} loading="lazy" />
                  {b.alt && <figcaption>{b.alt}</figcaption>}
                </figure>
              );
            }

            if (b.type === "list") {
              const Tag = b.ordered ? "ol" : "ul";
              return (
                <Tag key={i}>
                  {b.items.map((item, j) => (
                    <li key={j}>{renderInline(item)}</li>
                  ))}
                </Tag>
              );
            }

            return <h2 key={i}>{b.h}</h2>;
          })}

          <a href="#/" className="back">
            ← All logs
          </a>
        </article>

        <div className="side">
          <Newsletter compact />
          <Share title={p.title} />
        </div>
      </div>
    </>
  );
}

export default function App() {
  const route = useHashRoute();

  const [topic, setTopic] = useState("all");
  const [q, setQ] = useState("");

  useEffect(() => {
    if (!route) {
      document.title = "Mussarrat K. · Nomad";
    }
  }, [route]);

  const goHome = () => {
    setTopic("all");
    setQ("");
  };

  return (
    <div className="wrap">
      <header>
        <a className="brand" href="#/" onClick={goHome}>
          {SITE.name}.<small>NOMAD</small>
        </a>

        <div className="tools">
          <input
            type="search"
            className="search-input"
            placeholder="Search"
            aria-label="Search logs"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              if (route) window.location.hash = "#/";
            }}
          />

          <button type="button" className="sub" onClick={toSubscribe}>
            Subscribe →
          </button>
        </div>
      </header>

      <nav aria-label="Sections">
        {TOPICS.map((t) => (
          <button
            key={t}
            type="button"
            aria-current={!route && topic === t ? "page" : undefined}
            onClick={() => {
              setTopic(t);
              setQ("");
              if (route) window.location.hash = "#/";
            }}
          >
            {t === "all" ? "HOME" : t.toUpperCase()}
          </button>
        ))}
      </nav>

      <main>
        {route ? <Entry slug={route} /> : <Index topic={topic} q={q} />}
      </main>

      <footer>
        <span>© 2026 {SITE.name}. · Nomad</span>
      </footer>
    </div>
  );
}
