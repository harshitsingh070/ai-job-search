---
name: workday-search
version: 1.0.0
description: >
  Use this skill to search Workday career sites (<company>.wdX.myworkdayjobs.com)
  across a watchlist of companies, for India or any market, and to read one posting's
  full description. Workday has no global search: each employer runs its own site, so
  this skill iterates the companies in companies.json. Trigger phrases: workday,
  workday jobs, myworkdayjobs, workday careers, jobs at <company> workday, company
  career portal jobs, workday posting lookup.
context: fork
enabled: true  # set to false to keep this portal installed but have /scrape skip it
allowed-tools: Bash(bun run .agents/skills/workday-search/cli/src/cli.ts *)
---

# Workday Search Skill

Search live postings on **Workday** career sites for a configurable watchlist of
companies. Workday is an applicant-tracking system, not a global job board: every
employer has its own tenant and site (`<tenant>.wdX.myworkdayjobs.com/<site>`), and
there is no cross-company search. This skill searches every entry in
[companies.json](companies.json) in one run.

No authentication, no API key, and **zero runtime dependencies** — it runs with just `bun`.

> **Personal use only.** This reads the same public JSON search endpoint the careers
> site itself calls. Workday's `robots.txt` answers the CLI's honest user agent with
> HTTP 406, so it cannot be read the usual way; treat this as a personal job-search
> tool, keep volume low (one request per company per search), and do not use it
> commercially or for bulk collection. You run it on your own responsibility.

## When to use this skill

- Find openings at large employers that run their careers site on Workday
- Search a specific company's Workday site, or all watched companies, for a role
- Read a posting's full description, location, employment type, and post date

## Commands

### Search job listings

```bash
bun run .agents/skills/workday-search/cli/src/cli.ts search --query "<role>" [flags]
```

Query syntax: passed verbatim as Workday's `searchText`; no CLI-side phrase or OR parsing, so the site's own search rules apply.

Key flags:
- `--query <text>` / `-q <text>` — **required.** Passed to the site's own search
  (matches title and description), so results can include adjacent roles.
- `--company <tenant>` — restrict to one company from `companies.json` (tenant or display name).
- `--location <text>` / `-l <text>` — keep only locations containing this text
  (e.g. `"India"`, `"Bengaluru"`, `"Remote"`).
- `--jobage <days>` — posted within N days. Workday only returns relative labels, so
  the CLI parses them client-side (`Posted Today`, `Posted Yesterday`,
  `Posted N Days Ago`). `Posted 30+ Days Ago` has no exact date and is excluded by any
  window of 30 days or less.
- `--page <n>` — 1-indexed page of 20 filtered results (client-side).
- `--limit <n>` / `-n <n>` — cap results emitted.
- `--format json|table|plain` — default `json`.

### Fetch full job detail

```bash
bun run .agents/skills/workday-search/cli/src/cli.ts detail <tenant:site:/job/...|url> [--format json|plain]
```

`detail` accepts the id the search emits (`maersk:Maersk_Manual:/job/...`) or a public
Workday URL. Returns the decoded description, location, exact post date (from
`startDate`), end date when the employer set one, employment type, and requisition id.

## Usage examples

```bash
# Internships across the watchlist, last 14 days
bun run .agents/skills/workday-search/cli/src/cli.ts search -q "software engineer intern" --jobage 14 --format table

# Java roles in India
bun run .agents/skills/workday-search/cli/src/cli.ts search -q "java developer" -l "India" --format table

# One company only
bun run .agents/skills/workday-search/cli/src/cli.ts search -q "backend" --company cisco --format table

# Full description for one posting
bun run .agents/skills/workday-search/cli/src/cli.ts detail "maersk:Maersk_Manual:/job/Mexico-Mexico-City-11000/Accounts-Receivable-Analyst_R199776-2" --format plain
```

## Configuration

Edit [companies.json](companies.json) to add or remove companies. Each entry is
`{ "name": "...", "tenant": "...", "wd": "wd1|wd3|wd5|...", "site": "...", "market": "..." }`.
The tenant is the first hostname label, `wd` is the shard, and `site` is the path
segment before `/job/` on the public careers page. A tenant/site that returns 404 or
5xx is reported in `meta.failures` and skipped; it does not abort the run.

## Output formats

| Format | Best for |
|--------|----------|
| `json` | Default — `{ meta: { count, page, matched, boards, failures }, results: [...] }` |
| `table` | Quick scanning |
| `plain` | Reading a result list as prose |

Each result carries `id` (`tenant:site:/job/...`), `title`, `company`, `location`,
`date` (YYYY-MM-DD or null), `url`, `deadline` (usually null), and `tenant`.
All errors go to **stderr** as `{ "error": "...", "code": "..." }` with exit code `1`.

## Notes

- Search results carry no exact date, only a relative label. `detail` has the exact
  `startDate`.
- `locationsText` can be `"2 Locations"` when a posting spans several sites; run
  `detail` to see the full location.
- The endpoint requires `Content-Type: application/json` and an `Origin` header from
  the same tenant, otherwise it answers 500. The CLI sends both.
- Sites are individually configured. Some tenants use a different site name per
  locale; this CLI always uses the site given in `companies.json`.
- Todo: verify a new company's tenant, `wd` shard, and site by opening its careers
  page and copying them from the URL before adding it.
