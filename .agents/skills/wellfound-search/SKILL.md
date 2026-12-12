---
name: wellfound-search
version: 1.0.0
description: >
  Use this skill to search startup and tech job listings on Wellfound
  (formerly AngelList Talent) for remote roles or any market, and to look up a
  specific Wellfound posting. Invoke for startup jobs, founding-engineer roles,
  equity-heavy offers, remote developer jobs, or "are there any <role> jobs on
  Wellfound". Trigger phrases: wellfound, angellist talent, startup jobs,
  startup job search, remote startup jobs, founding engineer, equity startup
  job, find a startup job, wellfound job posting.
context: fork
enabled: true
allowed-tools: Bash(bun run .agents/skills/wellfound-search/cli/src/cli.ts *)
---

# Wellfound Search Skill

Search live job listings on Wellfound's public role pages — global, remote-first, and
heavily startup-focused. No authentication and **zero runtime dependencies**; it runs with
just `bun`.

> **⚠️ Personal use only.** Wellfound's Terms of Service prohibit automated access. This
> skill reads public role pages for your own job search: keep volume low, never use it
> commercially, and never run bulk collection. You run it on your own responsibility.
> The markup is unofficial and may change without notice.

## When to use this skill

- Find startup roles (backend, full-stack, ML, product, design) worldwide or remote
- Filter the returned cards by location text or posting age
- Read a posting's full description before applying

## Commands

### Search job listings

```bash
bun run .agents/skills/wellfound-search/cli/src/cli.ts search --query "<role>" [flags]
```

Query syntax: no phrase quoting or OR; the query is converted to a Wellfound role slug (lowercase, non-alphanumerics become hyphens).

Flags:
- `--query <text>` / `-q <text>` — **required.** A role, e.g. `"java developer"`. It is
  converted to Wellfound's role page `/role/r/java-developer`.
- `--location <text>` — keep only cards whose location contains this text
  (client-side; role pages take no location parameter). e.g. `"India"`, `"Remote"`.
- `--jobage <days>` — keep postings from the last N days (client-side, parsed from the
  "6 days ago" labels).
- `--page <n>` — 1-indexed page (about 30–36 results per page).
- `--limit <n>` / `-n <n>` — cap results emitted.
- `--format json|table|plain` — default `json`.

### Fetch full job detail

```bash
bun run .agents/skills/wellfound-search/cli/src/cli.ts detail "<url|id-slug>" [--format json|plain]
```

Wellfound addresses a posting as `/jobs/<id>-<slug>`; **the numeric id alone has no page**.
Pass the full `url` from search output (or the `4824894-software-engineer` slug form).
Detail is parsed from the page's JSON-LD `JobPosting` block: title, company, location,
posted date, employment type and the full description.

## Usage examples

```bash
# Java roles, newest 10
bun run .agents/skills/wellfound-search/cli/src/cli.ts search -q "java developer" -n 10 --format table

# Remote software engineering roles posted in the last two weeks
bun run .agents/skills/wellfound-search/cli/src/cli.ts search -q "software engineer" --location "Remote" --jobage 14 --format table

# Backend roles in India
bun run .agents/skills/wellfound-search/cli/src/cli.ts search -q "backend developer" --location "India" --format table

# Full description of one posting
bun run .agents/skills/wellfound-search/cli/src/cli.ts detail "https://wellfound.com/jobs/4824894-software-engineer" --format plain
```

## Output formats

| Format | Best for |
|--------|----------|
| `json` | Default — programmatic use, passing `url` to `detail` |
| `table` | Quick scanning |
| `plain` | Reading a single posting's detail |

Results carry `id`, `title`, `company`, `companyUrl`, `location`, `date`, `url`, plus
`salary` and `employmentType` when the card shows them. Errors go to **stderr** as
`{ "error": "...", "code": "..." }` with exit code `1`.

## Notes

- Role pages are **not keyword search**: an unknown role slug falls back to Wellfound's
  generic tech-jobs page, so results can include roles unrelated to your query. Check
  titles before applying.
- Cards are server-rendered and grouped by company. A card occasionally omits the
  location or the posting date; those fields are `null` rather than invented.
- Compensation, location and experience share one CSS class; the CLI separates them by
  pattern (currency/percent → salary, "years of exp" → dropped, remainder → location).
- `jobage` and `location` are client-side filters over one page — they do not request
  more pages from Wellfound.
- Not every company card appears on every request; listings rotate.
