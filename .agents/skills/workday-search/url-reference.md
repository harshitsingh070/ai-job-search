# Workday endpoints and parsing anchors

Reconnaissance: 2026-10-27. Verified live against six tenants.

## Public site shape

```
https://<tenant>.<wd>.myworkdayjobs.com/<site>
https://<tenant>.<wd>.myworkdayjobs.com/<site>/job/<location>/<title>_<reqId>
```

Example: `https://maersk.wd3.myworkdayjobs.com/Maersk_Manual/job/Mexico-Mexico-City-11000/Accounts-Receivable-Analyst_R199776-2`

- `tenant` is the first label of the hostname.
- `wd` is the shard (`wd1`, `wd3`, `wd5`, ...).
- `site` is the path segment before `/job/` (for example `Maersk_Manual`,
  `NVIDIAExternalCareerSite`, `External_Career_Site`). Some URLs insert a locale
  before the site (`/en-US/<site>/job/...`); the parser uses the segment directly
  before `job`.

## Search

`POST https://<tenant>.<wd>.myworkdayjobs.com/wday/cxs/<tenant>/<site>/jobs`

Required headers:

```
Content-Type: application/json
Accept: application/json
Accept-Language: en-US
Origin: https://<tenant>.<wd>.myworkdayjobs.com
Referer: https://<tenant>.<wd>.myworkdayjobs.com/<site>
```

Body:

```json
{ "appliedFacets": {}, "limit": 20, "offset": 0, "searchText": "<query>" }
```

Response:

```json
{
  "total": 52,
  "jobPostings": [
    {
      "title": "Accounts Receivable Analyst",
      "externalPath": "/job/Mexico-Mexico-City-11000/Accounts-Receivable-Analyst_R199776-2",
      "locationsText": "Mexico, Mexico City, 11000",
      "postedOn": "Posted Yesterday",
      "bulletFields": ["R199776"],
      "timeType": "Full time"
    }
  ]
}
```

Missing or wrong headers produce HTTP 500 with `{"errorCode":"HTTP_500", ...}`. A wrong
site name produces 422 or 404.

Fields used:

| CLI field | API field | Notes |
|-----------|-----------|-------|
| id | `externalPath` | CLI prefixes `tenant:site:` |
| title | `title` | |
| location | `locationsText` | May be `"2 Locations"` |
| date | `postedOn` | Relative label only; parsed client-side |
| url | constructed | `https://<host>/<site><externalPath>` |
| deadline | none | Not present in search |

### Relative dates

| Label | CLI date | CLI ageDays |
|-------|----------|-------------|
| `Posted Today` | today | 0 |
| `Posted Yesterday` | yesterday | 1 |
| `Posted N Days Ago` | today - N | N |
| `Posted 30+ Days Ago` | `null` | 30 |
| anything else | `null` | `null` |

## Detail

`GET https://<tenant>.<wd>.myworkdayjobs.com/wday/cxs/<tenant>/<site><externalPath>`

Same headers (a GET needs no body). Response keys: `jobPostingInfo`, `hiringOrganization`,
`similarJobs`, `userAuthenticated`.

`jobPostingInfo` fields used:

| CLI field | API field | Notes |
|-----------|-----------|-------|
| title | `title` | |
| location | `location` | Full location text |
| date | `startDate` | Exact `YYYY-MM-DD` |
| deadline | `endDate` | Usually `null` |
| url | `externalUrl` | Canonical public URL |
| description | `jobDescription` | HTML; strip tags and decode entities |
| employmentType | `timeType` | e.g. `Full time` |
| requisitionId | `jobReqId` | e.g. `R199776` |
| isActive | `canApply` | `false` when applications are closed |

## Access and terms

- `https://<tenant>.<wd>.myworkdayjobs.com/robots.txt` answers HTTP 406 to an honest
  non-browser user agent, so it cannot be read programmatically. Treat the endpoint as
  a personal-use interface: low volume, no bulk collection, no commercial use.
- No credentials are required for public postings.
- Some tenants reject the request with 401 "Unable to verify credentials" when no
  browser session exists (Siemens was observed doing this); those are reported as
  failures and skipped.

## Quirks

- Search relevance is full-text over the description, so a title-only query such as
  "software engineer intern" can return hardware or analyst roles. Filter by title
  downstream if that matters.
- `limit` caps the response page, not the total; `total` tells you how many matched.
- `postedOn` is localized on some tenants; the parser handles English labels only.
- `externalPath` already starts with `/job/`; do not add the site prefix twice.
