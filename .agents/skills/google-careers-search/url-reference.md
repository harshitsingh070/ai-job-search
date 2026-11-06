# Google Careers — endpoint reference

Verified 2026-10-24 against live pages.

## Robots / terms

```
Disallow: /about/careers/applications/jobs/results
Disallow: /about/careers/applications/jobs/results?page=
Disallow: /about/careers/applications/jobs/results/?page=
Disallow: /about/careers/applications/jobs/results?*&page=
Disallow: /about/careers/applications/jobs/results/?*&page=
```

This covers both the listing pages and individual `/jobs/results/<id>` pages, for every
user agent. The skill is personal-use only, by explicit user decision.

## Search

```
GET https://www.google.com/about/careers/applications/jobs/results/?q=<keywords>&location=<place>&page=<n>&hl=en
```

| Parameter | Notes |
|-----------|-------|
| `q` | Free-text keywords |
| `location` | Google's own location filter ("India", "Bengaluru", "United States") |
| `page` | 1-indexed, 20 results per page |
| `hl` | UI language; fixed to `en` |

### Card structure

Each card body starts with `<div class="sMn82b">`:

```html
<div class="sMn82b" ...>
  ...
  <div jsdata="Aiqs8c;112892793986130630;3" ...>
  <h3 class="QJPWVe">Senior Software Engineer, Cloud Service Mesh</h3>
  ...
  <span class="RP7SMd"><i ...>corporate_fare</i><span>Google</span></span>
  <span class="pwO9Dc vo5qdf"><i ...>place</i><span class="r0wTof ">Sunnyvale, CA, USA</span></span>
```

| Field | Anchor |
|-------|--------|
| id | `jsdata="Aiqs8c;(\d+);` — also the `/jobs/results/<id>` path segment |
| title | `<h3 class="QJPWVe">` |
| company | always `Google` |
| location | first `<span class="r0wTof ...">` inside the card |
| date | absent from cards → `null` |

## Detail

```
GET https://www.google.com/about/careers/applications/jobs/results/<id>
```

- `<title>` is `<job title> - Google Careers` (an em/en dash may be used).
- Header location is the `r0wTof` span inside `<span class="pwO9Dc vo5qdf">`.
  Other `r0wTof` spans belong to the related-jobs carousel.
- Description region: from the "Minimum qualifications" heading (or "About the job" if
  that is absent) to the boilerplate marker `Google is proud`. It contains
  `<h3>…</h3>`, `<p>`, `<ul><li>` markup; converted to plain text with `- ` bullets.
- No JSON-LD `JobPosting` block, no `datePosted`, no employment type.
