
import { Fragment, useEffect, useMemo, useState } from "react";
import { posts, SITE } from "./posts.js";
import NomadLogo from "./NomadLogo.jsx";

const TOPICS = ["all", "tech", "philosophy", "building", "life", "design"];

const fmt = (d) =>
  new Date(d + "T00:00:00").toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

const words = (p) =>
  p.body
    .map((b) => (typeof b === "string" ? b : b.h || b.alt || ""))
    .join(" ")
    .split(/\s+/).length;

const readMin = (p) => Math.max(1, Math.round(words(p) / 200));

const toSubscribe = () =>
  document
    .getElementById("subscribe")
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

const PAL = {
  tech: ["#cfdcff", "#6f8fff", "#1f3fbf"],
  philosophy: ["#ffeab8", "#f2b544", "#9a5b00"],
  building: ["#d3ecdc", "#58b27a", "#1d6a43"],
  life: ["#ffd9e2", "#f07a9a", "#a3274a"],
  design: ["#e6d9ff", "#a07cf0", "#4c2a9e"],
};

const hash = (s) =>
  [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

// Cover image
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

  const [a, b, c] = PAL[post.tags[0]] || PAL.tech;
  const h = hash(post.slug);
  const r = (n, m) => (h >> n) % m;

  return (
    <svg
      className={"cover " + className}
      viewBox="0 0 400 300"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <rect width="400" height="300" fill={a} />
      <circle
        cx={60 + r(1, 280)}
        cy={60 + r(3, 160)}
        r={70 + r(5, 50)}
        fill={b}
      />
      <rect
        x={r(7, 200)}
        y={150 + r(9, 80)}
        width={180 + r(11, 120)}
        height="26"
        rx="13"
        fill={c}
        opacity=".85"
      />
      <circle
        cx={40 + r(13, 320)}
        cy={40 + r(2, 200)}
        r={18 + r(4, 20)}
        fill={c}
        opacity=".9"
      />
      <path
        d={`M0 ${240 + r(6, 40)} Q 120 ${
          180 + r(8, 40)
        } 240 ${250 + r(10, 30)} T 400 ${
          220 + r(12, 40)
        } V300 H0Z`}
        fill={b}
        opacity=".55"
      />
    </svg>
  );
}

const topicOf = (p) => p.tags[0];

function Meta({ p }) {
  return (
    <div className="meta">
      <span>
        {SITE.author} in <b>{topicOf(p)}</b>
      </span>
      <span>
        {fmt(p.date)} · {readMin(p)} min read
      </span>
    </div>
  );
}

// Render inline Markdown: links, bold, code and images
function renderInline(text) {
  const pattern =
    /(!?\[[^\]]*\]\([^)]+\)|\*\*[^*]+\*\*|`[^`]+`)/g;

  return text.split(pattern).map((part, index) => {
    // Inline images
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

    // Hyperlinks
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

    // Bold
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }

    // Inline code
    if (part.startsWith("`") && part.endsWith("`")) {
      return <code key={index}>{part.slice(1, -1)}</code>;
    }

    return part;
  });
}

function Newsletter({ wide }) {
  const [done, setDone] = useState(false);

  // Replace with a real email service when ready.
  const submit = (e) => {
    e.preventDefault();
    setDone(true);
  };

  return (
    <aside className={"news" + (wide ? " wide" : "")} id="subscribe">
      <div>
        <h3>Get new logs by email</h3>
        <p>One short note when something new is published. No spam.</p>
      </div>

      {done ? (
        <p className="ok">Thanks. You're on the list.</p>
      ) : (
        <form onSubmit={submit}>
          <input
            type="email"
            required
            placeholder="Email"
            aria-label="Email"
          />
          <button className="dark" type="submit">
            Subscribe <span aria-hidden="true">→</span>
          </button>
        </form>
      )}
    </aside>
  );
}

function SectionHead({ children }) {
  return <h2 className="sec">{children}</h2>;
}

function Big({ p }) {
  return (
    <a className="big" href={"#/" + p.slug}>
      <Cover post={p} />
      <h3>{p.title}</h3>
      <p className="sum">{p.summary}</p>
      <Meta p={p} />
    </a>
  );
}

function Row({ p, thumb = true }) {
  return (
    <a className="rowcard" href={"#/" + p.slug}>
      {thumb && <Cover post={p} className="thumb" />}
      <div>
        <h3>{p.title}</h3>
        <Meta p={p} />
      </div>
    </a>
  );
}

function Card({ p }) {
  return (
    <a className="card" href={"#/" + p.slug}>
      <Cover post={p} />
      <h3>{p.title}</h3>
      <p className="sum">{p.summary}</p>
      <Meta p={p} />
    </a>
  );
}

function Index({ topic, setTopic, q, setQ }) {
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

  return (
    <>
      <nav className="topics" aria-label="Topics">
        {TOPICS.map((t) => (
          <button
            key={t}
            aria-current={topic === t}
            onClick={() => {
              setTopic(t);
              setQ("");
            }}
          >
            {t === "all" ? "Home" : t}
          </button>
        ))}
      </nav>

      {filtering ? (
        <section className="block">
          <SectionHead>
            {q.trim() ? `Results for "${q.trim()}"` : topic}
          </SectionHead>

          {shown.length === 0 && (
            <p className="empty">
              No logs match. Try another topic or search.
            </p>
          )}

          <div className="grid3">
            {shown.map((p) => (
              <Card key={p.slug} p={p} />
            ))}
          </div>
        </section>
      ) : (
        <>
          <section className="banner">
            <div>
              <h1>Notes on building things, and why.</h1>
              <p>
                Short, honest logs across technology, philosophy,
                design, and the making of things. New entries every week.
              </p>

              <div className="btns">
                <a className="btn dark" href={"#/" + posts[0]?.slug}>
                  Read the latest
                </a>
                <button className="btn ghost" onClick={toSubscribe}>
                  Subscribe
                </button>
              </div>
            </div>

            <svg
              viewBox="0 0 420 280"
              aria-hidden="true"
              className="art"
            >
              <circle cx="300" cy="120" r="96" fill="#ffe03d" />
              <circle cx="120" cy="190" r="62" fill="#6f8fff" />
              <rect
                x="170"
                y="150"
                width="210"
                height="34"
                rx="17"
                fill="#141414"
              />
              <circle cx="360" cy="220" r="26" fill="#f07a9a" />
              <path
                d="M20 250 Q 110 190 200 240 T 400 230"
                stroke="#141414"
                strokeWidth="4"
                fill="none"
              />
              <circle cx="80" cy="70" r="14" fill="#58b27a" />
            </svg>
          </section>

          <section className="block">
            <SectionHead>Featured</SectionHead>

            <div className="feat">
              {posts[0] && <Big p={posts[0]} />}

              <div className="stack">
                {posts.slice(1, 3).map((p) => (
                  <Row key={p.slug} p={p} />
                ))}
              </div>

              <div className="stack small">
                {posts.slice(3, 6).map((p) => (
                  <Row key={p.slug} p={p} />
                ))}
              </div>
            </div>
          </section>

          <section className="block two">
            <div>
              <SectionHead>Latest</SectionHead>

              <div className="grid2">
                {posts.slice(0, 6).map((p) => (
                  <Card key={p.slug} p={p} />
                ))}
              </div>
            </div>

            <div>
              <SectionHead>Popular</SectionHead>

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
            </div>
          </section>

          <Newsletter wide />
        </>
      )}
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

        <button onClick={copy} aria-label="Copy link">
          {copied ? "✓" : "↗"}
        </button>
      </div>
    </div>
  );
}

function Entry({ slug }) {
  const p = posts.find((x) => x.slug === slug);

  useEffect(() => {
    document.title = p ? p.title : "Logs";
  }, [p]);

  if (!p) {
    return (
      <p className="empty">
        That log doesn't exist. <a href="#/">Back to all logs</a>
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
            // Paragraphs with inline Markdown
            if (typeof b === "string") {
              return <p key={i}>{renderInline(b)}</p>;
            }

            // Standalone images with captions
            if (b.type === "image") {
              return (
                <figure className="entry-image" key={i}>
                  <img
                    src={b.src}
                    alt={b.alt}
                    loading="lazy"
                  />
                  {b.alt && <figcaption>{b.alt}</figcaption>}
                </figure>
              );
            }

            // Headings
            return <h2 key={i}>{b.h}</h2>;
          })}

          <a href="#/" className="back">
            ← All logs
          </a>
        </article>

        <div className="side">
          <Newsletter />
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

  const goHome = () => {
    setTopic("all");
    setQ("");
  };

  return (
    <div className="page">
      <header className="top">
        <div className="brand">
          <a href="#/" className="logo" onClick={goHome}>
            {SITE.name}.
          </a>

          <span className="brand-sep" aria-hidden="true" />

          <a
            href="#/"
            className="nomad-mark"
            onClick={goHome}
            aria-label="Nomad"
          >
            <NomadLogo alt="" />
          </a>
        </div>

        <div className="tools">
          <input
            type="search"
            placeholder="Search"
            aria-label="Search logs"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              if (route) window.location.hash = "#/";
            }}
          />

          <button className="cta" onClick={toSubscribe}>
            Subscribe <i aria-hidden="true">→</i>
          </button>
        </div>
      </header>

      <main>
        {route ? (
          <Entry slug={route} />
        ) : (
          <Index
            topic={topic}
            setTopic={setTopic}
            q={q}
            setQ={setQ}
          />
        )}
      </main>

      <footer>
        <span>© 2026 {SITE.name}</span>

        <a
          href="#/"
          className="nomad-mark"
          onClick={goHome}
          aria-label="Nomad"
        >
          <NomadLogo alt="" />
        </a>
      </footer>
    </div>
  );
}
