import { readFileSync } from "node:fs"

const UA = "Mozilla/5.0 (compatible; workday-search-cli/1.0)"
const BOARD_ORIGIN = "https://myworkdayjobs.com"
const BOARD_DOMAIN = new URL(BOARD_ORIGIN).hostname

export interface Company {
  name: string
  tenant: string
  wd: string
  site: string
  market?: string
}

export interface JobCard {
  id: string
  title: string
  company: string
  location: string | null
  date: string | null
  url: string
  deadline: string | null
  tenant: string
}

export interface JobDetail extends JobCard {
  description: string | null
  employmentType: string | null
  requisitionId: string | null
  isActive: boolean | null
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

export function hostOf(company: Company): string {
  return `${company.tenant}.${company.wd}.${BOARD_DOMAIN}`
}

export function siteBase(company: Company): string {
  return `https://${hostOf(company)}/${company.site}`
}

function requestHeaders(company: Company): Record<string, string> {
  return {
    "User-Agent": UA,
    Accept: "application/json",
    "Accept-Language": "en-US",
    "Content-Type": "application/json",
    Origin: `https://${hostOf(company)}`,
    Referer: siteBase(company),
  }
}

export async function requestJson(
  company: Company,
  url: string,
  body?: unknown,
): Promise<unknown | null> {
  const maxRetries = 6
  let delay = 500
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const response = await fetch(url, {
      method: body === undefined ? "GET" : "POST",
      headers: requestHeaders(company),
      body: body === undefined ? undefined : JSON.stringify(body),
      redirect: "follow",
      signal: AbortSignal.timeout(25000),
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
  const text = withBreaks
    .split("\n")
    .map((line) => decodeHtmlEntities(line.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim())
    .join("\n")
  return text.replace(/\n{3,}/g, "\n\n").trim() || null
}

export function isoDate(value: unknown): string | null {
  if (typeof value !== "string") return null
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(value)
  return match ? match[1] : null
}

function todayIso(offsetDays = 0): string {
  return new Date(Date.now() - offsetDays * 86400000).toISOString().slice(0, 10)
}

export interface PostedInfo {
  date: string | null
  ageDays: number | null
}

export function parsePostedOn(label: unknown): PostedInfo {
  if (typeof label !== "string") return { date: null, ageDays: null }
  const text = label.trim().toLowerCase()
  if (text.includes("today")) return { date: todayIso(0), ageDays: 0 }
  if (text.includes("yesterday")) return { date: todayIso(1), ageDays: 1 }
  if (text.includes("hour") || text.includes("minute")) return { date: todayIso(0), ageDays: 0 }
  const days = /(\d+)\s*\+?\s*days?\s+ago/.exec(text)
  if (days) {
    const age = parseInt(days[1], 10)
    return { date: text.includes("+") ? null : todayIso(age), ageDays: age }
  }
  return { date: null, ageDays: null }
}

export function withinAge(posted: PostedInfo, jobageDays: number): boolean {
  if (!jobageDays || jobageDays >= 9999) return true
  if (posted.ageDays !== null) return posted.ageDays <= jobageDays
  if (!posted.date) return true
  const time = Date.parse(`${posted.date}T00:00:00Z`)
  if (Number.isNaN(time)) return true
  return time >= Date.now() - jobageDays * 86400000
}

export interface ResolvedId {
  tenant: string
  site: string
  path: string
}

export function resolveWorkdayId(input: string): ResolvedId | null {
  const trimmed = input.trim()
  const compact = /^([A-Za-z0-9_-]+):([A-Za-z0-9_%-]+):(\/.*)$/.exec(trimmed)
  if (compact) return { tenant: compact[1], site: compact[2], path: compact[3] }

  let parsed: URL
  try {
    parsed = new URL(trimmed)
  } catch {
    return null
  }
  if (!parsed.hostname.endsWith(BOARD_DOMAIN)) return null
  const tenant = parsed.hostname.split(".")[0]
  const segments = parsed.pathname.split("/").filter(Boolean)
  const jobIndex = segments.indexOf("job")
  if (jobIndex < 1) return null
  const site = segments[jobIndex - 1]
  return { tenant, site, path: "/" + segments.slice(jobIndex).join("/") }
}

export function jobUrl(company: Company, path: string): string {
  return `https://${hostOf(company)}/${company.site}${path}`
}
