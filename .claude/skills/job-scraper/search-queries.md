# Search Queries for Job Scraper

<!-- Populated by /setup for Harshit Singh. Re-run /setup --section search to update as priorities evolve. -->

## Installed portal CLIs (primary for `/scrape`)

`/scrape` discovers every portal skill under `.agents/skills/*/SKILL.md` and runs its CLI first. Shipped country-agnostic CLIs include `linkedin-search` and `freehire-search`; Danish demos and any skill you add with `/add-portal` are included the same way. You do **not** need a matching `site:` line below for those CLIs to run.

The `site:` query templates in this file are the **WebSearch fallback** — for portals without a CLI, company career pages, or when a CLI fails.

**No CLI available:** Naukri returns `406 recaptcha required` to non-browser clients (Akamai bot protection) and its robots.txt blocks AI crawler user agents, so it stays on the WebSearch fallback.

**Language scope:** Harshit works in Hindi (native) and English (professional working proficiency). Indian tech postings are written in English, so every query below is in English; the Languages table still governs the Language Gate for postings that require a language as a job condition (see `04-job-evaluation.md`).

## Search Sites

Primary:
- **Internshala** - India's largest internship board (`site:internshala.com`)
- **LinkedIn Jobs** - `site:linkedin.com/jobs`; also covered by the `linkedin-search` CLI
- **Naukri** - `site:naukri.com` (fresher and entry-level roles)
- **Wellfound** - `site:wellfound.com` (startup roles, remote-friendly); also covered by the `wellfound-search` CLI
- **Google Careers** - `site:google.com/about/careers` (Google's own openings); also covered by the `google-careers-search` CLI
- **freehire.me** - aggregator across ~50 ATS platforms; covered by the `freehire-search` CLI
- **Greenhouse** - `site:boards.greenhouse.io` / `site:job-boards.greenhouse.io` (per-company boards); also covered by the `greenhouse-search` CLI
- **Workday** - `site:myworkdayjobs.com` (per-company careers portals); also covered by the `workday-search` CLI

Secondary (company career pages via Google):
- Direct Google searches with `site:` filters for known target companies

## Query Categories

Queries are grouped by priority. Combine each query with location terms (remote / India / specific cities) where the site supports it.

<<<<<<< HEAD
**Scope (hard):** zero professional experience, final-year student graduating 2027. Every query targets **internships, trainee/graduate programs, or campus hires only**. Never search full-time titles such as "associate software engineer", "junior developer", "software developer fresher", or "engineer 0-2 years": postings that surface anyway fail the Career Stage Gate in `04-job-evaluation.md` and are not presented.
=======
Each priority has two kinds of block. **Plain terms** blocks are what the portal CLIs consume: one term per line, one CLI call per term, no `OR`, no `site:` prefix, and no location (the CLI's location flag, or the city in `--query` where that portal's SKILL.md says so, carries it). Quote a multi-word phrase only if the portal's `Query syntax:` line says quoting is honoured. **WebSearch-only** blocks are Google syntax (`site:`, quotes, `OR`) for the fallback path and are never passed to a CLI.

**Organize by function, not job title.** The same underlying work carries different titles across companies and markets (a "Data Scientist" role at one employer may be posted as "Insights Analyst" or "Data Consultant" at another). Name each priority category after the function it covers, and list several plausible job titles as query variants within that category rather than betting an entire priority tier on one exact title string.
>>>>>>> upstream/master

**Organize by function, not job title.** The same underlying work carries different titles across companies (a "Software Engineer Intern" at one employer may be posted as "SDE Intern", "Software Developer Intern", or "Backend Intern" at another).

### Priority 1: Software Engineering Internships & Trainee Programs (primary direction)

These match the strongest and most desired direction: SWE/SDE internships and
graduate/trainee intake programs.

#### Plain terms (portal CLIs)

```
[YOUR_PRIMARY_JOB_TITLE_1]
[YOUR_PRIMARY_JOB_TITLE_2]
[YOUR_KEY_SKILL]
```

#### WebSearch-only (`site:` fallback)

```
site:internshala.com "software developer intern" remote
site:internshala.com "software engineer intern"
site:linkedin.com/jobs "software engineer intern" India remote
site:linkedin.com/jobs "SDE intern" India
site:naukri.com "software engineer intern" India
site:google.com/about/careers "software engineer" intern India
site:internshala.com "graduate engineer trainee" remote
site:internshala.com "trainee software engineer" India
site:linkedin.com/jobs "graduate engineer trainee" India
site:linkedin.com/jobs "trainee software engineer" India
site:naukri.com "trainee" "software engineer" fresher India
site:linkedin.com/jobs "software trainee" Java India
site:linkedin.com/jobs "graduate software engineer" India
site:linkedin.com/jobs "campus hire" software India
site:linkedin.com/jobs "apprentice" software India
site:internshala.com "campus placement" software India
```

### Priority 2: Backend Engineering (Java, Spring Boot, Python)

Entry-level and internship roles matching the core stack.

#### Plain terms (portal CLIs)

```
[YOUR_DOMAIN_KEYWORD_1]
[YOUR_DOMAIN_KEYWORD_2]
```

#### WebSearch-only (`site:` fallback)

```
site:internshala.com "backend developer intern" remote
site:linkedin.com/jobs "Java developer intern" India
site:linkedin.com/jobs "Spring Boot developer intern" India
site:linkedin.com/jobs "Python developer intern" India remote
site:internshala.com "backend developer trainee" India
site:linkedin.com/jobs "software engineer trainee" Java India
```

### Priority 3: Full-Stack / React

Adjacent roles the profile supports (Spring Boot + React + PostgreSQL).

#### Plain terms (portal CLIs)

```
[YOUR_ADJACENT_TITLE_1]
[YOUR_ADJACENT_TITLE_2]
```

#### WebSearch-only (`site:` fallback)

```
site:internshala.com "full stack developer intern" remote
site:linkedin.com/jobs "full stack developer intern" India
site:wellfound.com "full stack" intern India remote
site:internshala.com "frontend developer intern" react remote
site:linkedin.com/jobs "frontend intern" react India
```

### ATS boards (Greenhouse / Workday fallback)

Both boards are per-company, so these `site:` queries are the fallback when their CLIs
are unavailable. Use the CLI first; it searches the verified company watchlist directly.

#### Plain terms (portal CLIs)

```
[YOUR_KEY_SKILL] developer
technical consultant
```

#### WebSearch-only (`site:` fallback)

```
site:boards.greenhouse.io "software engineer intern" India
site:job-boards.greenhouse.io "backend intern" India
site:myworkdayjobs.com "software engineer intern" India
site:myworkdayjobs.com "trainee" India
site:myworkdayjobs.com "graduate engineer trainee" India
```

### Priority 4: AI-Integrated Software & AI Trainee (broader net)

Wider net for general technical roles combining backend + AI/LLM work, including
AI trainee and graduate AI programs.

```
site:internshala.com "AI intern" python remote
site:linkedin.com/jobs "AI engineer intern" India remote
site:linkedin.com/jobs "software intern" LLM India
site:wellfound.com "AI" intern remote India
site:internshala.com "AI trainee" remote
site:linkedin.com/jobs "AI trainee" India
site:linkedin.com/jobs "graduate trainee" "artificial intelligence" India
site:linkedin.com/jobs "GenAI" intern India
site:wellfound.com "AI trainee" remote
site:linkedin.com/jobs "AI intern" India
site:linkedin.com/jobs "LLM intern" India
site:internshala.com "machine learning intern" python remote
site:internshala.com "machine learning trainee" India
```

## Location Filter

When evaluating results, verify the job location:
- **Remote (work from anywhere, including outside India)**: ideal - primary target
- **Delhi NCR** (Noida, Greater Noida, Delhi, Gurugram): ideal - home region
- **Bengaluru, Hyderabad, Pune, Chennai, Mumbai**: acceptable (relocation within India possible)
- **Onsite/hybrid outside India**: skip (onsite/hybrid is India-only; remote roles from anywhere are fine)
- No "too far" tier within India - relocation is acceptable

## Language Filter

Your working languages and levels are in CLAUDE.md's Languages table. When filtering scraped results, apply `04-job-evaluation.md`'s Language Gate: a posting requiring a language you haven't declared at all is excluded; a posting requiring a higher level than you declared in a language you do work in is not excluded, flag it clearly instead (see `job-scraper/SKILL.md`'s Step 3 "Quick Fit Assessment" for how the flag surfaces in `/scrape` output). Postings simply *written* in a language you don't work in, that don't require it on the job, are fine.

## Date Filter

Only include jobs posted within the last 14 days, matching `/scrape` Step 1b.3: use a supported recency filter or filter the returned publication dates client-side. A future application deadline does not bypass this discovery window; `/rank` handles deadline expiry and urgency separately after discovery. If a posting date cannot be determined, include it but flag as "date unknown".

## Adapting Queries

If the user specifies a focus area, select queries from the matching category and also generate 2-3 custom queries for that focus. For example:
- "/scrape [focus_area]" -> relevant category queries + custom focus-specific queries
