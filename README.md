# loopy website

The public website for loopy, served at `www.loopy.school`.

It is a static site with no build step: plain HTML, CSS and JavaScript.

## Files

| File | Purpose |
|---|---|
| `index.html`, `styles.css` | Human Frontier V5 website and responsive styles. |
| `main.js`, `lessons.js`, `python.js` | Site interactions and interactive lesson demonstrations. |
| `motion.js`, `closing.js` | Scroll-driven motion and the continuous closing film. |
| `waitlist.js` | Early-access form connected to the production Google Apps Script endpoint. |
| `404.html` | Page shown for unknown addresses. |
| `assets/` | Fonts, images, logos and video. |
| `robots.txt`, `.nojekyll` | Search engine rules and GitHub Pages static-file handling. |
| `CNAME` | GitHub Pages custom domain: `www.loopy.school`. |

## Local preview

Serve the repository root over HTTP and open `http://localhost:8080`.

```sh
python3 -m http.server 8080
```

Use a static server that supports HTTP byte ranges when reviewing video in Safari. The waitlist simulates signup on preview origins. The production site sends signup requests to Google Apps Script.

## Content rules

- No invented numbers, testimonials or prices.
- The site speaks to every country. Avoid India-only terms (lakh, B.Tech, placement drive) and currency symbols.
- The one statistic on the page (269 million students in higher education worldwide, 2024) cites UNESCO's Higher Education Global Trends Report, as reported by The PIE News.
- Panels with example data say "Illustration with sample data".
- The ask box plays three prepared sample lessons and says so. A static page cannot generate a lesson for a typed question, so do not add a free-text box until the product can answer it.
- The site describes the planned product. Check each claim against what has shipped before changing the wording to the present tense.

## Hosting

The site is served by GitHub Pages from the `main` branch (root folder) of this repository. Every push to `main` publishes within a minute or two.

| Piece | Setting |
|---|---|
| Custom domain | `www.loopy.school`, set in the `CNAME` file and in the Pages settings. `loopy.school` redirects to it. |
| DNS (Hostinger zone for `loopy.school`) | A `@` to `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`; CNAME `www` to `canyouseeme-neel.github.io` |
| HTTPS | Certificate issued by GitHub; "Enforce HTTPS" on once the certificate is ready |
| Email | The Hostinger MX and SPF records are separate and must stay as they are |

The design history before this repository went public (four commits) is kept in the private repository `canyouseeme-neel/loopy-website`.

### Rollback

Before the switch the domain pointed at a "Coming soon" page on Vercel. To go back, restore these records in Hostinger and remove the GitHub ones, then turn off Pages in this repository's settings:

| Type | Name | Value (as seen on 7 December 2026) |
|---|---|---|
| A | `@` | `216.198.79.1` |
| CNAME | `www` | `95f5eee65b306e5a.vercel-dns-017.com` |
