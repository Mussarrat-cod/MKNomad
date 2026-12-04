# My logs
Images: put files in public/img and set cover: "/img/name.jpg" on a post.
Newsletter: the form is a placeholder; wire it to Buttondown / Substack / ConvertKit in Newsletter() in src/App.jsx.
Run locally:   npm install && npm run dev
Build:         npm run build   (output in dist/)
Add a log:     create a .md file in src/blogs/ (see src/blogs/_template.md)
Deploy:        push to GitHub, then connect to Netlify / Vercel / Cloudflare Pages
               (build command: npm run build, output folder: dist)
