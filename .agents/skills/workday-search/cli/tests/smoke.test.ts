import { describe, expect, test } from "bun:test"
import { parseJSON, runCLI } from "./helpers.js"

interface SearchDoc {
  meta: { count: number; page: number; boards: number }
  results: { id: string; title: string; url: string; company: string; date: string | null }[]
}

describe("workday-search live smoke", () => {
  test.skipIf(process.env.LIVE_SMOKE !== "1")("search returns a JSON result set with populated fields", async () => {
    const result = await runCLI(["search", "-q", "software", "--company", "maersk", "--format", "json"])
    expect(result.exitCode).toBe(0)
    const doc = parseJSON<SearchDoc>(result)
    expect(Array.isArray(doc.results)).toBe(true)
    expect(doc.results.length).toBeGreaterThanOrEqual(1)
    for (const job of doc.results) {
      expect(job.id.startsWith("maersk:")).toBe(true)
      expect(job.title.length).toBeGreaterThan(0)
      expect(job.url).toContain("myworkdayjobs.com")
    }
  })

  test("unknown company exits 1 with a JSON error on stderr", async () => {
    const result = await runCLI(["search", "-q", "engineer", "--company", "no-such-tenant"])
    expect(result.exitCode).toBe(1)
    expect(JSON.parse(result.stderr).code).toBe("UNKNOWN_COMPANY")
  })

  test("unknown flag exits 1 with a JSON error on stderr", async () => {
    const result = await runCLI(["search", "-q", "engineer", "--nope", "x"])
    expect(result.exitCode).toBe(1)
    expect(JSON.parse(result.stderr).code).toBe("UNKNOWN_FLAG")
  })
})
