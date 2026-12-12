---
name: greenhouse-search
version: 1.0.0
description: >
  Use this skill to search Greenhouse job boards (boards.greenhouse.io) across a
  watchlist of companies, for India or any market, and to read one posting's full
  description. Greenhouse has no global search: each company has its own board, so
  this skill iterates the tokens in companies.json. Trigger phrases: greenhouse,
  greenhouse jobs, greenhouse board, jobs at <company> greenhouse, company career
  page jobs, greenhouse posting lookup, find startup jobs on greenhouse.
context: fork
enabled: true  # set to false to keep this portal installed but have /scrape skip it
allowed-tools: Bash(bun run .agents/skills/greenhouse-search/cli/src/cli.ts *)
---

# Greenhouse Search Skill

Search live postings on **Greenhouse** job boards for a configurable watchlist of
companies. Greenhouse is an applicant-tracking system, not a global job board: every
employer has its own board (`boards.greenhouse.io/<token>`), and there is no
cross-company search endpoint. This skill searches every token listed in
[companies.json](companies.json) in one run.

No authentication, no API key, and **zero runtime dependencies** — it runs with just `bun`.

> **Personal use only.** Reads Greenhouse's public board API. Keep volume low, do not
> use it commercially or for bulk collection. Robots.txt disallows only `/embed/`.

## When to use this skill

- Find openings at companies that run their careers page on Greenhouse
- Search a specific board, or all watched boards, for a role in a location
- Read a posting's full description, deadline, and location before applying

## Commands

### Search job listings

```bash
bun run .agents/skills/greenhouse-search/cli/src/cli.ts search --query "<role>" [flags]
```

Query syntax: no phrase quoting or OR; every whitespace-separated word must appear in the job title (client-side, case-insensitive).

Key flags:
- `--query <text>` / `-q <text>` — **required.** Title keywords. Greenhouse's API has
  no search parameter, so matching is client-side on the title: every word must appear
  in the title.
- `--company <token>` — restrict to one board token from `companies.json` (e.g. `groww`).
- `--location <text>` / `-l <text>` — keep only locations containing this text
  (e.g. `"India"`, `"Remote"`, `"Bengaluru"`).
- `--jobage <days>` — posted within N days, using `first_published` (falling back to
  `updated_at`). Omit for all postings.
- `--page <n>` — 1-indexed page of 20 filtered results (client-side).
- `--limit <n>` / `-n <n>` — cap results emitted.
- `--format json|table|plain` — default `json`.

### Fetch full job detail

```bash
bun run .agents/skills/greenhouse-search/cli/src/cli.ts detail <board:id|url> [--format json|plain]
```

A bare numeric id is not unique across boards, so `detail` needs the board-scoped id
the search emits (`groww:4970739101`) or a Greenhouse URL containing `/<board>/jobs/<id>`.
Returns the decoded description, location, posting date, application deadline, and
requisition id.

## Usage examples

```bash
# Internships across the watchlist, last 14 days
bun run .agents/skills/greenhouse-search/cli/src/cli.ts search -q "software engineer intern" --jobage 14 --format table

# Java roles in India
bun run .agents/skills/greenhouse-search/cli/src/cli.ts search -q "java" -l "India" --format table

# One board only
bun run .agents/skills/greenhouse-search/cli/src/cli.ts search -q "backend" --company groww --format table

# Full description for one posting
bun run .agents/skills/greenhouse-search/cli/src/cli.ts detail groww:4970739101 --format plain
```

## Configuration

Edit [companies.json](companies.json) to add or remove boards. Each entry is
`{ "token": "<greenhouse board token>", "name": "<display name>", "market": "<optional note>" }`.
The token is the path segment in `boards.greenhouse.io/<token>`. A token that returns
404 is reported in `meta.failures` and skipped; it does not abort the run.

## Output formats

| Format | Best for |
|--------|----------|
| `json` | Default — `{ meta: { count, page, matched, boards, failures }, results: [...] }` |
| `table` | Quick scanning |
| `plain` | Reading a result list as prose |

Each result carries `id` (`board:jobId`), `title`, `company`, `location`, `date`
(YYYY-MM-DD or null), `url`, `deadline` (YYYY-MM-DD or null), and `board`.
All errors go to **stderr** as `{ "error": "...", "code": "..." }` with exit code `1`.

## Notes

- No cross-company search: without `--company`, one HTTP request is made per board.
- `--query` matching is title-only. Greenhouse's API cannot search descriptions.
- `first_published` is the employer's publication date; `updated_at` changes when a
  posting is edited, so it is only a fallback.
- `application_deadline` is Greenhouse's own field and is often null.
- `absolute_url` is the employer's canonical link, which may live on their own domain
  (for example `stripe.com/jobs/search?gh_jid=...`) rather than on greenhouse.io.
- Some boards are EU-hosted (`job-boards.eu.greenhouse.io`); the API host is the same.
