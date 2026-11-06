# Greenhouse endpoints and parsing anchors

Reconnaissance: 2026-10-27. Verified live.

## Board list

`GET https://boards-api.greenhouse.io/v1/boards/<token>/jobs`

- Returns `{ "jobs": [ ... ] }`, one entry per open posting.
- A token that does not exist returns HTTP 404 with
  `{"status":404,"error":"Job not found"}`.
- There is no global index of tokens and no cross-board search. `companies.json`
  is the watchlist.
- Optional `?content=true` adds the full HTML description to every job, but it
  inflates the payload; search uses the lighter call and detail fetches bodies
  one at a time.

Per-job fields used:

| CLI field | API field | Notes |
|-----------|-----------|-------|
| id | `id` (number) | Board-scoped; CLI prefixes the token -> `board:id` |
| title | `title` | |
| company | `company_name` | Falls back to the configured name |
| location | `location.name` | Plain string, may list several cities separated by `•` |
| date | `first_published` | ISO 8601 with offset; `updated_at` is the fallback |
| url | `absolute_url` | Employer canonical link, sometimes off-greenhouse |
| deadline | `application_deadline` | Often `null` |

## Posting detail

`GET https://boards-api.greenhouse.io/v1/boards/<token>/jobs/<id>`

- Returns the same fields plus:
  - `content` — the description as **HTML-escaped HTML** (`&lt;div&gt;...`). Decode
    entities once, then strip tags. Nested entities decode on a second pass on text.
  - `departments`, `offices`, `metadata`, `requisition_id`, `language`.
  - `ai_disclaimer`, `ai_opt_out_request_url`, `include_ai_disclaimer` (newer boards).
- No closed-state flag is exposed. The CLI reports `isActive: true` when a
  description came back and `null` when it did not.

## Access

- `https://boards-api.greenhouse.io/robots.txt`:
  `User-agent: *` / `Disallow: /embed/` — the API and board paths are allowed.
- No credentials required. Keep volume low (one request per board per search).

## Quirks

- `absolute_url` is not always on a greenhouse host. Stripe, for example, links to
  `https://stripe.com/jobs/search?gh_jid=<id>`; that URL still resolves to the posting.
- Some boards (Groww) are served from `job-boards.eu.greenhouse.io`; the API endpoint
  is unchanged.
- `updated_at` is bumped by edits, so it can be newer than the real post date.
  `first_published` is the correct freshness signal.
- Titles are the only searchable text without paying for `content=true`.
