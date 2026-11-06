# Wellfound — endpoint reference

Verified 2026-10-24 against live pages.

## Robots / terms

- `https://wellfound.com/robots.txt` allows `/role/` and `/jobs/<id>-<slug>`.
  It disallows `/search`, `/_jobs/`, and query-string forms (`?role=`, `?jobId=`).
- Wellfound's Terms of Service still prohibit automated access → personal use only.

## Search (role pages)

```
GET https://wellfound.com/role/r/<kebab-case-role>[?page=<n>]
```

| Parameter | Notes |
|-----------|-------|
| role slug | Lowercase, words joined by `-`: `java developer` → `java-developer` |
| `page` | 1-indexed; ~30–36 cards per page |

An unknown slug returns **200** with the generic "Remote Tech & Startup Jobs" page
(results are not filtered to the requested role).

### Card structure

Postings are grouped under a company header:

```html
<a href="/company/virta-health">Virta Health</a>
...
<a href="/jobs/4824894-software-engineer">Software Engineer</a>
<span class="whitespace-nowrap ... bg-accent-yellow-100 ...">Full-time</span>
<span class="pl-1 text-xs">$114k – $148k</span>
<span class="pl-1 text-xs">Remote only • United States</span>
<span class="pl-1 text-xs">5 years of exp</span>
<span class="text-xs lowercase text-dark-a md:hidden">6 days ago</span>
```

| Field | Anchor |
|-------|--------|
| id | `/jobs/(\d+)-` |
| title | anchor text of the `/jobs/...` link |
| company | anchor text of the preceding `/company/<slug>` link |
| salary | `pl-1 text-xs` span containing a currency symbol or `%` |
| location | remaining `pl-1 text-xs` span (exclude "years of exp") |
| employment | span with `bg-accent-yellow-100` |
| date | `text-xs lowercase` span ("6 days ago", "Today") |

Cards occasionally omit location/date → return `null`.

## Detail

```
GET https://wellfound.com/jobs/<id>-<slug>
```

A bare numeric id has no working page (404 / dropped connection). Parse the JSON-LD block:

```html
<script type="application/ld+json">
{"@type":"JobPosting","title":"...","identifier":{"value":"4824894"},
 "employmentType":"FULL_TIME","datePosted":"2026-10-12",
 "hiringOrganization":{"name":"Virta Health","sameAs":"http://www.virtahealth.com"},
 "jobLocation":{...},"description":"<p>...</p>"}
</script>
```

`jobLocation` may be an object or an array. `description` is HTML and is converted to
plain text, preserving `<li>` bullets and paragraph breaks.
