---
name: google-careers-search
version: 1.0.0
description: >
  Use this skill to search Google's own job openings on Google Careers, filter
  them by location, and read one posting's requirements and description.
  Trigger phrases: google careers, google jobs, jobs at google, google job
  search, google opening, software engineer job at google, google india jobs,
  google bengaluru jobs, google careers posting.
context: fork
enabled: true
allowed-tools: Bash(bun run .agents/skills/google-careers-search/cli/src/cli.ts *)
---

# Google Careers Search Skill

Search Google's public careers site for Google's **own** openings (not a multi-company
board). No authentication, **zero runtime dependencies** — runs with just `bun`.

> **⚠️ Personal use only — robots-disallowed.** Google's `robots.txt` disallows
> `/about/careers/applications/jobs/results` (all listings and job pages) for every
> agent. This skill exists solely for the user's personal job search after an explicit
> decision to proceed: one search per query, one `detail` fetch per promising posting,
> no crawling, no bulk collection, no commercial use. You run it on your own
> responsibility.

## When to use this skill

- Check whether Google has a matching opening in a location you care about
- Read a Google posting's minimum/preferred qualifications and job description
- Compare Google roles against other portals in a job search

## Commands

### Search job listings

```bash
bun run .agents/skills/google-careers-search/cli/src/cli.ts search --query "<role>" [flags]
```

Query syntax: passed verbatim to Google's search `q` parameter; no CLI-side phrase or OR parsing, so Google's own quoting rules apply.

Flags:
- `--query <text>` / `-q <text>` — **required.** Keywords, e.g. `"software engineer"`.
- `--location <text>` / `-l <text>` — location filter, e.g. `"India"`, `"Bengaluru"`,
  `"United States"`. Applied by Google's own search.
- `--page <n>` — 1-indexed (20 results per page).
- `--limit <n>` / `-n <n>` — cap results emitted (client-side).
- `--format json|table|plain` — default `json`.

There is **no `--jobage` flag**: Google's result cards carry no posting date, so `date`
is always `null` and recency cannot be filtered reliably. Do not pass `--jobage`.

### Fetch full job detail

```bash
bun run .agents/skills/google-careers-search/cli/src/cli.ts detail <id|url> [--format json|plain]
```

Accepts the numeric id from search results or a full
`google.com/about/careers/applications/jobs/results/<id>` URL. Returns the title,
location, and the description slice from "Minimum qualifications" through the end of the
job copy.

## Usage examples

```bash
# Software engineering roles in India
bun run .agents/skills/google-careers-search/cli/src/cli.ts search -q "software engineer" -l "India" --format table

# Java roles in Bengaluru, five results
bun run .agents/skills/google-careers-search/cli/src/cli.ts search -q "java developer" -l "Bengaluru" -n 5 --format table

# Backend roles, page 2
bun run .agents/skills/google-careers-search/cli/src/cli.ts search -q "backend developer" -l "India" --page 2 --format table

# One posting's requirements and description
bun run .agents/skills/google-careers-search/cli/src/cli.ts detail 112892793986130630 --format plain
```

## Output formats

| Format | Best for |
|--------|----------|
| `json` | Default — programmatic use, passing `id` to `detail` |
| `table` | Quick scanning |
| `plain` | Reading a single posting's detail |

Each result carries `id`, `title`, `company` (always `"Google"`), `location`, `date`
(always `null`), and `url`. Errors go to **stderr** as `{ "error": "...", "code": "..." }`
with exit code `1`.

## Notes

- Search is server-rendered HTML, 20 cards per page. Pagination via `page`.
- The detail page embeds a related-jobs carousel whose location spans share the same
  class as the header; the CLI anchors on the header block (`pwO9Dc vo5qdf`).
- Description extraction runs from the "Minimum qualifications" heading to Google's
  equal-opportunity boilerplate ("Google is proud…"); if those anchors move, detail
  falls back to the page's meta description.
- Company is always Google — this is an employer careers site, not an aggregator.
- Because robots.txt disallows these paths, treat every run as a manual, personal lookup.
