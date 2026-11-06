// Data source: Google Careers' public job search (server-rendered HTML).
// NOTE: Google's robots.txt disallows /about/careers/applications/jobs/results
// for all agents. This skill exists for the user's personal job search only;
// keep volume to a single search per query and one detail fetch per posting.

export const BASE = "https://www.google.com/about/careers/applications"

export function writeError(error: string, code: string): void {
  process.stderr.write(JSON.stringify({ error, code }) + "\n")
}

const UA = "Mozilla/5.0 (compatible; google-careers-cli/1.0)"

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

function decodeHtmlEntities(text: string): string {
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

function stripTags(html: string): string {
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()
}

function clean(html: string): string {
  return decodeHtmlEntities(stripTags(html))
}

export interface JobCard {
  id: string
  title: string
  company: string | null
  location: string | null
  date: string | null
  url: string
}

export interface JobDetail extends JobCard {
  description: string | null
}

/**
 * Each search result is a card whose body opens with `<div class="sMn82b">`.
 * The authoritative job id is the /jobs/results/<id> segment of the card's own
 * href. Do NOT use jsdata="Aiqs8c;<id>;3": that value points at the *next*
 * card (observed live - card 1's jsdata was card 2's href id), so trusting it
 * pairs every title with the following job. Fall back to jsdata only when a
 * card carries no href.
 */
export function parseJobCards(html: string): JobCard[] {
  const cards: JobCard[] = []
  const chunks = html.split(/<div class="sMn82b"/).slice(1)

  for (const chunk of chunks) {
    const id =
      chunk.match(/href="[^"]*jobs\/results\/(\d+)/)?.[1] ??
      chunk.match(/jsdata="Aiqs8c;(\d+);/)?.[1]
    if (!id) continue
    const title = clean(chunk.match(/<h3 class="QJPWVe">([\s\S]*?)<\/h3>/)?.[1] ?? "")
    if (!title) continue
    const location = clean(chunk.match(/<span class="r0wTof[^"]*">([\s\S]*?)<\/span>/)?.[1] ?? "") || null

    cards.push({
      id,
      title,
      company: "Google",
      location,
      date: null,
      url: `${BASE}/jobs/results/${id}`,
    })
  }

  return cards
}

/** Convert a description region into readable plain text, keeping list bullets. */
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

/**
 * The detail page lists "Minimum qualifications", often "Preferred
 * qualifications", then "About the job", followed by Google's boilerplate
 * ("Google is proud to be an equal opportunity..."). Slice that region.
 */
export function parseJobDetail(html: string, id: string): JobDetail {
  const title = clean(html.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? "")
    .replace(/\s*[-â€“â€”]\s*Google Careers\s*$/i, "")
    .trim()

  // The header location is the span inside "pwO9Dc vo5qdf"; other r0wTof
  // spans on the page belong to the related-jobs carousel.
  const location =
    clean(
      html.match(/<span class="pwO9Dc vo5qdf">[\s\S]*?<span class="r0wTof[^"]*">([\s\S]*?)<\/span>/)?.[1] ?? "",
    ) || null

  let description: string | null = null
  const starts = [html.indexOf("Minimum qualifications"), html.indexOf("About the job")].filter((i) => i >= 0)
  if (starts.length > 0) {
    const start = Math.min(...starts)
    // Back up to the enclosing tag so the leading heading is kept, not cut.
    const tagStart = html.lastIndexOf("<", start)
    const boilerplate = html.indexOf("Google is proud", start)
    const end = boilerplate === -1 ? html.length : boilerplate
    const region = html.slice(tagStart === -1 ? start : tagStart, end)
    const text = htmlToText(region)
    if (text) description = text
  }
  if (!description) {
    const meta = html.match(/<meta name="description" content="([^"]*)"/i)?.[1]
    description = meta ? clean(meta) : null
  }

  return {
    id,
    title: title || "(untitled)",
    company: "Google",
    location,
    date: null,
    url: `${BASE}/jobs/results/${id}`,
    description,
  }
}
