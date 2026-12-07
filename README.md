# loopy website

The public website for loopy, served at `www.loopy.school`.

It is a static site with no build step: plain HTML, CSS and JavaScript.

Last updated: 7 December 2026

## Files

| File | Purpose |
|---|---|
| `index.html` | The whole page: hero with the ask box (three sample lessons), the loop, the subject cloud, sections for students, colleges and recruiters, our rules, and the pilot call to action. |
| `styles.css` | All styles. Colours and fonts are set as variables at the top. |
| `main.js` | The ask box (a compound interest chart, a circuit and an editable Python lesson with a small interpreter) and the loop animation. |
| `404.html` | Page shown for unknown addresses. |
| `assets/favicon.svg`, `assets/og.png` | Browser icon and the image shown when the link is shared. |
| `robots.txt`, `.nojekyll` | Search engine rules, and a marker that tells GitHub Pages to serve files as they are. |
| `CNAME` | The custom domain for GitHub Pages: `www.loopy.school`. |

## Preview on your computer

Scripts do not run when you open `index.html` by double-click in some browsers, so serve the folder instead. In PowerShell, from this folder:

```powershell
py -m http.server 8080
```

Then open `http://localhost:8080`.

## Design notes

- **Brand:** pure black, white and acid lime (`#d9ff00`), with the "loopy." wordmark.
- **Type:** Syne for headings, Hanken Grotesk for text, JetBrains Mono for code. All three load from Google Fonts.
- **One liquid gradient:** the loop ribbon is the only place the violet, pink, orange and lime gradient appears.
- **Motion:** one load sequence in the hero, and a token that travels the loop. Both are off when the visitor prefers reduced motion.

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
