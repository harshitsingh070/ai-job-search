// Data source: Wellfound's public role pages (server-rendered HTML).
// Personal use only: automated access is against Wellfound's Terms of Service;
// keep volume low and never use this for bulk data collection.

export const BASE = "https://wellfound.com"

export function writeError(error: string, code: string): void {
  process.stderr.write(JSON.stringify({ error, code }) + "\n")
}

const UA = "Mozilla/5.0 (compatible; wellfound-search-cli/1.0)"

/** Fetch HTML with exponential backoff on 429/5xx. Returns "" on a 404. */
export async function htmlFetch(url: string): Promise<string> {
  const maxRetries = 6
  let delay = 500
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const response = await fetch(url, {
      headers: {
        "User-Agent": UA,
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
      },
      redirect: "follow",
      signal: AbortSignal.timeout(20000),
    })
    if (response.status === 429 || response.status >= 500) {
      if (attempt === maxRetries) {
        throw new Error(`Request failed: ${response.status} ${response.statusText}`)
      }
      const jitter = Math.floor(Math.random() * 500)
      await new Promise((r) => setTimeout(r, delay + jitter))
      delay = Math.min(delay * 2, 8000)
      continue
    }
    if (response.status === 404) return ""
    if (!response.ok) {
      throw new Error(`Request failed: ${response.status} ${response.statusText}`)
    }
    return response.text()
  }
  throw new Error("Request failed after max retries")
}

function numericEntity(cp: number): string {
  return cp >= 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : ""
}

export function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, dec) => numericEntity(parseInt(dec, 10)))
    .replace(/&#[xX]([0-9a-fA-F]+);/g, (_, hex) => numericEntity(parseInt(hex, 16)))
    .replace(/&nbsp;/g, " ")
}

export function stripTags(html: string): string {
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()
}

export function clean(html: string): string {
  return decodeHtmlEntities(stripTags(html))
}

/** Turn Wellfound's "6 days ago" / "1 week ago" card text into an ISO date. */
export function parseRelativeDate(text: string | null, now = Date.now()): string | null {
  if (!text) return null
  const t = text.trim().toLowerCase()
  if (t === "today" || t === "just now") return new Date(now).toISOString().slice(0, 10)
  if (t === "yesterday") return new Date(now - 86400000).toISOString().slice(0, 10)
  const m = t.match(/(\d+)\s+(hour|day|week|month|year)s?\s+ago/)
  if (!m) return null
  const n = parseInt(m[1], 10)
  const unit = m[2]
  const days = unit === "hour" ? n / 24 : unit === "day" ? n : unit === "week" ? n * 7 : unit === "month" ? n * 30 : n * 365
  return new Date(now - Math.round(days * 86400000)).toISOString().slice(0, 10)
}

export interface JobCard {
  id: string
  title: string
  company: string | null
  companyUrl: string | null
  location: string | null
  date: string | null
  url: string
  salary: string | null
  employmentType: string | null
}

export interface JobDetail extends JobCard {
  description: string | null
  isActive: boolean
}

/** Wellfound role pages live at /role/r/<kebab-case-role>. */
export function roleSlug(query: string): string {
  return query
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

/**
 * Role pages group postings under a company header:
 *   <a href="/company/virta-health">Virta Health</a>
 *   ... one or more <a href="/jobs/4824894-software-engineer">Software Engineer</a> ...
 * Split on company anchors and collect the job anchors that follow each one.
 */
export function parseJobCards(html: string): JobCard[] {
  const byId = new Map<string, JobCard>()
  const companyRe = /<a[^>]*href="\/company\/([^"]+)"[^>]*>([\s\S]*?)<\/a>/g

  const anchors: Array<{ index: number; slug: string; name: string; end: number }> = []
  let cm: RegExpExecArray | null
  while ((cm = companyRe.exec(html)) !== null) {
    const name = clean(cm[2])
    if (!name) continue
    anchors.push({ index: cm.index, slug: cm[1], name, end: cm.index + cm[0].length })
  }

  for (let i = 0; i < anchors.length; i++) {
    const a = anchors[i]
    const next = anchors[i + 1]
    const section = html.slice(a.end, next ? next.index : html.length)

    const jobRe = /<a[^>]*href="(\/jobs\/(\d+)-[^"]*)"[^>]*>([\s\S]*?)<\/a>/g
    const jobs: Array<{ index: number; href: string; id: string; title: string; end: number }> = []
    let jm: RegExpExecArray | null
    while ((jm = jobRe.exec(section)) !== null) {
      const title = clean(jm[3])
      if (!title) continue
      jobs.push({ index: jm.index, href: jm[1], id: jm[2], title, end: jm.index + jm[0].length })
    }

    for (let j = 0; j < jobs.length; j++) {
      const job = jobs[j]
      const stop = jobs[j + 1] ? jobs[j + 1].index : section.length
      const chunk = section.slice(job.end, stop)

      // "pl-1 text-xs" is reused for compensation, location and experience,
      // in that order when all three are present:
      // ["â‚¹5L â€“ â‚¹16L Â· 1.0% â€“ 2.0%", "Remote only Â· India", "5 years of exp"].
      const spans = Array.from(chunk.matchAll(/<span[^>]*class="pl-1 text-xs"[^>]*>([\s\S]*?)<\/span>/g))
        .map((m) => clean(m[1]))
        .filter(Boolean)
      const looksLikePlace = (s: string) => /remote|onsite|hybrid|,\s*\w|\beverywhere\b/i.test(s)
      const isCompensation = (s: string) => /[$â‚¹â‚¬Â£]|%/.test(s)
      const isExperience = (s: string) => /years?\s+of\s+(exp|experience)/i.test(s)
      const salary = spans.find(isCompensation) ?? null
      const places = spans.filter((s) => !isCompensation(s) && !isExperience(s))
      const location = places.find(looksLikePlace) ?? places[places.length - 1] ?? null

      const dateText = chunk.match(/<span[^>]*class="[^"]*text-xs lowercase[^"]*"[^>]*>([^<]+)<\/span>/i)?.[1] ?? null
      const employmentType =
        clean(chunk.match(/<span[^>]*class="[^"]*bg-accent-yellow-100[^"]*"[^>]*>([\s\S]*?)<\/span>/i)?.[1] ?? "") || null

      if (byId.has(job.id)) continue
      byId.set(job.id, {
        id: job.id,
        title: job.title,
        company: a.name || null,
        companyUrl: `${BASE}/company/${a.slug}`,
        location: location || null,
        date: parseRelativeDate(dateText),
        url: `${BASE}${decodeHtmlEntities(job.href)}`,
        salary,
        employmentType,
      })
    }
  }

  return Array.from(byId.values())
}

/** Convert a JobPosting description HTML fragment into readable plain text. */
export function htmlToText(html: string): string {
  const withBreaks = html
    .replace(/<\s*br\s*\/?>/gi, "\n")
    .replace(/<li[^>]*>/gi, "- ")
    .replace(/<\/(p|div|li|ul|ol|h\d)>/gi, "\n")
  const lines = decodeHtmlEntities(withBreaks.replace(/<[^>]+>/g, ""))
    .split("\n")
    .map((l) => l.replace(/\s+/g, " ").trim())
  return lines.join("\n").replace(/\n{2,}(?=- )/g, "\n").replace(/\n{3,}/g, "\n\n").trim()
}

/** Parse the JSON-LD JobPosting block on a single wellfound.com/jobs/<id>-<slug> page. */
export function parseJobDetail(html: string, id: string): JobDetail {
  const block = html.match(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/i)?.[1]
  let data: any = null
  if (block) {
    try {
      data = JSON.parse(block)
    } catch {
      data = null
    }
  }

  const loc = (v: any): string | null => {
    if (!v) return null
    const first = Array.isArray(v) ? v[0] : v
    if (typeof first === "string") return first
    const addr = first?.address ?? {}
    return [addr.addressLocality, addr.addressRegion, addr.addressCountry].filter(Boolean).join(", ") || null
  }

  const employment = data?.employmentType
  const title = typeof data?.title === "string" ? clean(data.title) : null
  const description = typeof data?.description === "string" ? htmlToText(data.description) : null

  return {
    id: String(data?.identifier?.value ?? id),
    title: title || clean(html.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? "").split(" at ")[0] || "(untitled)",
    company: typeof data?.hiringOrganization?.name === "string" ? clean(data.hiringOrganization.name) : null,
    companyUrl: typeof data?.hiringOrganization?.sameAs === "string" ? data.hiringOrganization.sameAs : null,
    location: loc(data?.jobLocation),
    date: typeof data?.datePosted === "string" ? data.datePosted.slice(0, 10) : null,
    url: `${BASE}/jobs/${id}`,
    salary: null,
    employmentType: Array.isArray(employment) ? employment.join(", ") : employment ?? null,
    description,
    isActive: data !== null,
  }
}
