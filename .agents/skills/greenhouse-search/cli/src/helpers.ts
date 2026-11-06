import { readFileSync } from "node:fs"

export const API_BASE = "https://boards-api.greenhouse.io/v1/boards"

const UA = "Mozilla/5.0 (compatible; greenhouse-search-cli/1.0)"

export interface Company {
  token: string
  name: string
  market?: string
}

export interface JobCard {
  id: string
  title: string
  company: string | null
  location: string | null
  date: string | null
  url: string
  deadline: string | null
  board: string
}

export interface JobDetail extends JobCard {
  description: string | null
  isActive: boolean | null
  requisitionId: string | null
}

export function writeError(error: string, code: string): void {
  process.stderr.write(JSON.stringify({ error, code }) + "\n")
}

export function loadCompanies(): Company[] {
  const path = new URL("../../companies.json", import.meta.url)
  const doc = JSON.parse(readFileSync(path, "utf8")) as { companies?: Company[] }
  return Array.isArray(doc.companies) ? doc.companies : []
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export async function getJson(url: string): Promise<unknown | null> {
  const maxRetries = 6
  let delay = 500
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const response = await fetch(url, {
      headers: {
        "User-Agent": UA,
        Accept: "application/json",
        "Accept-Language": "en-US,en;q=0.9",
      },
      redirect: "follow",
      signal: AbortSignal.timeout(20000),
    })
    if (response.status === 404) return null
    if (response.status === 429 || response.status >= 500) {
      if (attempt === maxRetries) {
        throw new Error(`Request failed: ${response.status} ${response.statusText}`)
      }
      const jitter = Math.floor(Math.random() * 500)
      await sleep(delay + jitter)
      delay = Math.min(delay * 2, 8000)
      continue
    }
    if (!response.ok) {
      throw new Error(`Request failed: ${response.status} ${response.statusText}`)
    }
    return response.json()
  }
  throw new Error("Request failed after max retries")
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  mdash: "—",
  ndash: "–",
  rsquo: "’",
  lsquo: "‘",
  ldquo: "“",
  rdquo: "”",
  hellip: "…",
  bull: "•",
  middot: "·",
  euro: "€",
  pound: "£",
  copy: "©",
  reg: "®",
  trade: "™",
  deg: "°",
}

function numericEntity(codePoint: number): string {
  return codePoint >= 0 && codePoint <= 0x10ffff ? String.fromCodePoint(codePoint) : ""
}

export function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, dec) => numericEntity(parseInt(dec, 10)))
    .replace(/&#[xX]([0-9a-fA-F]+);/g, (_, hex) => numericEntity(parseInt(hex, 16)))
    .replace(/&([a-zA-Z]+);/g, (match, name) => NAMED_ENTITIES[name] ?? match)
}

export function htmlToText(html: string | null | undefined): string | null {
  if (!html) return null
  const decoded = decodeHtmlEntities(html)
  const withBreaks = decoded
    .replace(/<\s*br\s*\/?>/gi, "\n")
    .replace(/<\/(p|li|ul|ol|div|h\d|tr|table)>/gi, "\n")
  const text = withBreaks.split("\n").map((line) => decodeHtmlEntities(line.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim()).join("\n")
  return text.replace(/\n{3,}/g, "\n\n").trim() || null
}

export function isoDate(value: unknown): string | null {
  if (typeof value !== "string") return null
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(value)
  return match ? match[1] : null
}

export function matchesQuery(title: string, query: string): boolean {
  const haystack = title.toLowerCase()
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((token) => haystack.includes(token))
}

export function withinAge(date: string | null, jobageDays: number): boolean {
  if (!jobageDays || jobageDays >= 9999) return true
  if (!date) return true
  const posted = Date.parse(`${date}T00:00:00Z`)
  if (Number.isNaN(posted)) return true
  const cutoff = Date.now() - jobageDays * 86400000
  return posted >= cutoff
}

export function boardHost(token: string): string {
  return `https://boards.greenhouse.io/${token}`
}

export function resolveBoardId(input: string): { token: string; jobId: string } | null {
  const compact = /^([A-Za-z0-9_-]+):(\d+)$/.exec(input.trim())
  if (compact) return { token: compact[1], jobId: compact[2] }

  let parsed: URL
  try {
    parsed = new URL(input)
  } catch {
    return null
  }
  const pathMatch = /\/([^/]+)\/jobs\/(\d+)/.exec(parsed.pathname)
  if (pathMatch) return { token: pathMatch[1], jobId: pathMatch[2] }
  return null
}
