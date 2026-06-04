# Hannah Verdonk — Personal Website

Static site hosted via GitHub Pages.

## Setup

### Option A — User page (recommended, cleaner URL)
1. Rename this repository to `hverdonk.github.io`
2. Go to **Settings → Pages**
3. Set source to **Deploy from a branch**, branch: `main`, folder: `/ (root)`
4. Site will be live at `https://hverdonk.github.io`

### Option B — Project page
1. Keep the repo name as-is
2. Go to **Settings → Pages**, set source to `main` / `/ (root)`
3. Site will be live at `https://hverdonk.github.io/verdonk-webpage`

---

## Adding a CV
Place a PDF (e.g. `cv.pdf`) in this directory and add a download link wherever you like:
```html
<a href="cv.pdf" download>Download CV (PDF)</a>
```

---

## Dependencies
- [IBM Plex fonts](https://fonts.google.com/specimen/IBM+Plex+Sans) — Google Fonts CDN
- [Font Awesome 6 Free](https://fontawesome.com) — icons via cdnjs CDN
- GitHub REST API — fetches repo data client-side, no token needed for public repos
- ORCID Public API — fetches public works client-side, no token needed

No build step required. Edit files and push — GitHub Pages redeploys automatically.
