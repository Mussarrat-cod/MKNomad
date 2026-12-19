# Newsletter Setup (Google Sheets + Automatic Blog Post Emails)

This blog stores subscriber email IDs in a **Google Spreadsheet** and sends email notifications via **Google Apps Script** whenever a new post is published.

## 1. Create the Google Sheet & Apps Script

1. Create a new Google Spreadsheet (for example, `Nomad Subscribers`).
2. Open **Extensions → Apps Script**.
3. Replace the starter code in `Code.gs` with the contents of [`google-apps-script/Code.gs`](./google-apps-script/Code.gs).
4. Update `CONFIG.SITE_URL` at the top of `Code.gs` to your deployed blog URL (for example, `https://your-site.netlify.app` or your custom domain).
5. Save the script (`Ctrl+S`).

## 2. Deploy the Web App (for saving subscriber emails)

1. In Apps Script, click **Deploy → New deployment**.
2. Click the gear icon next to *Select type* and choose **Web app**.
3. Set:
   - **Execute as**: `Me`
   - **Who has access**: `Anyone`
4. Click **Deploy**, authorize the requested Google Sheets & Mail permissions, and copy the **Web app URL** (`https://script.google.com/macros/s/.../exec`).

## 3. Connect the Blog Frontend

1. Create `logs/.env` (copy from [`.env.example`](./.env.example)) and set:
   ```env
   VITE_SUBSCRIBE_URL=https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec
   ```
   *(If deploying on Netlify, Vercel, or Cloudflare Pages, also add `VITE_SUBSCRIBE_URL` in your hosting environment variables.)*
2. Rebuild and deploy your blog (`npm run build`). Every build automatically generates `dist/posts.json` with your published posts.

## 4. Enable Automatic Emails for New Blog Posts

1. Reload your Google Spreadsheet — you will see a new **Nomad Newsletter** menu.
2. Click **Nomad Newsletter → 1. Initialize Sheets** to create the `Subscribers` and `SentPosts` tabs.
3. Click **Nomad Newsletter → 2. Mark Existing Posts as Sent** so your already-published posts are logged without emailing subscribers.
4. Click **Nomad Newsletter → Enable Hourly Auto-Check** so Apps Script automatically checks `<SITE_URL>/posts.json` every hour and emails all active subscribers whenever a new post is published.
   - You can also trigger notifications immediately at any time with **Nomad Newsletter → Send New Post Emails Now**.
