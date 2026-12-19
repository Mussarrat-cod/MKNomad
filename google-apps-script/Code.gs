/**
 * Google Apps Script for Mussarrat K. · Nomad Newsletter
 *
 * Attach this script to a Google Spreadsheet (Extensions -> Apps Script).
 * It stores subscriber emails in the "Subscribers" sheet and emails active
 * subscribers whenever new blog posts appear in <SITE_URL>/posts.json.
 */

const CONFIG = {
  // Replace with your live deployed blog URL (no trailing slash)
  SITE_URL: "hhttps://mknomad.vercel.app/",
  BLOG_NAME: "Mussarrat K. · Nomad",
  AUTHOR_NAME: "Mussarrat K.",
  SUBSCRIBERS_SHEET: "Subscribers",
  SENT_POSTS_SHEET: "SentPosts",
  SEND_WELCOME_EMAIL: true,
};

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu("Nomad Newsletter")
    .addItem("1. Initialize Sheets", "initializeSheets")
    .addItem("2. Mark Existing Posts as Sent", "markExistingPostsAsSent")
    .addSeparator()
    .addItem("Send New Post Emails Now", "checkAndNotifyNewPosts")
    .addItem("Enable Hourly Auto-Check", "installHourlyTrigger")
    .addToUi();
}

function initializeSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  getOrCreateSheet_(ss, CONFIG.SUBSCRIBERS_SHEET, [
    "Email",
    "Subscribed At",
    "Status",
    "Token",
    "Source",
  ]);
  getOrCreateSheet_(ss, CONFIG.SENT_POSTS_SHEET, [
    "Slug",
    "Title",
    "Date",
    "Sent At",
    "Recipients",
  ]);
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);

  try {
    const payload = parsePayload_(e);
    const email = normalizeEmail_(payload.email);

    if (!isValidEmail_(email)) {
      return jsonResponse_({
        ok: false,
        message: "Please enter a valid email address.",
      });
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = getOrCreateSheet_(ss, CONFIG.SUBSCRIBERS_SHEET, [
      "Email",
      "Subscribed At",
      "Status",
      "Token",
      "Source",
    ]);

    const rows = sheet.getDataRange().getValues();
    let existingRow = -1;
    let existingStatus = "";
    let existingToken = "";

    for (let i = 1; i < rows.length; i++) {
      if (normalizeEmail_(rows[i][0]) === email) {
        existingRow = i + 1;
        existingStatus = String(rows[i][2] || "").trim().toLowerCase();
        existingToken = String(rows[i][3] || "");
        break;
      }
    }

    const now = new Date().toISOString();
    const source = String(payload.source || "").slice(0, 200);

    if (existingRow !== -1 && existingStatus === "active") {
      return jsonResponse_({
        ok: true,
        status: "already_subscribed",
        message: "You're already on the list.",
      });
    }

    const token = existingToken || Utilities.getUuid();

    if (existingRow !== -1) {
      sheet.getRange(existingRow, 2, 1, 4).setValues([
        [now, "active", token, source],
      ]);
    } else {
      sheet.appendRow([email, now, "active", token, source]);
    }

    if (CONFIG.SEND_WELCOME_EMAIL) {
      sendWelcomeEmail_(email, token);
    }

    return jsonResponse_({
      ok: true,
      status: existingRow !== -1 ? "resubscribed" : "subscribed",
      message: "Thanks. You're on the list.",
    });
  } catch (err) {
    return jsonResponse_({
      ok: false,
      message: err && err.message ? err.message : "Subscription failed.",
    });
  } finally {
    lock.releaseLock();
  }
}

function doGet(e) {
  const params = (e && e.parameter) || {};

  if (params.action === "unsubscribe" && params.token) {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName(CONFIG.SUBSCRIBERS_SHEET);
    if (sheet) {
      const rows = sheet.getDataRange().getValues();
      for (let i = 1; i < rows.length; i++) {
        if (String(rows[i][3] || "") === String(params.token)) {
          sheet.getRange(i + 1, 3).setValue("unsubscribed");
          return HtmlService.createHtmlOutput(
            `<!doctype html><html><body style="font-family:sans-serif;max-width:480px;margin:48px auto;padding:24px;color:#1f3350;background:#F6E3D3;">
              <h2 style="margin-top:0;">Unsubscribed</h2>
              <p>You won't receive further emails from <strong>${escapeHtml_(CONFIG.BLOG_NAME)}</strong>.</p>
            </body></html>`
          );
        }
      }
    }
    return HtmlService.createHtmlOutput(
      "<p style='font-family:sans-serif;padding:24px;'>Unsubscribe link is invalid or already processed.</p>"
    );
  }

  return jsonResponse_({ ok: true, service: CONFIG.BLOG_NAME });
}

/**
 * Fetches <SITE_URL>/posts.json and records all current posts in SentPosts
 * without emailing subscribers. Run once before enabling auto-checks.
 */
function markExistingPostsAsSent() {
  const posts = fetchFeedPosts_();
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sentSheet = getOrCreateSheet_(ss, CONFIG.SENT_POSTS_SHEET, [
    "Slug",
    "Title",
    "Date",
    "Sent At",
    "Recipients",
  ]);
  const sentSlugs = getSentSlugs_(sentSheet);
  const now = new Date().toISOString();

  for (const post of posts) {
    if (!sentSlugs.has(post.slug)) {
      sentSheet.appendRow([post.slug, post.title, post.date, now, 0]);
      sentSlugs.add(post.slug);
    }
  }
}

/**
 * Checks <SITE_URL>/posts.json for any post not yet recorded in SentPosts,
 * emails all active subscribers, and marks the post as sent.
 */
function checkAndNotifyNewPosts() {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);

  try {
    const posts = fetchFeedPosts_();
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sentSheet = getOrCreateSheet_(ss, CONFIG.SENT_POSTS_SHEET, [
      "Slug",
      "Title",
      "Date",
      "Sent At",
      "Recipients",
    ]);
    const subSheet = getOrCreateSheet_(ss, CONFIG.SUBSCRIBERS_SHEET, [
      "Email",
      "Subscribed At",
      "Status",
      "Token",
      "Source",
    ]);

    const sentSlugs = getSentSlugs_(sentSheet);
    const unsent = posts
      .filter((p) => p && p.slug && !sentSlugs.has(p.slug))
      .reverse(); // oldest unsent first

    if (!unsent.length) return;

    const subscribers = getActiveSubscribers_(subSheet);

    for (const post of unsent) {
      let sentCount = 0;
      for (const sub of subscribers) {
        sendNewPostEmail_(sub.email, sub.token, post);
        sentCount++;
      }
      sentSheet.appendRow([
        post.slug,
        post.title || post.slug,
        post.date || "",
        new Date().toISOString(),
        sentCount,
      ]);
      sentSlugs.add(post.slug);
    }
  } finally {
    lock.releaseLock();
  }
}

function installHourlyTrigger() {
  for (const trigger of ScriptApp.getProjectTriggers()) {
    if (trigger.getHandlerFunction() === "checkAndNotifyNewPosts") {
      ScriptApp.deleteTrigger(trigger);
    }
  }
  ScriptApp.newTrigger("checkAndNotifyNewPosts")
    .timeBased()
    .everyHours(1)
    .create();
}

/* ---------- Helpers ---------- */

function fetchFeedPosts_() {
  const base = CONFIG.SITE_URL.replace(/\/+$/, "");
  const res = UrlFetchApp.fetch(`${base}/posts.json`, {
    muteHttpExceptions: true,
  });
  if (res.getResponseCode() !== 200) {
    throw new Error(
      `Failed to fetch ${base}/posts.json (HTTP ${res.getResponseCode()})`
    );
  }
  const data = JSON.parse(res.getContentText());
  return Array.isArray(data.posts) ? data.posts : [];
}

function getSentSlugs_(sheet) {
  const rows = sheet.getDataRange().getValues();
  const set = new Set();
  for (let i = 1; i < rows.length; i++) {
    const slug = String(rows[i][0] || "").trim();
    if (slug) set.add(slug);
  }
  return set;
}

function getActiveSubscribers_(sheet) {
  const rows = sheet.getDataRange().getValues();
  const list = [];
  for (let i = 1; i < rows.length; i++) {
    const email = normalizeEmail_(rows[i][0]);
    const status = String(rows[i][2] || "").trim().toLowerCase();
    const token = String(rows[i][3] || "");
    if (isValidEmail_(email) && status === "active") {
      list.push({ email, token });
    }
  }
  return list;
}

function sendWelcomeEmail_(email, token) {
  try {
    const siteUrl = CONFIG.SITE_URL.replace(/\/+$/, "");
    const unsubUrl = buildUnsubscribeUrl_(token);
    const subject = `Welcome to ${CONFIG.BLOG_NAME}`;
    const body =
      `Thanks for subscribing to ${CONFIG.BLOG_NAME}.\n\n` +
      `You'll receive a short email whenever a new log is published.\n\n` +
      `Read latest logs: ${siteUrl}\n` +
      (unsubUrl ? `Unsubscribe: ${unsubUrl}\n` : "");

    const htmlBody = `
      <div style="font-family:sans-serif;max-width:560px;margin:0 auto;padding:28px;background:#F6E3D3;color:#1f3350;border-radius:16px;">
        <p style="font-size:12px;letter-spacing:0.2em;text-transform:uppercase;color:#4f6684;margin:0 0 8px;">${escapeHtml_(CONFIG.BLOG_NAME)}</p>
        <h2 style="margin:0 0 14px;font-size:24px;">You're on the list.</h2>
        <p style="line-height:1.6;margin:0 0 20px;">Thanks for subscribing. You'll get a note whenever a new post goes live.</p>
        <a href="${escapeHtml_(siteUrl)}" style="display:inline-block;background:#1f3350;color:#F5B800;padding:11px 20px;border-radius:10px;text-decoration:none;font-weight:600;">Visit the blog →</a>
        ${unsubUrl ? `<p style="margin:24px 0 0;font-size:12px;color:#4f6684;"><a href="${escapeHtml_(unsubUrl)}" style="color:#2f5a8c;">Unsubscribe</a></p>` : ""}
      </div>`;

    MailApp.sendEmail({ to: email, subject, body, htmlBody });
  } catch (_err) {
    // Do not fail subscription if welcome email exceeds quota.
  }
}

function sendNewPostEmail_(email, token, post) {
  const siteUrl = CONFIG.SITE_URL.replace(/\/+$/, "");
  const postUrl = `${siteUrl}/#/${encodeURIComponent(post.slug)}`;
  const unsubUrl = buildUnsubscribeUrl_(token);
  const title = post.title || post.slug;
  const summary = post.summary || "";
  const subject = `New post: ${title}`;

  const body =
    `${title}\n` +
    (post.date ? `${post.date}\n\n` : "\n") +
    (summary ? `${summary}\n\n` : "") +
    `Read it here: ${postUrl}\n` +
    (unsubUrl ? `\nUnsubscribe: ${unsubUrl}\n` : "");

  const htmlBody = `
    <div style="font-family:sans-serif;max-width:560px;margin:0 auto;padding:28px;background:#F6E3D3;color:#1f3350;border-radius:16px;">
      <p style="font-size:12px;letter-spacing:0.2em;text-transform:uppercase;color:#4f6684;margin:0 0 10px;">${escapeHtml_(CONFIG.BLOG_NAME)}</p>
      <h1 style="margin:0 0 12px;font-size:26px;line-height:1.2;">${escapeHtml_(title)}</h1>
      ${summary ? `<p style="line-height:1.6;color:#4f6684;margin:0 0 22px;">${escapeHtml_(summary)}</p>` : ""}
      <a href="${escapeHtml_(postUrl)}" style="display:inline-block;background:#1f3350;color:#F5B800;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:600;">Read the post →</a>
      ${unsubUrl ? `<p style="margin:26px 0 0;font-size:12px;color:#4f6684;">Sent by ${escapeHtml_(CONFIG.AUTHOR_NAME)} · <a href="${escapeHtml_(unsubUrl)}" style="color:#2f5a8c;">Unsubscribe</a></p>` : ""}
    </div>`;

  MailApp.sendEmail({ to: email, subject, body, htmlBody });
}

function buildUnsubscribeUrl_(token) {
  try {
    const serviceUrl = ScriptApp.getService().getUrl();
    if (!serviceUrl || !token) return "";
    return `${serviceUrl}?action=unsubscribe&token=${encodeURIComponent(token)}`;
  } catch (_err) {
    return "";
  }
}

function getOrCreateSheet_(ss, name, headers) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(headers);
    sheet.setFrozenRows(1);
  } else if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function parsePayload_(e) {
  if (e && e.postData && e.postData.contents) {
    try {
      return JSON.parse(e.postData.contents);
    } catch (_err) {
      // Fall back to form parameters below
    }
  }
  return (e && e.parameter) || {};
}

function normalizeEmail_(v) {
  return String(v || "").trim().toLowerCase();
}

function isValidEmail_(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function escapeHtml_(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function jsonResponse_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}
