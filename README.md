# My logs
Images: put files in public/img and set cover: "/img/name.jpg" on a post.
Newsletter: wired to Google Sheets + Google Apps Script (see NEWSLETTER_SETUP.md).
Run locally:   npm install && npm run dev
Build:         npm run build   (output in dist/)
Add a log:     create a .md file in src/blogs/ (see src/blogs/_template.md)
Deploy:        push to GitHub, then connect to Netlify / Vercel / Cloudflare Pages
               (build command: npm run build, output folder: dist)
