import { describe, expect, test } from "bun:test"
import { parseJobCards, parseJobDetail, parseRelativeDate, roleSlug } from "../src/helpers"

describe("roleSlug", () => {
  test("kebab-cases a role", () => {
    expect(roleSlug("Java Developer")).toBe("java-developer")
    expect(roleSlug("  Full Stack  Developer ")).toBe("full-stack-developer")
  })
})

describe("parseRelativeDate", () => {
  const now = Date.UTC(2026, 9, 24)
  test("relative labels", () => {
    expect(parseRelativeDate("6 days ago", now)).toBe("2026-10-18")
    expect(parseRelativeDate("1 week ago", now)).toBe("2026-10-17")
    expect(parseRelativeDate("Today", now)).toBe("2026-10-24")
    expect(parseRelativeDate("nonsense", now)).toBeNull()
  })
})

const CARD_HTML = `<a href="/company/acme">Acme</a>
<a href="/jobs/123-engineer">Engineer</a>
<span class="whitespace-nowrap rounded-lg bg-accent-yellow-100 px-2 py-1 text-[10px]">Full-time</span>
<span class="pl-1 text-xs">$120k</span>
<span class="pl-1 text-xs">Remote only India</span>
<span class="pl-1 text-xs">5 years of exp</span>
<span class="text-xs lowercase text-dark-a md:hidden">3 days ago</span>
<a href="/jobs/124-designer">Designer</a>
<span class="pl-1 text-xs">Onsite or remote New York</span>
<span class="text-xs lowercase text-dark-a md:hidden">Today</span>`

describe("parseJobCards", () => {
  test("groups jobs under their company and separates the spans", () => {
    const cards = parseJobCards(CARD_HTML)
    expect(cards).toHaveLength(2)
    expect(cards[0]).toMatchObject({
      id: "123",
      title: "Engineer",
      company: "Acme",
      location: "Remote only India",
      salary: "$120k",
      employmentType: "Full-time",
      url: "https://wellfound.com/jobs/123-engineer",
    })
    expect(cards[0].date).toHaveLength(10)
    expect(cards[1]).toMatchObject({ id: "124", title: "Designer", location: "Onsite or remote New York" })
    expect(cards[1].salary).toBeNull()
  })
})

describe("parseJobDetail", () => {
  test("reads the JSON-LD JobPosting block", () => {
    const html = `<title>Engineer at Acme</title>
<script type="application/ld+json">{"@type":"JobPosting","title":"Engineer","identifier":{"value":"123"},"datePosted":"2026-10-12","employmentType":"FULL_TIME","hiringOrganization":{"name":"Acme"},"jobLocation":{"address":{"addressCountry":"India"}},"description":"<p>Build things</p><ul><li>Java</li></ul>"}</script>`
    const job = parseJobDetail(html, "7999")
    expect(job).toMatchObject({
      id: "123",
      title: "Engineer",
      company: "Acme",
      location: "India",
      date: "2026-10-12",
      employmentType: "FULL_TIME",
      isActive: true,
    })
    expect(job.description).toContain("Build things")
    expect(job.description).toContain("- Java")
  })
})
